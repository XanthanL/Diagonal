/**
 * PLATE 0 · ORBIT 省界示意线的离线生成器（不参与 CI / 构建）
 *
 *   node scripts/build-plate-provinces.js --source <100000_full.json>
 *   node scripts/build-plate-provinces.js            # 从 DataV 官方 CDN 拉取
 *
 * 数据源：阿里云 DataV 中国省级行政区划 GeoJSON（境内公开数据）：
 *   https://geo.datav.aliyun.com/areas_v3/bound/100000_full.json
 * 35 个要素 = 34 个省级行政区 + 南海诸岛（100000_JD），含台湾省、港澳。
 *
 * 处理链：
 *   1. 坐标量化到 0.01°，去掉连续重复点；
 *   2. 以「无向边」统计每个省轮廓的线段，出现 >=2 次 = 省际共享边（省界），
 *      只出现 1 次 = 外轮廓（海岸线 / 国界）；
 *   3. 两类边各自重组成折线链，再做 Douglas–Peucker 简化（0.04°）；
 *   4. 滤掉过小的岛礁碎链，但完整保留南海诸岛诸段；
 *   5. delta + zigzag + varint → base64，浏览器端零请求解码。
 *
 * ⚠ 输出是「示意性简化线」，不是标准地图，不用于定位、量测或界线认定；
 *   国界与行政界线以自然资源部发布的标准地图为准。
 */
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const ROOT = path.resolve(__dirname, "..");
const OUT = path.join(ROOT, "src/lib/plate-provinces.ts");
const Q = 100; // 0.01°
const DP_TOL = 4; // 0.04°，量化单位

function parseArgs() {
  const a = process.argv.slice(2);
  const i = a.indexOf("--source");
  return { source: i >= 0 ? a[i + 1] : null };
}

async function loadSource(p) {
  if (p) {
    const buf = fs.readFileSync(p);
    return { buf, from: p };
  }
  const url = "https://geo.datav.aliyun.com/areas_v3/bound/100000_full.json";
  const res = await fetch(url);
  if (!res.ok) throw new Error(`fetch failed: ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  return { buf, from: url };
}

const quant = (p) => [Math.round(p[0] * Q), Math.round(p[1] * Q)];
const key = (p) => p[0] + "," + p[1];
const edgeKey = (a, b) => (a < b ? a + "|" + b : b + "|" + a);

function dp(pts, tol) {
  if (pts.length < 3) return pts;
  const keep = new Uint8Array(pts.length);
  keep[0] = 1;
  keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    if (b <= a + 1) continue;
    const A = pts[a];
    const B = pts[b];
    const dx = B[0] - A[0];
    const dy = B[1] - A[1];
    const len2 = dx * dx + dy * dy || 1;
    let best = -1;
    let bd = 0;
    for (let i = a + 1; i < b; i++) {
      const C = pts[i];
      const t = Math.max(0, Math.min(1, ((C[0] - A[0]) * dx + (C[1] - A[1]) * dy) / len2));
      const d = Math.hypot(C[0] - A[0] - t * dx, C[1] - A[1] - t * dy);
      if (d > bd) {
        bd = d;
        best = i;
      }
    }
    if (best > 0 && bd > tol) {
      keep[best] = 1;
      stack.push([a, best], [best, b]);
    }
  }
  return pts.filter((_, i) => keep[i]);
}

/** 把无序边集重组成折线链，端点复用所以比存线段省一半数据。 */
function chainsOf(segments) {
  const adj = new Map();
  for (const [a, b] of segments) {
    const ka = key(a);
    const kb = key(b);
    if (!adj.has(ka)) adj.set(ka, []);
    if (!adj.has(kb)) adj.set(kb, []);
    adj.get(ka).push(kb);
    adj.get(kb).push(ka);
  }
  const used = new Set();
  const parse = (k) => k.split(",").map(Number);
  const walk = (start) => {
    const chain = [parse(start)];
    let cur = start;
    for (;;) {
      let next = null;
      for (const n of adj.get(cur) || []) {
        const ek = edgeKey(cur, n);
        if (!used.has(ek)) {
          next = n;
          break;
        }
      }
      if (!next) break;
      used.add(edgeKey(cur, next));
      chain.push(parse(next));
      cur = next;
    }
    return chain;
  };
  const out = [];
  const ends = [...adj.keys()].filter((k) => adj.get(k).length === 1);
  for (const s of ends) {
    if ((adj.get(s) || []).some((n) => !used.has(edgeKey(s, n)))) out.push(walk(s));
  }
  for (const [a, b] of segments) {
    const ka = key(a);
    const kb = key(b);
    if (!used.has(edgeKey(ka, kb))) out.push(walk(ka));
  }
  return out;
}

function encode(chains) {
  const values = [];
  const lengths = [];
  for (const c of chains) {
    lengths.push(c.length);
    for (const [x, y] of c) values.push(x, y);
  }
  const bytes = [];
  let prev = 0;
  for (const v of values) {
    const d = v - prev;
    prev = v;
    let z = d >= 0 ? d * 2 : -d * 2 - 1;
    while (z >= 0x80) {
      bytes.push((z & 0x7f) | 0x80);
      z = Math.floor(z / 128);
    }
    bytes.push(z);
  }
  return {
    b64: Buffer.from(bytes).toString("base64"),
    lengths,
    points: values.length / 2,
  };
}

function main() {
  const { source } = parseArgs();
  loadSource(source)
    .then(({ buf, from }) => {
      const sha = crypto.createHash("sha256").update(buf).digest("hex");
      const geo = JSON.parse(buf.toString("utf8"));
      const counts = new Map();
      const rings = [];
      for (const f of geo.features) {
        const g = f.geometry;
        const polys = g.type === "Polygon" ? [g.coordinates] : g.coordinates;
        for (const poly of polys) {
          for (const ring of poly) {
            let pts = ring.map(quant);
            pts = pts.filter((p, i) => i === 0 || p[0] !== pts[i - 1][0] || p[1] !== pts[i - 1][1]);
            if (pts.length < 2) continue;
            rings.push(pts);
          }
        }
      }
      const segments = [];
      for (const pts of rings) {
        for (let i = 0; i < pts.length - 1; i++) {
          const a = pts[i];
          const b = pts[i + 1];
          if (a[0] === b[0] && a[1] === b[1]) continue;
          const ek = edgeKey(key(a), key(b));
          counts.set(ek, (counts.get(ek) || 0) + 1);
          segments.push([a, b]);
        }
      }
      const seen = new Set();
      const seams = [];
      const outline = [];
      for (const [a, b] of segments) {
        const ek = edgeKey(key(a), key(b));
        if (seen.has(ek)) continue;
        seen.add(ek);
        (counts.get(ek) >= 2 ? seams : outline).push([a, b]);
      }

      const clean = (segs) =>
        chainsOf(segs)
          .map((c) => (c.length > 3 ? dp(c, DP_TOL) : c))
          .filter((c) => c.length >= 2);

      const seamChains = clean(seams);
      const outlineChains = clean(outline);

      const seamsEnc = encode(seamChains);
      const outlineEnc = encode(outlineChains);

      const header = `/**
 * PLATE 0 · ORBIT 观测窗的省级行政区示意线（生成物，勿手改）
 *
 * 生成：node scripts/build-plate-provinces.js --source <100000_full.json>
 * 数据源：阿里云 DataV 中国省级行政区划 GeoJSON（境内公开数据）
 *   https://geo.datav.aliyun.com/areas_v3/bound/100000_full.json
 * 源 SHA-256：${sha}
 * 源路径：${from}
 *
 * 35 个要素：34 个省级行政区（含台湾省、香港/澳门特别行政区）+ 南海诸岛；
 * 省界 = 相邻省共用的边（出现 >= 2 次），外轮廓 = 海岸线 / 国界（只出现 1 次）。
 * 量化 0.01°、DP 简化 0.04°，delta-zigzag-varint 编码，浏览器端零请求解码。
 *
 * ⚠ 示意性简化线，不是标准地图，不用于定位、量测或界线认定；
 *   国界与行政界线以自然资源部发布的标准地图为准。
 * ⚠ 只在中国及邻区绘制，不绘制任何境外国家内部界线。
 */

/** 坐标量化倍率：整数 / 100 = 度。 */
export const PROVINCE_Q = ${Q};

`;
      const block = (name, enc, note) =>
        `/** ${note} 折线 ${enc.lengths.length} 条 / 顶点 ${enc.points} 个。 */\n` +
        `export const ${name}_B64 =\n  "${enc.b64}";\n\n` +
        `export const ${name}_LENGTHS: number[] = [${enc.lengths.join(",")}];\n\n`;

      const decoder = `type Chain = [number, number][];

/** 解码一组折线到经纬度。首次调用后缓存，避免重复分配。 */
function decode(b64: string, lengths: number[]): Chain[] {
  const raw = atob(b64);
  const bytes = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i);
  const values: number[] = [];
  let acc = 0;
  let shift = 0;
  let z = 0;
  for (let bi = 0; bi < bytes.length; bi++) {
    const b = bytes[bi];
    z += (b & 0x7f) * 2 ** shift;
    if (b & 0x80) {
      shift += 7;
    } else {
      acc += z % 2 === 0 ? z / 2 : -(z + 1) / 2;
      values.push(acc);
      z = 0;
      shift = 0;
    }
  }
  const out: Chain[] = [];
  let k = 0;
  for (const len of lengths) {
    const chain: Chain = [];
    for (let i = 0; i < len; i++) {
      chain.push([values[k++] / PROVINCE_Q, values[k++] / PROVINCE_Q]);
    }
    out.push(chain);
  }
  return out;
}

let seamCache: Chain[] | null = null;
let outlineCache: Chain[] | null = null;

/** 省际共享边：地图的主结构线。 */
export function provinceSeams(): Chain[] {
  if (!seamCache) seamCache = decode(PROVINCE_SEAMS_B64, PROVINCE_SEAMS_LENGTHS);
  return seamCache;
}

/** 外轮廓：海岸线与国界，压到极淡，只作地表边界的暗示。 */
export function provinceOutline(): Chain[] {
  if (!outlineCache) outlineCache = decode(PROVINCE_OUTLINE_B64, PROVINCE_OUTLINE_LENGTHS);
  return outlineCache;
}

/**
 * 地理参照灯点：省级行政中心的近似位置，只用于让这块地表可读。
 * ⚠ 这些不是档案记录定点，不参与航次；真实站点另由 OrbitModel.nodes 提供。
 */
export const REFERENCE_LIGHTS: { lon: number; lat: number; label: string; labelEn: string }[] = [
  { lon: 116.4, lat: 39.9, label: "北京", labelEn: "BEIJING" },
  { lon: 121.47, lat: 31.23, label: "上海", labelEn: "SHANGHAI" },
  { lon: 113.26, lat: 23.13, label: "广州", labelEn: "GUANGZHOU" },
  { lon: 114.3, lat: 30.6, label: "武汉", labelEn: "WUHAN" },
  { lon: 108.94, lat: 34.34, label: "西安", labelEn: "XI'AN" },
  { lon: 103.83, lat: 36.06, label: "兰州", labelEn: "LANZHOU" },
  { lon: 87.62, lat: 43.82, label: "乌鲁木齐", labelEn: "URUMQI" },
  { lon: 91.13, lat: 29.65, label: "拉萨", labelEn: "LHASA" },
  { lon: 102.71, lat: 25.04, label: "昆明", labelEn: "KUNMING" },
  { lon: 126.64, lat: 45.76, label: "哈尔滨", labelEn: "HARBIN" },
  { lon: 121.52, lat: 25.03, label: "台北", labelEn: "TAIPEI" },
  { lon: 114.17, lat: 22.31, label: "香港", labelEn: "HONG KONG" },
];
`;

      const body =
        header +
        block("PROVINCE_SEAMS", seamsEnc, "省际共享边（省界）") +
        block("PROVINCE_OUTLINE", outlineEnc, "外轮廓（海岸线 / 国界）") +
        decoder;
      fs.writeFileSync(OUT, body, "utf8");
      console.log("source   :", from);
      console.log("sha256   :", sha);
      console.log("features :", geo.features.length, "rings:", rings.length);
      console.log("seams    :", seams.length, "->", seamChains.length, "chains /", seamsEnc.points, "pts /", seamsEnc.b64.length, "b64 chars");
      console.log("outline  :", outline.length, "->", outlineChains.length, "chains /", outlineEnc.points, "pts /", outlineEnc.b64.length, "b64 chars");
      console.log("output   :", OUT, fs.statSync(OUT).size, "bytes");
    })
    .catch((e) => {
      console.error(e);
      process.exit(1);
    });
}

main();
