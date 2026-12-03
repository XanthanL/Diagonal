# PLATE 0 · 当代先锋艺术风格层

**美学调查 + 架构重设 + Phase 1 原型** · 2026-12-02 · 状态：**Phase 1 已落地**（`/plate`），旧两套主题零改动

> 上半部分是 Phase 0 的调查与提案；**第 12 节起记录实际落地与对提案的修正**。凡两者不一致，以实现为准。

---

## 0. 结论先行

现有两套风格（档案 / 草木）**共用同一套排版骨架**：巨型衬线字标 → 长段说明 → 右下元数据 → 三段纵向滚动（Documents / Atlas / Lab）→ 移动端吸底 dock。差异全在表层：色板、字体、植物水彩图层。草木风就是「加装饰」这条路走到头的结果，再叠一层不会更先锋。

所以新层改的不是皮，是骨架：**`PLATE 0`（图版零号）** 作为第三套风格叠加上去，前两套一行不动。它把「对角线」从穿过字标的装饰线升级为**内容坐标系**：条目按 地理（腾冲↔黑河）× 时间 落点，首页是一张坐标板而不是滚动目录；同一份数据提供三种投影（坐标板 / 台账 / 图版）。

先定尺度与面积分配，再谈元素：不新增色相、不新增字体、不新增图层。差异来自网格位置、字阶对比和留白比例。

---

## 1. 现状实测（源码 + 首屏截图，不是印象）

实测方式：`out/` 起本地静态服务，无头 Chrome 1440×900 / 390×844 抓首屏并读 computed style。数据与截图见同目录 `current-probe.json`、`current-*.webp`。

| 项 | 实测值 | 出处 |
|---|---|---|
| 主题机制 | `<html data-theme>` = `archive`（SSR 默认）/ `herbarium`；键 `diagonal:theme`，只有显式存过 `herbarium` 才切换 | `layout.tsx:89-95`、`themePrefs.ts:23-39` |
| 色板 | `--background #FAFAF8` · `--foreground #1A1A1A` · `--diagonal-red #B33A2A` · `--surface-dark #0c0c0e`；草木覆盖为 `#F3F1E7 / #1F2419 / #7D1C18` | `globals.css:99-114, 1017-1047` |
| 字体 | Inter 400/700/900 · JetBrains Mono 400/700 · Newsreader 400/500/700 · Noto Serif SC · Cormorant Garamond（草木标题） | `layout.tsx:19-34`、`tailwind.config.js:38-43` |
| 动效 | `--ease-out cubic-bezier(.23,1,.32,1)`；UI ≤300ms，只动 `transform`/`opacity` | `globals.css:106-113` |
| 对角母题 | `.hero-axis` `rotate(-45deg)` + 红控制点；`.diagonal-line` 135deg 渐变线 | `globals.css:122-152` |
| 首页 IA | Hero 809px → `#archive` 782px → `#atlas` 539px → `#lab` 640px；1440×900 下总滚高 3115px | `current-probe.json` |
| 索引行 | `md:grid-cols-[11rem_1fr_auto]` → 实测 `176px / 976px / 0px` | `page.tsx:147` + probe |
| 导航 | sticky 顶栏（栏目 + 语言 + 风格开关 + 季节开关）、移动端抽屉；首页另有吸底 `01/02/03` dock | `GlobalNav.tsx`、`page.tsx:24-89` |
| 内容量 | 归档 266 条（台账 247 篇 + legacy），atlas 2 组，lab 3 项 | 首页 `TOTAL_RECORDS: 266` |
| 首屏观感 | 桌面：字标独占上半屏、长段中文居左、右下 mono 元数据微列，纵向阅读；草木：同位置换 Cormorant + 藤蔓/粉晕/纸纹图层 | 三张截图 |

⚠ **一处文档漂移（只记录，不改）**：项目长期记忆写「首次访问默认草木」，但源码 `layout.tsx` SSR 写死 `data-theme="archive"`。以源码为准。

**关键判断**：两套风格换的是表层，骨架一行没变。任务要求的「排版架构完全改变」必须动 IA 与网格，不是动 CSS 变量。

---

## 2. 约束与排除（先砍空间，再选风格）

| # | 排除 | 被谁排除 |
|---|---|---|
| 1 | 换色 / 换字 / 换插画的第三套「换肤」 | 用户：排版架构完全改变；且现状已证明这条路到头 |
| 2 | `expressive` 族锚点（deconstructivist / kinetic-type / expressive-artistic） | `families.md`：整族与多语言互斥；本站 zh/en 双语，字宽与版式会失控 |
| 3 | 构成主义直接挪用（红楔、号令式大字、宣传式斜排） | 调研：构成主义与政治动员强绑定；本站是艺术档案。只取「斜轴作为结构」 |
| 4 | 2025 商业 UI 趋势（bento / 3D / 动态渐变字 / 滚动触发动画） | 不是当代先锋艺术的语法，且与「不堆元素冒充质感」冲突 |
| 5 | 新色板 / 新字体 / 新图层 | `host-align.md` 铁律 3；用户：加风格而不改已有风格 |
| 6 | 修改现有两套主题的任何规则 | 用户明确 |
| 7 | hero 大图 / 氛围首屏 | 草木风已把图层用满 |

保留：双语、宿主三色、宿主字体栈、宿主动效曲线、现有数据源、顶栏/底栏的**链接与语义**。

**族收敛**：内容支撑力（266 条 + 元数据）/ 转化目标（无，纯展示与研究）/ 密度诉求（既要检索又要慢读）→ `industrial` 族 **`archival-index`** 为数值基底；布局原型改走 `utility-board` 变体；中轴 `left-rail`。

---

## 3. 谱系调查（外部，每条：事实 / 迁移 / 不迁移）

1. **KW Institute for Contemporary Art，2025 新 VI**（Correspondence / Dinamo / Systemantics）——双层结构：systematic layer 提供清晰结构，intuitive layer 承载档案草图与手写痕迹；定制 KW Grotesk 随机替换替代字形。**迁移**「系统层 + 干预层」；**不迁移**上千张涂鸦的堆叠。
2. **Sandberg Instituut，2025 新站**——7 列网格**从建筑本身推导**，菜单对应南立面窗户位置；各系可自选配色保留多声部。**迁移**「网格从场地推导」；**不迁移**各系自选配色。
3. **documenta archiv 改版**（Our Polite Society）——首页是 light table，轮换档案材料直接作为入口。**迁移**「首页即工作台，档案材料是主角」；**不迁移**政务式无障碍信息层。
4. **Aby Warburg《记忆女神图集》1924–1929**——63 块编号图板、约 971 张图、非系统排序、未完成性、图与图之间的横向联系（星丛）；2020 柏林世界文化宫复原展、2024 威尼斯双年展中国馆「集」、2025 杭州纤维艺术三年展「档案 4」延续。**迁移**「图版编号 + 非层级并置 + 关系先于单件」；**不迁移**跨文化比较的策展命题。
5. **荷兰实验排版**（Experimental Jetset / Whitney 2013；Karel Martens；Irma Boom）——黑白灰 + 单一强调色，层级靠字号、字重、网格位置而非装饰，细黑线分区、无圆角无阴影；Boom 把留白当主动材料。**迁移**「零装饰、网格即层级」；**不迁移** Helvetica-only（中文需 CJK 回退）。
6. **Forensic Architecture / investigative aesthetics**（MACBA 2017）——field / laboratory / forum 三空间；architectural image complex 把图像证据组装进空间环境；ground truth 在图像与地面之间建立可校准尺度。**迁移**「坐标、尺度、痕迹互连先于单张图的好看」；**不迁移**具体调查题材。
7. **El Lissitzky / 构成主义**——对角线是「把信息转化为运动」的结构轴，不是装饰。**迁移**「斜轴作为坐标系」；**不迁移**红楔与动员式字体。

**来源**
- KW：<http://www.kw-berlin.de/en/info/scribbles> · <https://logos-world.net/kw-institute-unveils-new-logo-and-brand-identity>
- Sandberg：<https://sandberg.nl/news/introducing-the-new-website-for-sandberg-instituut>
- documenta archiv：<https://documenta.de/en/news/website-relaunch-documenta-archiv>
- Warburg / 图集方法：<https://head.hesge.ch/taag/fr/glossaire/atlas-2/> · <https://news.qq.com/rain/a/20240515A00K6100> · <https://i.ifeng.com/c/8lhYas7K2Wp>
- 荷兰实验排版：<https://designbycurio.com/zh/experimental-jetset-whitney-2013> · <https://baike.baidu.com/item/卡雷尔·马滕斯/69603639>
- Forensic Architecture：<https://img.macba.cat/wp-content/uploads/2024/03/Full_Forensic_ENG_19.04.17-1.pdf>
- 构成主义斜轴：<https://indexstyle.org/zh/styles/constructivism> · <https://vikilinks.com/blog/constructivist-web-design>

---

## 4. 为什么这套契合 Diagonal

1. 「对角线」本来就是地理线（黑河—腾冲），现在只是一条穿过字标的装饰线。让它成为坐标板 X 轴，等于把项目命题直接变成排版结构。
2. 内容本来就是**档案 + 图集 + 田野**：266 条带编号、时间、地点、介质的记录。Warburg 图版、documenta 灯箱台、KW 双层处理的是同一类材料。
3. 工业遗产（天车、井盐）本身就是**测量与结构**题：刻度、编号、1px 发丝线是内容自带的语言。
4. 文案规范（只写「是什么、在哪、什么时候」）天然就是元数据。新架构把元数据从右下角小字提升为版面骨架，标题退为次级。
5. 双语：编号 / 坐标 / 日期 / 介质不随语言变化，只有标题与说明切换，因此极端网格不会因中文长度失控。

---

## 5. 新架构：PLATE 0

### 5.1 IA：从「一条滚动线」到「三种投影」

`/plate` 一个入口，同一份 `archiveData` 三种视图，**切视图不换数据**：

| 视图 | 内容 | 形态 |
|---|---|---|
| `INDEX · 坐标板` | 有真实经纬度与时间戳的条目按 地理 × 时间 落点；无坐标条目按发布月份汇总成密度条 | 点 + 编号 + 一行元数据 + 发丝引出线；无卡片、无缩略图。默认 |
| `LEDGER · 台账` | 全部 266 条纯文字清单 | 等宽数字、发丝线、可按时间/地点排序；完全无图 |
| `SPREAD · 图版` | 一屏一件 | 左元数据栏 / 右原比例图像，图注同轴；`←/→` 换板，`Esc` 回坐标板 |

以前「板块」按内容类型分段，现在「板块」是同一材料的三种认知方式。**这是架构重设，不是换布局。**

### 5.2 坐标几何（以第 12.2 节的落地修正为准）

- X = 地理：经纬度 → 沿「腾冲 98.5E/25.0N → 黑河 127.5E/50.2N」线的正交投影，归一化 0..1。
- Y = 时间：`YYYY.MM.DD HH:mm` → UTC epoch，线性归一化。
- 标签行按时间顺序等距铺开，用 1px 引出线连回真实锚点（制图里的 leader line，不是摆点）。
- 斜轴从左下（腾冲）到右上（黑河），是**结构基准线**，标注 `BASE LINE · HU HUANYONG, 1935`；不假装是数据拟合线。
- 12 列基线网格管文字对齐，两套网格叠在一张纸上，构造线可见、不擦掉。
- 没有坐标的记录**不落点**，压成 `NO FIX` 月度密度条 —— 缺席本身是数据事实，不是要藏起来的空。

### 5.3 版面骨架

```
桌面  ≥1024                                  移动  390
┌────────────────────────────────────┐      ┌──────────────┐
│ 上缘地理尺              PLATE 0 ↗ │      │ PLATE 0   EN │
├──┬─────────────────────────────────┤      ├──────────────┤
│时│  [巨型图版编号]                 │      │ 000 / 坐标   │
│间│   · ─── 编号 · 地点 · 日期      │      │ ─────────── │
│尺│   · ─── 编号 · 地点 · 日期      │      │ 编号  日期   │
│  │   （大片留白）  视图开关 ▸      │      │ 标题         │
└──┴─────────────────────────────────┘      │ 图像原比例   │
                                             └──────────────┘
```

移动端**不强行斜排**：坐标板降级为纵向台账，这是断点策略而非妥协。

### 5.4 排版规则

- 中轴 `left-rail`：所有文字左对齐同一基线；图与图注同轴；正文永不居中。
- **元数据前置**：第一视觉层是 `编号 / 坐标 / 日期 / 介质`（mono 微标签 + `tabular-nums`），标题是第二层。
- 极端尺度对比：`clamp(64px, 9vw, 140px)` 巨型图版编号 vs 11.5px 微标签；中间层抽掉。
- 双语：编号/坐标/日期不翻译；切语言时坐标不动。
- 去卡片：无圆角、无阴影、无 `object-fit: cover`，1px 发丝线分区；图像保持原始比例。
- 图像策略：复用现有 archive 图版；能用 CSS/SVG 画的网格线一律不生图。

### 5.5 动效与导航形态

动效只动 `transform` / `opacity`，≤200ms；视图切换是一次斜轴位移；`prefers-reduced-motion` 下无位移。导航链接语义同构（logo 回首页、语言切换、退出入口），形态重设：sticky 顶栏 → 上缘刻度尺 + 左缘刻度尺，右下三视图开关；不要吸底 dock。

---

## 6. 数值规格

见 `MASTER.md`。关键值：`r=1.2` / `base=14px` / `--lh-base 1.55` / `78ch` / `4px` 栅格 / `radius 0` / `--axis left-rail` / `--measure 1440px` / 动效 120–200ms。色板与字体被宿主令牌覆盖，不引入新色相。

审计实测：`audit_tokens.py docs/atelier/MASTER.md --anchor archival-index` → **F 0 / I 0 / PASS**。

---

## 7. 叠加机制（旧风格零改动）

**新增（实际文件）**
```
src/app/plate/layout.tsx      metadata（pageMetadata + noindex，避免 root canonical 传染）
src/app/plate/page.tsx        server：只读 archiveData，复算坐标与月度密度
src/app/plate/plate.css       唯一生效 token + 全部规则，作用域 .plate-root
src/components/plate/PlateApp.tsx   client：三视图 / 键盘 / 双语 / 独立视图键
src/lib/plate.ts              纯模型：类型、投影函数、中英文案（不 import data.ts）
docs/atelier/*                调查、规格、生图清单、实测截图与探针数据
```

**绝不改动**：`globals.css`、`seasons.css`、`herbarium-assets.css`、`archive-plates.css`、`themePrefs.ts`、`ThemeSwitch.tsx`、`GlobalNav.tsx`、`SiteFooter.tsx`、`translations.ts`、`src/lib/data.ts`、`tailwind.config.js`。

**唯一例外**：`src/app/page.tsx` 末尾新增一枚 `fixed` 的 10px `PLATE 0 ↗` 文字入口。它不进文档流、不改首页高度、不触碰任何既有元素；这是测试期站内唯一可见入口，也是推荐项 1 的落地。因此第 11 节验收里的「page.tsx diff 为空」修订为「page.tsx 仅新增这一枚链接」。

**开关**：URL 直达 `/plate`，不上 sitemap、不进导航菜单；新层用独立键 `diagonal:plate-view` 记视图，不碰 `diagonal:theme`，不新增第三个 `data-theme` 值。SPREAD 的当前板写进 URL hash `#p=<id>`，不建独立路由。

**撤销**：删 `src/app/plate/`、`src/components/plate/`、`src/lib/plate.ts` 与首页那枚 `<a>`，四处即可。

---

## 8. 生图清单

见 `IMAGE-BRIEF.md`：必做 2 / 条件 2 / 建议不做 1。**Phase 1 一张图都没生成** —— 坐标板全部由 CSS + SVG 完成，SPREAD 复用现有 archive 封面。

---

## 9. 证伪条件（Phase 1 逐条核对）

1. 若 PLATE 层看起来只是「卡片变扁、颜色变灰」→ IA 没换。**结果：未触发**，三视图切换的是同一数据的认知方式。
2. 若条目落点无法从 `location` / `year` 真实字段复算 → 坐标系是装饰。**结果：未触发**，X 由经纬度投影、Y 由 epoch 线性归一化，均为纯函数。
3. 若中文标题因极端字阶出现孤字，或切 en 后网格错行。**结果：未触发**，375px 无横向溢出、切 en 后 19 个点位与短码逐一不变。
4. 若上线后旧两套主题出现任何视觉 diff → CSS 作用域泄漏。**结果：未触发**（详见 12.4）。

---

## 10. 五项决策（用户授权自主决定，按推荐执行）

| # | 决策 | 理由 |
|---|---|---|
| 1 | 入口 = URL 直达 + 首页极小文字链接 | 既可从站内发现，又保持 10px / 不入流 / 一键可删 |
| 2 | 地理轴按**真实经纬度投影**，不是 `location.code` 粗分 | Phase 0 之后实测发现 `coordinates` 字段有真值，直接复算更诚实（见 12.1） |
| 3 | 首期 **三视图全做**，含移动端降级 | 「同一份数据三种投影」是架构命题本身，只做两个就没法证伪；LEDGER 与移动端清单共享同一渲染逻辑，边际成本极低 |
| 4 | 长文留在 `/archive/[id]`，SPREAD 只做图版详情 + 「阅读全文」链接 | 不覆盖旧路由，测试层可完全撤销 |
| 5 | 保留暗朱为唯一强调，面积 < 0.5% | 只用于当前视图开关的上边线与首页入口的 hover，其余全为纸白/墨 |

---

## 11. 分阶段

- **Phase 0（已完成）**：调查 + 规格 + 生图清单，未改代码。
- **Phase 1（本次，已完成）**：`/plate` 的 INDEX + LEDGER + SPREAD 三视图、双语、移动端降级、首页极小入口。
- **Phase 2（未做）**：长文纳入图版、`/plate/[id]` 独立路由、atlas 数据接入、生图清单回填。
- **Phase 3（未做）**：若要把新架构提升为全站默认 —— 那属于「改动已有风格」，另开一轮。

---

## 12. Phase 1 落地记录

### 12.1 实测数据推翻了提案的一个假设

Phase 0 写「按 `location.code` 粗分」。落地前把两份台账全量统计后，真实分布是：

| `location.code` | `coordinates` | 条数 |
|---|---|---|
| ON（线上） | `—` | **247** |
| ZG（自贡） | `29.3N, 104.7E` | 17 |
| SH（上海） | `31.2N, 121.5E` | 1 |
| CD（成都） | `30.6N, 104.1E` | 1 |

`region` 265 条 Southwest / 1 条 Transition，时间跨度 2024–2026，266 条全部有 thumbnail。

也就是说：**93% 的记录根本没有地理坐标**。按原提案把它们塞进地理轴，等于伪造坐标，正好命中第 9 节证伪条件 2。因此把「缺席」变成版面主题：19 条有定点的按真实投影落点，247 条压成板下缘的 `NO FIX / 未落点` 月度密度条（26 个非空月份）。这比硬凑散点更贴近 KW / Forensic Architecture 的 ground truth 立场，也让留白有了内容理由。

### 12.2 对提案几何的三处自洽修正

1. **两轴标签对调**：既然 X = 地理、Y = 时间，上缘就必须是**地理尺**、左缘是**时间尺**。Phase 0 的 ASCII 草图把两者标反了，照抄会造出一条假刻度。
2. **斜轴降级为基准线**：它是腾冲→黑河的结构参考线，不是数据拟合线，也不承载「轴上等距时间刻度」。文字标签贴在斜轴起点，避开标签列。
3. **标签行等距 + 引出线**：17 个自贡点的投影几乎重合、时间集中在 2026.06–07，直接落标签会叠成一团。数据点保持真实坐标，文字按时间顺序避让铺开，1px 引出线连回锚点。

### 12.3 零侵入是怎么做到的

root layout 把 `GlobalNav`（z 80）、`PageTransition` 幕布（z 90）、`DropletLens`、`SiteThemeBackdrop`、`SiteFooter` 挂在**所有**页面上，嵌套 layout 摘不掉，而本任务不许改任何现有文件。解法是让 `.plate-root` 自己成为 `position:fixed; inset:0; z-index:100; overflow-y:auto` 的全屏滚动容器，直接盖住宿主全部固定层；`plate.css` 只在 `/plate` 被加载，因此旧页面永远读不到其中任何规则。唯一一条全局选择器是 `html:has(.plate-root) > body { overflow:hidden }`，用于消掉底下那条多余滚动条，条件化且仅本页存在。

### 12.4 线上终版验收（`plate-probe.json` 为原始输出）

验收对象是 CI 干净 checkout 构建后部署的 `https://www.diagonal-art.com/plate`，不是本地残缺的 `out/`。无头 Chrome 1440×900 / 390×844 / 375×812，首页用隔离浏览器上下文抓干净首访。

| 项 | 实测 |
|---|---|
| INDEX | 19 个点 / 19 行标签 / 19 条引出线 / 24 根网格线 / 26 根密度条 / `247` 未落点 |
| 线条层级 | 构造网格 `fg 7%`、刻度线 `fg 42%`、斜向基准轴 `fg 55%` —— computed style 逐条核对 |
| LEDGER | 266 行，编号 266→001 严格递减，默认按发布时间倒序，无跳序 |
| SPREAD | 封面图 `972×587` 真实加载、保持原比例、图注同轴、hash 定位可用、巨型编号只出现一次 |
| 双语 | 切 en 后 19 个点位与短码逐一不变，只有标题/说明/尺标切换 |
| 移动 | 390px 与 375px 横向溢出均为 0；坐标板 `display:none`，降级为 266 行纵向台账；SPREAD 单列 358px |
| 作用域 | `.plate-root` 满屏 1440×900、z=100；宿主 `--font-mono` 正确取到 `__JetBrains_Mono_*`；纸白 `rgb(250,250,248)` / 墨 `rgb(26,26,26)` |
| 旧首页 | 与 Phase 0 原始 PNG 基准逐像素比对：显著差异 **118 像素**，bbox 精确落在 `(13,876)–(75,883)`，即左下角那枚 10px 入口链接；无版面位移 |

### 12.5 线上发现并修掉的两个问题

1. **入口 404**。静态导出只产出 `out/plate.html`，GitHub Pages 上 `/plate` 与 `/plate.html` 为 200、`/plate/` 为 404；而首页入口、canonical、文档全写了带斜杠的 `/plate/`。全站 App Router 页面实测都是无斜杠（`/archive` 200 / `/archive/` 404），因此统一改为 `/plate`，`pageMetadata({path:"/plate"})` 生成的 canonical 同步对齐。
2. **斜轴等于没画**。`plate.css` 写了 `.plate-axis { stroke: fg 55% }`，但同组的 `.plate-grid line`（特异性 0,2,1）会把带 class 的 `.plate-rule` / `.plate-axis` 一并命中，压过两条 0,2,0 的规则；线上 computed stroke 实测只有 `0.07`。把网格规则收窄为 `.plate-grid line:not([class])` 后，构造网格 7% / 刻度 42% / 基准轴 55% 三层才真正分开，对角线母题从「只有网格」变成有结构轴。

两处分别由 `dd62123`、`dc10ae1` 单独提交，CI 干净构建均 build + deploy success。教训：CSS 写了不等于生效，特异性必须用线上 computed style 复核。

### 12.6 本地构建环境限制（诚实记录）

最终几轮本地连续构建失败，原因与代码无关：safe-delete 垫片把 Next 的 `fs.rm(out)` 转成回收站操作并超时；关掉垫片则 `out/404.html` 触发 EPERM；清理 `.next` 后 `next/font/google` 缓存丢失，本机代理未启动、`fonts.gstatic.com` 直连超时。因此完整导出与终版验收全部交给 CI 的干净 checkout（也是正式构建环境）。本地已验证：TypeScript / `next lint` 零警告、293 页静态导出、三视图 / 双语 / 移动端 / 旧主题无回归。

另记：CI 在两次**纯文档提交**（`ab06aec`、`b800df1`）上出现过 `Build Next.js` exit 1（6–7 分钟中止、check-run annotation 只有 exit code、job 日志需仓库 admin 权限才能读）；同一份代码在前后相邻提交均 build + deploy success，重跑即通过，判为 runner 侧瞬时问题。图片变体脚本只扫 `public/images/{archive,artists}`，与 `docs/atelier/` 的新截图无关，已本地复跑排除。

### 12.7 截图附件

`plate-index-desktop.webp`、`plate-ledger-desktop.webp`、`plate-spread-desktop.webp`、`plate-index-en.webp`、`plate-index-mobile.webp`、`plate-spread-mobile.webp`、`plate-home-after.webp`，以及 Phase 0 现状基准 `current-archive-desktop.webp` / `current-herbarium-desktop.webp` / `current-archive-mobile.webp`。**PLATE 系列是线上终版实拍**，已包含标签避让、BASE LINE 标签移位、入口 URL、斜轴特异性四处修正；`plate-probe.json` 为同轮 DOM 实测原始输出。

### 12.8 下一步

1. 若要把 PLATE 提升为正式栏目：去掉 `noindex`、进 sitemap、把入口从 10px 提为正常链接。
2. 若要生图：按 `IMAGE-BRIEF.md` 统一生成，回填路径。
3. 若要接 atlas：需先给 atlas 补经纬度与精确时间戳，否则不进坐标板（不伪造）。

### 12.9 首页入口调整与页间转场换语言（同日追加）

首页 Lab 的 `salt-plant-3d` 卡片撤下；子站本体、`subsites.json`、sitemap 全部保留，仍可从 URL 直达，`labIntro` 与中英翻译键同步去掉天车表述。

点击站内链接后的加载幕从「斜切暖纸 + 假进度条 + 加载中」重做为 **IMPRESSION / 压印**：一块与 `/plate` INDEX 同源的坐标图板沿 SW→NE 轴压入 / 退出 —— 12 列基线网格、一条 -45deg 结构基准线、暗朱扫描刻痕、巨型编号 `000` 与**真实目标路径**前置。只动 `transform` / `opacity`，沿用原相位机（460 / 140 / 600ms）与 bfcache、2.6s 兜底，未改路由逻辑。

**首屏揭幕刻意不动**：它由 `<head>` 同步脚本 + CSS 动画独占，关联 hold 与白屏修复。语义上首屏是「揭幕」、页间是「压印」，动作不同但共用暖纸 / 墨 / 暗朱与字体栈。reduced-motion 下 JS 直接跳转、不进 cover，CSS 另有一层兜底。

实测（dev server，1440×900 与 390×844）：60ms 板在左下视口外、240ms 斜基准线先行扫入、480ms 盖满且元数据淡入、路由提交后 reveal 揭开、1700ms 回 idle 无残留；移动端零横向溢出、`000` 85.8px、元数据纵向两行；reduced-motion 直接落地 `/atlas`，overlay 保持 idle；首页无残留幕布。本地静态导出受字体网络阻断，最终以 CI 干净 checkout 与线上复核为准。

### 12.10 第 4 种投影：ORBIT / 夜航观测窗（同日追加）

**为什么是这个形态。** 用户要一张「从外星俯瞰的地球夜面灯光图」，要有飞机在文章地点间起飞，对角线也用这种形式表达。直接做一张拟真 NASA 夜景会滑向屏保美学，而且和「档案不伪造」冲突：266 条记录里只有 **19 条带真实经纬度**，落在 **3 个定点**（自贡 17 / 成都 1 / 上海 1），其余 247 条是「线上 · —」。把它们摆到球面上就是造坐标。

于是 ORBIT 把 INDEX 的 X/Y 拆成两处：

- **球面 = 地理**。只有 3 个真实站点发光（半径按记录数），加上腾冲、黑河两个真实锚点。
- **时间轨 = 时间**。球体下缘一条线性刻度，266 条记录按真实 `epoch` 定位；定点刻度亮、NO FIX 淡，红色游标停在当前航次的真实发布时间。247 条无坐标记录**只在时间轨上出现，不投影到球面**。
- **对角线 = 测地线**。胡焕庸线不再是 INDEX 里抽象的 -45° 线，而是地球表面腾冲→黑河的真实大圆弧：淡色**整条大圆**贯穿可见半球作构造轴（`x −0.66…0.66 / y −0.75…0.75`，斜率 ≈ −49°），实测线段以亮线叠加，两端有十字。INDEX 与 ORBIT 因此是同一母题的正交两种画法。
- **航次 = 真实时间顺序**。19 条定点记录按发布时间正序，相邻换站点才算起飞 —— 实测只有 **3 次起飞**（ZG→CD→SH→ZG），其余 16 次是同站停留。不补飞、不编起点。航次匀速播放是阅读节奏；时间游标按真实 epoch，不用匀速冒充时间。

**画面与实现。** 暗场不是新主题，是嵌在档案纸面里的一块「观测窗 / 图版」：色板、字体、边框仍取宿主令牌，窗内夜面配色属于图像内容、不进 UI token；暗朱只在飞机与时间游标上（面积 <0.5%）。灯光场来自 **Natural Earth 1:110m Land**（公共领域，127 个多边形 / 5143 点）栅格化的 2°×2° 位图，压成 2700 字符 base64 常量；每点做确定性抖动 ±0.85° 与 `cos(lat)` 高纬抽稀，破除正交投影下的机械同心弧。明暗是哈希颗粒，**不是卫星影像、不模拟人口**；南极不画灯点。页面明确标注这两条。

球体用正交投影 + 晨昏线渐变 + 大气辉光 + 15° 经纬网。静态层（球体、灯光、构造轴、实测线段、站点、时间刻度）离屏 Canvas 一次画完；动态层每个 rAF 只合成位图 + 飞机、航迹拖尾、站点脉冲、时间游标。提供播放/暂停、上一/下一航次、×1/×2、键盘 ← → / 空格；`prefers-reduced-motion` 默认暂停。DPR 上限 2，ResizeObserver 重建静态层。

**验收（真实生产静态导出 `out/`，本地静态服务 3099，非 dev）**：`orbit-probe.json` 为原始输出。

| 项 | 实测 |
|---|---|
| 视图 | 4 个开关 INDEX/LEDGER/SPREAD/ORBIT，键盘 4，报头巨型编号 `019`（= 定点记录数） |
| 画布 | 桌面 783×489，暖色像素 6329，深色像素约 30 万；无 page error |
| 航次 | 第 8 航次 = `起飞` · 成都 → 上海 · 2026.06.03 19:38，红色拖尾可见 |
| 双语 | 切 EN 后图注、状态、视图名切换，球面点位不变 |
| 旧视图 | INDEX 19 点 / 19 引出线 / 247 NO FIX，LEDGER 266 行首号 266 —— 零回归 |
| 移动 | 390 / 375px 横向溢出均为 0，观测窗降为 1:1，端点文字省略、站点字号收至 8px |
| reduced-motion | 默认暂停（按钮显示「播放」），画布仍完整绘制 |

⚠ 站点的「水滴放大镜」会把整份 DOM 克隆进 `.mag-doc`，切语言后 `querySelectorAll(".plate-root")` 会数到 2。那是既有镜头的副本（克隆里 canvas 数为 0），不是重复挂载；验收脚本必须限定 `body > main > .plate-root`。

**本地构建**：`next lint` 0 警告、`tsc --noEmit` 0；生产构建 `✓ Compiled successfully`、`✓ Generating static pages (293/293)`、`out/plate.html` 正常产出，仅 `/404` 导出时在本机 Windows 撞 `EPERM`（关掉删除垫片也一样，且 `out/404.html` 内容已正确写出）——属导出 worker 的文件占用竞态，CI 干净 checkout 不受影响。

**本阶段仍未生成任何图片**。若之后想要更接近「实拍夜景」的质感，见 `IMAGE-BRIEF.md` 的 P6（可选底图）；当前程序化点阵已能完整离线呈现，不依赖外部资源。

新增文件：`src/lib/plate-land.ts`（陆地掩模常量）、`src/lib/plate-orbit.ts`（球面几何与航次模型）、`src/components/plate/OrbitGlobe.tsx`（Canvas 渲染器）。改动：`src/lib/plate.ts`、`src/app/plate/page.tsx`、`src/components/plate/PlateApp.tsx`、`src/app/plate/plate.css`、`src/app/plate/layout.tsx`。

### 12.11 ORBIT 改为中国局部视角 + 可调镜头（同日追加）

用户反馈「地球整体太大」，要默认只看中国，且倍率可调、要有自动合适取景。这里的「太大」不是把球缩小，而是**不再看到整颗球**：镜头推近后球缘移出画布，画面变成一块地表局部；`1×` 仍保留完整地球作为可回退的全局视图。

**几何。** `plate-orbit.ts` 新增 `ZOOM`（`min 1 / max 6 / step 0.1`）与取景框 `focus`（74–142°E / 15–56°N，含腾冲、黑河与全部 19 个定点）。`fitZoom(w, h, baseR)` 沿取景框四边离散采样、投到单位球面量出跨度，再按画布可用面积反推倍率，并 clamp 回 `[1, 6]` —— 桌面得到 `×2.3`、390/375px 得到 `×1.9`，**不是手填常数**。球心固定在投影中心（东亚），所以推近后中国恒在画面中央；`R = baseR × zoom`，球面所有点、经纬网、大圆弧、站点、飞机随之放大，球缘与大气辉光自然出画。

**交互。** 观测窗下缘一行仪器式控件：标签 / `−` / range 滑块 / `+` / `×N.N` / `自动取景`（AUTO）。此外支持滚轮（`passive:false` 原生监听，rAF 合并高频事件）、键盘 `+` `=` `−` `_`、`0` 回自动。手动调过就锁定用户倍率，窗口尺寸变化不再覆盖；点 AUTO 或按 `0` 重新按尺寸取景。渲染循环只挂载一次，倍率经 ref 改写并重画静态层，不重建 rAF / ResizeObserver，离屏画布复用同一张。

**推近后的两处代价与处理。**

- 2° 抽样格在 6× 下会撑成 37px 的方块，按线性倍率补子点会散成星空。改为按**面积**（`zoom² × 0.95`，上限 24）派生子点，抖动 / 明暗 / 抽稀用 `(格, salt)` 哈希，`salt = 0` 与旧版完全一致；点尺寸随倍率温和放大。实测暖色像素：桌面 `12412 → 18793`、6× `6122 → 35104`、390px `10819 → 12732`，密度不随放大塌掉。
- 构造线 2° 一段在高倍率下有折角：`traceArc` 按倍率插值细分（跨 ±180° 的段不插值，避免接出绕地球半圈的假线），并对出画的点断笔；站点先按屏幕范围过滤，靠右缘的标签翻到左侧，端点文字仍按 `baseR` 判定 compact —— 否则一推近手机会被误判成桌面。

**验收（真实生产静态导出 `out/`，本地静态服务 3111）**：`orbit-zoom-probe.json` 为 36 项断言原始输出，全 PASS、零 page error。

| 项 | 实测 |
|---|---|
| 默认 | 自动取景开启、桌面 `×2.3`；画布左上角亮度 24.67（球面本体），`1×` 降到 9.95（画外暗背景）—— 球缘确实出画 |
| 控件 | 滑块锁 `1×` / `6×`、`+` `−`、滚轮、键盘 `0` `=` `−`、AUTO 复位全部生效；AUTO 关闭后不自动回跳 |
| 双语 | `缩放 / 自动取景` ↔ `ZOOM / AUTO FIT`，提示文案同步 |
| 移动 | 390 / 375px 自动 `×1.9`、滑块与按钮可用、操作说明收起、横向溢出 0 |
| 回归 | `1×` 仍是原来的完整地球视图；暖色点阵与站点标签在高倍率下不糊、不丢 |

证据图：`orbit-zoom-local.webp`（默认局部）、`orbit-zoom-global.webp`（`1×` 完整地球对比）、`orbit-zoom-mobile.webp`（390px）。观测窗报头文案同步改为「中国及邻区夜面 / CHINA, NIGHT SIDE」，避免文案仍宣称在看整个地球。**本阶段依然没有生成任何 AI 图片。**

### 12.12 ORBIT 重做伪 3D、去掉密集点阵、改用省界分割线（同日追加）

用户反馈三点：「伪 3d 的效果好像没做出来」「不要密密麻麻有那么多个点，重要的位置有点就行」「省之间有分割线即可」。这一版把 ORBIT 从「点阵灯光图」改成「**带球面光照的行政界线图**」。

**为什么上一版看不出立体。** 静态层只靠一个 `radialGradient` 球体 + 晨昏线线性渐变；推近到 `×2.3` 后球半径远大于画布，屏幕内的径向梯度几乎恒定，等于一层平涂。且底色只有 9–22 灰阶，Lambert 算出来的明暗差不到 10 个灰阶，肉眼读不出体积。

**伪 3D 改为逐像素计算。** `drawSphereShading()` 以半分辨率遍历画布，每个像素做两件事：① 按视觉法线球算 `(nx, ny, nz)`，得 Lambert 漫反射、镜面高光、临边压暗与大气蓝；② 用新增的 `unproject()`（`orthoUnit` 的逆，往返误差 < 3e-14°）把同一像素反投影回经纬度，查 Natural Earth 陆地掩模得平滑海陆值、查确定性 `reliefAt()` 高度场做有限差分法线扰动。两者叠加才是「贴着球面的地表」，不是平面贴图。底色提到 18–46 灰阶、起伏直接参与亮度调制，明暗差才进入可见范围。底图只在挂载 / 尺寸 / 倍率变化时算一次，之后作为位图合成。

**踩过的坑：硬边圆斑。** 第一版把法线球半径取成 `baseR × 1.18`（远小于画布），四角 `nz` 被截断成 0，画面中央出现一个边界明显的暗圆，而省界线又画到圆外 —— 看着像平面地图上贴了个圆，比改之前更不像球面。修正为 `rv = min(R × 1.05, hypot(w,h) × 0.58)`：局部视角下法线球覆盖整屏，明暗连续过渡；`1×` 时贴回真实球半径，与球缘、大气辉光自然接上。同时把经纬网从 `0.05` 提回 `0.10` —— 正交投影下的弧线是「这是球面」最直接的线索，淡到看不见会让省界被读成平面地图。

**省界数据（合规优先）。** 新增 `scripts/build-plate-provinces.js` 与生成物 `src/lib/plate-provinces.ts`。源为阿里云 DataV 中国省级行政区划 GeoJSON（境内公开数据，35 个要素：34 个省级行政区含台湾省、香港/澳门特别行政区，以及南海诸岛 `100000_JD`；源 SHA-256 `99adfeded…5e79`）。处理：量化 0.01° → 以无向边统计**省际共享边**（出现 ≥2 次，主结构线）与**外轮廓**（海岸线 / 国界，压到极淡）→ 各自重组折线链、DP 简化 0.04° → delta-zigzag-varint → base64。省界 63 链 / 2283 点，外轮廓 257 链 / 2123 点，整个模块 33 KB，浏览器端零请求解码。台湾省与南海诸岛要素实测保留（轮廓 108 / 342 个低纬顶点）。

> ⚠ 这是**示意性简化线，不是标准地图**，不用于定位、量测或界线认定；国界与行政界线以自然资源部发布的标准地图为准。页面报头与源码注释均明确标注，不绘制任何境外国家内部界线、不做政治标注。

**稀疏灯点。** 删除 `landDots()` 点阵与按 `zoom²` 补子点的整套逻辑（连带 `LIGHT_PALETTE` / `dotBrightness` / `dotJitter` 在渲染层的引用）。改为 `drawLamp()` 的柔光晕 + 亮核：12 个省级行政中心作**地理参照**（`REFERENCE_LIGHTS`，与真实站点按 0.9° 去重）+ 3 处真实档案定点（更大更亮、保留环形标记与计数标签）+ 腾冲/黑河端点十字。数量固定，不随倍率加密。图注明确「暖光为地理参照城市 · 环形标记为档案定点」，数据诚实性不变：球面仍只有 3 处真实站点，247 条无坐标记录只进时间轨。

**验收（生产静态导出 `out/`，本地静态服务 3113）**：`orbit-3d-probe.json` 为 29 项断言原始输出，全 PASS、零 page error。

| 项 | 实测 |
|---|---|
| 稀疏度 | 桌面默认暖色像素 `18793 → 3090`（旧密集点阵 → 现光晕灯点）；`6×` 不加密（< 默认 ×2.2） |
| 球面明暗 | 中心平均亮度 `53.46` / 边角 `24.84`，梯度 `2.15×`；中心区域标准差 `29.85`（浮雕起伏） |
| 结构线 | 冷白细线像素 `8559`，默认 / `6×` / 390 / 375px 均在 |
| 回归 | 自动取景桌面 `×2.3` / 手机 `×1.9`、滑块 `1×` `6×`、`+` `−`、键盘 `0`、AUTO 复位、双语、零横向溢出全部保持 |
| 无点阵 | `1×` 仍是完整地球（左上角退回深空），头部文案改为「程序化光照示意 · 省界为简化线，非标准地图」 |

证据图：`orbit-3d-local.webp`（默认局部）、`orbit-3d-global.webp`（`1×`）、`orbit-3d-max.webp`（`6×`）、`orbit-3d-mobile.webp`（390px）。**本阶段依然没有生成任何 AI 图片。**

### 12.13 首屏揭幕改为「登记校样」（次日上午追加）

用户对着旧揭幕截图说「别做得那么简陋？需要强烈丰富内容，创新格式，有当代先锋艺术感」。旧版是一行字标 + 一条进度线，信息量太少；新版不是「加装饰」，而是把首屏改成一张**印刷登记校样 / registration sheet**：访客在 hydration 之前看到的就是一整版正在校准的出版物图版。

**格式。** 12 列基线网格上分区错峰入场：顶部报头（`DIAGONAL／对角线计划` · `REGISTRATION SHEET · 登记校样` · `NO. 001 · 2024—` · SYSTEM）→ 194px 巨型 `DIAGONAL` 字标 + 1px 空心套印副本 → 副题与竖排「自东北至西南 · NE → SW」→ 真实数据矩阵 `266 归档条目 / 19 地理定点 / 07 田野站点 / 2024 起始年` → 左下 7 个站点索引（鹤岗 / 哈尔滨 / 沈阳 / 抚顺 / 成都 / 自贡 / 重庆）→ 右栏 `FOUR PROJECTIONS · 四种投影` 与 45° 印章、6 级灰阶条 → 底部 `CALIBRATING / 校准中` 与页脚尺规。外加 4 个裁切角标、2 个靶心、匀速曝光带、扫描游标、对角构造轴与淡 `266` 水印。实测桌面 124 个内容元素 / 508 字符 / 纵向覆盖 810.7px（视口 900px 的 90%），不再是上半屏一条线、下半屏留白。

**动效。** 依旧遵守「CSS 独占揭幕、JS 只摘 class」：`<head>` 同步脚本用 `data-intro-hold` 把 `ptIntroLift` 停在盖满帧，放行后先由 `ptRegIn` 分区错拍显现，再由 `ptRegPeel` 让**内容层比纸底慢半拍剥离**——这是套印错位，不是整页淡出。曝光带在 hold 期间无限循环，放行后切成单次 760ms 与纸面抬开同步；`prefers-reduced-motion` 关掉全部入场与扫描、内容保持全可见。双语是 SSR 静态并置，不读 `lang`、不依赖 hydration，EN `localStorage` 下揭幕仍是同一张双语校样。

**移动端。** 390 / 375px 整版均分，字标收到 56.55 / 54.38px 且不出血，7 个站点全部落在视口内，报头与尺规不重叠；窄屏把曝光带与淡水印压低，避免抢掉字标。

> 校样右上角的 `NO. 001` 是**印刷张次标记**，不是档案流水编号；与 12.14 删除的 PLATE 流水号不是同一套编号体系。

**验收（生产静态导出 `out/`，本地静态服务 3107）**：`intro-reg-probe.json` 为 54 项断言原始输出，全 PASS、零 page error。验的是「hydration 之前访客真正看到的那张纸」——拦掉外部 bundle 让 React 不 hydrate，再注入一条样式把 `ptIntroLift` 冻在盖满帧；另跑真实访客链路确认 hold → MIN 后放行 → 760ms 抬纸 → 落到 idle、首页正文呈现，以及页间转场仍进入 `cover` 相位并出现 IMPRESSION 图板。桌面 / 390 / 375 / 草木主题 / reduced-motion / EN 全部覆盖，且所有揭幕态 computed 红色 UI 为 0（与 12.8 的档案风去红一致）。

证据图：`intro-reg-desktop.webp`、`intro-reg-mobile-390.webp`、`intro-reg-herbarium.webp`、`intro-reg-reduced.webp`。**本阶段依然没有生成任何 AI 图片。**

### 12.14 ORBIT 拖动 / 升降弧线 / 时间尺自选 + PLATE 删除全部流水号（次日下午追加）

三组需求一起落地：地图按住拖动、飞机起飞—爬升—降落的高度弧线、时间刻度尺可拖动自选；另外「在 plate 中保留顺序，删除编号，我们不是这样编号的」，经确认范围为**全部流水号**。

**删除的是编号，不是顺序。** 去掉报头巨型 `019`、视图按钮的 `1 / 2 / 3 / 4`、右栏航次 `003 / 019`、LEDGER 表头与行首、SPREAD 图注、移动端行首的流水号。保留：`VIEWS` 顺序数组与键盘 `1–4` 快捷键、台账按发布时间的排序、19 条航次的播放顺序、真实档案短码 / 日期 / 坐标、以及 `266 / 19 / 247` 这类**计数**。server 侧 `PlateRecord.seq` 字段本身也保留（它是稳定排序键，删了会动摇 `seqOf` 与台账顺序），只是 UI 不再把它印出来。masthead 因此从三列收成两列。

用户随后追加「图版零号字样也去掉」：可见的编号命名全部撤除——报头 `图版零号` / `PLATE ZERO` 标题、顶栏 `PLATE 0`、页脚 `DIAGONAL · PLATE 0`、首页入口 `PLATE 0 ↗`（改为「四种投影 ↗」）、页面 title（改为「归档记录的四种投影 | DIAGONAL」）。`/plate` 路径、源码内部代号 `PLATE 0`、文件名与文档标题不变——去掉的是给读者看的编号字样，不是工程标识。报头只留一行摘要 + 视图开关，读取层级反而更干净。

**地图平移。** `Layout` 把「视窗中心」与「球心」拆开：`vx/vy` 固定为投影中心（光照法线球仍锚在这里，否则一拖球面明暗跟着跑），`cx/cy = 视窗中心 + clamp(pan, ±0.8R)` 供所有 `P()` 反投影用。Pointer Events + pointer capture + rAF 合并高频 `pointermove`；`touch-action: pan-y` 让手机上竖向滚动不被吞。`dblclick` 在 pointer capture 下不稳定，改为 `pointerdown` 自判 340ms / 9px 内的二次按下（同时覆盖双触）；`AUTO` 与键盘 `0` 同时复位倍率和平移。

**时间尺。** 底部 44px 透明命中层 `role="slider"`，`aria-valuenow` 是整段 2024.08—2026.11 的百分比，`aria-valuetext` 给真实日期；拖动映射的是**连续 epoch**，不再吸附到航次发布时间。落点按 epoch 二分到相邻航次并算出段内 `progress`，右栏记录、日期、坐标随之换档；Home / End 跳首尾。暂停态下拖动也会重画。

**升降弧线。** `flightAltitude(t) = sin(πu)^0.78`（`u` 把 0.07–0.93 映射到 0–1），两端严格为 0，所以飞机贴地起飞、贴地降落，中段平滑爬升/巡航/下降。屏幕轨迹 `flightPath()` 的地面 X/Y 仍走 `leg.arc` 的真实大圆，只把 Y 抬升 `height × altitude(t)`；`height = clamp(弦长 × 0.48 + 22, 32, 110)`，随推近自然变大。绘制分五层：① 完整计划弧（外层柔光 + 内层细线两笔，两端落在地表）② 0.2/0.4/0.6/0.8 四根高度标尺线 ③ 逐段由淡到亮的彗尾（已飞轨迹）④ 当前高度的地面椭圆阴影 + 虚线高度杆 + 地面十字 ⑤ 尺寸恒定、按空中切向旋转的飞机。静态层的红色虚线始终是**真实航段**，页面明确标注「升降弧线为高度示意，非真实航迹；地面虚线为真实航段」——不拿高度弧冒充飞行数据。

> 第一版计划弧只有 `alpha 0.20 / 1px`，逐帧放大后几乎读不出来。按「像素差 ≠ 肉眼可见」的教训提到 4.5px 柔光 + 1.1px 细线（0.10 / 0.42），并把弧高下限抬到 32px；**不是加元素，是把已有的线提到可读的亮度与尺度**。

**验收（生产静态导出 `out/`）**：`plate-interact-probe.json` 42 项断言全 PASS、零 page error，覆盖编号清除 / 顺序保留 / 拖动指纹变化 / 双击与 AUTO 复位 / 时间尺拖动与 `aria-valuenow` 0↔100 / Home-End / 右栏换档 / 双语 / 390 & 375px 零横向溢出 / 键盘 4。`plate-orbit-arc-probe.json` 另用 16 帧连续播放专门证明弧线：暖色轨迹像素 `271 → 541`、质心 X `145.5 → 208.9`（向落点右移）、16 帧里 15 个不同亮度值，3 项断言全 PASS。`plate-orbit-arc-frames.webp` 是 4×4 帧条带，可直接目视飞机沿弧爬升再下降。

> ⚠ 单张「起飞态」截图会骗人：若抓在航段 `progress ≈ 0`，动态层只有一小段竖直亮线，看起来像「没有弧线」。判断轨迹要用连续帧或数值探针，不要用一帧定结论。

证据图：`plate-interact-desktop.webp`、`plate-interact-takeoff.webp`、`plate-interact-flight.webp`、`plate-interact-panned.webp`、`plate-interact-scrub-right.webp`、`plate-interact-mobile-390.webp`、`plate-orbit-arc-frames.webp`。**本阶段依然没有生成任何 AI 图片。**
