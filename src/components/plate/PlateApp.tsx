"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useI18n } from "@/lib/i18n";
import { getLocalSrcSet, srcSetFallback } from "@/lib/path";
import { OrbitGlobe } from "./OrbitGlobe";
import type { OrbitModel } from "@/lib/plate-orbit";
import {
  COPY,
  HU_NE,
  HU_SW,
  PLOT,
  recordArtist,
  recordCity,
  recordTags,
  recordTitle,
  type PlateBoard,
  type PlateLang,
  type PlateRecord,
  type PlateView,
  huProjection,
} from "@/lib/plate";

/**
 * 上缘地理尺的刻度：从数据里的三个真实定点复算，不手填位置。
 * 成都 30.6N 104.1E 与自贡 29.3N 104.7E 沿 Hu 线的投影差 < 0.02，
 * 合并成一个刻度，否则两根 1px 线会叠在一起。
 */
const GEO_FIXES = [
  {
    label: "CD / ZG",
    geo: (huProjection(104.1, 30.6) + huProjection(104.7, 29.3)) / 2,
  },
  { label: "SH", geo: huProjection(121.5, 31.2) },
];

const VIEW_KEY = "diagonal:plate-view";
const VIEWS: PlateView[] = ["index", "ledger", "spread", "orbit"];
type LedgerOrder = "desc" | "asc" | "place";

const pad3 = (n: number) => String(n).padStart(3, "0");
const pctX = (x: number) => `${(x / PLOT.W) * 100}%`;
const pctY = (y: number) => `${(y / PLOT.H) * 100}%`;

/* ── 元数据行：编号 / 日期 / 坐标 / 介质 / 地点，全部是数据字段 ───────── */
function MetaList({ r, lang }: { r: PlateRecord; lang: PlateLang }) {
  const c = COPY[lang];
  const rows: [string, string][] = [
    [c.seq, pad3(r.seq)],
    [c.date, r.year],
    [c.coords, r.coordinates || "—"],
    [c.place, `${recordCity(r, lang)} · ${r.code}`],
    [c.medium, c.type[r.type] || r.type],
    [c.region, c.regionLabel[r.region] || r.region],
    [c.artist, recordArtist(r, lang)],
  ];
  return (
    <dl className="plate-meta">
      {rows.map(([k, v]) => (
        <div className="plate-meta-row" key={k}>
          <dt>{k}</dt>
          <dd>{v}</dd>
        </div>
      ))}
    </dl>
  );
}

/* ── 上缘地理尺 / 左缘时间尺 / 斜轴 / 引出线 / 密度条：全部 1px 线 ────── */
function BoardLines({ board, lang }: { board: PlateBoard; lang: PlateLang }) {
  const c = COPY[lang];
  const years: number[] = [];
  for (let y = Number(board.minYear); y <= Number(board.maxYear); y++) years.push(y);
  const maxCount = Math.max(1, ...board.months.map((m) => m.count));

  const yearY = (y: number) => {
    const e = Date.UTC(y, 0, 1);
    const norm = (e - board.minEpoch) / (board.maxEpoch - board.minEpoch || 1);
    return PLOT.bottom - Math.min(1, Math.max(0, norm)) * (PLOT.bottom - PLOT.top);
  };

  const fixes = GEO_FIXES;

  return (
    <svg
      className="plate-board-svg"
      viewBox={`0 0 ${PLOT.W} ${PLOT.H}`}
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <g className="plate-grid" vectorEffect="non-scaling-stroke">
        {/* 12 列基线网格：构造线可见、不擦掉 */}
        {Array.from({ length: 13 }, (_, i) => {
          const x = PLOT.left + (i / 12) * (PLOT.right - PLOT.left);
          return <line key={`c${i}`} x1={x} y1={PLOT.top} x2={x} y2={PLOT.bottom} />;
        })}
        {/* 三年水平基线 */}
        {years.map((y) => (
          <line key={`r${y}`} x1={PLOT.left} y1={yearY(y)} x2={PLOT.right} y2={yearY(y)} />
        ))}
        {/* 上缘地理尺 + 左缘时间尺 */}
        <line className="plate-rule" x1={PLOT.left} y1={36} x2={PLOT.right} y2={36} />
        <line className="plate-rule" x1={64} y1={PLOT.top} x2={64} y2={PLOT.bottom} />
        {years.map((y) => (
          <line key={`ty${y}`} className="plate-rule" x1={58} y1={yearY(y)} x2={64} y2={yearY(y)} />
        ))}
        {fixes.map((f) => {
          const x = PLOT.left + f.geo * (PLOT.right - PLOT.left);
          return <line key={f.label} className="plate-rule" x1={x} y1={36} x2={x} y2={44} />;
        })}
        {/* 基准线：腾冲 → 黑河，-45deg 视觉的结构轴，不是拟合线 */}
        <line
          className="plate-axis"
          x1={PLOT.left}
          y1={PLOT.bottom}
          x2={PLOT.right}
          y2={PLOT.top}
        />
      </g>

      {/* 引出线：点 (x, y) → 标签行 (labelX, labelY)，数据点位置不动 */}
      <g className="plate-leaders" vectorEffect="non-scaling-stroke">
        {board.plotted.map((r) => (
          <path
            key={r.id}
            d={`M ${r.x} ${r.y} V ${r.labelY} H ${PLOT.labelX - 10}`}
          />
        ))}
      </g>

      {/* NO FIX 密度条：每根竖线 = 该月无坐标记录数 */}
      <g className="plate-density" vectorEffect="non-scaling-stroke">
        <line
          className="plate-rule"
          x1={PLOT.left}
          y1={PLOT.densityTop + PLOT.densityHeight}
          x2={PLOT.right}
          y2={PLOT.densityTop + PLOT.densityHeight}
        />
        {board.months.map((m) => {
          const x = PLOT.left + m.at * (PLOT.right - PLOT.left);
          const h = (m.count / maxCount) * PLOT.densityHeight;
          return m.count > 0 ? (
            <line
              key={m.key}
              x1={x}
              y1={PLOT.densityTop + PLOT.densityHeight}
              x2={x}
              y2={PLOT.densityTop + PLOT.densityHeight - h}
            />
          ) : null;
        })}
      </g>
    </svg>
  );
}

/* ── INDEX · 坐标板 ────────────────────────────────────────────────── */
function IndexBoard({
  board,
  lang,
  onOpen,
}: {
  board: PlateBoard;
  lang: PlateLang;
  onOpen: (id: string) => void;
}) {
  const c = COPY[lang];
  const years: number[] = [];
  for (let y = Number(board.minYear); y <= Number(board.maxYear); y++) years.push(y);
  const yearY = (y: number) => {
    const e = Date.UTC(y, 0, 1);
    const norm = (e - board.minEpoch) / (board.maxEpoch - board.minEpoch || 1);
    return PLOT.bottom - Math.min(1, Math.max(0, norm)) * (PLOT.bottom - PLOT.top);
  };

  return (
    <section className="plate-index" aria-label={c.index}>
      <div className="plate-scale-note plate-scale-geo">
        <span>{c.geoScale}</span>
        <span className="plate-mono">{HU_SW.en} {HU_SW.lon}E — {HU_NE.en} {HU_NE.lon}E</span>
      </div>
      <div className="plate-scale-note plate-scale-time">
        <span>{c.timeScale}</span>
        <span className="plate-mono">{board.minYear} — {board.maxYear}</span>
      </div>

      <div className="plate-board">
        <BoardLines board={board} lang={lang} />

        {/* 尺标：文字用 HTML，避免 viewBox 拉伸变形 */}
        <span className="plate-rule-label plate-rule-sw">{c.tengchong} · {HU_SW.lon}E</span>
        <span className="plate-rule-label plate-rule-ne">{c.heihe} · {HU_NE.lon}E</span>
        <span className="plate-axis-label">{c.baseLine}</span>
        {years.map((y) => (
          <span className="plate-year-label plate-mono" style={{ top: pctY(yearY(y)) }} key={y}>
            {y}
          </span>
        ))}
        {GEO_FIXES.map((f) => (
          <span
            className="plate-fix-label plate-mono"
            key={f.label}
            style={{ left: pctX(PLOT.left + f.geo * (PLOT.right - PLOT.left)) }}
          >
            {f.label}
          </span>
        ))}

        {/* 数据点：真实 (geo, epoch) 位置 */}
        {board.plotted.map((r) => (
          <span
            key={`d${r.id}`}
            className="plate-dot"
            style={{ left: pctX(r.x), top: pctY(r.y) }}
            aria-hidden="true"
          />
        ))}

        {/* 标签行：避让后的行位，点在真实位置，靠引出线连回 */}
        {board.plotted.map((r) => (
          <button
            type="button"
            className="plate-row"
            key={r.id}
            style={{ top: pctY(r.labelY) }}
            onClick={() => onOpen(r.id)}
            title={recordTitle(r, lang)}
          >
            <span className="plate-row-short plate-mono">{r.short}</span>
            <span className="plate-row-city plate-mono">{recordCity(r, lang)}</span>
            <span className="plate-row-date plate-mono">{r.year.slice(0, 10)}</span>
            <span className="plate-row-title">{recordTitle(r, lang)}</span>
          </button>
        ))}

        <div className="plate-nofix">
          <span className="plate-nofix-count plate-mono">{pad3(board.unplotted)}</span>
          <span className="plate-nofix-tag plate-mono">{c.noFixEn} / {c.noFix}</span>
          <span className="plate-nofix-note">{c.noFixNote}</span>
        </div>
        <span className="plate-plotted-note">{c.plottedNote}</span>
      </div>

      {/* 移动端：不强行斜排，降级为纵向台账 */}
      <div className="plate-mobile-list">
        <div className="plate-mobile-head plate-mono">
          <span>{c.noFixEn} {board.unplotted} / {board.total}</span>
          <span>{board.minYear}—{board.maxYear}</span>
        </div>
        {board.records.map((r) => (
          <button type="button" className="plate-mobile-row" key={r.id} onClick={() => onOpen(r.id)}>
            <span className="plate-mono">{pad3(r.seq)} · {r.year.slice(0, 10)} · {r.code}</span>
            <span>{recordTitle(r, lang)}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

/* ── LEDGER · 台账 ─────────────────────────────────────────────────── */
function Ledger({
  board,
  lang,
  order,
  onOrder,
  onOpen,
}: {
  board: PlateBoard;
  lang: PlateLang;
  order: LedgerOrder;
  onOrder: (o: LedgerOrder) => void;
  onOpen: (id: string) => void;
}) {
  const c = COPY[lang];
  const rows = useMemo(() => {
    const list = [...board.records];
    if (order === "asc") return list.reverse();
    if (order === "place") {
      return list.sort(
        (a, b) => a.code.localeCompare(b.code) || b.ts - a.ts,
      );
    }
    return list;
  }, [board.records, order]);

  return (
    <section className="plate-ledger" aria-label={c.ledger}>
      <div className="plate-ledger-head plate-mono">
        <button type="button" onClick={() => onOrder("desc")} data-on={order === "desc"}>{c.seq} ↓</button>
        <button type="button" onClick={() => onOrder("asc")} data-on={order === "asc"}>{c.date} ↑</button>
        <button type="button" onClick={() => onOrder("place")} data-on={order === "place"}>{c.place}</button>
        <span>{c.medium}</span>
        <span className="plate-ledger-title-col">{c.records} · {board.total}</span>
        <span>{c.coords}</span>
      </div>
      <div className="plate-ledger-rows">
        {rows.map((r) => (
          <button type="button" className="plate-ledger-row" key={r.id} onClick={() => onOpen(r.id)}>
            <span className="plate-mono">{pad3(r.seq)}</span>
            <span className="plate-mono">{r.year.slice(0, 10)}</span>
            <span className="plate-mono">{recordCity(r, lang)} · {r.code}</span>
            <span className="plate-mono">{c.type[r.type] || r.type}</span>
            <span className="plate-ledger-title">{recordTitle(r, lang)}</span>
            <span className="plate-mono plate-ledger-fix">{r.plotted ? r.coordinates : c.noFixEn}</span>
          </button>
        ))}
      </div>
    </section>
  );
}

/* ── SPREAD · 一屏一图版 ───────────────────────────────────────────── */
function Spread({
  r,
  lang,
  onPrev,
  onNext,
  onBack,
}: {
  r: PlateRecord;
  lang: PlateLang;
  onPrev: () => void;
  onNext: () => void;
  onBack: () => void;
}) {
  const c = COPY[lang];
  return (
    <section className="plate-spread" aria-label={c.spread}>
      <div className="plate-spread-left">
        {/* 巨型图版编号由报头独占，这里只留原始档案 id，避免同屏出现两个巨号 */}
        <div className="plate-spread-id plate-mono">{r.id}</div>
        <MetaList r={r} lang={lang} />
        <h2 className="plate-spread-title">{recordTitle(r, lang)}</h2>
        <div className="plate-spread-tags plate-mono">
          {recordTags(r, lang).slice(0, 6).map((t, i) => (
            <span key={`${t}-${i}`}>{t}</span>
          ))}
        </div>
        <a className="plate-spread-read plate-mono" href={`/archive/${r.id}/`}>
          {c.readFull}
        </a>
      </div>

      <figure className="plate-spread-right">
        {r.thumbnail ? (
          <img
            src={r.thumbnail}
            srcSet={getLocalSrcSet(r.thumbnail)}
            onError={srcSetFallback}
            alt={recordTitle(r, lang)}
            loading="lazy"
          />
        ) : (
          <div className="plate-spread-missing plate-mono">{c.missing}</div>
        )}
        <figcaption className="plate-mono">
          {pad3(r.seq)} · {recordCity(r, lang)} · {r.year.slice(0, 10)} · {r.coordinates}
        </figcaption>
      </figure>

      <nav className="plate-spread-nav plate-mono" aria-label={c.spread}>
        <button type="button" onClick={onPrev}>{c.prev}</button>
        <button type="button" onClick={onBack}>{c.back}</button>
        <button type="button" onClick={onNext}>{c.next}</button>
      </nav>
    </section>
  );
}

/* ── 外壳 ──────────────────────────────────────────────────────────── */
export function PlateApp({ board, orbit }: { board: PlateBoard; orbit: OrbitModel }) {
  const { lang, toggleLang } = useI18n();
  const t = COPY[lang as PlateLang] ?? COPY.zh;
  const [view, setView] = useState<PlateView>("index");
  const [activeId, setActiveId] = useState<string>(board.records[0]?.id ?? "");
  const [order, setOrder] = useState<LedgerOrder>("desc");
  const viewText: Record<PlateView, [string, string]> = {
    index: [t.indexEn, t.index],
    ledger: [t.ledgerEn, t.ledger],
    spread: [t.spreadEn, t.spread],
    orbit: [t.orbitEn, t.orbit],
  };

  useEffect(() => {
    const stored = localStorage.getItem(VIEW_KEY) as PlateView | null;
    if (stored && VIEWS.includes(stored)) setView(stored);
    const m = /^#p=(.+)$/.exec(location.hash);
    if (m) {
      const id = decodeURIComponent(m[1]);
      if (board.records.some((r) => r.id === id)) {
        setActiveId(id);
        setView("spread");
      }
    }
  }, [board.records]);

  const changeView = useCallback((next: PlateView) => {
    setView(next);
    localStorage.setItem(VIEW_KEY, next);
  }, []);

  const openRecord = useCallback((id: string) => {
    setActiveId(id);
    setView("spread");
    localStorage.setItem(VIEW_KEY, "spread");
    history.replaceState(null, "", `#p=${encodeURIComponent(id)}`);
  }, []);

  const backToIndex = useCallback(() => {
    changeView("index");
    history.replaceState(null, "", location.pathname);
  }, [changeView]);

  const orderedRecords = useMemo(() => {
    const list = [...board.records];
    if (order === "asc") return list.reverse();
    if (order === "place") return list.sort((a, b) => a.code.localeCompare(b.code) || b.ts - a.ts);
    return list;
  }, [board.records, order]);

  const active = board.records.find((r) => r.id === activeId) ?? board.records[0];
  const shift = useCallback(
    (delta: number) => {
      const i = orderedRecords.findIndex((r) => r.id === active?.id);
      const next = orderedRecords[Math.min(orderedRecords.length - 1, Math.max(0, i + delta))];
      if (next) openRecord(next.id);
    },
    [orderedRecords, active, openRecord],
  );

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA")) return;
      if (e.key === "1") changeView("index");
      else if (e.key === "2") changeView("ledger");
      else if (e.key === "3") changeView("spread");
      else if (e.key === "4") changeView("orbit");
      else if (e.key === "Escape") backToIndex();
      else if (e.key === "ArrowLeft" && view === "spread") shift(-1);
      else if (e.key === "ArrowRight" && view === "spread") shift(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [changeView, backToIndex, shift, view]);

  const numeral =
    view === "spread" && active
      ? pad3(active.seq)
      : view === "ledger"
        ? pad3(board.total)
        : view === "orbit"
          ? pad3(orbit.fixCount)
          : "000";

  return (
    <div className="plate-root" data-view={view}>
      <div className="plate-shell">
        <header className="plate-top">
          <div className="plate-top-left">
            <span className="plate-monogram plate-mono">D/</span>
            <span className="plate-top-title plate-mono">{t.plateEn}</span>
            <span className="plate-top-sub">{t.subtitle}</span>
          </div>
          <div className="plate-top-right">
            <button type="button" className="plate-lang plate-mono" onClick={toggleLang}>
              {t.langSwitch}
            </button>
            <a className="plate-exit plate-mono" href="/">{t.exit}</a>
          </div>
        </header>

        <div className="plate-body">
          <aside className="plate-rail plate-mono" aria-hidden="true">
            <span className="plate-rail-top">{HU_SW.en}</span>
            <span className="plate-rail-mid">{t.indexEn}</span>
            <span className="plate-rail-bottom">{HU_NE.en}</span>
          </aside>

          <main className="plate-main">
            <div className="plate-masthead">
              <div className="plate-numeral plate-mono">{numeral}</div>
              <div className="plate-mast-meta">
                <div className="plate-mast-title">{t.plate}</div>
                <p className="plate-mast-summary plate-mono">{t.summary}</p>
              </div>
              <nav className="plate-views plate-mono" aria-label="views">
                {VIEWS.map((v, i) => (
                  <button
                    type="button"
                    key={v}
                    onClick={() => changeView(v)}
                    data-on={view === v}
                  >
                    <span className="plate-view-key">{i + 1}</span>
                    <span>{viewText[v][0]}</span>
                    <span className="plate-view-zh">{viewText[v][1]}</span>
                  </button>
                ))}
              </nav>
            </div>

            {view === "index" && <IndexBoard board={board} lang={lang as PlateLang} onOpen={openRecord} />}
            {view === "ledger" && (
              <Ledger
                board={board}
                lang={lang as PlateLang}
                order={order}
                onOrder={setOrder}
                onOpen={openRecord}
              />
            )}
            {view === "spread" && active && (
              <Spread
                r={active}
                lang={lang as PlateLang}
                onPrev={() => shift(-1)}
                onNext={() => shift(1)}
                onBack={backToIndex}
              />
            )}
            {view === "orbit" && (
              <OrbitGlobe board={board} orbit={orbit} lang={lang as PlateLang} />
            )}
          </main>
        </div>

        <footer className="plate-foot plate-mono">
          <span>DIAGONAL · {t.plateEn}</span>
          <span className="plate-foot-hint">{t.hint}</span>
          <span>{pad3(board.total)} {t.records}</span>
        </footer>
      </div>
    </div>
  );
}
