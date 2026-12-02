import { archiveData, type ArchiveItem } from "@/lib/data";
import { archiveTimestamp } from "@/lib/archiveOrder";
import { PlateApp } from "@/components/plate/PlateApp";
import { buildOrbit } from "@/lib/plate-orbit";
import {
  PLOT,
  avoidLabels,
  huProjection,
  parseCoordinates,
  publishEpoch,
  type PlateBoard,
  type PlateMonth,
  type PlateRecord,
} from "@/lib/plate";
import "./plate.css";

/**
 * PLATE 0 · server 侧数据组装
 *
 * 只读 archiveData，不改任何既有数据模块。坐标全部由真实字段复算：
 * 经纬度 → Hu 线投影（X），发布时间 → epoch（Y）。
 * 无坐标条目不落点，只按真实发布月份进密度条。
 *
 * atlasData 只有 2 组，且 date 是 "2026.04 - 06" 这样的区间、location 无经纬度，
 * 无法在同一坐标系里诚实落点，因此不进坐标板；它们仍保留在旧路由。
 */
function buildBoard(): PlateBoard {
  const seeds = archiveData.map((item) => {
    const xy = parseCoordinates(item.location.coordinates);
    const epoch = publishEpoch(item.year);
    const geo = xy ? huProjection(xy.lon, xy.lat) : null;
    return { item, xy, epoch, geo, ts: archiveTimestamp(item.year) };
  });

  const epochs = seeds.map((s) => s.epoch).filter((e) => e > 0);
  const minEpoch = Math.min(...epochs);
  const maxEpoch = Math.max(...epochs);
  const span = maxEpoch - minEpoch || 1;

  // 编号按发布时间正序：最早 = 001、最新 = 266。取默认倒序排列表的逆序，
  // 而不是另按 epoch 排一次 —— 两个比较器对同分钟多篇文章的兜底不同，
  // 会让台账出现 250 排在 251 前面这种跳序。
  const descending = [...seeds].sort(
    (a, b) => b.ts - a.ts || (a.item.id < b.item.id ? -1 : 1),
  );
  const seqOf = new Map(descending.map((s, i) => [s.item.id, descending.length - i]));

  const plotted = seeds
    .filter((s) => s.geo !== null && s.epoch > 0)
    .map((s) => {
      const norm = (s.epoch - minEpoch) / span;
      return {
        seed: s,
        x: PLOT.left + (s.geo as number) * (PLOT.right - PLOT.left),
        y: PLOT.bottom - norm * (PLOT.bottom - PLOT.top),
      };
    })
    // 从上到下避让标签；数据点 y 不变，只记下行位
    .sort((a, b) => a.y - b.y);

  const labelYs = avoidLabels(plotted.map((p) => ({ y: p.y })));
  const labelOf = new Map(plotted.map((p, i) => [p.seed.item.id, labelYs[i]]));

  const toRecord = (item: ArchiveItem, seedOverride?: (typeof seeds)[number]): PlateRecord => {
    const seed = seedOverride ?? seeds.find((s) => s.item.id === item.id)!;
    const xy = seed.xy;
    const norm = seed.epoch > 0 ? (seed.epoch - minEpoch) / span : 0;
    return {
      id: item.id,
      seq: seqOf.get(item.id) ?? 0,
      short: item.id.split("-").pop() || item.id,
      title: item.title,
      titleEn: item.titleEn,
      artist: item.artist,
      artistEn: item.artistEn,
      year: item.year,
      epoch: seed.epoch,
      ts: seed.ts,
      type: item.type,
      typeEn: item.typeEn,
      city: item.location.city,
      cityEn: item.location.cityEn,
      code: item.location.code,
      coordinates: item.location.coordinates,
      lon: xy?.lon ?? null,
      lat: xy?.lat ?? null,
      geo: seed.geo,
      region: item.region,
      thumbnail: item.thumbnail || "",
      tags: item.tags || [],
      tagsEn: item.tagsEn || [],
      project: item.project,
      plotted: seed.geo !== null,
      x: seed.geo !== null ? PLOT.left + seed.geo * (PLOT.right - PLOT.left) : 0,
      y: PLOT.bottom - norm * (PLOT.bottom - PLOT.top),
      labelY: labelOf.get(item.id) ?? 0,
    };
  };

  // 默认严格时间倒序（与全站 archiveOrder 一致），编号另算不影响排序。
  const records = [...seeds]
    .sort((a, b) => b.ts - a.ts || (a.item.id < b.item.id ? -1 : 1))
    .map((s) => toRecord(s.item, s));

  // NO FIX 密度条：只统计无坐标条目，按真实发布月份逐月枚举（含空格月份）。
  const counts = new Map<string, number>();
  seeds
    .filter((s) => s.geo === null && s.epoch > 0)
    .forEach((s) => {
      const d = new Date(s.epoch);
      const key = `${d.getUTCFullYear()}.${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
      counts.set(key, (counts.get(key) || 0) + 1);
    });
  const start = new Date(minEpoch);
  const end = new Date(maxEpoch);
  const monthKeys: string[] = [];
  for (let y = start.getUTCFullYear(), m = start.getUTCMonth(); ; m++) {
    if (m > 11) {
      m = 0;
      y++;
    }
    const key = `${y}.${String(m + 1).padStart(2, "0")}`;
    monthKeys.push(key);
    if (y === end.getUTCFullYear() && m === end.getUTCMonth()) break;
    if (monthKeys.length > 240) break;
  }
  const months: PlateMonth[] = monthKeys.map((key, i) => ({
    key,
    label: key,
    count: counts.get(key) || 0,
    at: monthKeys.length > 1 ? i / (monthKeys.length - 1) : 0,
  }));

  return {
    records,
    plotted: records.filter((r) => r.plotted),
    months,
    total: records.length,
    unplotted: records.filter((r) => !r.plotted).length,
    minYear: String(start.getUTCFullYear()),
    maxYear: String(end.getUTCFullYear()),
    minEpoch,
    maxEpoch,
  };
}

export default function PlatePage() {
  const board = buildBoard();
  return <PlateApp board={board} orbit={buildOrbit(board.records)} />;
}
