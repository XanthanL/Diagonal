/**
 * PLATE 0 · 纯模型层
 *
 * 这个文件**不 import data.ts**：client 组件会引用这里的类型、常量与投影函数，
 * 一旦挂上 archiveData，266 条记录会被打包进浏览器 bundle。数据组装留在
 * src/app/plate/page.tsx（server），本文件只提供可复算的规则。
 *
 * 坐标是真实字段的确定性函数，不手工摆点：
 *   X = 经纬度沿「腾冲 → 黑河」线的正交投影（0..1）
 *   Y = 发布时间 epoch 的线性归一化（0..1）
 *   labelY = 标签避让后的行位（greedy，只影响文字，不改数据点）
 * 没有坐标的条目**不落点**，只在板下缘按真实月份汇总成密度条。
 */

export const HU_SW = { lon: 98.5, lat: 25.0, en: "TENGCHONG", zh: "腾冲" };
export const HU_NE = { lon: 127.5, lat: 50.2, en: "HEIHE", zh: "黑河" };

/** viewBox 是 1000×640；所有坐标都以这个虚拟画布为准，由 SVG 与 HTML 两层共用。 */
export const PLOT = {
  W: 1000,
  H: 640,
  left: 96,
  right: 960,
  top: 56,
  bottom: 540,
  labelX: 348,
  densityTop: 566,
  densityHeight: 28,
  rowGap: 25,
};

export interface PlateRecord {
  id: string;
  /** 图版编号：按发布时间正序，最早 = 001。新增记录只会往后追加，旧编号稳定。 */
  seq: number;
  /** 短码：id 末段，如 WX1107 / TA1，坐标板上代替长编号。 */
  short: string;
  title: string;
  titleEn: string;
  artist: string;
  artistEn: string;
  /** 原始发布时间字符串 YYYY.MM.DD HH:mm，直接展示，不翻译。 */
  year: string;
  /** UTC 毫秒，只用于坐标插值。 */
  epoch: number;
  /** 排序用的定长数字，来自 archiveTimestamp。 */
  ts: number;
  type: string;
  typeEn: string;
  city: string;
  cityEn: string;
  code: string;
  coordinates: string;
  lon: number | null;
  lat: number | null;
  /** 沿 Hu 线的投影 0..1；null = 无坐标，不落点。 */
  geo: number | null;
  region: string;
  thumbnail: string;
  tags: string[];
  tagsEn: string[];
  project: string;
  plotted: boolean;
  /** viewBox 坐标；仅 plotted 条目有意义。 */
  x: number;
  y: number;
  labelY: number;
}

export interface PlateMonth {
  key: string;
  label: string;
  count: number;
  /** 0..1，密度条上该月的位置。 */
  at: number;
}

export interface PlateBoard {
  records: PlateRecord[];
  plotted: PlateRecord[];
  months: PlateMonth[];
  total: number;
  unplotted: number;
  minYear: string;
  maxYear: string;
  minEpoch: number;
  maxEpoch: number;
}

/** 解析 "29.3N, 104.7E"；"线上" 的 "—" 一律返回 null。 */
export function parseCoordinates(raw?: string): { lat: number; lon: number } | null {
  if (!raw) return null;
  const m = /^\s*(\d+(?:\.\d+)?)\s*N\s*,\s*(\d+(?:\.\d+)?)\s*E\s*$/i.exec(raw);
  if (!m) return null;
  const lat = Number(m[1]);
  const lon = Number(m[2]);
  if (!Number.isFinite(lat) || !Number.isFinite(lon)) return null;
  return { lat, lon };
}

/** 经纬度 → 沿腾冲—黑河线的归一化投影。超出线段则夹到端点。 */
export function huProjection(lon: number, lat: number): number {
  const vx = HU_NE.lon - HU_SW.lon;
  const vy = HU_NE.lat - HU_SW.lat;
  const px = lon - HU_SW.lon;
  const py = lat - HU_SW.lat;
  const t = (px * vx + py * vy) / (vx * vx + vy * vy);
  return Math.min(1, Math.max(0, t));
}

/** YYYY.MM.DD HH:mm → UTC 毫秒。解析不了返回 0。 */
export function publishEpoch(year?: string): number {
  if (!year) return 0;
  const m = /^(\d{4})\.(\d{1,2})\.(\d{1,2})(?:\s+(\d{1,2}):(\d{2}))?/.exec(year.trim());
  if (!m) return 0;
  return Date.UTC(
    Number(m[1]),
    Number(m[2]) - 1,
    Number(m[3]),
    Number(m[4] || 0),
    Number(m[5] || 0),
  );
}

/**
 * 标签避让：数据点保持真实 (x, y)，只把文字行从上到下推开一个最小行距。
 * 这是制图里的引出线做法，不是摆点 —— 连线仍指回真实锚点。
 *
 * 两步：先 greedy 拉开行距（保留原始时间密度），再把整组线性压缩进
 * [top, bottom-40]。旧写法在循环里逐个 clamp 到 bottom，尾部若干行会被
 * 压成同一个 y、互相叠字；统一压缩不会，而且下缘 40 单位留给 NO FIX 密度条。
 */
export function avoidLabels(points: { y: number }[], gap = PLOT.rowGap): number[] {
  const n = points.length;
  if (n === 0) return [];
  const order = points
    .map((p, i) => ({ i, y: p.y }))
    .sort((a, b) => a.y - b.y);
  const raw = new Array<number>(n);
  let prev = -Infinity;
  for (const p of order) {
    const y = Math.max(p.y, prev + gap);
    raw[p.i] = y;
    prev = y;
  }
  const lo = Math.min(...raw);
  const hi = Math.max(...raw);
  const span = hi - lo || 1;
  const top = PLOT.top;
  const room = PLOT.bottom - 40 - top;
  return raw.map((y) => top + ((y - lo) / span) * room);
}

/* ── 文案：只写「是什么、在哪、什么时候」，不写抒情句 ───────────────── */
export type PlateLang = "zh" | "en";
export type PlateView = "index" | "ledger" | "spread" | "orbit";

export const COPY = {
  zh: {
    subtitle: "对角线计划 · 归档记录的四种投影",
    summary: "归档记录 · 自贡 / 成都 / 上海 / 线上",
    index: "坐标板",
    ledger: "台账",
    spread: "图版",
    indexEn: "INDEX",
    ledgerEn: "LEDGER",
    spreadEn: "SPREAD",
    timeScale: "时间 / 发布",
    geoScale: "地理 / 沿腾冲—黑河线",
    baseLine: "基准线 · 胡焕庸线",
    tengchong: "腾冲",
    heihe: "黑河",
    noFix: "未落点",
    noFixEn: "NO FIX",
    noFixNote: "线上记录无地理坐标，按发布月份汇总",
    plottedNote: "有经纬度的记录按真实位置落点",
    records: "条记录",
    date: "日期",
    place: "地点",
    medium: "介质",
    artist: "作者",
    coords: "坐标",
    region: "区域",
    readFull: "阅读全文 →",
    exit: "返回主站 ↗",
    prev: "上一版 ←",
    next: "下一版 →",
    back: "回坐标板 Esc",
    orderDesc: "最新 ↓",
    orderAsc: "最早 ↑",
    idLabel: "档案",
    hint: "数字键切视图 · ← → 换版 / 换航次 · Esc 回坐标板",
    missing: "无封面",
    langSwitch: "EN",
    /* ORBIT · 夜航观测窗 */
    orbit: "夜航",
    orbitEn: "ORBIT",
    orbitWindow: "观测窗 · 中国及邻区夜面",
    synthetic: "斜视平面 · 程序化光照示意 · 省界为简化线，非标准地图",
    noProjection: "线上记录无地理坐标，不落到平面",
    mapNote: "地图为斜视平面示意 · 暖光为地理参照城市 · 环形标记为档案定点",
    flightNote: "飞机沿平面法线起降，升降弧线为高度示意，非真实航迹；地面虚线为真实航段；点击环形定点自选航段",
    baseLineArc: "基准线 · 胡焕庸线 · 腾冲—黑河构造轴",
    zoom: "缩放",
    zoomAuto: "自动取景",
    zoomHint: "滚轮 / + − 调整倍率 · AUTO 回到自动取景并复位",
    station: "站点",
    flightLeg: "航次",
    legArrive: "抵达站点",
    legDepart: "起飞",
    legHold: "停留",
    legChosen: "自选航段",
    chosenNote: "自选航线为交互示意，非历史航次",
    play: "播放",
    pause: "暂停",
    prevLeg: "上一航次 ←",
    nextLeg: "下一航次 →",
    speed: "速度",
    speedNormal: "常速",
    speedFast: "快进",
    timeRuler: "时间刻度 · 按真实发布时间",
    fixLegend: "定点 / 无定点",
    orbitHint: "按住画面拖动平移 · 双击回中 · 点击环形定点飞往 · 拖动下方刻度尺自选时间",
    type: {
      Performance: "行为",
      Video: "影像",
      Document: "文献",
      Installation: "装置",
    } as Record<string, string>,
    regionLabel: {
      Southwest: "西南",
      Northeast: "东北",
      Transition: "过渡带",
      Southeast: "东南",
    } as Record<string, string>,
  },
  en: {
    subtitle: "Diagonal · four projections of the same archive",
    summary: "Archive records · Zigong / Chengdu / Shanghai / Online",
    index: "Coordinate board",
    ledger: "Ledger",
    spread: "Spread",
    indexEn: "INDEX",
    ledgerEn: "LEDGER",
    spreadEn: "SPREAD",
    timeScale: "TIME / PUBLISHED",
    geoScale: "GEOGRAPHY / TENGCHONG—HEIHE LINE",
    baseLine: "BASE LINE · HU HUANYONG",
    tengchong: "TENGCHONG",
    heihe: "HEIHE",
    noFix: "No fix",
    noFixEn: "NO FIX",
    noFixNote: "Online records have no coordinates; aggregated by month of publication",
    plottedNote: "Records with coordinates are plotted at their measured position",
    records: "records",
    date: "DATE",
    place: "PLACE",
    medium: "MEDIUM",
    artist: "AUTHOR",
    coords: "COORDS",
    region: "REGION",
    readFull: "Read full text →",
    exit: "Back to site ↗",
    prev: "← Previous",
    next: "Next →",
    back: "Esc · back to board",
    orderDesc: "NEWEST ↓",
    orderAsc: "OLDEST ↑",
    idLabel: "RECORD",
    hint: "Number keys switch view · ← → change plate / leg · Esc back to board",
    missing: "NO COVER",
    langSwitch: "中",
    /* ORBIT · night-side observation window */
    orbit: "Night pass",
    orbitEn: "ORBIT",
    orbitWindow: "OBSERVATION WINDOW · CHINA, NIGHT SIDE",
    synthetic: "Oblique plane · procedural shading · simplified province lines, not a standard map",
    noProjection: "Online records have no coordinates and are not plotted on the plane",
    mapNote: "The map is an oblique plane diagram · warm lamps mark reference cities · ringed marks are archive fixes",
    flightNote: "The plane climbs off the map plane; the climb/descent arc is a height diagram, not a real flight path; the dashed ground line is the measured leg; click a ringed fix to choose a destination",
    baseLineArc: "BASE LINE · HU HUANYONG · TENGCHONG—HEIHE AXIS",
    zoom: "ZOOM",
    zoomAuto: "AUTO FIT",
    zoomHint: "Scroll or + / − to zoom · AUTO returns to auto fit and recenters",
    station: "STATION",
    flightLeg: "LEG",
    legArrive: "ARRIVE",
    legDepart: "DEPART",
    legHold: "HOLD",
    legChosen: "CHOSEN LEG",
    chosenNote: "Chosen routes are interactive diagrams, not historical flights",
    play: "PLAY",
    pause: "PAUSE",
    prevLeg: "← Previous leg",
    nextLeg: "Next leg →",
    speed: "SPEED",
    speedNormal: "NORMAL",
    speedFast: "FAST",
    timeRuler: "TIME SCALE · ACTUAL PUBLICATION TIME",
    fixLegend: "FIXED / NO FIX",
    orbitHint: "Drag to pan · double-click to recenter · click a ringed fix to fly there · drag the time scale to pick a moment",
    type: {
      Performance: "Performance",
      Video: "Video",
      Document: "Document",
      Installation: "Installation",
    } as Record<string, string>,
    regionLabel: {
      Southwest: "Southwest",
      Northeast: "Northeast",
      Transition: "Transition",
      Southeast: "Southeast",
    } as Record<string, string>,
  },
} as const;

export function recordTitle(r: PlateRecord, lang: PlateLang): string {
  return lang === "zh" ? r.title : r.titleEn || r.title;
}

export function recordArtist(r: PlateRecord, lang: PlateLang): string {
  return lang === "zh" ? r.artist : r.artistEn || r.artist;
}

export function recordCity(r: PlateRecord, lang: PlateLang): string {
  return lang === "zh" ? r.city : r.cityEn || r.city;
}

export function recordTags(r: PlateRecord, lang: PlateLang): string[] {
  return lang === "zh" ? r.tags : r.tagsEn.length ? r.tagsEn : r.tags;
}
