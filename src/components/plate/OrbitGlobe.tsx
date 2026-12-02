"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  COPY,
  HU_NE,
  HU_SW,
  recordTitle,
  type PlateBoard,
  type PlateLang,
  type PlateRecord,
} from "@/lib/plate";
import {
  GLOBE,
  GRATICULE,
  HU_ARC,
  HU_GREAT_CIRCLE,
  ZOOM,
  dotBrightness,
  dotJitter,
  epochAt,
  fitZoom,
  legDuration,
  orthoUnit,
  type GeoPoint,
  type OrbitLeg,
  type OrbitModel,
} from "@/lib/plate-orbit";
import { landDots } from "@/lib/plate-land";

/**
 * ORBIT / 夜航 · 观测窗渲染器
 *
 * 静态层（暗场球体、大气辉光、经纬网、真实陆地点阵、胡焕庸线大圆弧、站点、
 * 时间刻度）只在挂载 / 尺寸变化时离屏画一次；动态层每个 rAF 只合成一张位图 +
 * 飞机、航迹拖尾、站点脉冲、时间游标。全站规则「只动 transform / opacity」针对
 * CSS UI；这里是绘图表面，等价于 3D 场景的 rAF，且提供暂停、键盘与 reduced-motion。
 *
 * ⚠ 灯光点阵来自 Natural Earth 真实陆地掩模的 2° 抽样，明暗是确定性哈希，
 *    不是卫星影像、不模拟人口；南极不画灯点。暗朱只在飞机与时间游标上出现。
 */

const MONO = "ui-monospace, SFMono-Regular, Consolas, monospace";
/** 品牌暗朱 #B33A2A 在暗场上的同色相提亮，仅用于飞机 / 游标，面积极小。 */
const ACCENT = "#C8503C";
const DPR_CAP = 2;

const LIGHT_PALETTE = [
  "rgba(214,150,78,0.20)",
  "rgba(226,164,88,0.30)",
  "rgba(235,180,104,0.42)",
  "rgba(242,198,128,0.55)",
  "rgba(250,220,164,0.72)",
  "rgba(255,240,206,0.88)",
];

const pad3 = (n: number) => String(n).padStart(3, "0");

interface Layout {
  w: number;
  h: number;
  /** 完整地球时的半径，只由画布尺寸决定，不随倍率变化。 */
  baseR: number;
  /** 实际镜头的球半径 = baseR × zoom；球心始终在视野中心。 */
  R: number;
  zoom: number;
  cx: number;
  cy: number;
  rulerY: number;
  rulerX0: number;
  rulerX1: number;
}

/**
 * "auto" 时按取景框复算倍率。球心固定在 (cx, cy) 也就是投影中心（东亚），
 * 所以推近后中国恒在画面中央，球缘自然移出画布 —— 是地表局部视角，不是
 * 把一个更大的地球塞进窗口。
 */
function layoutOf(w: number, h: number, zoom: number | "auto"): Layout {
  const rulerY = h - 30;
  const baseR = Math.max(70, Math.min(w * 0.4, h * 0.415, (rulerY - 52) / 2));
  const z =
    zoom === "auto"
      ? fitZoom(w, h, baseR)
      : Math.min(ZOOM.max, Math.max(ZOOM.min, zoom));
  const cx = w / 2;
  const cy = Math.max(baseR + 14, Math.min(h * 0.44, rulerY - baseR - 22));
  return {
    w,
    h,
    baseR,
    R: baseR * z,
    zoom: z,
    cx,
    cy,
    rulerY,
    rulerX0: 22,
    rulerX1: w - 22,
  };
}

/** 经纬度 → 屏幕坐标；z 用于临边压暗，visible 决定是否落笔。 */
function P(p: GeoPoint, L: Layout) {
  const u = orthoUnit(p.lon, p.lat);
  return { x: L.cx + u.x * L.R, y: L.cy - u.y * L.R, z: u.z, ok: u.visible };
}

/**
 * 在球面上描一条折线，跨过地平线时断开成新的子路径。
 * end 为浮点索引，供航迹拖尾按进度截断。
 */
function traceArc(
  ctx: CanvasRenderingContext2D,
  pts: GeoPoint[],
  L: Layout,
  end = pts.length - 1,
) {
  if (!pts.length) return;
  const last = Math.min(pts.length - 1, Math.max(0, end));
  const whole = Math.floor(last);
  const frac = last - whole;
  // 推近后 2° 一段的构造线会显出折角，按倍率插值细分；跨 ±180° 的段不插值，
  // 否则会把球面相邻的两点连成绕地球半圈的假线。
  const sub = Math.max(1, Math.min(6, Math.ceil(L.zoom * 0.75)));
  ctx.beginPath();
  let pen = false;
  const put = (p: GeoPoint) => {
    const q = P(p, L);
    // 局部视角下绝大多数构造线在画面外：出画就断笔，不画也不累积路径
    if (!q.ok || q.x < -20 || q.x > L.w + 20 || q.y < -20 || q.y > L.rulerY + 8) {
      pen = false;
      return;
    }
    if (!pen) {
      ctx.moveTo(q.x, q.y);
      pen = true;
    } else {
      ctx.lineTo(q.x, q.y);
    }
  };
  for (let i = 0; i <= whole; i++) {
    const a = pts[i];
    put(a);
    if (sub > 1 && i < whole && Math.abs(pts[i + 1].lon - a.lon) < 180) {
      const b = pts[i + 1];
      for (let s = 1; s < sub; s++) {
        const t = s / sub;
        put({ lon: a.lon + (b.lon - a.lon) * t, lat: a.lat + (b.lat - a.lat) * t });
      }
    }
  }
  if (frac > 0 && whole + 1 < pts.length) {
    const a = pts[whole];
    const b = pts[whole + 1];
    put({ lon: a.lon + (b.lon - a.lon) * frac, lat: a.lat + (b.lat - a.lat) * frac });
  }
}

function arcAt(pts: GeoPoint[], end: number): GeoPoint {
  const last = Math.min(pts.length - 1, Math.max(0, end));
  const i = Math.floor(last);
  const f = last - i;
  const a = pts[i];
  const b = pts[Math.min(pts.length - 1, i + 1)];
  return { lon: a.lon + (b.lon - a.lon) * f, lat: a.lat + (b.lat - a.lat) * f };
}

function drawPlane(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.shadowColor = "rgba(214,110,80,0.7)";
  ctx.shadowBlur = 6;
  ctx.fillStyle = ACCENT;
  ctx.beginPath();
  ctx.moveTo(8, 0);
  ctx.lineTo(-5, 3.6);
  ctx.lineTo(-2, 0);
  ctx.lineTo(-5, -3.6);
  ctx.closePath();
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.fillStyle = "rgba(255,240,214,0.95)";
  ctx.beginPath();
  ctx.arc(0, 0, 1.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/* ── 静态层：一次画完，之后只作为位图合成 ─────────────────────────── */
function drawStatic(
  ctx: CanvasRenderingContext2D,
  L: Layout,
  orbit: OrbitModel,
  board: PlateBoard,
) {
  const { cx, cy, R } = L;
  // 手机画布半径小，端点文字会压住站点标签：只留十字，文字交给窗下图注。
  // 用完整地球的 baseR 判定，否则一推近 compact 就会误变成桌面尺寸。
  const compact = L.baseR < 165;

  ctx.fillStyle = "#080A0C";
  ctx.fillRect(0, 0, L.w, L.h);

  const vignette = ctx.createRadialGradient(cx, cy, R * 0.2, cx, cy, Math.max(L.w, L.h) * 0.78);
  vignette.addColorStop(0, "rgba(22,30,38,0.55)");
  vignette.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, L.w, L.h);

  const halo = ctx.createRadialGradient(cx, cy, R * 0.88, cx, cy, R * 1.2);
  halo.addColorStop(0, "rgba(96,140,172,0)");
  halo.addColorStop(0.52, "rgba(96,140,172,0.13)");
  halo.addColorStop(1, "rgba(96,140,172,0)");
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(cx, cy, R * 1.2, 0, Math.PI * 2);
  ctx.fill();

  const sphere = ctx.createRadialGradient(cx - R * 0.28, cy - R * 0.3, R * 0.05, cx, cy, R);
  sphere.addColorStop(0, "#151D24");
  sphere.addColorStop(0.65, "#0D1319");
  sphere.addColorStop(1, "#05080B");
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.fillStyle = sphere;
  ctx.fill();

  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.clip();

  // 晨昏线：一侧微亮、一侧压暗，给平面圆盘一个球体的体积感
  const terminator = ctx.createLinearGradient(cx - R, cy - R, cx + R, cy + R);
  terminator.addColorStop(0, "rgba(120,160,190,0.10)");
  terminator.addColorStop(0.45, "rgba(0,0,0,0)");
  terminator.addColorStop(1, "rgba(0,0,0,0.42)");
  ctx.fillStyle = terminator;
  ctx.fillRect(cx - R, cy - R, R * 2, R * 2);

  // 经纬网：构造线，只画可见半球
  ctx.strokeStyle = "rgba(150,185,205,0.085)";
  ctx.lineWidth = 0.7;
  for (const line of GRATICULE) {
    traceArc(ctx, line, L);
    ctx.stroke();
  }

  // 灯光点阵：真实陆地掩模的 2° 抽样，按确定性哈希分 6 档亮度，临边压暗。
  // 推近后一个 2° 格在屏幕上会撑成一块，子点要按「面积」补（zoom²）而不是按
  // 线性倍率，否则 6× 就散成星空。子点的抖动 / 明暗 / 抽稀全部来自 (格, salt)
  // 的确定性哈希，不含每帧随机数。
  const buckets: number[][] = Array.from({ length: 6 }, () => []);
  const subDots = Math.max(1, Math.min(24, Math.round(L.zoom * L.zoom * 0.95)));
  const dotScale = Math.min(1.7, 0.9 + L.zoom * 0.11);
  const padPx = R * 0.07;
  for (const [lon, lat] of landDots()) {
    if (lat < GLOBE.lightLatMin || lat > GLOBE.lightLatMax) continue;
    // 整格粗筛：格心投影在画面外就跳过整格，高倍率下不必为画外的格算子点
    const g = orthoUnit(lon, lat);
    if (!g.visible) continue;
    const gx = cx + g.x * R;
    const gy = cy - g.y * R;
    if (gx < -padPx || gx > L.w + padPx || gy < -padPx || gy > L.rulerY + padPx) continue;
    for (let s = 0; s < subDots; s++) {
      const [jx, jy, keep] = dotJitter(lon, lat, s);
      // 高纬度经度压缩，按 cos(lat) 抽稀，避免点阵连成实线
      if (keep > Math.min(1, Math.cos((lat * Math.PI) / 180) / 0.64)) continue;
      const u = orthoUnit(lon + jx, lat + jy);
      if (!u.visible) continue;
      const x = cx + u.x * R;
      const y = cy - u.y * R;
      if (x < -4 || x > L.w + 4 || y < -4 || y > L.rulerY + 4) continue;
      const b = dotBrightness(lon, lat, s);
      const level = Math.max(
        0,
        Math.min(5, Math.floor((0.25 + b * 0.75) * 6 * (0.35 + 0.65 * u.z))),
      );
      buckets[level].push(x, y);
    }
  }
  for (let k = 0; k < 6; k++) {
    const arr = buckets[k];
    if (!arr.length) continue;
    const size = (1 + k * 0.22) * dotScale;
    ctx.fillStyle = LIGHT_PALETTE[k];
    for (let i = 0; i < arr.length; i += 2) {
      ctx.fillRect(arr[i] - size / 2, arr[i + 1] - size / 2, size, size);
    }
  }

  // 构造基准轴：含胡焕庸线的整条大圆贯穿可见半球，读作结构线而非数据
  ctx.strokeStyle = "rgba(240,216,172,0.20)";
  ctx.lineWidth = 0.8;
  traceArc(ctx, HU_GREAT_CIRCLE, L);
  ctx.stroke();

  // 真实航段：3 次起飞的细虚线，先于实测线段绘制，层级更弱
  ctx.save();
  ctx.setLineDash([3, 5]);
  ctx.strokeStyle = "rgba(196,96,72,0.48)";
  ctx.lineWidth = 0.9;
  for (const leg of orbit.legs) {
    if (leg.kind === "depart") {
      traceArc(ctx, leg.arc, L);
      ctx.stroke();
    }
  }
  ctx.restore();

  // 结构对角线的实测段：腾冲 → 黑河，亮线压在构造轴上
  ctx.save();
  ctx.shadowColor = "rgba(240,208,152,0.55)";
  ctx.shadowBlur = 8;
  ctx.strokeStyle = "rgba(240,216,172,0.72)";
  ctx.lineWidth = 1.3;
  traceArc(ctx, HU_ARC, L);
  ctx.stroke();
  ctx.restore();

  // 对角线两端：十字 + 短码，朝球面外侧标注
  const endpoint = (p: GeoPoint, label: string) => {
    const q = P(p, L);
    if (!q.ok) return;
    ctx.strokeStyle = "rgba(240,216,172,0.55)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(q.x - 4, q.y);
    ctx.lineTo(q.x + 4, q.y);
    ctx.moveTo(q.x, q.y - 4);
    ctx.lineTo(q.x, q.y + 4);
    ctx.stroke();
    if (compact) return;
    const outward = q.x < cx ? -1 : 1;
    ctx.textAlign = outward < 0 ? "right" : "left";
    ctx.font = `9px ${MONO}`;
    ctx.fillStyle = "rgba(240,222,190,0.72)";
    ctx.fillText(label, q.x + outward * 12, q.y - 10);
    ctx.textAlign = "left";
  };
  endpoint({ lon: HU_SW.lon, lat: HU_SW.lat }, HU_SW.en);
  endpoint({ lon: HU_NE.lon, lat: HU_NE.lat }, HU_NE.en);

  // 真实站点：半径由记录数决定；CD 与 ZG 仅差约 1.3°，标签按 y 避让并引出。
  // 局部视角下多数站点在画面外，先按屏幕范围过滤；靠近右缘的标签改到左侧。
  const placed = orbit.nodes
    .map((n) => ({ n, q: P({ lon: n.lon, lat: n.lat }, L) }))
    .filter(
      (o) =>
        o.q.ok &&
        o.q.x > -20 && o.q.x < L.w + 20 &&
        o.q.y > -20 && o.q.y < L.rulerY + 8,
    )
    .sort((a, b) => a.q.y - b.q.y);
  let prevLabelY = -Infinity;
  for (const { n, q } of placed) {
    const rr = 4 + Math.sqrt(n.count) * 2.4;
    ctx.strokeStyle = "rgba(242,224,190,0.38)";
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.arc(q.x, q.y, rr, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = "rgba(255,236,202,0.95)";
    ctx.beginPath();
    ctx.arc(q.x, q.y, 1.7, 0, Math.PI * 2);
    ctx.fill();
    const labelY = Math.min(L.rulerY - 12, Math.max(14, q.y - 4, prevLabelY + 14));
    const toRight = q.x < L.w - 128;
    const lx = toRight
      ? Math.min(L.w - 76, q.x + rr + 12)
      : Math.max(78, q.x - rr - 12);
    ctx.strokeStyle = "rgba(242,224,190,0.22)";
    ctx.beginPath();
    ctx.moveTo(q.x + (toRight ? rr : -rr), q.y);
    ctx.lineTo(lx + (toRight ? -4 : 4), labelY);
    ctx.stroke();
    ctx.font = `${compact ? 8 : 9}px ${MONO}`;
    ctx.textAlign = toRight ? "left" : "right";
    ctx.fillStyle = "rgba(244,230,206,0.82)";
    ctx.fillText(`${n.code} · ${String(n.count).padStart(2, "0")}`, lx, labelY - 2);
    ctx.textAlign = "left";
    prevLabelY = labelY;
  }

  ctx.restore();

  // 球缘
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(148,186,212,0.30)";
  ctx.lineWidth = 1;
  ctx.stroke();

  // 时间刻度：266 条记录按真实 epoch 定位，定点亮、无定点淡
  const { rulerX0: x0, rulerX1: x1, rulerY: y } = L;
  ctx.strokeStyle = "rgba(150,180,200,0.24)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x0, y + 0.5);
  ctx.lineTo(x1, y + 0.5);
  ctx.stroke();
  for (const t of orbit.epochs) {
    const x = x0 + epochAt(t.epoch, orbit.minEpoch, orbit.maxEpoch) * (x1 - x0);
    ctx.strokeStyle = t.fixed ? "rgba(240,196,120,0.60)" : "rgba(150,180,200,0.22)";
    ctx.beginPath();
    ctx.moveTo(x + 0.5, y - 5);
    ctx.lineTo(x + 0.5, y + (t.fixed ? 10 : 5));
    ctx.stroke();
  }
  ctx.font = `9px ${MONO}`;
  ctx.fillStyle = "rgba(176,196,210,0.55)";
  ctx.fillText(board.minYear, x0, y + 20);
  ctx.textAlign = "right";
  ctx.fillText(board.maxYear, x1, y + 20);
  ctx.textAlign = "left";
}

/* ── 动态层：每帧只画这几样 ───────────────────────────────────────── */
function drawDynamic(
  ctx: CanvasRenderingContext2D,
  L: Layout,
  orbit: OrbitModel,
  leg: OrbitLeg,
  progress: number,
  byId: Record<string, PlateRecord>,
) {
  const node = orbit.nodeByKey[leg.toKey];
  const record = byId[leg.recordId];

  if (node) {
    const q = P({ lon: node.lon, lat: node.lat }, L);
    if (q.ok) {
      ctx.strokeStyle = "rgba(200,80,60,0.42)";
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(q.x, q.y, 13, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  if (leg.kind === "depart" && leg.arc.length > 1) {
    // 起飞：航迹拖尾 + 沿大圆切向的飞机
    const end = progress * (leg.arc.length - 1);
    ctx.save();
    ctx.shadowColor = "rgba(214,110,80,0.55)";
    ctx.shadowBlur = 7;
    ctx.strokeStyle = "rgba(216,116,84,0.80)";
    ctx.lineWidth = 1.6;
    traceArc(ctx, leg.arc, L, end);
    ctx.stroke();
    ctx.restore();
    const q = P(arcAt(leg.arc, end), L);
    if (q.ok) {
      const a = P(arcAt(leg.arc, Math.max(0, end - 0.6)), L);
      const b = P(arcAt(leg.arc, Math.min(leg.arc.length - 1, end + 0.6)), L);
      drawPlane(ctx, q.x, q.y, Math.atan2(b.y - a.y, b.x - a.x));
    }
  } else if (node) {
    // 抵达 / 停留：飞机停在站点，站点一圈脉冲
    const q = P({ lon: node.lon, lat: node.lat }, L);
    if (q.ok) {
      const pr = 6 + progress * 16;
      ctx.strokeStyle = `rgba(242,214,170,${(0.42 * (1 - progress)).toFixed(3)})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(q.x, q.y, pr, 0, Math.PI * 2);
      ctx.stroke();
      drawPlane(ctx, q.x, q.y, -Math.PI / 5);
    }
  }

  // 时间游标：不随航次匀速，落在真实发布时间上
  const x =
    L.rulerX0 + epochAt(leg.epoch, orbit.minEpoch, orbit.maxEpoch) * (L.rulerX1 - L.rulerX0);
  ctx.fillStyle = ACCENT;
  ctx.fillRect(x - 1, L.rulerY - 11, 2, 24);
  ctx.font = `9px ${MONO}`;
  ctx.fillStyle = "rgba(250,226,190,0.92)";
  const label = record ? record.year.slice(0, 10) : "";
  const toRight = x > L.rulerX1 - 92;
  ctx.textAlign = toRight ? "right" : "left";
  ctx.fillText(label, x + (toRight ? -6 : 6), L.rulerY - 15);
  ctx.textAlign = "left";
}

/* ── 组件 ─────────────────────────────────────────────────────────── */
export function OrbitGlobe({
  board,
  orbit,
  lang,
}: {
  board: PlateBoard;
  orbit: OrbitModel;
  lang: PlateLang;
}) {
  const c = COPY[lang];
  const byId = useMemo(() => {
    const m: Record<string, PlateRecord> = {};
    for (const r of board.records) m[r.id] = r;
    return m;
  }, [board.records]);

  const wrapRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const staticRef = useRef<HTMLCanvasElement | null>(null);
  const layoutRef = useRef<Layout | null>(null);
  const dirtyRef = useRef(true);
  const animRef = useRef({ leg: 0, progress: 0, last: 0 });

  // 镜头倍率："auto" = 按窗口尺寸自动取景中国；数字 = 用户锁定倍率。
  // 渲染循环只挂载一次，交互通过 ref 改写，不重建 rAF / ResizeObserver。
  const zoomRef = useRef<number | "auto">("auto");
  const effectiveZoomRef = useRef(1);
  const rebuildRef = useRef<() => void>(() => {});
  const zoomApplyRef = useRef<(z: number | "auto") => void>(() => {});
  const [autoFit, setAutoFit] = useState(true);
  const [zoomValue, setZoomValue] = useState<number>(ZOOM.min);
  const [effectiveZoom, setEffectiveZoom] = useState(1);

  const dataRef = useRef({ board, orbit, byId });
  dataRef.current = { board, orbit, byId };

  const [displayLeg, setDisplayLeg] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const playingRef = useRef(playing);
  const speedRef = useRef(speed);
  playingRef.current = playing;
  speedRef.current = speed;

  const applyZoom = useCallback((next: number | "auto") => {
    if (next === "auto") {
      zoomRef.current = "auto";
      setAutoFit(true);
    } else {
      const v = Math.min(
        ZOOM.max,
        Math.max(ZOOM.min, Math.round(next / ZOOM.step) * ZOOM.step),
      );
      zoomRef.current = v;
      setAutoFit(false);
      setZoomValue(v);
    }
    rebuildRef.current();
  }, []);
  zoomApplyRef.current = applyZoom;

  const nudgeZoom = useCallback(
    (dir: number) => {
      const base =
        zoomRef.current === "auto" ? effectiveZoomRef.current : (zoomRef.current as number);
      applyZoom(base + dir * 0.25);
    },
    [applyZoom],
  );

  const goto = useCallback((delta: number) => {
    const st = animRef.current;
    const n = dataRef.current.orbit.legs.length;
    if (!n) return;
    st.leg = (st.leg + delta + n) % n;
    st.progress = 0;
    st.last = 0;
    dirtyRef.current = true;
    setDisplayLeg(st.leg);
  }, []);

  const togglePlay = useCallback(() => {
    setPlaying((v) => !v);
    dirtyRef.current = true;
  }, []);

  const toggleSpeed = useCallback(() => setSpeed((v) => (v === 1 ? 2 : 1)), []);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setPlaying(false);
      dirtyRef.current = true;
    }
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) return;
      if (e.key === "ArrowLeft") {
        e.preventDefault();
        goto(-1);
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        goto(1);
      } else if (e.key === " ") {
        e.preventDefault();
        togglePlay();
      } else if (e.key === "+" || e.key === "=") {
        e.preventDefault();
        nudgeZoom(1);
      } else if (e.key === "-" || e.key === "_") {
        e.preventDefault();
        nudgeZoom(-1);
      } else if (e.key === "0") {
        e.preventDefault();
        applyZoom("auto");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [goto, togglePlay, nudgeZoom, applyZoom]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    if (!canvas || !wrap) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    let raf = 0;

    const paint = () => {
      const L = layoutRef.current;
      const off = staticRef.current;
      if (!L || !off) return;
      const om = dataRef.current.orbit;
      const st = animRef.current;
      const leg = om.legs[st.leg] ?? om.legs[0];
      if (!leg) return;
      ctx.clearRect(0, 0, L.w, L.h);
      ctx.drawImage(off, 0, 0, L.w, L.h);
      drawDynamic(ctx, L, om, leg, st.progress, dataRef.current.byId);
    };

    let size = { w: 0, h: 0, dpr: 1 };

    /** 尺寸或倍率变化：重算取整、重画一次静态层，动态层照旧由 rAF 合成。 */
    const rebuild = () => {
      const { w, h, dpr } = size;
      if (!w || !h) return;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const L = layoutOf(w, h, zoomRef.current);
      if (Math.abs(effectiveZoomRef.current - L.zoom) > 0.0001) {
        effectiveZoomRef.current = L.zoom;
        setEffectiveZoom(L.zoom);
      }
      // 复用同一张离屏画布：滚轮 / 滑块连续缩放时不再每次分配新 canvas
      if (!staticRef.current) staticRef.current = document.createElement("canvas");
      const off = staticRef.current;
      off.width = canvas.width;
      off.height = canvas.height;
      const octx = off.getContext("2d");
      if (octx) {
        octx.setTransform(dpr, 0, 0, dpr, 0, 0);
        drawStatic(octx, L, dataRef.current.orbit, dataRef.current.board);
      }
      layoutRef.current = L;
      dirtyRef.current = true;
      paint();
    };

    const resize = () => {
      const rect = wrap.getBoundingClientRect();
      const w = Math.max(260, Math.round(rect.width));
      const h = Math.max(260, Math.round(rect.height));
      const dpr = Math.min(DPR_CAP, window.devicePixelRatio || 1);
      size = { w, h, dpr };
      rebuild();
    };
    rebuildRef.current = rebuild;

    const tick = (now: number) => {
      const st = animRef.current;
      const om = dataRef.current.orbit;
      if (!st.last) st.last = now;
      const dt = Math.min(64, now - st.last);
      st.last = now;
      if (playingRef.current && om.legs.length) {
        const leg = om.legs[st.leg] ?? om.legs[0];
        st.progress += (dt / legDuration(leg.kind)) * speedRef.current;
        while (st.progress >= 1) {
          st.progress -= 1;
          st.leg = (st.leg + 1) % om.legs.length;
          setDisplayLeg(st.leg);
        }
        dirtyRef.current = true;
      }
      if (dirtyRef.current) {
        paint();
        dirtyRef.current = false;
      }
      raf = requestAnimationFrame(tick);
    };

    // 原生非 passive 监听：滚轮在观测窗内调倍率，rAF 合并高频触控板事件
    let wheelRaf = 0;
    let pendingZoom = 1;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const base =
        zoomRef.current === "auto" ? effectiveZoomRef.current : (zoomRef.current as number);
      pendingZoom = base * (e.deltaY > 0 ? 0.93 : 1.075);
      if (wheelRaf) return;
      wheelRaf = requestAnimationFrame(() => {
        wheelRaf = 0;
        zoomApplyRef.current(pendingZoom);
      });
    };
    wrap.addEventListener("wheel", onWheel, { passive: false });

    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    resize();
    raf = requestAnimationFrame(tick);
    return () => {
      ro.disconnect();
      cancelAnimationFrame(raf);
      if (wheelRaf) cancelAnimationFrame(wheelRaf);
      wrap.removeEventListener("wheel", onWheel);
      rebuildRef.current = () => {};
    };
  }, []);

  const leg = orbit.legs[displayLeg] ?? orbit.legs[0];
  const record = leg ? byId[leg.recordId] : undefined;
  const toNode = leg ? orbit.nodeByKey[leg.toKey] : undefined;
  const fromNode = leg?.fromKey ? orbit.nodeByKey[leg.fromKey] : undefined;
  const kindLabel =
    leg?.kind === "depart" ? c.legDepart : leg?.kind === "arrive" ? c.legArrive : c.legHold;
  const cityOf = (n: (typeof orbit.nodes)[number]) =>
    lang === "zh" ? n.city : n.cityEn || n.city;
  const shownZoom = Math.round((autoFit ? effectiveZoom : zoomValue) / ZOOM.step) * ZOOM.step;

  return (
    <section className="plate-orbit" aria-label={c.orbit}>
      <div className="plate-orbit-head plate-mono">
        <span>{c.orbitWindow}</span>
        <span className="plate-orbit-disclaimer">{c.synthetic}</span>
      </div>

      <div className="plate-orbit-grid">
        <figure className="plate-orbit-window">
          <div className="plate-orbit-canvas-wrap" ref={wrapRef}>
            <canvas
              ref={canvasRef}
              className="plate-orbit-canvas"
              role="img"
              aria-label={c.baseLineArc}
            />
          </div>
          <div className="plate-orbit-zoom plate-mono">
            <span className="plate-orbit-zoom-label">{c.zoom}</span>
            <button type="button" aria-label="zoom out" onClick={() => nudgeZoom(-1)}>−</button>
            <input
              className="plate-orbit-zoom-range"
              type="range"
              min={ZOOM.min}
              max={ZOOM.max}
              step={ZOOM.step}
              value={shownZoom}
              onChange={(e) => applyZoom(Number(e.target.value))}
              aria-label={c.zoom}
            />
            <button type="button" aria-label="zoom in" onClick={() => nudgeZoom(1)}>+</button>
            <span className="plate-orbit-zoom-value">×{shownZoom.toFixed(1)}</span>
            <button
              type="button"
              className="plate-orbit-zoom-auto"
              data-on={autoFit}
              onClick={() => applyZoom("auto")}
            >
              {c.zoomAuto}
            </button>
          </div>
          <figcaption className="plate-orbit-window-cap plate-mono">
            <span>{c.baseLineArc}</span>
            <span>{c.fixLegend}</span>
          </figcaption>
        </figure>

        <aside className="plate-orbit-panel">
          <div className="plate-orbit-leg">
            <span className="plate-orbit-leg-num plate-mono">{pad3(leg ? leg.index + 1 : 0)}</span>
            <span className="plate-orbit-leg-total plate-mono">
              / {pad3(orbit.legs.length)} · {c.flightLeg}
            </span>
          </div>
          <div className="plate-orbit-kind plate-mono">{kindLabel}</div>

          {record && toNode && (
            <>
              <dl className="plate-orbit-meta">
                <div>
                  <dt>{c.date}</dt>
                  <dd className="plate-mono">{record.year}</dd>
                </div>
                <div>
                  <dt>{c.station}</dt>
                  <dd>
                    {fromNode ? `${cityOf(fromNode)} → ${cityOf(toNode)}` : cityOf(toNode)}
                  </dd>
                </div>
                <div>
                  <dt>{c.coords}</dt>
                  <dd className="plate-mono">{toNode.key}</dd>
                </div>
                <div>
                  <dt>{c.seq}</dt>
                  <dd className="plate-mono">
                    {pad3(record.seq)} · {record.code}
                  </dd>
                </div>
              </dl>
              <h2 className="plate-orbit-title">{recordTitle(record, lang)}</h2>
              <a className="plate-orbit-read plate-mono" href={`/archive/${record.id}/`}>
                {c.readFull}
              </a>
            </>
          )}

          <div className="plate-orbit-controls plate-mono">
            <button type="button" onClick={() => goto(-1)}>{c.prevLeg}</button>
            <button type="button" onClick={togglePlay} data-on={playing}>
              {playing ? c.pause : c.play}
            </button>
            <button type="button" onClick={() => goto(1)}>{c.nextLeg}</button>
            <button type="button" onClick={toggleSpeed} data-on={speed > 1}>
              {c.speed} ×{speed}
            </button>
          </div>

          <p className="plate-orbit-note">{c.orbitHint}</p>
          <p className="plate-orbit-zoom-hint plate-mono">{c.zoomHint}</p>
          <p className="plate-orbit-noplot plate-mono">{c.noProjection}</p>
        </aside>
      </div>

      <p className="plate-orbit-ruler-note plate-mono">
        {c.timeRuler} · {pad3(board.total)} {c.records} · {HU_SW.en} {HU_SW.lon}E /{" "}
        {HU_NE.en} {HU_NE.lon}E
      </p>
    </section>
  );
}
