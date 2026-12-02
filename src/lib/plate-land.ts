/**
 * PLATE 0 · ORBIT 观测窗的陆地掩模
 *
 * 来源：Natural Earth 1:110m Land（公共领域，ne_110m_land.geojson，127 个多边形 /
 * 5143 个坐标点）。生成方式：把这些真实陆地多边形栅格化成 2°×2° 的全球网格
 * （180 列 × 90 行，格心采样，射线法判定），把命中格压成 16200 bit 的位图，
 * 再 base64。浏览器端解码后只绘制「点阵灯光」——
 *
 * ⚠ 这是抽象地表，不是卫星影像，也不代表任何真实人口 / 灯光亮度数据。
 *    灯点的明暗是 (i, j) 的确定性哈希，用来产生印刷网点般的颗粒，不是模拟城市。
 * ⚠ 不引入外部图片、不进网络请求；静态导出即可离线完整呈现。
 *
 * 网格索引：i = 0..179 → 经度 -179 + 2i；j = 0..89 → 纬度 -89 + 2j。
 */
export const LAND_W = 180;
export const LAND_H = 90;
export const LAND_MASK_B64 =
  "/////////////////////////////////////////////////////////////wH8/////////////////////////w8A/v////////////////////////8BAAD/////fwAB////////////////AwAg/////38A4PD///////////////8AAID/////BwAA+P//////////////DwAAAP//8v8/AADg//////////////8BAAAAAMAhAA8AAPj/////////////fwAAAAAAAAB8AAAAgP/////8//////8DAAAAAAAAAAMAAAAAAMj/H/7/////AAAAAAAAAAAwAAAAAAAAgAcABP/5fwAAAAAAAAAAAAQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAMAAAAAAAAAAAAAAAAAAAAAAAAAAAA4AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAHAAAAAAAAAAAAAAAAAAAAAAAAAAAA8AAAAAAAAAAAEAAAAAAAAAAAAAAAAAAeAAAAAAAAAAAAAAAAAAAAAAAAAAAA4AEAAAAAAAAAAAAAAAAAwAAAAAAAAAA8AAAAAAAAAAAAAAAAgAAYAAAAAAAA4AUAAAAAAAAAAAAAAAAMAAMAAAAAAAB+AAAAAAAAAAAAAAAAAABgAAAAAAAA4D8AAAAAAAAAAAAAAAAfAAIAAAAAAAD8AQAAAAAAAAAAAAAB+AEQAAAAAAAAwP8AAAAA+AAAAAAA8OA/AAAAAAAAAAD8HwAAAIAfAAAAAAD//wcAAAAAAAAAwP8BAAAA/AMAAAAA+P9/AAAAAAAAAAD4PwAAAMA/AAAAAID//wcAAAAAAAAAgP8DAAAA/gcBAAAA+P8/AAAAAAAAAAD4/wAAAOD/MAAAAID//wEAAAAAAAAAgP8/AAAA/g8DAAAA8P8fEAAAAAAAAAD4/wMAAPD/cAAAAAD4fwAAAAAAAAAAwP8/AAAA/x8HAAAAgH8GAAAAAAAAAAD//wcAAPD/QwAAAADwYwACAAAAAAAA8P9/AAAA/z8EAAAAADgCAAAAAAAAAID//wcAAOD/AwAAAAAAAAAAAAAAAAAA+P//AAAA/z8AAAAAEAELBAAAAAAAAMD//x8AAPD/AwAAADgA+BAAAAAAAAAA/v//AAAA/z8AAABAgIAHAAAAAAAAAMD//wMAAPj/AwAAAOZGHQAAAAAAAAAA/P8HAADA/38AAAAwHhgAAAAAAAAAAMD/HwAAAPj/DwAAgOEFAAAAAAAAAAAA+P8BAACA//8BAAAoHAAAAAAAAAAAAID/DwAAFv7/PwAAQIMBAAAAAAAAAAAA+B8AAPD///8HAAQAAAEAAAAAAAAAAFD/AACA////fwBQgAQAAAAAAAAAAACA8AAAAPz///8MAAPIAAEAAAAAAAAAAAwAAADA////FwA4gB8EAAAAAAAAAADwAAAAAP7//78HgAP4QAAAAAAAAAAA8AMAAADA////+QF44A8EAAAAAAAAAMAzQAAAAPz//59/wA9+AQAAAAAAAAAAHoYAAADg/////Qf+8w8AAAAAAAAAAOABAwAAAPz//+//4P//TwAAAAAAAABAHwAAAACA//9//oL///8DAAAAAAAAAPoBAgAAAPj///fn////PwAAAAAAAADAPyAAAAAA/v//v/////8HAAAAAAAAAP//AQAAAOD/9/7/////fwAAAAAAAAD4/z8AAAAA/A8A//////+DAQAAAAAAwP//DwAAAIB/QPT/////P/IAAAAAAAD+//8AAAAAGC7w//////9nDAAAAAAA8P//DwAAAOADtP//////HwIBAAAAAAD///8DAAAAPGTv//////9/EAAAAAAA8P//fwAAAOCP+cD//////x8DAAAAAAD///9vAAAA4O+f/v//////AwAAAAAA8P///4MAAAD+/////////38CAAAAAID+//8vBgAA4P//////////LwAAAAAA/P///z8AAAD7//////////8CAAAAAOD//5//AwAANv//////////PxAAAAEA/v//+R8AAMBB8P///////z8ABwCAAPj//wF/AAAAGDT+////////B/AAAB7g//8HeAIAAADgx/////////9BBAD4+///f4AHwAEAAH7+/////////08PAP////8fwAIeAADA5////////////8/4/////4sf8AN4APB5/f//////////B///////4YP/AQAA/n/9v////////w/w//3npBsP8P8BAID/AHD7///////7ARgAkD/MPwD/XwAAwAAguP////c/AQgAAAAX0d4A/P8HAAAAAAPA//83AAAAAAAAABz1A+D//wAAAADAAOD/A4AbAAAAAAAMQD78//8fAEAAAAAAAAYAAAAAAAAAAGC4D////wAAHwAAAAA8AAAAAAAAAAAAgP7P//9/AAAAAAAAIAAAAAAAAAAAAAAA/gHwPwAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA";

let cache: [number, number][] | null = null;

/** 解码位图 → 经纬点阵。首次调用后缓存，避免重复分配。 */
export function landDots(): [number, number][] {
  if (cache) return cache;
  const raw = atob(LAND_MASK_B64);
  const out: [number, number][] = [];
  for (let j = 0; j < LAND_H; j++) {
    for (let i = 0; i < LAND_W; i++) {
      const k = j * LAND_W + i;
      if ((raw.charCodeAt(k >> 3) >> (k & 7)) & 1) {
        out.push([-179 + i * 2, -89 + j * 2]);
      }
    }
  }
  cache = out;
  return out;
}

let maskCache: Uint8Array | null = null;

/** 同一份位图按格展开成 0/1 查找表，供逐像素反投影查询。 */
function landMask(): Uint8Array {
  if (maskCache) return maskCache;
  const raw = atob(LAND_MASK_B64);
  const m = new Uint8Array(LAND_W * LAND_H);
  for (let k = 0; k < m.length; k++) m[k] = (raw.charCodeAt(k >> 3) >> (k & 7)) & 1;
  maskCache = m;
  return m;
}

/**
 * 0..1 的平滑海陆值。四邻域平均把 2° 硬格边软化成柔和陆缘，
 * 仅用于光照底图着色，不是精确海岸线（精确轮廓另有省界数据）。
 */
export function landAt(lon: number, lat: number): number {
  const m = landMask();
  const fx = (lon + 179) / 2;
  const fy = (lat + 89) / 2;
  const i0 = Math.floor(fx);
  const j0 = Math.floor(fy);
  let sum = 0;
  for (let dj = 0; dj < 2; dj++) {
    const j = clamp(j0 + dj, 0, LAND_H - 1);
    for (let di = 0; di < 2; di++) {
      sum += m[j * LAND_W + clamp(i0 + di, 0, LAND_W - 1)];
    }
  }
  return sum / 4;
}

/**
 * 连续确定性「高度场」，只用来给地表算法线扰动产生浮雕明暗。
 * ⚠ 不是真实地形、不是高程数据；同一经纬度永远同一个值，不含随机数。
 */
export function reliefAt(lon: number, lat: number): number {
  return (
    Math.sin(lon * 0.29 + lat * 0.17) * Math.cos(lat * 0.21 - lon * 0.11) * 0.6 +
    Math.sin(lon * 0.77 - lat * 0.53) * 0.26 +
    Math.cos(lon * 1.31 + lat * 0.89) * 0.14
  );
}

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));
