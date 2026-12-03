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
  flightAltitude,
  greatCircle,
  legDuration,
  orthoUnit,
  unproject,
  type GeoPoint,
  type OrbitLeg,
  type OrbitModel,
  type OrbitNode,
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
 * 时间刻度）只在挂载 / 尺寸 / 倍率 / 平移变化时离屏画一次；动态层每个 rAF 只
 * 合成一张位图 + 飞机升降弧线、航迹拖尾、站点脉冲、时间游标。全站规则「只动
 * transform / opacity」针对 CSS UI；这里是绘图表面，等价于 3D 场景的 rAF，
 * 且提供暂停、键盘与 reduced-motion。
 *
 * ⚠ 伪 3D 由逐像素球面反投影 + Lambert 光照 + 海陆色差 + 地形浮雕构成，
 *    不是卫星影像、不是真实高程、不模拟人口灯光。海陆来自 Natural Earth
 *    陆地掩模，起伏是确定性函数，同一经纬度永远同一明暗。
 * ⚠ 省界是境内公开行政区划数据的示意性简化线，不是标准地图；
 *    暖光只是地理参照城市，球面上真实的档案定点仍只有 3 处。
 * ⚠ 拖动只平移正交投影的取景窗（球心相对视窗偏移），不旋转地球；
 *    光照与暗角是镜头效果，钉在视窗中心，不跟着球心跑。
 * ⚠ 升降弧线只表示高度：地面仍走真实大圆，飞机本体尺寸恒定，
 *    弧线不是真实航迹、不代表真实巡航高度或航时。
 * ⚠ 点击环形档案定点会飞出一条自选航段：起终点都是真实站点，但航线是交互
 *    示意、不是历史航班；飞完停在目标站点并读它的真实档案记录。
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
/** 升降弧线的可读高度区间（屏幕像素）；随航段弦长缩放，不随帧变化。 */
const FLIGHT_MIN = 16;
const FLIGHT_MAX = 52;
/** 自选航段播放时长：比真实起飞略长，让爬升—巡航—下降读得清。 */
const EXPLORE_MS = 2800;

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * 伪 3D 核心：把屏幕像素反投影回球面，取得法线与经纬度，逐像素算
 * Lambert 漫反射、海陆色差、地形浮雕法线扰动、镜面高光、临边压暗与大气蓝。
 * 静态层只算一次，半分辨率后放大，成本与一张位图相当。
 */
function drawSphereShading(ctx: CanvasRenderingContext2D, L: Layout) {
  const { cx, cy, vx, vy, R, baseR, w, h } = L;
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
      // 视觉法线是镜头效果：钉在视窗中心，拖动地图时不会跟球心一起跑，
      // 否则平移会把法线球推出画面、四角被截成一块硬边暗斑。
      const sx = (x - vx) / rv;
      const sy = -(y - vy) / rv;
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
  /** 实际镜头的球半径 = baseR × zoom。 */
  R: number;
  zoom: number;
  /** 视窗中心：不随拖动变化。光照与暗角是镜头效果，锚在这里。 */
  vx: number;
  vy: number;
  /** 球心 = 视窗中心 + 平移。地理反投影、省界、站点、航线全用它。 */
  cx: number;
  cy: number;
  rulerY: number;
  rulerX0: number;
  rulerX1: number;
}

/**
 * "auto" 时按取景框复算倍率。默认球心落在视窗中心（东亚），推近后中国
 * 恒在画面中央、球缘自然移出画布 —— 是地表局部视角，不是把一颗更大的
 * 地球塞进窗口。pan 把球心相对视窗平移，等价于在同一张正交投影上
 * 拖动取景窗看邻区；限制在 R 的 0.8 倍内，避免把球缘拖进画面正中。
 */
function layoutOf(
  w: number,
  h: number,
  zoom: number | "auto",
  pan: { x: number; y: number },
): Layout {
  const rulerY = h - 30;
  const baseR = Math.max(70, Math.min(w * 0.4, h * 0.415, (rulerY - 52) / 2));
  const z =
    zoom === "auto"
      ? fitZoom(w, h, baseR)
      : Math.min(ZOOM.max, Math.max(ZOOM.min, zoom));
  const R = baseR * z;
  const vx = w / 2;
  const vy = Math.max(baseR + 14, Math.min(h * 0.44, rulerY - baseR - 22));
  const lim = R * 0.8;
  return {
    w,
    h,
    baseR,
    R,
    zoom: z,
    vx,
    vy,
    cx: vx + clamp(pan.x, -lim, lim),
    cy: vy + clamp(pan.y, -lim, lim),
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

interface FlightSample {
  /** 归一化的航段进度。 */
  t: number;
  /** 地面投影：真实大圆上的位置。 */
  gx: number;
  gy: number;
  /** 空中位置：水平位置不变，只按高度剖面向上抬升。 */
  fx: number;
  fy: number;
  ok: boolean;
}

/**
 * 起飞—巡航—降落的屏幕轨迹。地面仍走 leg.arc 的真实大圆，空中点沿同一水平
 * 位置向上抬升；高度剖面两端严格为 0，所以飞机贴着地面起飞、贴着地面降落。
 * 弧高随航段弦长缩放（推近后自然变大），飞机本体尺寸恒定。
 */
function flightPath(leg: OrbitLeg, L: Layout): FlightSample[] {
  const arc = leg.arc;
  const n = 96;
  const a = P(arc[0], L);
  const b = P(arc[arc.length - 1], L);
  const chord = Math.hypot(b.x - a.x, b.y - a.y);
  // 弧高相对弦长要克制：过高的抬升会让爬升段接近垂直，读起来像直升机。
  const height = clamp(chord * 0.15 + 8, FLIGHT_MIN, FLIGHT_MAX);
  const pts: FlightSample[] = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    const q = P(arcAt(arc, t * (arc.length - 1)), L);
    pts.push({
      t,
      gx: q.x,
      gy: q.y,
      fx: q.x,
      fy: Math.max(8, q.y - height * flightAltitude(t)),
      ok: q.ok,
    });
  }
  return pts;
}

/** 亚采样：head 是浮点采样位置，线性插值出飞机与地面投影的连续位置。 */
function flightAt(pts: FlightSample[], head: number) {
  const n = pts.length - 1;
  const h = clamp(head, 0, n);
  const i = Math.floor(h);
  const j = Math.min(n, i + 1);
  const f = h - i;
  const a = pts[i];
  const b = pts[j];
  return {
    fx: a.fx + (b.fx - a.fx) * f,
    fy: a.fy + (b.fy - a.fy) * f,
    gx: a.gx + (b.gx - a.gx) * f,
    gy: a.gy + (b.gy - a.gy) * f,
    ok: a.ok && b.ok,
  };
}

/* ── 静态层：一次画完，之后只作为位图合成 ─────────────────────────── */
function drawStatic(ctx: CanvasRenderingContext2D, L: Layout, orbit: OrbitModel) {
  const { cx, cy, vx, vy, R } = L;
  // 手机画布半径小，端点文字会压住站点标签：只留十字，文字交给窗下图注。
  // 用完整地球的 baseR 判定，否则一推近 compact 就会误变成桌面尺寸。
  const compact = L.baseR < 165;

  // 1) 伪 3D 球面底图：逐像素反投影 + Lambert 光照 + 海陆浮雕，直接铺满画布
  drawSphereShading(ctx, L);

  // 2) 视场暗角：广角镜头边缘压暗，让球罩的体积感落到肉眼可见的程度
  const vignette = ctx.createRadialGradient(
    vx,
    vy,
    Math.min(L.w, L.h) * 0.16,
    vx,
    vy,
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
    ctx.fillText(n.code, lx, labelY - 2);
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
}

/* ── 动态层：每帧只画这几样 ───────────────────────────────────────── */
function drawDynamic(
  ctx: CanvasRenderingContext2D,
  L: Layout,
  orbit: OrbitModel,
  leg: OrbitLeg,
  progress: number,
  epoch: number,
  explore: boolean,
) {
  const node = orbit.nodeByKey[leg.toKey];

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
    const pts = flightPath(leg, L);
    const N = pts.length - 1;
    const head = clamp(progress, 0, 1) * N;
    const headI = Math.floor(head);
    const cur = flightAt(pts, head);

    // 0) 自选航段：地面也画一条虚线，与静态层的真实航段同语汇但更淡，
    //    让「这是用户选的、不是历史航班」在画面本身就能读出来。
    if (explore) {
      ctx.save();
      ctx.setLineDash([2, 5]);
      ctx.strokeStyle = "rgba(240,196,150,0.30)";
      ctx.lineWidth = 0.9;
      ctx.beginPath();
      for (let i = 0; i <= N; i++) {
        const p = pts[i];
        if (!p.ok) continue;
        if (i === 0) ctx.moveTo(p.gx, p.gy);
        else ctx.lineTo(p.gx, p.gy);
      }
      ctx.stroke();
      ctx.restore();
    }

    // 1) 计划航线：完整升降弧，两端严格落在地表。两笔叠画——外层柔光
    //    把「这是一条被绘制出来的轨迹」交代清楚，内层细线保持仪器图的克制；
    //    静态层的地面虚线仍是唯一真实航段。
    ctx.save();
    ctx.beginPath();
    for (let i = 0; i <= N; i++) {
      const p = pts[i];
      if (!p.ok) continue;
      if (i === 0) ctx.moveTo(p.fx, p.fy);
      else ctx.lineTo(p.fx, p.fy);
    }
    ctx.strokeStyle = "rgba(226,158,116,0.10)";
    ctx.lineWidth = 4.5;
    ctx.stroke();
    ctx.strokeStyle = "rgba(232,170,128,0.42)";
    ctx.lineWidth = 1.1;
    ctx.stroke();

    // 2) 高度标尺：从地面投影指到空中轨迹的细竖线 + 顶端短刻
    ctx.strokeStyle = "rgba(226,158,116,0.26)";
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    for (const t of [0.2, 0.4, 0.6, 0.8]) {
      const p = pts[Math.round(t * N)];
      ctx.moveTo(p.gx, p.gy);
      ctx.lineTo(p.fx, p.fy);
      ctx.moveTo(p.fx - 2.5, p.fy);
      ctx.lineTo(p.fx + 2.5, p.fy);
    }
    ctx.stroke();
    ctx.restore();

    // 3) 已飞轨迹：逐段由淡到亮的彗尾，光晕只加在轨迹上
    ctx.save();
    ctx.shadowColor = "rgba(214,110,80,0.55)";
    ctx.shadowBlur = 7;
    ctx.lineWidth = 1.7;
    for (let i = 0; i < headI; i++) {
      const p = pts[i];
      const q = pts[i + 1];
      if (!p.ok || !q.ok) continue;
      const a = 0.16 + 0.74 * (i / Math.max(1, headI));
      ctx.strokeStyle = `rgba(220,124,90,${a.toFixed(3)})`;
      ctx.beginPath();
      ctx.moveTo(p.fx, p.fy);
      ctx.lineTo(q.fx, q.fy);
      ctx.stroke();
    }
    ctx.restore();

    // 4) 当前高度：地面投影阴影 + 虚线高度杆 + 地面十字。
    //    这三笔是「飞机离地了」唯一靠得住的线索；改飞机大小只会像缩放镜头。
    ctx.save();
    ctx.fillStyle = "rgba(0,0,0,0.48)";
    ctx.beginPath();
    ctx.ellipse(cur.gx, cur.gy + 1, 5.5, 2.2, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "rgba(240,196,150,0.38)";
    ctx.setLineDash([2, 3]);
    ctx.lineWidth = 0.8;
    ctx.beginPath();
    ctx.moveTo(cur.gx, cur.gy);
    ctx.lineTo(cur.fx, cur.fy);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.strokeStyle = "rgba(240,196,150,0.50)";
    ctx.beginPath();
    ctx.moveTo(cur.gx - 3, cur.gy);
    ctx.lineTo(cur.gx + 3, cur.gy);
    ctx.moveTo(cur.gx, cur.gy - 2);
    ctx.lineTo(cur.gx, cur.gy + 2);
    ctx.stroke();
    ctx.restore();

    // 5) 飞机：朝向取连续切向（不是离散采样点的差分，跨采样点会跳）。
    //    剖面两端导数为 0，起飞 / 着陆时自动贴回地面方向，没有折角。
    const back = flightAt(pts, head - 1.4);
    const ahead = flightAt(pts, head + 1.4);
    drawPlane(
      ctx,
      cur.fx,
      cur.fy,
      Math.atan2(ahead.fy - back.fy, ahead.fx - back.fx),
    );
  } else if (node) {
    // 抵达 / 停留：飞机落在站点，站点一圈脉冲。朝向对齐下一段起飞方向，
    // 这样「停着 → 起飞」不会突然扭转 90°。
    const q = P({ lon: node.lon, lat: node.lat }, L);
    if (q.ok) {
      const pr = 6 + progress * 16;
      ctx.strokeStyle = `rgba(242,214,170,${(0.42 * (1 - progress)).toFixed(3)})`;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(q.x, q.y, pr, 0, Math.PI * 2);
      ctx.stroke();
      const nextDepart = orbit.legs.find((l, i) => i > leg.index && l.kind === "depart");
      let angle = -Math.PI / 5;
      if (nextDepart && nextDepart.arc.length > 1) {
        const a = P(nextDepart.arc[0], L);
        const b = P(nextDepart.arc[1], L);
        angle = Math.atan2(b.y - a.y, b.x - a.x);
      }
      drawPlane(ctx, q.x, q.y, angle);
    }
  }

  // 时间刻度尺：进度填充 + 连续游标 + 可拖菱形手柄 + 真实日期
  const { rulerX0: x0, rulerX1: x1, rulerY: y } = L;
  const x = x0 + epochAt(epoch, orbit.minEpoch, orbit.maxEpoch) * (x1 - x0);
  ctx.fillStyle = "rgba(200,80,60,0.18)";
  ctx.fillRect(x0, y + 1, Math.max(0, x - x0), 2);
  ctx.fillStyle = ACCENT;
  ctx.fillRect(x - 1, y - 11, 2, 22);
  ctx.beginPath();
  ctx.moveTo(x, y - 16);
  ctx.lineTo(x + 4.5, y - 11);
  ctx.lineTo(x, y - 6);
  ctx.lineTo(x - 4.5, y - 11);
  ctx.closePath();
  ctx.fill();
  const d = new Date(epoch);
  const label = `${d.getUTCFullYear()}.${String(d.getUTCMonth() + 1).padStart(2, "0")}.${String(d.getUTCDate()).padStart(2, "0")}`;
  ctx.font = `9px ${MONO}`;
  ctx.fillStyle = "rgba(250,226,190,0.92)";
  const toRight = x > x1 - 92;
  ctx.textAlign = toRight ? "right" : "left";
  ctx.fillText(label, x + (toRight ? -6 : 6), y - 20);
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
  const scrubWrapRef = useRef<HTMLDivElement | null>(null);
  const staticRef = useRef<HTMLCanvasElement | null>(null);
  const layoutRef = useRef<Layout | null>(null);
  const dirtyRef = useRef(true);
  /** epoch 是连续时间游标的位置；拖动刻度尺时不再吸附到某个航次的 epoch。
   *  custom 是用户点击站点产生的自选航段，不写进 orbit.legs（那是真实数据）。 */
  const animRef = useRef<{
    leg: number;
    progress: number;
    last: number;
    epoch: number;
    custom: OrbitLeg | null;
    targetIndex: number;
  }>({ leg: 0, progress: 0, last: 0, epoch: 0, custom: null, targetIndex: 0 });

  // 镜头倍率："auto" = 按窗口尺寸自动取景中国；数字 = 用户锁定倍率。
  // 渲染循环只挂载一次，交互通过 ref 改写，不重建 rAF / ResizeObserver。
  const zoomRef = useRef<number | "auto">("auto");
  const effectiveZoomRef = useRef(1);
  const panRef = useRef({ x: 0, y: 0 });
  /** 拖动时间尺期间挂起播放推进，松手恢复原播放状态。 */
  const scrubbingRef = useRef(false);
  const rebuildRef = useRef<() => void>(() => {});
  const zoomApplyRef = useRef<(z: number | "auto") => void>(() => {});
  const [autoFit, setAutoFit] = useState(true);
  const [zoomValue, setZoomValue] = useState<number>(ZOOM.min);
  const [effectiveZoom, setEffectiveZoom] = useState(1);

  const dataRef = useRef({ board, orbit, byId });
  dataRef.current = { board, orbit, byId };

  const [displayLeg, setDisplayLeg] = useState(0);
  /** 连续时间游标；正常播放时跟随航次 epoch，拖动刻度尺时逐帧更新。 */
  const [cursorEpoch, setCursorEpoch] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [exploring, setExploring] = useState(false);
  /** 自选航段的起点站点：右栏要显示它，而不是真实上一条记录的站点。 */
  const [exploreFrom, setExploreFrom] = useState<string | null>(null);
  const [speed, setSpeed] = useState(1);
  const playingRef = useRef(playing);
  const speedRef = useRef(speed);
  playingRef.current = playing;
  speedRef.current = speed;

  /** 任何航次 / 时间 / 镜头操作都退出自选态，避免右栏与画布各说各话。 */
  const cancelExplore = useCallback(() => {
    const st = animRef.current;
    if (!st.custom) return;
    st.custom = null;
    setExploring(false);
    setExploreFrom(null);
    dirtyRef.current = true;
  }, []);

  const applyZoom = useCallback((next: number | "auto") => {
    cancelExplore();
    if (next === "auto") {
      zoomRef.current = "auto";
      // 自动取景 = 回到按尺寸算好的倍率，同时把拖走的取景窗复位到中国
      panRef.current = { x: 0, y: 0 };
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
  }, [cancelExplore]);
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
    cancelExplore();
    const st = animRef.current;
    const om = dataRef.current.orbit;
    const n = om.legs.length;
    if (!n) return;
    st.leg = (st.leg + delta + n) % n;
    st.progress = 0;
    st.last = 0;
    st.epoch = om.legs[st.leg]?.epoch ?? om.minEpoch;
    dirtyRef.current = true;
    setDisplayLeg(st.leg);
    setCursorEpoch(st.epoch);
  }, [cancelExplore]);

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
    const scrubEl = scrubWrapRef.current;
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
      const leg = st.custom ?? om.legs[st.leg] ?? om.legs[0];
      if (!leg) return;
      ctx.clearRect(0, 0, L.w, L.h);
      ctx.drawImage(off, 0, 0, L.w, L.h);
      drawDynamic(ctx, L, om, leg, st.progress, st.epoch || leg.epoch, !!st.custom);
    };

    let size = { w: 0, h: 0, dpr: 1 };

    /** 尺寸 / 倍率 / 平移变化：重算取整，重画一次静态层。 */
    const rebuild = () => {
      const { w, h, dpr } = size;
      if (!w || !h) return;
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const L = layoutOf(w, h, zoomRef.current, panRef.current);
      if (Math.abs(effectiveZoomRef.current - L.zoom) > 0.0001) {
        effectiveZoomRef.current = L.zoom;
        setEffectiveZoom(L.zoom);
      }
      // 复用同一张离屏画布：滚轮 / 滑块 / 拖动连续变化时不再每次分配新 canvas
      if (!staticRef.current) staticRef.current = document.createElement("canvas");
      const off = staticRef.current;
      off.width = canvas.width;
      off.height = canvas.height;
      const octx = off.getContext("2d");
      if (octx) {
        octx.setTransform(dpr, 0, 0, dpr, 0, 0);
        drawStatic(octx, L, dataRef.current.orbit);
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

    /** 拖动平移：rAF 合并高频 pointermove，静态层每帧最多重画一次。 */
    let panRaf = 0;
    const setPan = (x: number, y: number) => {
      const L = layoutRef.current;
      const lim = L ? L.R * 0.8 : 300;
      panRef.current = { x: clamp(x, -lim, lim), y: clamp(y, -lim, lim) };
      if (panRaf) return;
      panRaf = requestAnimationFrame(() => {
        panRaf = 0;
        rebuild();
      });
    };

    /**
     * 时间尺拖动：t 是刻度上的 0..1，线性还原成真实 epoch；再落到它所属的
     * 航次区间，让飞机停在该时刻对应的飞行进度上。游标不吸附到航次，
     * 所以 266 条记录真实的时间密度仍然读得出来。
     */
    const scrubAt = (t: number) => {
      cancelExplore();
      const om = dataRef.current.orbit;
      const legs = om.legs;
      if (!legs.length) return;
      const u = clamp(t, 0, 1);
      const target = om.minEpoch + u * (om.maxEpoch - om.minEpoch);
      let i = 0;
      while (i < legs.length - 1 && legs[i + 1].epoch <= target) i++;
      const a = legs[i];
      const b = legs[i + 1];
      const p = b ? clamp((target - a.epoch) / (b.epoch - a.epoch || 1), 0, 0.999) : 0;
      const st = animRef.current;
      st.leg = i;
      st.progress = p;
      st.epoch = target;
      st.last = 0;
      setDisplayLeg(i);
      setCursorEpoch(target);
      dirtyRef.current = true;
    };

    const scrubFromEvent = (clientX: number) => {
      const rect = wrap.getBoundingClientRect();
      const L = layoutRef.current;
      if (!L || !rect.width) return;
      const px = clamp(clientX - rect.left, L.rulerX0, L.rulerX1);
      scrubAt((px - L.rulerX0) / (L.rulerX1 - L.rulerX0 || 1));
    };

    /**
     * 命中只用真实档案定点（环形标记），不用地理参照灯点：飞往参照城市会
     * 暗示那里有文章记录。命中半径与静态层画的环一致，再加一点手感余量。
     */
    const nodeAt = (clientX: number, clientY: number): OrbitNode | null => {
      const L = layoutRef.current;
      const rect = wrap.getBoundingClientRect();
      if (!L || !rect.width) return null;
      const x = clientX - rect.left;
      const y = clientY - rect.top;
      if (y > L.rulerY + 8) return null;
      let best: OrbitNode | null = null;
      let bestD = Infinity;
      for (const n of dataRef.current.orbit.nodes) {
        const q = P({ lon: n.lon, lat: n.lat }, L);
        if (!q.ok || q.x < -20 || q.x > L.w + 20 || q.y < -20 || q.y > L.rulerY + 8) continue;
        const rr = 4 + Math.sqrt(n.count) * 2.4;
        const d = Math.hypot(q.x - x, q.y - y);
        if (d <= Math.max(18, rr + 9) && d < bestD) {
          best = n;
          bestD = d;
        }
      }
      return best;
    };

    /** 自选航段：起终点都是真实站点，飞行弧仍是高度示意，不是历史航班。 */
    const flyTo = (target: OrbitNode) => {
      const om = dataRef.current.orbit;
      const st = animRef.current;
      if (!om.legs.length) return;
      const currentLeg = st.custom ?? om.legs[st.leg];
      const from = om.nodeByKey[currentLeg?.toKey ?? ""] ?? om.nodes[0];
      if (!from) return;
      let targetIndex = -1;
      for (let i = 0; i < om.legs.length; i++) {
        if (om.legs[i].toKey === target.key) targetIndex = i;
      }
      if (targetIndex < 0) return;
      if (from.key === target.key) {
        // 点当前站点不飞往原地：直接读它最新的一条真实档案记录。
        st.custom = null;
        st.leg = targetIndex;
        st.progress = 0;
        st.epoch = om.legs[targetIndex].epoch;
        setDisplayLeg(targetIndex);
        setCursorEpoch(st.epoch);
        setExploring(false);
        setExploreFrom(null);
        dirtyRef.current = true;
        return;
      }
      const record = om.legs[targetIndex];
      st.custom = {
        index: -1,
        recordId: record.recordId,
        seq: record.seq,
        fromKey: from.key,
        toKey: target.key,
        kind: "depart",
        epoch: record.epoch,
        arc: greatCircle(
          { lon: from.lon, lat: from.lat },
          { lon: target.lon, lat: target.lat },
          96,
        ),
      };
      st.targetIndex = targetIndex;
      st.progress = 0;
      st.last = 0;
      st.epoch = record.epoch;
      setDisplayLeg(targetIndex);
      setCursorEpoch(record.epoch);
      setExploreFrom(from.key);
      setExploring(true);
      setPlaying(true);
      dirtyRef.current = true;
    };

    const tick = (now: number) => {
      const st = animRef.current;
      const om = dataRef.current.orbit;
      if (!st.last) st.last = now;
      const dt = Math.min(64, now - st.last);
      st.last = now;
      if (st.custom?.kind === "depart" && !scrubbingRef.current) {
        // 自选航段：飞完原地转为「抵达 / 停留」，停在目标站点并暂停；
        // 不清 exploreFrom，右栏继续读用户选的这条航线。
        st.progress += (dt / EXPLORE_MS) * speedRef.current;
        if (st.progress >= 1) {
          st.custom = { ...st.custom, kind: "hold", arc: [] };
          st.progress = 0;
          st.leg = clamp(st.targetIndex, 0, om.legs.length - 1);
          st.epoch = om.legs[st.leg]?.epoch ?? st.epoch;
          setDisplayLeg(st.leg);
          setCursorEpoch(st.epoch);
          setExploring(false);
          setPlaying(false);
        } else {
          st.epoch = st.custom.epoch;
        }
        dirtyRef.current = true;
      } else if (playingRef.current && !scrubbingRef.current && om.legs.length) {
        // 恢复历史播放时先撤掉停驻态，画布与右栏重新同步。
        if (st.custom) {
          st.custom = null;
          setExploreFrom(null);
        }
        const leg = om.legs[st.leg] ?? om.legs[0];
        st.progress += (dt / legDuration(leg.kind)) * speedRef.current;
        while (st.progress >= 1) {
          st.progress -= 1;
          st.leg = (st.leg + 1) % om.legs.length;
          setDisplayLeg(st.leg);
        }
        st.epoch = (om.legs[st.leg] ?? om.legs[0]).epoch;
        setCursorEpoch(st.epoch);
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

    // 按住拖动平移：刻度尺叠层 stopPropagation，两种手势互不抢。
    // 双击 / 双触复位用 pointerdown 自己判定，不依赖 dblclick：指针捕获下
    // 兼容性鼠标事件不保证送达，而 pointer 在鼠标与触屏上行为一致。
    let dragId = -1;
    let dragStart = { x: 0, y: 0 };
    let panStart = { x: 0, y: 0 };
    let lastTap = { t: 0, x: 0, y: 0 };
    let downAt = { x: 0, y: 0 };
    let suppressClick = false;
    const onPanDown = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      if (scrubEl && scrubEl.contains(e.target as Node)) return;
      const now = performance.now();
      downAt = { x: e.clientX, y: e.clientY };
      suppressClick = false;
      if (now - lastTap.t < 340 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 9) {
        panRef.current = { x: 0, y: 0 };
        lastTap.t = 0;
        suppressClick = true;
        rebuild();
      } else {
        lastTap = { t: now, x: e.clientX, y: e.clientY };
      }
      wrap.classList.remove("is-target");
      dragId = e.pointerId;
      dragStart = { x: e.clientX, y: e.clientY };
      panStart = { ...panRef.current };
      wrap.setPointerCapture(e.pointerId);
      wrap.classList.add("is-panning");
    };
    const onPanMove = (e: PointerEvent) => {
      if (dragId !== e.pointerId) {
        if (e.pointerType === "mouse" && !scrubbingRef.current) {
          wrap.classList.toggle("is-target", !!nodeAt(e.clientX, e.clientY));
        }
        return;
      }
      setPan(panStart.x + e.clientX - dragStart.x, panStart.y + e.clientY - dragStart.y);
    };
    const onPanUp = (e: PointerEvent) => {
      if (dragId !== e.pointerId) return;
      const moved = Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y);
      dragId = -1;
      wrap.classList.remove("is-panning");
      if (wrap.hasPointerCapture(e.pointerId)) wrap.releasePointerCapture(e.pointerId);
      if (!suppressClick && moved < 8) {
        const n = nodeAt(e.clientX, e.clientY);
        if (n) flyTo(n);
      }
      suppressClick = false;
    };
    const onPanLeave = () => wrap.classList.remove("is-target");
    wrap.addEventListener("pointerdown", onPanDown);
    wrap.addEventListener("pointermove", onPanMove);
    wrap.addEventListener("pointerup", onPanUp);
    wrap.addEventListener("pointercancel", onPanUp);
    wrap.addEventListener("pointerleave", onPanLeave);

    // 时间尺：pointer 拖动 + Home/End 键盘；拖动期间挂起播放推进
    const onScrubDown = (e: PointerEvent) => {
      e.preventDefault();
      e.stopPropagation();
      scrubbingRef.current = true;
      if (scrubEl) scrubEl.setPointerCapture(e.pointerId);
      scrubFromEvent(e.clientX);
    };
    const onScrubMove = (e: PointerEvent) => {
      if (!scrubbingRef.current) return;
      scrubFromEvent(e.clientX);
    };
    const onScrubUp = (e: PointerEvent) => {
      if (!scrubbingRef.current) return;
      scrubbingRef.current = false;
      if (scrubEl && scrubEl.hasPointerCapture(e.pointerId)) {
        scrubEl.releasePointerCapture(e.pointerId);
      }
      dirtyRef.current = true;
    };
    const onScrubKey = (e: KeyboardEvent) => {
      if (e.key === "Home" || e.key === "End") {
        e.preventDefault();
        scrubAt(e.key === "Home" ? 0 : 1);
      }
    };
    if (scrubEl) {
      scrubEl.addEventListener("pointerdown", onScrubDown);
      scrubEl.addEventListener("pointermove", onScrubMove);
      scrubEl.addEventListener("pointerup", onScrubUp);
      scrubEl.addEventListener("pointercancel", onScrubUp);
      scrubEl.addEventListener("keydown", onScrubKey);
    }

    const ro = new ResizeObserver(resize);
    ro.observe(wrap);
    resize();
    if (!animRef.current.epoch) {
      animRef.current.epoch = dataRef.current.orbit.legs[0]?.epoch ?? dataRef.current.orbit.minEpoch;
    }
    raf = requestAnimationFrame(tick);
    return () => {
      ro.disconnect();
      cancelAnimationFrame(raf);
      if (wheelRaf) cancelAnimationFrame(wheelRaf);
      if (panRaf) cancelAnimationFrame(panRaf);
      wrap.removeEventListener("wheel", onWheel);
      wrap.removeEventListener("pointerdown", onPanDown);
      wrap.removeEventListener("pointermove", onPanMove);
      wrap.removeEventListener("pointerup", onPanUp);
      wrap.removeEventListener("pointercancel", onPanUp);
      wrap.removeEventListener("pointerleave", onPanLeave);
      if (scrubEl) {
        scrubEl.removeEventListener("pointerdown", onScrubDown);
        scrubEl.removeEventListener("pointermove", onScrubMove);
        scrubEl.removeEventListener("pointerup", onScrubUp);
        scrubEl.removeEventListener("pointercancel", onScrubUp);
        scrubEl.removeEventListener("keydown", onScrubKey);
      }
      rebuildRef.current = () => {};
    };
  }, [cancelExplore]);

  const leg = orbit.legs[displayLeg] ?? orbit.legs[0];
  const record = leg ? byId[leg.recordId] : undefined;
  const toNode = leg ? orbit.nodeByKey[leg.toKey] : undefined;
  const fromNode = leg?.fromKey ? orbit.nodeByKey[leg.fromKey] : undefined;
  const kindLabel = exploring
    ? c.legChosen
    : exploreFrom
      ? c.legArrive
      : leg?.kind === "depart"
        ? c.legDepart
        : leg?.kind === "arrive"
          ? c.legArrive
          : c.legHold;
  const cityOf = (n: (typeof orbit.nodes)[number]) =>
    lang === "zh" ? n.city : n.cityEn || n.city;
  const shownZoom = Math.round((autoFit ? effectiveZoom : zoomValue) / ZOOM.step) * ZOOM.step;
  const shownEpoch = cursorEpoch || leg?.epoch || orbit.minEpoch;
  const cursorDate = (() => {
    const d = new Date(shownEpoch);
    return `${d.getUTCFullYear()}.${String(d.getUTCMonth() + 1).padStart(2, "0")}.${String(d.getUTCDate()).padStart(2, "0")}`;
  })();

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
            <div
              className="plate-orbit-scrub"
              ref={scrubWrapRef}
              role="slider"
              tabIndex={0}
              aria-label={c.timeRuler}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(
                epochAt(shownEpoch, orbit.minEpoch, orbit.maxEpoch) * 100,
              )}
              aria-valuetext={cursorDate}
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
          <div className="plate-orbit-leg plate-mono">
            <span>{c.flightLeg}</span>
            <span className="plate-orbit-leg-state">{kindLabel}</span>
          </div>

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
                    {exploreFrom
                      ? `${cityOf(orbit.nodeByKey[exploreFrom] ?? toNode)} → ${cityOf(toNode)}`
                      : fromNode
                        ? `${cityOf(fromNode)} → ${cityOf(toNode)}`
                        : cityOf(toNode)}
                  </dd>
                </div>
                <div>
                  <dt>{c.coords}</dt>
                  <dd className="plate-mono">{toNode.key}</dd>
                </div>
                <div>
                  <dt>{c.idLabel}</dt>
                  <dd className="plate-mono">{record.short}</dd>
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
              {speed > 1 ? c.speedFast : c.speedNormal}
            </button>
          </div>

          <p className="plate-orbit-note">{c.orbitHint}</p>
          <p className="plate-orbit-zoom-hint plate-mono">{c.zoomHint}</p>
          <p className="plate-orbit-noplot plate-mono">{c.noProjection}</p>
          <p className="plate-orbit-map-note">{c.mapNote}</p>
          <p className="plate-orbit-map-note">{c.flightNote}</p>
          {exploring && <p className="plate-orbit-map-note">{c.chosenNote}</p>}
        </aside>
      </div>

      <p className="plate-orbit-ruler-note plate-mono">
        {c.timeRuler} · {HU_SW.en} / {HU_NE.en}
      </p>
    </section>
  );
}
