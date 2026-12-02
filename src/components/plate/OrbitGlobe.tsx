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
  GRATICULE,
  HU_ARC,
  HU_GREAT_CIRCLE,
  ZOOM,
  epochAt,
  fitZoom,
  legDuration,
  orthoUnit,
  unproject,
  type GeoPoint,
  type OrbitLeg,
  type OrbitModel,
} from "@/lib/plate-orbit";
import { landAt, reliefAt } from "@/lib/plate-land";
import {
  REFERENCE_LIGHTS,
  provinceOutline,
  provinceSeams,
} from "@/lib/plate-provinces";

/**
 * ORBIT / 夜航 · 观测窗渲染器
 *
 * 静态层（球面光照底图、省界示意线、少量地理参照灯点、胡焕庸线大圆弧、站点、
 * 时间刻度）只在挂载 / 尺寸变化时离屏画一次；动态层每个 rAF 只合成一张位图 +
 * 飞机、航迹拖尾、站点脉冲、时间游标。全站规则「只动 transform / opacity」针对
 * CSS UI；这里是绘图表面，等价于 3D 场景的 rAF，且提供暂停、键盘与 reduced-motion。
 *
 * ⚠ 伪 3D 由逐像素球面反投影 + Lambert 光照 + 海陆色差 + 地形浮雕构成，
 *    不是卫星影像、不是真实高程、不模拟人口灯光。海陆来自 Natural Earth
 *    陆地掩模，起伏是确定性函数，同一经纬度永远同一明暗。
 * ⚠ 省界是境内公开行政区划数据的示意性简化线，不是标准地图；
 *    暖光只是地理参照城市，球面上真实的档案定点仍只有 3 处。
 */

const MONO = "ui-monospace, SFMono-Regular, Consolas, monospace";
/** 品牌暗朱 #B33A2A 在暗场上的同色相提亮，仅用于飞机 / 游标，面积极小。 */
const ACCENT = "#C8503C";
const DPR_CAP = 2;
/** 光照底图按半分辨率逐像素算，再由浏览器平滑放大到画布。 */
const SHADE_SCALE = 2;
/** 1× 时法线球与真实球半径的倍率：略外扩，球缘仍有曲率。 */
const SPHERE_NORMAL_RATIO = 1.05;
/** 局部视角时法线球半径相对画布对角线的比例，须 >= 0.5 才不截断四角。 */
const SPHERE_NORMAL_DIAG = 0.58;

const pad3 = (n: number) => String(n).padStart(3, "0");

/**
 * 伪 3D 核心：把屏幕像素反投影回球面，取得法线与经纬度，逐像素算
 * Lambert 漫反射、海陆色差、地形浮雕法线扰动、镜面高光、临边压暗与大气蓝。
 * 静态层只算一次，半分辨率后放大，成本与一张位图相当。
 */
function drawSphereShading(ctx: CanvasRenderingContext2D, L: Layout) {
  const { cx, cy, R, baseR, w, h } = L;
  const sw = Math.max(1, Math.ceil(w / SHADE_SCALE));
  const sh = Math.max(1, Math.ceil(h / SHADE_SCALE));
  const shade = document.createElement("canvas");
  shade.width = sw;
  shade.height = sh;
  const sctx = shade.getContext("2d");
  if (!sctx) return;
  const img = sctx.createImageData(sw, sh);
  const d = img.data;

  // 法线球必须覆盖整屏：局部视角下若半径小于画布，四角会被截断成一个
  // 硬边圆斑（省界线还画在圆外），看着像平面地图上贴了个圆。1× 时则让
  // 法线球贴着真实球半径，球缘与大气辉光自然接上。
  const rv = Math.min(R * SPHERE_NORMAL_RATIO, Math.hypot(w, h) * SPHERE_NORMAL_DIAG);
  // 光从左上前方来；视线固定为 (0, 0, 1)
  const ln = Math.hypot(-0.46, 0.5, 0.73);
  const Lx = -0.46 / ln;
  const Ly = 0.5 / ln;
  const Lz = 0.73 / ln;
  const hn = Math.hypot(Lx, Ly, Lz + 1);
  const Hx = Lx / hn;
  const Hy = Ly / hn;
  const Hz = (Lz + 1) / hn;
  const EPS = 0.42;
  const GAIN = 0.62;

  for (let py = 0; py < sh; py++) {
    const y = (py + 0.5) * SHADE_SCALE;
    for (let px = 0; px < sw; px++) {
      const x = (px + 0.5) * SHADE_SCALE;
      const i = (py * sw + px) * 4;
      // 视觉法线：屏幕 y 向下，法线 y 取反
      const sx = (x - cx) / rv;
      const sy = -(y - cy) / rv;
      const nz = Math.sqrt(Math.max(0, 1 - Math.min(1, sx * sx + sy * sy)));
      // 真实投影反解经纬度：海陆与地形都贴在球面上，不是平面贴图
      const ux = (x - cx) / R;
      const uy = -(y - cy) / R;
      const z2 = 1 - ux * ux - uy * uy;
      // 球外是深空：贴着球缘给一圈淡蓝大气辉光，1× 全地球时轮廓才立得住。
      // 推近后 R 远大于画布，这一支不会命中。
      if (z2 <= 0) {
        const dist = Math.hypot(x - cx, y - cy);
        const glow = Math.max(0, 1 - (dist - R) / (baseR * 0.18));
        d[i] = 3 + glow * 16;
        d[i + 1] = 6 + glow * 34;
        d[i + 2] = 10 + glow * 58;
        d[i + 3] = 255;
        continue;
      }
      let land = 0;
      let gx = 0;
      let gy = 0;
      const g = unproject(ux, uy, Math.sqrt(z2));
      land = landAt(g.lon, g.lat);
      const h0 = reliefAt(g.lon, g.lat);
      gx = (reliefAt(g.lon + EPS, g.lat) - h0) * GAIN * land;
      gy = (reliefAt(g.lon, g.lat + EPS) - h0) * GAIN * land;
      let Nx = sx - gx;
      let Ny = sy - gy;
      let Nz = nz;
      const nn = Math.hypot(Nx, Ny, Nz) || 1;
      Nx /= nn;
      Ny /= nn;
      Nz /= nn;
      const diff = Math.max(0, Nx * Lx + Ny * Ly + Nz * Lz);
      const spec =
        Math.pow(Math.max(0, Nx * Hx + Ny * Hy + Nz * Hz), 30) * (1 - land) * 0.34;
      // 底色必须留出足够的灰阶空间：Lambert 的明暗差在纯黑夜面上只有几个
      // 灰阶，肉眼读不出体积。起伏直接参与亮度调制，形成贴合球面的浮雕。
      const limb = Math.pow(Math.max(0, nz), 1.1);
      const lum = (0.3 + diff * 0.86) * (0.28 + 0.72 * limb) * (1 + h0 * 0.22);
      const air = Math.pow(1 - nz, 2.2) * 0.62;
      d[i] = (18 + land * 12) * lum + spec * 210 + air * 26;
      d[i + 1] = (28 + land * 10) * lum + spec * 225 + air * 54;
      d[i + 2] = (40 + land * 6) * lum + spec * 240 + air * 88;
      d[i + 3] = 255;
    }
  }
  sctx.putImageData(img, 0, 0);
  ctx.drawImage(shade, 0, 0, L.w, L.h);
}

/** 一串经纬度折线投到球面；按链的平均 z 让近处线粗亮、远处细淡。 */
function traceChains(
  ctx: CanvasRenderingContext2D,
  chains: [number, number][][],
  L: Layout,
  baseA: number,
  gainA: number,
  width: number,
) {
  for (const chain of chains) {
    if (chain.length < 2) continue;
    let sumZ = 0;
    let drawn = 0;
    let pen = false;
    ctx.beginPath();
    for (const [lon, lat] of chain) {
      const q = P({ lon, lat }, L);
      if (
        !q.ok ||
        q.x < -30 || q.x > L.w + 30 ||
        q.y < -30 || q.y > L.rulerY + 10
      ) {
        pen = false;
        continue;
      }
      if (!pen) {
        ctx.moveTo(q.x, q.y);
        pen = true;
      } else {
        ctx.lineTo(q.x, q.y);
      }
      sumZ += q.z;
      drawn++;
    }
    if (!drawn) continue;
    const z = sumZ / drawn;
    ctx.strokeStyle = `rgba(188,206,216,${(baseA + gainA * z).toFixed(3)})`;
    ctx.lineWidth = width * (0.62 + 0.38 * z);
    ctx.stroke();
  }
}

/** 单个城市灯：柔光晕 + 亮核。数量固定，不随倍率加密。 */
function drawLamp(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  z: number,
  radius: number,
  strength: number,
) {
  const r = radius * (0.72 + 0.28 * z);
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, `rgba(255,238,202,${(0.7 * strength).toFixed(3)})`);
  g.addColorStop(0.18, `rgba(246,198,128,${(0.32 * strength).toFixed(3)})`);
  g.addColorStop(0.55, `rgba(226,152,82,${(0.09 * strength).toFixed(3)})`);
  g.addColorStop(1, "rgba(226,152,82,0)");
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = `rgba(255,246,224,${(0.94 * strength).toFixed(3)})`;
  ctx.beginPath();
  ctx.arc(x, y, 1.5, 0, Math.PI * 2);
  ctx.fill();
}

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

  // 1) 伪 3D 球面底图：逐像素反投影 + Lambert 光照 + 海陆浮雕，直接铺满画布
  drawSphereShading(ctx, L);

  // 2) 视场暗角：广角镜头边缘压暗，让球罩的体积感落到肉眼可见的程度
  const vignette = ctx.createRadialGradient(
    cx,
    cy,
    Math.min(L.w, L.h) * 0.16,
    cx,
    cy,
    Math.max(L.w, L.h) * 0.74,
  );
  vignette.addColorStop(0, "rgba(0,0,0,0)");
  vignette.addColorStop(1, "rgba(0,0,0,0.48)");
  ctx.fillStyle = vignette;
  ctx.fillRect(0, 0, L.w, L.h);

  // 3) 球缘内：构造线、行政区示意线、稀疏灯点
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, R, 0, Math.PI * 2);
  ctx.clip();

  // 经纬网：正交投影下的弧线是「这是一块球面」最直接的线索，留得比省界淡，
  // 但不能淡到看不见；否则省界线会被读成一张平面地图。
  ctx.strokeStyle = "rgba(150,185,205,0.10)";
  ctx.lineWidth = 0.7;
  for (const line of GRATICULE) {
    traceArc(ctx, line, L);
    ctx.stroke();
  }

  // 海岸线 / 国界极淡；省际共享边是地图的主结构
  traceChains(ctx, provinceOutline(), L, 0.045, 0.10, 0.6);
  traceChains(ctx, provinceSeams(), L, 0.16, 0.32, 0.85);

  // 稀疏灯点：仅地理参照城市，数量固定，不随倍率加密
  for (const ref of REFERENCE_LIGHTS) {
    if (
      orbit.nodes.some(
        (n) => Math.abs(n.lon - ref.lon) < 0.9 && Math.abs(n.lat - ref.lat) < 0.9,
      )
    )
      continue;
    const q = P({ lon: ref.lon, lat: ref.lat }, L);
    if (!q.ok || q.x < -24 || q.x > L.w + 24 || q.y < -24 || q.y > L.rulerY + 8) continue;
    drawLamp(ctx, q.x, q.y, q.z, 13 + L.zoom * 1.1, 0.72);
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
    // 真实档案定点：比地理参照灯更大更亮，环形标记再叠在光晕上
    drawLamp(ctx, q.x, q.y, q.z, 19 + L.zoom * 1.5, 0.95);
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
          <p className="plate-orbit-map-note">{c.mapNote}</p>
        </aside>
      </div>

      <p className="plate-orbit-ruler-note plate-mono">
        {c.timeRuler} · {pad3(board.total)} {c.records} · {HU_SW.en} {HU_SW.lon}E /{" "}
        {HU_NE.en} {HU_NE.lon}E
      </p>
    </section>
  );
}
