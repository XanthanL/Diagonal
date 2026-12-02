# PLATE 0 / MASTER — 数值规格

> 状态：**规格 + 已落地**（`src/app/plate/plate.css`，Phase 1）。
> 数值基底：`archival-index`（`styles/signatures.json` 确定性签名，由 `emit_tokens.py --anchor archival-index --lang zh` 生成）。
> 色板 / 字体栈 / 动效曲线：**宿主令牌覆盖**，依据 website-style-router 的 `host-align.md` 铁律 3（宿主已有 `--accent: #B33A2A` 时不许用锚点生成的棕色代替）。
> 布局原型：`utility-board` 的斜轴坐标板变体 —— **有意偏离**锚点绑定的 `catalog-grid`。理由：本次任务要求「排版架构完全改变」；F5 只校验数值与中轴，不校验布局。数值与中轴仍与签名逐项一致。

```css
/* 落地时这些 token 定义在 .plate-root 上，不是 :root —— 避免任何规则泄漏到旧页面 */
:root {
  /* ── 色板：全部来自宿主 src/app/globals.css，不引入新色相 ── */
  --bg:          #FAFAF8;
  --bg-soft:     #F2F2F2;
  --fg:          #1A1A1A;
  --muted:       #6B6B66;
  --line:        rgba(26, 26, 26, 0.12);
  --accent:      #B33A2A;
  --accent-ink:  #B33A2A;
  --accent-soft: rgba(179, 58, 42, 0.10);

  /* ── 字体：复用 layout.tsx 已加载的四个 family，不新增下载 ──
     实现里必须写 var(--font-mono) / var(--font-inter) / var(--font-serif-cjk)：
     next/font 注入的是 __JetBrains_Mono_xxx 这类内部 family 名，
     字面的 "JetBrains Mono" 取不到；也不能在 .plate-root 里同名重定义
     --font-mono，那会变成自引用、整条声明作废。 */
  --font-display: "JetBrains Mono", ui-monospace, SFMono-Regular, Consolas, "Noto Sans Mono CJK SC", monospace;
  --font-body:    "Inter", -apple-system, BlinkMacSystemFont, "PingFang SC", "Microsoft YaHei", sans-serif;
  --font-mono:    "JetBrains Mono", ui-monospace, SFMono-Regular, Consolas, "Noto Sans Mono CJK SC", monospace;
  --weight-display: 700;
  --weight-body:    400;

  /* ── 字阶：公比 1.2 / 基准 14px / 6 级封顶 ── */
  --fs-xs:      11.5px;
  --fs-base:    14px;
  --fs-lg:      17px;
  --fs-xl:      20px;
  --fs-2xl:     24px;
  --fs-display: 35px;

  /* ── 行高：字号越大越紧；无单位 ── */
  --lh-xs:      1.6;
  --lh-base:    1.55;
  --lh-lg:      1.33;
  --lh-xl:      1.21;
  --lh-2xl:     1.08;
  --lh-display: 1.02;

  /* ── 字距：大字负、微标签正；中文正文不加字距 ── */
  --trk-display: -0.02em;
  --trk-heading: -0.01em;
  --trk-body:    0em;
  --trk-label:   0.08em;

  /* ── 间距：基数 4px，全部为整数倍 ── */
  --space-1: 4px;
  --space-2: 8px;
  --space-3: 12px;
  --space-4: 16px;
  --space-5: 24px;
  --space-6: 32px;
  --space-7: 48px;
  --space-8: 64px;

  --radius-sm: 0px;
  --radius:    0px;
  --radius-lg: 0px;
  --shadow:    none;

  /* ── 版心与中轴 ── */
  --measure:      1440px;
  --prose-width:  78ch;
  --gutter:       16px;
  --axis:         left-rail;

  /* ── 动效：沿用宿主 --ease-out，UI ≤200ms ── */
  --dur-fast:   120ms;
  --dur-normal: 200ms;
  --ease:       cubic-bezier(0.23, 1, 0.32, 1);
}
```

## PLATE 层专有尺寸（不是字阶级，审计不收集）

| token | 值 | 用途 |
|---|---|---|
| `--rail` | 72px | 左缘刻度尺 |
| `--plate-numeral` | `clamp(64px, 9vw, 140px)` | 图版编号；显示尺寸，不进 `--fs-*` 字阶 |
| `--plate-axis` | `-45deg` | SW→NE 结构轴，与宿主 `.hero-axis` 同源，由装饰线升级为基准线 |
| `--plate-text-col` | 34em | 图版长文的实际正文栏；容器宽仍由 `--measure` 统一 |
| `--plate-grid` | 12 | 基线列数；斜轴由第 1 列左下到第 12 列右上 |

长文行距不另立 token：直接复用宿主 `globals.css` 的 `--doc-flow: 1.75em`。`--lh-base: 1.55` 只服务于坐标板与台账的短文本。

## 坐标板几何（`src/lib/plate.ts` 的 `PLOT`）

SVG 与 HTML 两层共用同一个 1000×640 虚拟画布，坐标全部由真实字段复算。

| 字段 | 值 | 说明 |
|---|---|---|
| `W / H` | 1000 / 640 | viewBox |
| `left / right` | 96 / 960 | 绘图区左右界 |
| `top / bottom` | 56 / 540 | 绘图区上下界；数据点 Y 落在这里 |
| `labelX` | 348 | 标签列起点（HTML 层 34.8%） |
| `densityTop / densityHeight` | 566 / 28 | `NO FIX` 月度密度条 |
| `rowGap` | 25 | 标签避让的最小行距 |

X = `left + huProjection(lon, lat) * (right - left)`，其中投影是经纬度沿腾冲(98.5E,25.0N)→黑河(127.5E,50.2N)线的正交投影并夹到 0..1。
Y = `bottom - ((epoch - minEpoch) / span) * (bottom - top)`。
标签行先 greedy 拉开，再整组线性压缩到 `[top, bottom-40]`，下缘 40 单位留给密度条 —— 旧写法在循环内逐个 clamp 会让尾部若干行叠在同一 y。

## 作用域（唯一例外已记录）

所有规则以 `.plate-root` 为前缀。唯一一条全局选择器是 `html:has(.plate-root) > body { overflow: hidden; height: 100% }`，只用于消掉宿主那条多余滚动条；`plate.css` 只在 `/plate/` 加载，旧页面读不到。`.plate-root` 自身是 `z-index:100` 的 fixed 全屏滚动容器，盖住宿主 `GlobalNav`(80) / `PageTransition`(90) / `DropletLens` / `SiteThemeBackdrop` / `SiteFooter`，因此无需改动 root layout。

## never（可检查）

- 不新增色相；`--accent` 面积 < 0.5%，只用于当前视图开关的上边线。
- 不用卡片、圆角、阴影、渐变、纹理堆叠、玻璃拟态、3D。
- 不用 `object-fit: cover` 裁切任何作品图；图像一律保持原始比例。
- 不给中文正文加正字距，不用 `text-align: justify`，不用中文斜体。
- 不写全局选择器（上述唯一条件化复位除外）。
- 不改 `globals.css` / `themePrefs.ts` / `ThemeSwitch.tsx` / 任何现有组件。
- 不新增字体下载；不新增第三个 `data-theme` 值。
- 动效只动 `transform` / `opacity`；`prefers-reduced-motion` 下全部退化为无位移。

## 审计

```
python scripts/audit_tokens.py docs/atelier/MASTER.md --anchor archival-index
```
