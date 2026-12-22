export type Translations = {
  [key: string]: string | { [key: string]: string };
};

export const translations = {
  zh: {
    // Layout / Navigation
    siteTitle: "DIAGONAL | 对角线计划",
    siteDescription: "对角线计划 (Diagonal) - 行为艺术档案与跨学科研究项目",

    // Home
    projectStatus: "PROJECT STATUS: ACTIVE",
    heroIntro:
      "对角线计划，缘起从东北到西南的身体游走，游走构成了中国版图上一条从“草原森林平原”地区到“山地高地”地区的对应线，这条线也与当年胡焕庸的从东北黑河到西南腾冲线呼应。从自然地理到人文经济，从近百年前到当代社会，从农业传统到工业繁荣，我们试图寻找和关联共同的意象、符号、理念与精神，以艺术的形式呈现两个地区的多样风貌，实践与理论结合，并尝试总结一些有效的方法，以促进和影响在地生态的演进。",
    documentsTitle: "The Documents",
    documentsLabel: "01 · FIELD_RECORDS / 文献系统",
    documentsSubtitle: "文献展示系统 V1.2 // FIELD_RECORDS",
    totalRecords: "TOTAL_RECORDS",
    axis: "AXIS: SW_TO_NE",
    loadFullIndex: "LOAD FULL INDEX+",
    atlasLabel: "02 · VISUAL_MAPPING / 图集",
    atlasTitle: "THE ATLAS",
    atlasIntro:
      "“地图集”通过视觉碎片记录现场考察、物质遗存与空间叙事，构建起从西南到东北的艺术地理图谱。",
    scrollToDiscover: "SCROLL TO DISCOVER",
    dockDocuments: "文献",
    dockAtlas: "图集",
    dockLab: "实验",

    // THE LAB（与 Documents / Atlas 并列的实验/展示板块）
    labLabel: "03 · INTERACTIVE / 实验场 · DEMO",
    labTitle: "THE LAB",
    labIntro:
      "实验场汇集对角线计划的交互式作品与可视化实验：生命之盐项目回顾展云展厅、真空制盐全流程 3D 解构、盐粒子模拟等。每项均可独立进入，作为可把玩的研究对象。",
    labEnter: "进入 →",
    // Salt of Life 回顾展云展厅（独立子站 /salt-of-life/）
    saltOfLifeLabel: "EXHIBITION · SALT OF LIFE",
    saltOfLifeTitle: "日常物、记忆与未竟的对话",
    saltOfLifeDesc:
      "生命之盐项目回顾展云版本：2027.02.06 — 03.05 于自贡 SaltArt Space。五个板块回看 2026 年《生命的盐》，并可进入 3D 展厅环视、导览、俯视与漫游。",
    saltOfLifeStatus: "2027.02.06 — 03.05",
    // 标题下的「最新子项目」入口（FEATURED_SUBPROJECT 唯一配置点在 page.tsx）
    featuredLabel: "最新专题 / LATEST PROJECT",
    featuredEnter: "进入展厅",
    saltOfLifeKind: "生命之盐 · 项目回顾展",
    saltOfLifePlace: "自贡 SaltArt Space",
    // Vacuum Salt（子项目入口，独立 Next app，由 merge-vacuum.js 并入 /vacuum-salt/）
    vacuumSaltLabel: "SUBPROJECT · VACUUM SALT",
    vacuumSaltTitle: "真空制盐",
    vacuumSaltDesc: "四川自贡井矿盐卤真空制盐全流程 3D 解构：井卤开采净化 → 多效蒸发结晶 → 离心脱水 → 干燥筛分 → 包装仓储，可交互查看五大工艺环节。",
    labSaltTitle: "盐粒子模拟",
    labSaltDesc: "上万盐晶粒子的实时模拟，鼠标或触控即可搅动晶体云。",

    // Archive
    backToHome: "HOME",
    fullArchiveIndex: "Full Archive Index",
    totalArchiveAccess: "TOTAL_ARCHIVE_ACCESS",
    archiveTitle: "THE<br />DOCUMENTS",
    archiveIntro:
      "这里记录了对角线计划（Diagonal）自启动以来的所有行为艺术现场回顾、跨学科研究文献及社会参与实践报告。",
    backToDocuments: "BACK_TO_DOCUMENTS",
    htmlRecord: "HTML_RECORD",
    endOfRecord: "End_of_Record",
    archiveSystemVersion: "DIAGONAL ARCHIVE SYSTEM V2.0 // STYLED_HTML_MODE",

    // Atlas
    backToAtlas: "BACK_TO_ATLAS",
    backToAtlasItem: "BACK_TO_{title}",
    investigator: "Investigator",
    timeline: "Timeline",
    noSubCollections: "NO_SUB_COLLECTIONS",
    openAtlas: "OPEN_ATLAS+",
    // 图集照片全屏（手机端）
    photoHintIdle: "点按画面 · 取出取样框",
    photoHintArmed: "按住方框可移动 · 点别处返回",
    photoHintOff: "点任意处返回相册",
    photoClose: "关闭",

    // Components
    archiveDataPending: "ARCHIVE DATA<br />[IMAGE PENDING]",
    noVisualRecord: "NO_VISUAL_RECORD",

    // Languages
    language: "语言",
    switchLanguage: "切换语言",
  },
  en: {
    // Layout / Navigation
    siteTitle: "DIAGONAL",
    siteDescription:
      "Diagonal - An independent project dedicated to interdisciplinary performance art research, archival cataloging, and field practice.",

    // Home
    projectStatus: "PROJECT STATUS: ACTIVE",
    heroIntro:
      "The Diagonal, which originated from the body from the northeast to the southwest, formed a corresponding line from the \"grassland, forest plain\" to the \"mountain highland\" area on the Chinese map, and this line also echoed Hu Huanyong's Tengchong line from the Heihe in the northeast to the southwest. From physical geography to human economy, from nearly a hundred years ago to contemporary society, from agricultural tradition to industrial prosperity, we try to find and relate common images, symbols, ideas and spirits, present the diverse features of the two regions in the form of art, combine practice and theory, and try to summarize some effective methods to promote and influence the evolution of local ecology. ",
    documentsTitle: "The Documents",
    documentsLabel: "01 · FIELD_RECORDS / DOCUMENTS",
    documentsSubtitle: "DOCUMENT DISPLAY SYSTEM V1.2 // FIELD_RECORDS",
    totalRecords: "TOTAL_RECORDS",
    axis: "AXIS: SW_TO_NE",
    loadFullIndex: "LOAD FULL INDEX+",
    atlasLabel: "02 · VISUAL_MAPPING / ATLAS",
    atlasTitle: "THE ATLAS",
    atlasIntro:
      "“The Atlas” records field investigations, material remnants, and spatial narratives through visual fragments, constructing an artistic geography from the southwest to the northeast.",
    scrollToDiscover: "SCROLL TO DISCOVER",
    dockDocuments: "DOCS",
    dockAtlas: "ATLAS",
    dockLab: "LAB",

    // THE LAB（与 Documents / Atlas 并列的实验/展示板块）
    labLabel: "03 · INTERACTIVE / LAB · DEMO",
    labTitle: "THE LAB",
    labIntro:
      "The Lab gathers Diagonal's interactive works and visualization experiments — the Salt of Life review exhibition in 3D, the vacuum salt-making pipeline, the salt-particle simulation, and more. Each opens independently as a playable object of study.",
    labEnter: "ENTER →",
    // Salt of Life review exhibition (standalone subsite /salt-of-life/)
    saltOfLifeLabel: "EXHIBITION · SALT OF LIFE",
    saltOfLifeTitle: "Everyday Objects, Memory, and Unfinished Dialogues",
    saltOfLifeDesc:
      "Cloud edition of The Salt of Life review exhibition: 2027.02.06 — 03.05 at SaltArt Space, Zigong. Five sections revisit the 2026 project, with an explorable 3D gallery — orbit, guided tour, top view, and first-person walk.",
    saltOfLifeStatus: "2027.02.06 — 03.05",
    // Featured latest-subproject entry under the hero wordmark (configured in page.tsx)
    featuredLabel: "LATEST PROJECT",
    featuredEnter: "Enter gallery",
    saltOfLifeKind: "The Salt of Life · Review Exhibition",
    saltOfLifePlace: "SaltArt Space, Zigong",
    // Vacuum Salt (sub-project entry; separate Next app merged into /vacuum-salt/)
    vacuumSaltLabel: "SUBPROJECT · VACUUM SALT",
    vacuumSaltTitle: "Vacuum Salt",
    vacuumSaltDesc:
      "A full 3D deconstruction of vacuum salt-making from Zigong well brine: brine extraction & purification → multi-effect evaporation & crystallization → centrifugal dewatering → drying & screening → packaging. Five interactive process stages.",
    labSaltTitle: "Salt Particle Simulation",
    labSaltDesc:
      "A real-time simulation of thousands of salt crystals — stir the crystal cloud with mouse or touch.",

    // Archive
    backToHome: "HOME",
    fullArchiveIndex: "Full Archive Index",
    totalArchiveAccess: "TOTAL_ARCHIVE_ACCESS",
    archiveTitle: "THE<br />DOCUMENTS",
    archiveIntro:
      "This archive records all performance art reviews, interdisciplinary research documents, and socially engaged practice reports since the launch of Diagonal.",
    backToDocuments: "BACK_TO_DOCUMENTS",
    htmlRecord: "HTML_RECORD",
    endOfRecord: "End_of_Record",
    archiveSystemVersion: "DIAGONAL ARCHIVE SYSTEM V2.0 // STYLED_HTML_MODE",
    // Atlas
    backToAtlas: "BACK_TO_ATLAS",
    backToAtlasItem: "BACK_TO_{title}",
    investigator: "Investigator",
    timeline: "Timeline",
    noSubCollections: "NO_SUB_COLLECTIONS",
    openAtlas: "OPEN_ATLAS+",
    // Photo full-screen view (mobile)
    photoHintIdle: "TAP THE FRAME · PICK A SAMPLE",
    photoHintArmed: "DRAG THE BOX · TAP ELSEWHERE TO CLOSE",
    photoHintOff: "TAP ANYWHERE TO GO BACK",
    photoClose: "CLOSE",

    // Components
    archiveDataPending: "ARCHIVE DATA<br />[IMAGE PENDING]",
    noVisualRecord: "NO_VISUAL_RECORD",

    // Languages
    language: "Language",
    switchLanguage: "Switch Language",
  },
} as const;

export type TranslationKey = keyof typeof translations.en;

export function t(lang: "zh" | "en", key: TranslationKey): string {
  return translations[lang][key] || translations.en[key];
}
