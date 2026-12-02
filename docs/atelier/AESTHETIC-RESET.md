# PLATE 0 · 当代先锋艺术风格层

**美学调查 + 架构重设提案** · 2026-12-02 · 状态：提案，**未改任何站点代码**

---

## 0. 结论先行

现有两套风格（档案 / 草木）**共用同一套排版骨架**：巨型衬线字标 → 长段说明 → 右下元数据 → 三段纵向滚动（Documents / Atlas / Lab）→ 移动端吸底 dock。差异全在表层：色板、字体、植物水彩图层。草木风就是「加装饰」这条路走到头的结果，再叠一层不会更先锋。

所以新层改的不是皮，是骨架：**`PLATE 0`（图版零号）** 作为第三套风格叠加上去，前两套一行不动。它把「对角线」从穿过字标的装饰线升级为**内容坐标系**：条目按 地理（西南↔东北）× 时间 落点，首页是一张坐标板而不是滚动目录；同一份数据提供三种投影（坐标板 / 台账 / 图版），详情页一屏一图版。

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
| 内容量 | 归档 266 条（台账 247 篇 + legacy），atlas 2 组，lab 3 项 | 首页 `TOTAL_RECORDS: 266`、`archive-order.js` |
| 首屏观感 | 桌面：字标独占上半屏、长段中文居左、右下 mono 元数据微列，纵向阅读；草木：同位置换 Cormorant + 藤蔓/粉晕/纸纹图层 | 三张截图 |

⚠ **一处文档漂移（只记录，不改）**：项目长期记忆写「首次访问默认草木」，但源码 `layout.tsx` SSR 写死 `data-theme="archive"`，注释与 `themePrefs.read()` 同样以 archive 为默认。以源码为准。

**关键判断**：两套风格换的是表层，骨架（字标位置、三段滚动、索引行三列、dock）一行没变。任务要求的「排版架构完全改变」必须动 IA 与网格，不是动 CSS 变量。

---

## 2. 约束与排除（先砍空间，再选风格）

| # | 排除 | 被谁排除 |
|---|---|---|
| 1 | 换色 / 换字 / 换插画的第三套「换肤」 | 用户：排版架构完全改变；且现状已证明这条路到头 |
| 2 | `expressive` 族锚点（deconstructivist / kinetic-type / expressive-artistic） | `families.md`：整族与多语言互斥；本站 zh/en 双语，字宽与版式会失控 |
| 3 | 构成主义直接挪用（红楔、号令式大字、宣传式斜排） | 调研：构成主义与政治动员强绑定；本站是艺术档案。只取「斜轴作为结构」，不取动员语气 |
| 4 | 2025 商业 UI 趋势（bento grid / 3D 元素 / 动态渐变字 / 滚动触发动画） | 不是当代先锋艺术的语法，且与「不堆元素冒充质感」冲突 |
| 5 | 新色板 / 新字体 / 新图层 | `host-align.md` 铁律 3；用户：加风格而不改已有风格 |
| 6 | 修改现有两套主题的任何规则 | 用户明确 |
| 7 | hero 大图 / 氛围首屏 | 草木风已把图层用满，再叠只会更吵 |

保留：双语、宿主三色、宿主字体栈、宿主动效曲线、现有数据源、顶栏/底栏的**链接与语义**。

**族收敛**：内容支撑力（266 条 + 元数据 + 图版）/ 转化目标（无，纯展示与研究）/ 密度诉求（既要检索又要慢读）→ `industrial` 族 **`archival-index`**（命中「内容量大、元数据丰富、受众检索型」）为数值基底；布局原型改走 `utility-board` 变体；中轴 `left-rail`。数值与中轴仍与签名逐项一致（见 `MASTER.md`）。

---

## 3. 谱系调查（外部，每条：事实 / 迁移 / 不迁移）

1. **KW Institute for Contemporary Art，2025 新 VI**（Correspondence / Dinamo / Systemantics）——双层结构：systematic layer 提供清晰结构，intuitive layer 承载来自档案的草图、批注、手写痕迹；定制 KW Grotesk 随机替换替代字形，抵抗机构统一性；约 1000 件档案涂鸦入池。**迁移**「系统层 + 干预层」的双层架构；**不迁移**上千张手写涂鸦的堆叠。
2. **Sandberg Instituut，2025 新站**（同为 Correspondence）——7 列网格**从建筑本身推导**，菜单结构对应南立面窗户位置；可变字体 Bill 推到可读边缘；各系可自选配色与字形以保留多声部；网站同时是历年作品与事件的庞大模型档案。**迁移**「网格从场地推导，不用通用模板」；**不迁移**各系自选配色。
3. **documenta archiv 改版**（Our Polite Society）——首页是 light table（灯箱台），轮换的档案材料直接作为入口；几何可变字体呼应包豪斯语汇。**迁移**「首页即工作台，档案材料是主角」；**不迁移**其政务式无障碍信息层。
4. **Aby Warburg《记忆女神图集》1924–1929**——63 块编号图板、约 971 张图、非系统排序、未完成性、图与图之间的横向联系（星丛）；2020 柏林世界文化宫复原原作展，2024 威尼斯双年展中国馆「集」以其为参照，2025 杭州纤维艺术三年展「档案 4」延续。**迁移**「图版编号 + 非层级并置 + 关系先于单件」；**不迁移**跨文化比较的策展命题。
5. **荷兰实验排版**（Experimental Jetset / Whitney 2013；Karel Martens；Irma Boom）——黑白灰 + 单一强调色，层级靠字号、字重、网格位置而非装饰，细黑线分区、无圆角无阴影；Martens 的双色叠印网格与单字体；Boom 把留白当主动材料。**迁移**「零装饰、网格即层级」；**不迁移** Helvetica-only（中文需 CJK 回退）。
6. **Forensic Architecture / investigative aesthetics**（MACBA 2017 展览文献）——field / laboratory / forum 三空间；architectural image complex 把图像证据组装进空间环境，让「图像之间的关系」成为可见对象；ground truth 在图像与地面之间建立可校准尺度。**迁移**「坐标、尺度、痕迹互连先于单张图的好看」；**不迁移**其具体调查题材。
7. **El Lissitzky / 构成主义**——对角线在构成主义里是「把信息转化为运动」的结构轴，配合非对称、留白、粗无衬线；不是装饰。**迁移**「斜轴作为坐标系」；**不迁移**红楔与动员式字体。

**来源**
- KW：<http://www.kw-berlin.de/en/info/scribbles> · <https://logos-world.net/kw-institute-unveils-new-logo-and-brand-identity>
- Sandberg：<https://sandberg.nl/news/introducing-the-new-website-for-sandberg-instituut>
- documenta archiv：<https://documenta.de/en/news/website-relaunch-documenta-archiv>
- Warburg / 图集方法：<https://head.hesge.ch/taag/fr/glossaire/atlas-2/> · <https://news.qq.com/rain/a/20240515A00K6100> · <https://i.ifeng.com/c/8lhYas7K2Wp>
- 荷兰实验排版：<https://designbycurio.com/zh/experimental-jetset-whitney-2013> · <https://baike.baidu.com/item/卡雷尔·马滕斯/69603639>
- Forensic Architecture：<https://img.macba.cat/wp-content/uploads/2024/03/Full_Forensic_ENG_19.04.17-1.pdf>
- 构成主义斜轴：<https://indexstyle.org/zh/styles/constructivism> · <https://vikilinks.com/blog/constructivist-web-design>

---

## 4. 为什么这套契合 Diagonal（不是套在谁身上都成立）

1. 「对角线」本来就是地理线（黑河—腾冲 / 东北—西南），现在只是一条穿过字标的装饰线。让它成为坐标板 X 轴，等于把项目命题直接变成排版结构。
2. 内容本来就是**档案 + 图集 + 田野**：266 条带编号、时间、地点、介质的记录。Warburg 图版、documenta 灯箱台、KW 双层，处理的是同一类材料，不是把美术馆风格硬套到作品集。
3. 工业遗产（天车、井盐）本身就是**测量与结构**题：刻度、编号、1px 发丝线、实物证据照是内容自带的语言，不需要外挂装饰。
4. 文案规范（只写「是什么、在哪、什么时候」）天然就是元数据。新架构把元数据从右下角小字提升为版面骨架，标题退为次级。
5. 双语：编号 / 坐标 / 日期 / 介质不随语言变化，只有标题与说明切换，因此极端网格不会因中文长度失控 —— 这正是排除 `expressive` 族之后留下的解。

---

## 5. 新架构：PLATE 0

### 5.1 IA：从「一条滚动线」到「三种投影」

现状：`/` = Hero + 三段滚动；`/archive` = 卡片列表；`/archive/[id]` = 长文。
新层：`/plate/` 一个入口，同一份数据（`archiveData` / `atlasData` / `translations`）三种视图，**切视图不换数据**：

| 视图 | 内容 | 形态 |
|---|---|---|
| `INDEX · 坐标板` | 全部条目按 地理 × 时间 落点 | 点 + 编号 + 一行元数据；无卡片、无缩略图。默认 |
| `LEDGER · 台账` | 同一批条目的纯文字清单 | 等宽数字、发丝线、可扫读可排序；完全无图 |
| `SPREAD · 图版` | 一屏一件 | 左元数据栏 / 右图像与长文，图注与图同轴；`←/→` 换板，`Esc` 回坐标板原位 |

以前「板块」按内容类型分段，现在「板块」是同一材料的三种认知方式。**这是架构重设，不是换布局。**

### 5.2 斜轴坐标板

- 版心 = `--measure` 全宽减去两侧刻度尺，**不居中**。
- 一条 `-45deg` 主轴从左下（SW / 腾冲）到右上（NE / 黑河），与现有 `.hero-axis` 同角度，但它是**坐标系不是装饰**：两端地名刻度，轴上等距时间刻度。
- X = 地理：条目的 `location`（数据已有 `code` / `city` / `region`）映射到 SW→NE；Y = 时间：`year` 是完整发布时间戳，`archiveOrder.ts` 的纯数字比较器可直接复用。
- 落点用 1px 发丝线连到刻度，暗朱点只标当前位置，面积 < 0.5%；没连线的地方留白。
- 12 列基线网格管文字对齐，斜轴管条目定位 —— 两套网格叠在一张纸上，构造线可见、不擦掉（档案「未完成性」的当代语法）。

```
  2024 ─────── 2025 ─────── 2026          [上缘时间刻度尺]
  ┌──┬───────────────────────────────────────────────────┐
  │NE│                                      · ATLAS-HZ    │
  │  │                          · WX1108 ────────────    │
  │  │              · ZG-2.0 ───────────                 │
  │  │      · DIAGONAL-2024-WX0808 ────                  │
  │  │  ·                                                │
  │SW│╱──────────── 斜轴 (-45deg) ───────────────────     │
  └──┴───────────────────────────────────────────────────┘
    HEIHE → TENGCHONG  [左缘地理刻度]        INDEX / LEDGER / SPREAD
```

### 5.3 版面骨架（桌面 / 移动）

```
桌面  ≥1024                                  移动  390
┌────────────────────────────────────┐      ┌──────────────┐
│ 上缘时间刻度尺            PLATE 0 ↗│      │ PLATE 0   EN │
├──┬─────────────────────────────────┤      ├──────────────┤
│地│  [巨型图版编号]                 │      │ 00 / 坐标    │
│理│   · ─── 编号 · 地点 · 日期      │      │ ─────────── │
│刻│   · ─── 编号 · 地点 · 日期      │      │ 编号  日期   │
│度│   （大片留白）                  │      │ 标题         │
│尺│                  视图开关 ▸     │      │ 说明（34em） │
└──┴─────────────────────────────────┘      │ 图像原比例   │
                                             │ 图注同轴     │
                                             └──────────────┘
```
移动端**不强行斜排**：坐标板降级为纵向台账（`LEDGER`），这是断点策略而非妥协 —— 390px 下斜轴会变成不可读的斜线。

### 5.4 排版规则

- 中轴 `left-rail`：所有文字左对齐同一基线；图与图注同轴；正文永不居中（中文 >3 行居中不可读）。
- **元数据前置**：第一视觉层是 `编号 / 坐标 / 日期 / 介质`（mono 微标签 + `tabular-nums`），标题是第二层。
- 极端尺度对比：`--plate-numeral`（64–140px）巨型图版编号 vs `--fs-xs` 11.5px 微标签；中间层抽掉，不排「漂亮的小标题」。
- 双语：编号/坐标/日期不翻译；标题与说明沿用 `translations.ts` / `getLocalized*`，不另写译文；切语言时坐标不动。
- 去卡片：无圆角、无阴影、无 `object-fit: cover` 裁切，1px `--line` 分区；图像保持原始比例（与 `diagonal` spec 的 never 一致）。
- 图像策略：优先复用现有 archive/atlas 图版；能用 CSS 画的网格线一律不生图（清单见 `IMAGE-BRIEF.md`）。

### 5.5 动效与导航形态

动效只动 `transform` / `opacity`，≤200ms，stagger 60ms；视图切换是一次斜轴位移，不是淡入淡出堆叠；`prefers-reduced-motion` 下无位移；关掉动效后阅读节奏仍成立。

导航**链接与语义同构**（logo 回首页、语言切换、栏目链接、退出入口），形态重设：sticky 横排顶栏 → 上缘时间刻度尺 + 左缘地理刻度尺，右下角三视图开关；不要吸底 dock。旧顶栏在旧路由上一行不动。

---

## 6. 数值规格

见 `MASTER.md`。关键值：`r=1.2` / `base=14px` / `--lh-base 1.55` / `78ch` / `4px` 栅格 / `radius 0` / `--axis left-rail` / `--measure 1440px` 全宽 / 动效 120–200ms。长文行距复用宿主 `--doc-flow: 1.75em`，不另立 token。

色板与字体在数值骨架之上被宿主令牌覆盖（`#FAFAF8 / #1A1A1A / #B33A2A`；Inter / Newsreader / Noto Serif SC / JetBrains Mono），**不引入新色相**。

审计实测：`audit_tokens.py docs/atelier/MASTER.md --anchor archival-index` → **F 0 / I 0 / S 4 · PASS**。

---

## 7. 叠加机制（一行旧风格都不改）

**新增**
```
src/app/plate/page.tsx           新首页（server，只读既有 data）
src/app/plate/layout.tsx         metadata（走 pageMetadata，避免 root canonical 传染）
src/app/plate/plate.css          唯一生效 token + 全部规则，作用域 .plate-root
src/app/plate/[id]/page.tsx     SPREAD 图版详情（Phase 1 之后）
src/components/plate/*          坐标板 / 刻度尺 / 视图开关（全新组件）
docs/atelier/*                  本调查、规格、生图清单、实测截图
```

**绝不改动**：`globals.css`、`seasons.css`、`herbarium-assets.css`、`archive-plates.css`、`themePrefs.ts`、`ThemeSwitch.tsx`、`GlobalNav.tsx`、`SiteFooter.tsx`、`src/app/page.tsx`、`src/lib/data.ts`、`translations.ts`。

**开关**：测试期 URL 直达 `/plate/`，不上 sitemap、不进导航菜单；首页只放一枚极小的 `PLATE 0` 文字入口（可随时去掉）。新层用独立键 `diagonal:plate-view` 记视图，不碰 `diagonal:theme`，也不新增第三个 `data-theme` 值。

**撤销**：删 `src/app/plate/`、`src/components/plate/` 与首页那枚入口，三处即可。

---

## 8. 生图清单

见 `IMAGE-BRIEF.md`：必做 2 / 条件 2 / 建议不做 1。本阶段**不生成任何图**，等统一生成后回填路径。

---

## 9. 证伪条件

1. 若 PLATE 层看起来只是「卡片变扁、颜色变灰」→ IA 没换，退回 5.1。
2. 若条目落点无法从 `location` / `year` 真实字段复算、需要人工摆点 → 坐标系是装饰，退回 5.2。
3. 若中文标题因极端字阶出现孤字，或切 en 后网格错行 → 多语言约束被破坏，退回 5.4 或改用 `industrial-documentary` 数值基底。
4. 若上线后旧两套主题出现任何视觉 diff → CSS 作用域泄漏，退回第 7 节。

---

## 10. 待点头 / 自主决定 / 未定

**待点头（唯一的强制确认点，5 项，都给了推荐）**
1. 入口形态：URL 直达 + 首页极小文字入口（推荐）／加进导航菜单。
2. 地理轴映射：按 `location.code` 粗分（推荐，数据现成）／经纬度精确落点（需补数据）。
3. 首期视图范围：先 `INDEX` + `SPREAD`（推荐）／三视图全做。
4. 长文是否纳入新层：不覆盖 `/archive/[id]`，只做坐标板 + 图版详情（推荐）／全站换架构。
5. 强调色：保留暗朱且面积 < 0.5%（推荐）／完全无彩色。

**自主决定（A 类）**：文件与 token 命名、断点数值、视图切换的键盘绑定、CSS 作用域前缀、缓动（沿用宿主）。

**推断（B 类，附依据）**：`archival-index` 数值基底 ← 266 条元数据检索型内容；`left-rail` ← 双语 + 中文长文；`utility-board` 变体 ← 用户要求架构重设；零装饰 ← 草木风已把图层用满 + 反对加元素冒充质感。

**未定 `[待定]`**：入口文案中英对照（落地时补进 `translations.ts`）、地理刻度标签中英文（等坐标映射定）、`/plate/` 是否进 sitemap（测试期建议不进）。

---

## 11. 分阶段与验收

- **Phase 0（本次）**：调查 + 规格 + 生图清单。未改代码。
- **Phase 1**：`/plate/` 的 INDEX 坐标板 + 一条 SPREAD 详情，数据源只读复用，旧路由零 diff。
- **Phase 2**：LEDGER 视图、双语全量、移动端降级为纵向台账。
- **Phase 3**：如要把新架构提升为全站默认 —— 那属于「改动已有风格」，另开一轮。

**验收清单**
- `git diff -- src/app/globals.css src/lib/themePrefs.ts src/components/ThemeSwitch.tsx src/app/page.tsx` 为空。
- 375px 标题无孤字；最长中文段落回行不跳行；中英混排不粘连。
- 关掉动效后坐标板仍可读；切 zh/en 后坐标与编号不变。
- `audit_tokens.py --anchor archival-index` F 0。
- 旧两套主题首屏截图与 `current-*.webp` 同视口比对无差异。
