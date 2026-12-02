# PLATE 0 / IMAGE BRIEF — 待生成图片清单

状态：**未生成**。本阶段只登记，之后统一生成；生成完把实际路径回填到每条的「产出路径」。配套方案见 `AESTHETIC-RESET.md`，数值见 `MASTER.md`。

## 总原则

- 只生成 **CSS / SVG 做不出来的物质性图像**。网格线、刻度、斜轴、发丝线、编号、坐标点一律用 CSS/SVG，**不生图**。
- 不生成氛围图、不生成作品图（优先复用现有 archive/atlas 图版）、不生成第二个 logo。
- 色值只能是 `#FAFAF8`（纸白）/ `#1A1A1A`（墨）/ `#B33A2A`（暗朱）及其明度变体，不引入新色相。
- 禁止：光晕、渐变、粒子、植物、水彩、玻璃拟态、3D 渲染、戏剧性布光、假手写文字。
- 每张图都当作**档案材料**拍/画，不当网页装饰画。

| 编号 | 名称 | 用途 | 尺寸 | 优先级 |
|---|---|---|---|---|
| P1 | 图版纸基 | SPREAD 详情页底纸 | 2560×1600 + 1080×1920 | 必做 |
| P2 | 缺图占位 MISSING PLATE | 无封面条目的图版占位 | 1600×2000 | 必做 |
| P3 | 材料证据特写 ×3 | 图版内的实物证据图 | 各 1800×1200 | 条件必做 |
| P4 | 概念版式图 | 评审用构图参考，不上线 | 2560×1600 | 可选 |
| P5 | 手写批注碎片 | —— | —— | **建议不做** |

---

## P1 · 图版纸基（必做）

- **用途**：给纯 CSS 网格一个物质锚点；`SPREAD` 详情页的 `background-image`，叠在 `--bg` 之上。不承载任何信息。
- **放置**：`.plate-root` 背景，`background-size: cover`；明度起伏必须 ≤3%，保证文字对比度仍 ≥7:1。
- **尺寸**：2560×1600（桌面）；1080×1920（移动，同一纸面的另一裁切，不是另一张图）。
- **Prompt（可直接投喂）**：
  ```
  A flatbed scan of a single sheet of uncoated off-white archival paper, no objects, no text.
  Extremely subtle paper fibers, one faint horizontal fold crease near the lower third, four tiny
  punch holes along the left edge. Perfectly even illumination, orthographic top-down view,
  monochrome warm-neutral paper #FAFAF8, maximum 3% tonal variation, high-resolution documentary
  reproduction, no vignette, no cast shadow, no gradient, no texture overlay.
  ```
- **Negative**：`gradients, glow, bokeh, 3D render, plants, handwriting, ink, stains, watermark, vignette, dramatic lighting, decorative patterns, text, logo`
- **验收**：生成后用 PIL 拉直方图，超过 3% 明度差就压平；压不平宁可不用这一层。
- **产出路径**：`[待填]`

---

## P2 · 缺图占位 MISSING PLATE（必做）

- **用途**：无封面的归档条目在 `SPREAD` 里的占位。不是纯色块，是一张空白图版卡纸。现有 `ArchiveNoCoverPlate` 组件可先复用；生成图用于新层的独立版式。
- **放置**：图版右侧图像区，`object-fit: contain`，原始比例 4:5（与移动端偏好的更高纵比一致）。
- **尺寸**：1600×2000。
- **Prompt**：
  ```
  A single blank archival index card mounted on off-white paper, centered, flat orthographic scan.
  Empty numbered slot at top-left drawn as a thin ruled rectangle with no digits inside. Three
  binding holes along the left edge, faint embossed ruler ticks along the bottom edge. Paper
  #FAFAF8, hairline rules #1A1A1A, one tiny #B33A2A registration dot at lower right. Only the
  slight edge shadow caused by physical paper thickness. Documentary reproduction, no decoration.
  ```
- **Negative**：`text, numbers, letters, handwritten notes, illustrations, photographs, gradient, glow, 3D render, ornate frame, dramatic shadow, people`
- **硬约束**：编号、标题、元数据**由前端 DOM 叠加**，绝不烧进图里 —— 否则 266 条记录要 266 张图。
- **产出路径**：`[待填]`

---

## P3 · 材料证据特写 ×3（条件必做）

- **用途**：`SPREAD` 里的图像证据（对应 ground truth / 材料证据），**不是 hero 氛围图**。
- **先查再生成**：优先复用 `salt-plant-3d/images/`、`public/images/atlas/` 里已有的实拍/素材；只有缺对应角度或质感时才生成。
- **尺寸 / 统一规格**：各 1800×1200，黑白高反差、同一漫射光质、右侧同一把 1cm 尺度条、细颗粒、无景深虚化。
- **Prompt 模板**：
  ```
  Documentary macro photograph of <SUBJECT>, straight-on view, uniform diffuse light, black and
  white high contrast, fine film grain, a thin 1cm scale bar on the right edge, sharp front to
  back, neutral background, archival evidence photography, no artistic lighting.
  ```
  - `SUBJECT A`：`fir timber joint of a Zigong salt-well derrick, lashed with split bamboo rope, no iron nails`
  - `SUBJECT B`：`split bamboo lashing wrapped around timber, knot detail`
  - `SUBJECT C`：`coarse salt crystals on a flat glass plate`
- **Negative**：`cinematic lighting, bokeh, color grading, gradients, 3D render, illustration, decorative composition, people, text overlay`
- **真实性红线**：生成图在页面上必须标「示意 / 重建」，不得与真实田野照片混用；图注沿用「是什么、在哪、什么时候」，不写抒情句。
- **产出路径**：`[待填]` ×3

---

## P4 · 概念版式图（评审用，不上线，可选）

- **用途**：给团队看的 `PLATE 0` 首页构图参考，用来判断 IA 是否成立；**不是站点素材**，不进 `public/`。
- **尺寸**：2560×1600。
- **Prompt**：
  ```
  A typographic layout maquette for a contemporary art archive website. A wide off-white sheet,
  a single diagonal axis running from bottom-left to top-right with ruler ticks, sparsely placed
  small black numbered points connected to the axis by hairlines, an extremely large plate numeral
  in the upper-left, tiny monospace metadata along the left and top edges, vast empty space.
  Only black ink #1A1A1A on paper #FAFAF8, one tiny #B33A2A registration dot. No cards, no
  images, no UI chrome. Swiss / Dutch experimental editorial grid, flat orthographic view.
  ```
- **Negative**：`screenshots of real websites, buttons, cards, gradients, 3D, plants, glow, photorealistic scenes, legible fake text, watermarks`
- **限制**：AI 生成的文字必然是假字，只可作构图参考；**禁止**当作最终排版稿或据此抄字号。
- **产出路径**：`[待填]`

---

## P5 · 手写批注碎片（建议不做）

KW 2025 的「干预层」确实来自真实档案：约 1000 件草图、便签、墙面涂写、艺术家与观众的笔迹，且持续由展览参与者增补。本站没有这批一手材料；生成假手写痕迹等于**凭空造档案**，也正好是「加元素冒充质感」。

若以后真要这一层，唯一正确来源是项目自己的田野笔记、工作照、往来便签的扫描件 —— 扫描，不生图。

---

## 统一验收（生成后执行）

1. 用 PIL 读真实 `format`，不能只看扩展名（历史上出现过 JP2 伪装 `.png` → 浏览器静默空框）。
2. 放进页面后抓一张无头 Chrome 截图，确认 `<img>` 真的渲染出来；只验引用 + 200 不算数。
3. 逐张回填「产出路径」；未生成的条目保持 `[待填]` 可见，不要静默删行。
4. 体积：单张 ≤400KB，总量 ≤2MB，统一 WebP。
5. 落位 `public/images/plate/`；**不要**放进 `public/images/archive/`，否则 `optimize-images.js` 会按文章图版生成 `.w480/.w960/.w1600` 变体。
6. P1 / P2 是 CSS 背景，需确认在 390px 下不变形、不产生横向滚动。

---

## Phase 1 状态（2026-12-02）

`PLATE 0` 原型已落地 `/plate`，**本阶段未生成任何图片**：坐标板、上缘地理尺、左缘时间尺、斜轴、发丝引出线、NO FIX 月度密度条全部由 CSS + SVG 绘制；SPREAD 直接复用现有 `src/content/archive/` 封面。清单里的 P1–P4 仍保持 `[待填]`，等统一生成后回填路径；P5 维持「建议不做」。

---

## P6 · 地球夜面底图（可选 · 第 4 视图 ORBIT）

**状态：不建议现在生成。** ORBIT 观测窗目前完全由 Canvas 程序化绘制：真实陆地掩模点阵 + 经纬网 + 大圆弧 + 站点 + 时间刻度，可离线呈现、无外部资源、无伪造卫星数据的嫌疑。生成一张拟真「NASA 夜景」贴上去，反而会把一份**观测图**拉回**屏保**，且球面投影与节点位置难以和程序化绘制的经纬度严格对齐。

若之后确实要更接近「外星实拍」的质感，正确做法是生成一张**等距圆柱投影（equirectangular 2:1）的抽象夜面贴图**，由渲染器按经纬度采样贴到正交球面上，而不是直接生成一张球形图片。

- **Prompt（EN）**：
  ```
  Equirectangular 2:1 map texture of Earth at night, seen as an alien observational instrument
  rather than a NASA photograph. Deep near-black oceans, land masses suggested only by sparse
  warm-amber luminous granules of varying intensity clustered like halftone printing dots,
  no recognizable city names, no borders, no clouds, no atmosphere glow, no labels, no text.
  Flat cartographic projection, straight horizontal parallels, no spherical distortion,
  extremely restrained, archival and diagrammatic, 2048x1024.
  ```
- **Negative**：`NASA Blue Marble, photorealistic clouds, blue atmosphere rim, lens flare, 3D globe, globe shadow, city labels, country borders, gradients, UI, text, watermark, kitsch screensaver`
- **限制**：必须严格 2:1 equirectangular；球面弯曲、大气辉光、晨昏线由代码绘制，**不要画进贴图**，否则会与程序化图层重复。贴图只提供灯点质感，不代表真实人口或亮度。
- **落位**：`public/images/plate/earth-night-equirect.webp`（≤400KB）。不要放进 `public/images/archive/`。
- **产出路径**：`[待填]`

### Phase 1 追加状态（2026-12-02）

`PLATE 0` 已增至四种投影（INDEX / LEDGER / SPREAD / ORBIT）。P1–P5 仍为 `[待填]`，P6 为可选且默认不做。实拍证据见 `orbit-*.webp` 与 `orbit-probe.json`。
