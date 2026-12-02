# PLATE 0 / MASTER — 数值规格

> 状态：**规格，未落地 CSS**。本阶段不写站点代码，因此不存在「文档与实现漂移」；落地时把本文件的值逐条搬进 `src/app/plate/plate.css`，并让该文件成为唯一生效的 token 文件。
> 数值基底：`archival-index`（`styles/signatures.json` 确定性签名，由 `emit_tokens.py --anchor archival-index --lang zh` 生成）。
> 色板 / 字体栈 / 动效曲线：**宿主令牌覆盖**，依据 website-style-router 的 `host-align.md` 铁律 3（宿主已有 `--accent: #B33A2A` 时不许用锚点生成的棕色代替）。
> 布局原型：`utility-board` 的斜轴坐标板变体 —— **有意偏离**锚点绑定的 `catalog-grid`。理由：本次任务要求「排版架构完全改变」；F5 只校验数值与中轴，不校验布局。数值与中轴仍与签名逐项一致。

```css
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

  /* ── 字体：复用 layout.tsx 已加载的四个 family，不新增下载 ── */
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
| `--rail` | 72px | 左缘地理刻度尺 / 上缘时间刻度尺的宽 |
| `--plate-numeral` | `clamp(64px, 9vw, 140px)` | 图版编号；显示尺寸，不进 `--fs-*` 字阶 |
| `--plate-axis` | `-45deg` | SW→NE 结构轴，与宿主 `.hero-axis` 的 `rotate(-45deg)` 同源，但由装饰线升级为坐标系 |
| `--plate-text-col` | 34em | 图版长文的实际正文栏；容器宽仍由 `--measure` 统一 |
| `--plate-grid` | 12 | 基线列数；斜轴由第 1 列左下到第 12 列右上 |

长文行距不另立 token：直接复用宿主 `globals.css` 的 `--doc-flow: 1.75em`（中文归档正文既有节奏）。`--lh-base: 1.55` 只服务于坐标板与台账的短文本。

## never（可检查）

- 不新增色相；`--accent` 面积 < 0.5%，只用于当前坐标点与状态点。
- 不用卡片、圆角、阴影、渐变、纹理堆叠、玻璃拟态、3D。
- 不用 `object-fit: cover` 裁切任何作品图；图像一律保持原始比例。
- 不给中文正文加正字距，不用 `text-align: justify`，不用中文斜体。
- 不写全局选择器；所有新 CSS 以 `.plate-root` 为作用域前缀。
- 不改 `globals.css` / `themePrefs.ts` / `ThemeSwitch.tsx` / 任何现有组件。
- 不新增字体下载；不新增第三个 `data-theme` 值。
- 动效只动 `transform` / `opacity`；`prefers-reduced-motion` 下全部退化为无位移。

## 审计

```
python scripts/audit_tokens.py docs/atelier/MASTER.md --anchor archival-index
```
