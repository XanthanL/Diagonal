/**
 * PLATE 0 · ORBIT / 夜航 · 纯几何与航次模型
 *
 * 与 plate.ts 一样不 import data.ts：这里只有可复算的规则，记录由 server 侧传入。
 * 地图是一张平放在 3D 空间里的平面，镜头从斜上方俯瞰：经纬度先落在平面上，
 * 再由一个固定的俯视角 + 透视除法投到屏幕。因此远端被压缩、近端放大，
 * 「腾冲 → 黑河」这条对角基准轴在平面上是一条直线，和 INDEX 的斜线同源。
 * 飞机沿平面法线离面起飞、降落回平面，高度只改深度不改飞机尺寸。
 *
 * ⚠ 航次来自真实数据：19 条带经纬度记录按发布时间正序，相邻记录换站点才算
 *    「起飞」。只有 3 次真实起飞（ZG→CD→SH→ZG），其余 16 次是同站停留。
 *    不补飞、不编造起点、不把 247 条无坐标记录摆到球面上。
 * ⚠ 航次按记录顺序匀速播放（阅读节奏）；真实时间的不均匀密度由下方时间刻度
 *    呈现，游标按 epoch 线性定位，不用匀速去冒充时间。
 */

import { HU_NE, HU_SW, type PlateRecord } from "./plate";

/** 斜视平面的世界参数。中心固定东亚，长度单位与经纬度同为「度」。 */
export const PLANE = {
  centerLon: 112,
  centerLat: 34,
  /** 镜头俯视角（相对平面）：90 = 正俯视的纯平面，56 = 略微斜视（默认）。 */
  tiltDeg: 56,
  /** 镜头到平面中心的距离。越小透视越强；66 让远端明显收窄但仍可读。 */
  distance: 66,
  /** 经度按中心纬度 cos 收缩，使中心区域保持近似等角，不变形。 */
  lonScale: Math.cos(34 * Math.PI / 180),
} as const;

/**
 * 观测窗镜头。1 = 全局平面；> 1 = 把镜头推近到中国及邻区（平面边界移出画面，
 * 看到的是地表局部而非整张图版）。默认倍率不手填，由 fitZoom() 按
 * 窗口尺寸和下面的取景框复算，所以桌面 / 手机各拿到自己合适的取景。
 */
export const ZOOM = {
  min: 1,
  max: 6,
  step: 0.1,
  /** 取景框：含腾冲—黑河两端与全部 19 个真实定点，四周留出邻区。 */
  focus: { west: 74, east: 142, south: 15, north: 56 },
  /** 相对可用画面的留白系数。 */
  pad: 0.88,
} as const;

/** 每个航次的播放时长（毫秒）。停留短、起飞长，纯粹是阅读节奏，不是真实耗时。 */
export const LEG_MS = { arrive: 1050, depart: 2100, hold: 760 } as const;

const RAD = Math.PI / 180;
const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

export interface PlaneUnit {
  /** 未乘焦距的屏幕横向分量：东为正。 */
  x: number;
  /** 未乘焦距的屏幕纵向分量：北为正，渲染器翻 y。 */
  y: number;
  /** 沿视线的深度；越小越近，透视放大越多。 */
  depth: number;
  ok: boolean;
}

const PHI = PLANE.tiltDeg * RAD;
const SIN_PHI = Math.sin(PHI);
const COS_PHI = Math.cos(PHI);
const CAM_D = PLANE.distance;
const LON_S = PLANE.lonScale;

/**
 * 经纬度 + 离面高度 → 斜视平面的透视投影（未乘焦距、未加视窗中心）。
 * 高度沿平面法线：它同时把点往上推、往镜头拉近，所以离面感来自几何本身，
 * 不需要缩放飞机图标，也不需要画一个假抛物线。
 */
export function planeUnit(lon: number, lat: number, height = 0): PlaneUnit {
  const u = (lon - PLANE.centerLon) * LON_S;
  const v = lat - PLANE.centerLat;
  const depth = CAM_D + v * COS_PHI - height * SIN_PHI;
  const up = v * SIN_PHI + height * COS_PHI;
  return { x: u, y: up, depth, ok: depth > 4 };
}

/**
 * planeUnit 在平面上的逆（高度恒为 0）：逐像素底图用。
 * 给定归一化屏幕坐标 (x, y=北向) 反解经纬度，海陆 / 浮雕才能贴在平面上。
 */
export function planeInverse(x: number, y: number): GeoPoint {
  const den = SIN_PHI - y * COS_PHI;
  if (Math.abs(den) < 1e-4) return { lon: PLANE.centerLon, lat: PLANE.centerLat };
  const v = (y * CAM_D) / den;
  const depth = CAM_D + v * COS_PHI;
  return {
    lon: PLANE.centerLon + (x * depth) / LON_S,
    lat: PLANE.centerLat + v,
  };
}

/** 相机深度 → 近亮远淡的 0..1 系数；只用于构造线的层级，不改数据。 */
export function planeDepthTone(depth: number): number {
  return clamp((CAM_D * 1.4 - depth) / (CAM_D * 0.75), 0, 1);
}

/**
 * 自动取景：把取景框四条边离散采样后投到斜视平面，量出它占的透视单位宽高，
 * 再按当前画布的可用面积反推焦距倍率。透视让北边比南边窄，只取四角会低估
 * 跨度，所以沿边采样；倍率被 clamp 回 [min, max]，不会因极窄窗口失真。
 */
export function fitZoom(w: number, h: number, baseF: number): number {
  const { west, east, south, north } = ZOOM.focus;
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;
  const sample = (lon: number, lat: number) => {
    const u = planeUnit(lon, lat);
    if (!u.ok) return;
    minX = Math.min(minX, u.x / u.depth);
    maxX = Math.max(maxX, u.x / u.depth);
    minY = Math.min(minY, u.y / u.depth);
    maxY = Math.max(maxY, u.y / u.depth);
  };
  const N = 28;
  for (let i = 0; i <= N; i++) {
    const t = i / N;
    sample(west + (east - west) * t, south);
    sample(west + (east - west) * t, north);
    sample(west, south + (north - south) * t);
    sample(east, south + (north - south) * t);
  }
  const spanX = Math.max(0.05, maxX - minX);
  const spanY = Math.max(0.05, maxY - minY);
  // 下方 30px 是时间刻度，上下再各留一点，避免站点标签贴边
  const availW = Math.max(120, (w - 44) * ZOOM.pad);
  const availH = Math.max(120, (h - 74) * ZOOM.pad);
  return clamp(
    Math.min(availW / (spanX * baseF), availH / (spanY * baseF)),
    ZOOM.min,
    ZOOM.max,
  );
}

function toVec(lon: number, lat: number): [number, number, number] {
  const p = lat * RAD;
  const l = lon * RAD;
  const cp = Math.cos(p);
  return [cp * Math.cos(l), cp * Math.sin(l), Math.sin(p)];
}

function fromVec(v: [number, number, number]): { lon: number; lat: number } {
  return {
    lon: Math.atan2(v[1], v[0]) / RAD,
    lat: Math.asin(clamp(v[2], -1, 1)) / RAD,
  };
}

export interface GeoPoint {
  lon: number;
  lat: number;
}

/** 两点间的大圆插值（球面线性插值），返回 steps+1 个采样点。 */
export function greatCircle(a: GeoPoint, b: GeoPoint, steps = 96): GeoPoint[] {
  const va = toVec(a.lon, a.lat);
  const vb = toVec(b.lon, b.lat);
  const dot = clamp(va[0] * vb[0] + va[1] * vb[1] + va[2] * vb[2], -1, 1);
  const omega = Math.acos(dot);
  if (omega < 1e-6) return [a, b];
  const so = Math.sin(omega);
  const out: GeoPoint[] = [];
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const s1 = Math.sin((1 - t) * omega) / so;
    const s2 = Math.sin(t * omega) / so;
    out.push(
      fromVec([
        s1 * va[0] + s2 * vb[0],
        s1 * va[1] + s2 * vb[1],
        s1 * va[2] + s2 * vb[2],
      ]),
    );
  }
  return out;
}

/** 胡焕庸线的实测线段：腾冲 → 黑河。 */
export const HU_ARC: GeoPoint[] = greatCircle(
  { lon: HU_SW.lon, lat: HU_SW.lat },
  { lon: HU_NE.lon, lat: HU_NE.lat },
  128,
);

/**
 * 含胡焕庸线的构造轴，在平面上沿实测段向两端直线延拓。
 * 它相当于 INDEX 那条贯穿图版的 -45° 线，不是数据：实测的腾冲—黑河线段
 * 会另以亮线叠在上面，两者层级明确。平面投影下它是直线，透视后仍收敛。
 */
export const HU_EXTENDED: GeoPoint[] = (() => {
  const dLon = HU_NE.lon - HU_SW.lon;
  const dLat = HU_NE.lat - HU_SW.lat;
  const out: GeoPoint[] = [];
  for (let i = 0; i <= 160; i++) {
    const t = -0.9 + (i / 160) * 2.8;
    out.push({ lon: HU_SW.lon + dLon * t, lat: HU_SW.lat + dLat * t });
  }
  return out;
})();

/** 经纬网：每 15° 一根，渲染器只画可见段。 */
export const GRATICULE: GeoPoint[][] = (() => {
  const lines: GeoPoint[][] = [];
  for (let lon = -180; lon < 180; lon += 15) {
    const line: GeoPoint[] = [];
    for (let lat = -90; lat <= 90; lat += 2) line.push({ lon, lat });
    lines.push(line);
  }
  for (let lat = -75; lat <= 75; lat += 15) {
    const line: GeoPoint[] = [];
    for (let lon = -180; lon <= 180; lon += 2) line.push({ lon, lat });
    lines.push(line);
  }
  return lines;
})();

/**
 * 灯点明暗：经纬格索引的确定性哈希。只用于产生印刷网点般的颗粒，
 * 不模拟人口或真实亮度，也不含每帧随机数（同一格永远同一个值）。
 */
export function dotBrightness(lon: number, lat: number, salt = 0): number {
  const i = Math.round((lon + 179) / 2);
  const j = Math.round((lat + 89) / 2);
  let h = (i * 374761393 + j * 668265263 + Math.imul(salt, 2246822519)) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}

/**
 * 灯点的确定性抖动 + 高纬抽稀判据。
 * 正交投影下 2° 经纬格会排成机械的同心弧（像唱片纹），把每点在自己的格内
 * 抖动 ±0.85° 就散成颗粒；高纬度经度压缩，按 cos(lat) 概率抽稀以免堆成实线。
 * 全是 (i, j) 的哈希，不随帧变化。
 */
export function dotJitter(lon: number, lat: number, salt = 0): [number, number, number] {
  const i = Math.round((lon + 179) / 2);
  const j = Math.round((lat + 89) / 2);
  const hash = (x: number) => {
    let h = Math.imul((x + Math.imul(salt, 0x9e3779b9)) ^ 0x9e3779b9, 2654435761);
    h = Math.imul(h ^ (h >>> 15), 2246822519);
    h ^= h >>> 13;
    return (h >>> 0) / 4294967295;
  };
  return [
    (hash(i * 2 + j * 7919) - 0.5) * 1.7,
    (hash(i * 3 + j * 5171 + 13) - 0.5) * 1.7,
    hash(i * 5 + j * 104729 + 77),
  ];
}

export interface OrbitNode {
  /** 坐标字符串，作为站点唯一键。 */
  key: string;
  code: string;
  city: string;
  cityEn: string;
  lon: number;
  lat: number;
  /** 该站点的记录数，决定节点半径。 */
  count: number;
}

export type OrbitLegKind = "arrive" | "depart" | "hold";

export interface OrbitLeg {
  index: number;
  recordId: string;
  seq: number;
  fromKey: string | null;
  toKey: string;
  kind: OrbitLegKind;
  epoch: number;
  /** 仅 depart 航次有值：预计算的大圆采样，client 直接用。 */
  arc: GeoPoint[];
}

export interface OrbitModel {
  nodes: OrbitNode[];
  nodeByKey: Record<string, OrbitNode>;
  legs: OrbitLeg[];
  fixCount: number;
  noFixCount: number;
  minEpoch: number;
  maxEpoch: number;
  /** 全部记录的 epoch 与是否有定点，用于时间刻度；不排序，保持台账原序。 */
  epochs: { epoch: number; fixed: boolean }[];
}

/**
 * 从 266 条记录构建航次模型。只取带经纬度的条目，按发布时间正序；
 * 相邻换站点 → depart 并预算大圆弧，同站 → hold。
 */
export function buildOrbit(records: PlateRecord[]): OrbitModel {
  const fixes = records
    .filter((r) => r.plotted && r.lon !== null && r.lat !== null && r.epoch > 0)
    .sort((a, b) => a.epoch - b.epoch || (a.id < b.id ? -1 : 1));

  const map = new Map<string, OrbitNode>();
  for (const r of fixes) {
    const key = r.coordinates;
    const found = map.get(key);
    if (found) {
      found.count++;
    } else {
      map.set(key, {
        key,
        code: r.code,
        city: r.city,
        cityEn: r.cityEn,
        lon: r.lon as number,
        lat: r.lat as number,
        count: 1,
      });
    }
  }
  const nodes = Array.from(map.values());
  const nodeByKey: Record<string, OrbitNode> = {};
  for (const n of nodes) nodeByKey[n.key] = n;

  const legs: OrbitLeg[] = fixes.map((r, i) => {
    const prev = i > 0 ? fixes[i - 1] : null;
    const fromKey = prev ? prev.coordinates : null;
    const toKey = r.coordinates;
    const kind: OrbitLegKind = !prev ? "arrive" : fromKey !== toKey ? "depart" : "hold";
    const arc =
      kind === "depart" && prev
        ? greatCircle(
            { lon: prev.lon as number, lat: prev.lat as number },
            { lon: r.lon as number, lat: r.lat as number },
            72,
          )
        : [];
    return {
      index: i,
      recordId: r.id,
      seq: r.seq,
      fromKey,
      toKey,
      kind,
      epoch: r.epoch,
      arc,
    };
  });

  const epochs = records
    .filter((r) => r.epoch > 0)
    .map((r) => ({ epoch: r.epoch, fixed: r.plotted }));
  const values = epochs.map((e) => e.epoch);
  return {
    nodes,
    nodeByKey,
    legs,
    fixCount: fixes.length,
    noFixCount: records.length - fixes.length,
    minEpoch: Math.min(...values),
    maxEpoch: Math.max(...values),
    epochs,
  };
}

/** 航次时长。 */
export function legDuration(kind: OrbitLegKind): number {
  return LEG_MS[kind];
}

/**
 * 起飞—巡航—降落的高度剖面：两端严格为 0，且一阶、二阶导数都为 0。
 * 用 smootherstep 而不是 sin^0.78 —— 后者在端点斜率趋于无穷，飞机会在
 * 起飞瞬间近乎垂直抬头、在着陆瞬间扎地，读起来像折线而不是航迹。
 * 前 40% 平滑爬升、中段 20% 平飞、后 40% 平滑下降。爬升段拉长是为了
 * 把爬升角压到读起来像飞机而不是直升机；切向自然连续，没有折角。
 * 只作高度示意，不代表真实航时、巡航高度或航迹；飞机本体尺寸恒定。
 */
export function flightAltitude(t: number): number {
  if (t <= 0 || t >= 1) return 0;
  const smoother = (x: number) => {
    const u = clamp(x, 0, 1);
    return u * u * u * (u * (u * 6 - 15) + 10);
  };
  return smoother(t / 0.4) - smoother((t - 0.6) / 0.4);
}

/** epoch → 时间刻度的 0..1 位置。 */
export function epochAt(epoch: number, min: number, max: number): number {
  return clamp((epoch - min) / (max - min || 1), 0, 1);
}
