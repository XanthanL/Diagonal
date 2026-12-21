/* ============================================================================
   生命之盐 · 展厅云版本 — Three.js 可探索空间模型
   暖纸模型 / 墨线建筑 / 品牌红点位；A—F 点位可点击、可导览、可第一人称漫游
   ========================================================================== */

import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

/* ---------------------------------------------------------------------------
   1. 数据
   --------------------------------------------------------------------------- */
const ORDER = ["B", "A", "D", "C", "E", "F", "FB"];

const STATIONS = {
  B: {
    idx: "01",
    name: "项目介绍",
    dock: "项目介绍",
    title: "项目介绍",
    place: "进门左手边 · 显示器投放",
    desc: "在进门左手边的显示器投放互动网站，作为展览的数字延伸和长期档案库；现场配二维码，观众可用手机访问。",
    content:
      "项目简介、按时间顺序的时间线、驻留计划与艺术家、研究路线与地图、经授权文献、编辑后的摄影与视频、公共活动记录、MMPC 通俗介绍、展览信息与远程资源。公共网站与受限研究数据分离——原始访谈、可识别参与者记录和机密材料不公开。",
    interact: "屏幕浏览、扫码进入网站；非记录浏览。",
  },
  A: {
    idx: "02",
    name: "柜架",
    dock: "柜架",
    title: "作品对话 · 柜架",
    place: "A 点位 · 西侧墙柜架",
    desc: "陈列部分作品、明信片和已授权二创作品。从日常物中提取元素——风扇、菜叶、泡菜坛、盐袋、竹筐、天车、厂门、柚子、照片等，融合各艺术家作品思想与地方记忆，形成多个「物件故事」。",
    content: "部分作品、明信片、已授权二创作品与日常物元素卡；可自由取阅。",
    interact: "二维码、问题卡；观看、取阅、选卡。",
  },
  D: {
    idx: "02",
    name: "主交互桌",
    dock: "主交互桌",
    title: "作品对话 · 主交互桌",
    place: "D 点位 · 展厅中部",
    desc: "观众自由选取日常物小卡，放置到交互装置，或按卡面编号 / 二维码进入平板、手机页面，选择故事模板，接续、反驳或跳过前序匿名片段，共同完成故事叙述。",
    content:
      "日常物小卡 + 平板 / 手机。首期以「预置素材 + 基础文本选项」为稳妥版；AI 生成内容仅作叙事提示与视觉转场，需标注「AI 辅助」，不作为研究证据，不默认保存。",
    interact: "选卡 — 放置 / 编号 — 平板或手机接续故事 — 可选保存。观众可跳过问题、不录音、不提交个人信息。",
  },
  C: {
    idx: "02",
    name: "靠墙备选",
    dock: "靠墙备选",
    title: "作品对话 · 靠墙备选",
    place: "C 点位 · 东侧墙",
    desc: "日常物小卡 + 平板，作为低流量 / 高峰分流 / 设备备份。",
    content: "与主交互桌相同的选卡与叙述流程，靠墙布置，不占中央通道。",
    interact: "选卡、平板叙述，可跳过。",
  },
  E: {
    idx: "03",
    name: "影像重现",
    dock: "影像重现",
    title: "影像重现",
    place: "E 点位 · 尽头屏幕",
    desc: "尽头屏幕播放已授权影像和短镜头，采用章节式循环：问题 — 照片 / 视频 — 转场。",
    content:
      "风格保持温和、浪漫、平稳、抽象、模糊、笼统；可参考梦核、里世界、亚空间，但避免很土、过度猎奇，或让视觉冲击压过内容。视频之间保留特色转场。",
    interact: "暂不设置；默认语音回答可跳过，非记录模式。配字幕、耳机或分时外放，避免高人流噪音。",
  },
  F: {
    idx: "04",
    name: "驻留回顾",
    dock: "驻留回顾",
    title: "驻留回顾",
    place: "F 点位 · 北侧隔墙 · 翻页卡 + 圆点贴纸",
    desc: "以翻页卡加圆点贴纸形成匿名、低门槛的回顾互动，重现选取的考察地点与 2026 年的驻留活动。",
    content:
      "「驻留考察」东碳厂、火井沱宿舍、郭家坳菜市场，并可加入自流井盐厂、贡井老街、老盐厂 1957、光大街、盐仓、三台寺。「驻留活动」艺术疗愈活动、儿童项目、艺术家分享会、重走盐路 2026、材料实验、社区工作坊、公开展览 / 论坛。",
    interact:
      "翻卡、贴圆点。问题：「你平时会去的地点？」「你记忆里深刻的地点？」「你想参与的活动？」可设「都不 / 不想回答」。",
  },
  FB: {
    idx: "05",
    name: "可能的以后",
    dock: "可能的以后",
    title: "可能的以后",
    place: "F 背后 · 未竟对话的未来出口",
    desc: "数字交互，作为「未竟的对话」的未来出口：观众可选择「我希望下一次展览 / 研究继续什么」「我想补充的地点 / 物件 / 问题」「给未来参与者的一句话」，生成数字记忆明信片，或显示在「可能的以后」页面。",
    content: "默认不记录；文字 / 语音保存需明确同意，可跳过。",
    interact: "点选 / 文字 / 可选语音；不默认记录。该环节不替代正式半结构化访谈。",
  },
};

const D_OBJECTS = [
  { key: "fan", label: '风扇 <span>×</span> 菜叶', story: "风扇 × 菜叶 —— 夏天、厂区、摇晃与漏气" },
  { key: "jar", label: '泡菜坛 <span>×</span> 花', story: "泡菜坛 × 花 —— 家庭味觉与日常挪用" },
  { key: "basket", label: '竹筐 <span>×</span> 盐袋', story: "竹筐 × 盐袋 —— 交换、回赠与「一个故事换一袋盐」" },
  { key: "derrick", label: '天车 <span>×</span> 高射炮', story: "天车 × 高射炮 —— 工业地标与童年想象" },
  { key: "gate", label: '厂门 <span>/</span> 照片', story: "厂门 / 照片 —— 三线厂、就业与怀旧" },
  { key: "pomelo", label: '柚子 <span>×</span> 老街', story: "柚子 × 老街 —— 卖盐的人收到回赠" },
];

const F_PLACES = ["东碳厂", "火井沱宿舍", "郭家坳菜市场", "自流井盐厂", "贡井老街", "老盐厂 1957", "光大街", "盐仓", "三台寺"];
const F_ACTS = ["艺术疗愈活动", "儿童项目", "艺术家分享会", "重走盐路 2026", "材料实验", "社区工作坊", "公开展览 / 论坛"];

/* 视角：目标 -> 机位 */
const VIEWS = {
  overview: { p: [9.8, 8.8, 12.4], t: [0, 0.4, -0.3] },
  top: { p: [0, 20.5, 2.2], t: [0, 0, -0.05] },
  B: { p: [-2.6, 2.7, 4.6], t: [-6.85, 1.1, 2.55] },
  A: { p: [-1.2, 2.8, 1.7], t: [-6.75, 1.05, -1.05] },
  D: { p: [-3.3, 3.4, 5.4], t: [-1.4, 0.5, 1.5] },
  C: { p: [2.4, 2.6, 3.4], t: [6.55, 0.75, 0.9] },
  E: { p: [2.4, 2.9, -0.4], t: [3.2, 1.25, -4.9] },
  F: { p: [-2.9, 3.0, 0.5], t: [-3.0, 1.0, -3.15] },
  FB: { p: [1.1, 2.6, -4.15], t: [-3.2, 1.05, -4.4] },
};

/* 机位锚点（三维标签与点位高亮环） */
const ANCHORS = {
  A: { label: [-6.15, 2.28, -1.1], ring: [-5.75, -1.1, 0.9] },
  B: { label: [-6.15, 2.22, 2.55], ring: [-5.7, 2.55, 0.85] },
  C: { label: [6.3, 1.68, 0.9], ring: [5.6, 0.9, 0.85] },
  D: { label: [-1.4, 1.5, 1.55], ring: [-1.4, 1.55, 1.2] },
  E: { label: [3.2, 2.22, -4.82], ring: [3.2, -3.45, 1.2] },
  F: { label: [-3.0, 1.95, -3.1], ring: [-3.0, -2.55, 1.25] },
  FB: { label: [-3.2, 2.5, -4.45], ring: [-3.2, -4.2, 1.0] },
};

/* ---------------------------------------------------------------------------
   2. DOM 层：面板 / 点位条 / 兜底图（不依赖 WebGL，失败也能用）
   --------------------------------------------------------------------------- */
const doc = document;
const frame = doc.getElementById("hall-frame");
const canvas = doc.getElementById("hall-canvas");
const labelsEl = doc.getElementById("hall-labels");
const panel = doc.getElementById("hall-panel");
const dock = doc.getElementById("hall-dock");
const hintEl = doc.getElementById("hall-hint");
const fallbackEl = doc.getElementById("hall-fallback");
const walkPad = doc.getElementById("walk-pad");
const btnTour = doc.getElementById("btn-tour");
const btnTop = doc.getElementById("btn-top");
const btnWalk = doc.getElementById("btn-walk");
const btnReset = doc.getElementById("btn-reset");
const reduced = !!(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);

let impl = null;        // 3D 实现（initScene 写入）
let panelZone = null;
let tour = null;
let dockBtns = [];

function setHint(text) {
  if (hintEl) hintEl.textContent = text;
}

function extraHTML(id) {
  if (id === "D") {
    return (
      '<div class="hp-extra">' +
      '<p class="hp-extra-k">选一张物件卡 / 云端试选</p>' +
      '<div class="hp-objgrid">' +
      D_OBJECTS.map(function (o, i) {
        return '<button type="button" class="hp-obj' + (i === 0 ? " is-on" : "") + '" data-hp-obj="' + o.key + '">' + o.label + "</button>";
      }).join("") +
      "</div>" +
      '<p class="hp-story" id="hp-story">' + D_OBJECTS[0].story + "</p>" +
      '<p class="hp-note">仅作线索预览；现场在平板 / 手机上接续、反驳或跳过前序匿名片段，不默认保存。</p>' +
      "</div>"
    );
  }
  if (id === "F") {
    return (
      '<div class="hp-extra">' +
      '<p class="hp-extra-k">圆点贴纸 / 云端预览</p>' +
      '<div class="hp-dotgroup"><p class="hp-dotk"><i class="dot dot-ink"></i>驻留考察 · 你想去 / 记得的地点</p><div class="hp-dotchips">' +
      F_PLACES.map(function (p) {
        return '<button type="button" class="hp-dotchip" data-col="ink" aria-pressed="false">' + p + "</button>";
      }).join("") +
      "</div></div>" +
      '<div class="hp-dotgroup"><p class="hp-dotk"><i class="dot dot-red"></i>驻留活动 · 你想参与的活动</p><div class="hp-dotchips">' +
      F_ACTS.map(function (p) {
        return '<button type="button" class="hp-dotchip" data-col="red" aria-pressed="false">' + p + "</button>";
      }).join("") +
      "</div></div>" +
      '<p class="hp-dotcount" id="hp-dotcount">已贴 0 枚 · 仅本机预览，不记录、不上传</p>' +
      '<p class="hp-note">现场使用圆点贴纸：不同颜色对应不同问题，每日只统计总数，不追踪个人。</p>' +
      "</div>"
    );
  }
  if (id === "FB") {
    return (
      '<div class="hp-extra">' +
      '<p class="hp-extra-k">未来出口</p>' +
      '<a class="hp-link" href="#postcard">写一张数字记忆明信片 <span aria-hidden="true">→</span></a>' +
      '<p class="hp-note">该环节是公众参与和未来研究线索，不替代正式半结构化访谈。</p>' +
      "</div>"
    );
  }
  return "";
}

function bindPanelExtras(id) {
  if (!panel) return;
  if (id === "D") {
    const storyEl = panel.querySelector("#hp-story");
    const objs = Array.prototype.slice.call(panel.querySelectorAll(".hp-obj"));
    objs.forEach(function (btn) {
      btn.addEventListener("click", function () {
        objs.forEach(function (b) { b.classList.toggle("is-on", b === btn); });
        const key = btn.getAttribute("data-hp-obj");
        const o = D_OBJECTS.filter(function (x) { return x.key === key; })[0];
        if (o && storyEl) storyEl.textContent = o.story;
      });
    });
  }
  if (id === "F") {
    const chips = Array.prototype.slice.call(panel.querySelectorAll(".hp-dotchip"));
    const countEl = panel.querySelector("#hp-dotcount");
    function updateCount() {
      let n = 0;
      chips.forEach(function (c) { if (c.classList.contains("is-on")) n++; });
      if (countEl) countEl.textContent = "已贴 " + n + " 枚 · 仅本机预览，不记录、不上传";
    }
    chips.forEach(function (c) {
      c.addEventListener("click", function () {
        const on = !c.classList.contains("is-on");
        c.classList.toggle("is-on", on);
        c.setAttribute("aria-pressed", on ? "true" : "false");
        updateCount();
      });
    });
  }
}

function syncSelectionUI() {
  dockBtns.forEach(function (b) {
    const on = b.getAttribute("data-zone") === panelZone;
    b.classList.toggle("is-on", on);
    b.setAttribute("aria-pressed", on ? "true" : "false");
  });
  if (labelsEl) {
    Array.prototype.slice.call(labelsEl.querySelectorAll(".hlabel:not(.hlabel-entry)")).forEach(function (el) {
      const on = el.getAttribute("data-zone") === panelZone;
      el.classList.toggle("is-active", on);
      el.setAttribute("aria-pressed", on ? "true" : "false");
    });
  }
  Array.prototype.slice.call(doc.querySelectorAll(".hf-zone")).forEach(function (g) {
    g.classList.toggle("is-on", g.getAttribute("data-zone") === panelZone);
  });
}

function renderPanel(id) {
  const s = STATIONS[id];
  if (!panel || !s) return;
  const isTwo = id === "FB";
  panel.innerHTML =
    '<div class="hp-top">' +
      '<span class="hp-letter' + (isTwo ? " hp-letter-sm" : "") + '" aria-hidden="true">' + (isTwo ? "FB" : id) + "</span>" +
      '<div><p class="hp-code">点位 ' + id + " · 板块 " + s.idx + ' / 05</p><p class="hp-place">' + s.place + "</p></div>" +
      '<button class="hp-close" type="button" aria-label="关闭点位详情">×</button>' +
    "</div>" +
    '<h3 class="hp-title">' + s.title + "</h3>" +
    '<p class="hp-desc">' + s.desc + "</p>" +
    '<dl class="hp-meta">' +
      "<div><dt>内容与功能</dt><dd>" + s.content + "</dd></div>" +
      "<div><dt>互动方式</dt><dd>" + s.interact + "</dd></div>" +
    "</dl>" +
    extraHTML(id);
  panel.hidden = false;
  panel.scrollTop = 0;
  panel.style.animation = "none";
  void panel.offsetWidth;
  panel.style.animation = "";
  const closeBtn = panel.querySelector(".hp-close");
  if (closeBtn) closeBtn.addEventListener("click", closePanel);
  bindPanelExtras(id);
}

function openPanel(id) {
  if (!STATIONS[id] || !panel) return;
  panelZone = id;
  renderPanel(id);
  syncSelectionUI();
}

function closePanel() {
  if (!panel) return;
  if (panel.hidden && panelZone === null) return;
  panel.hidden = true;
  panelZone = null;
  syncSelectionUI();
  if (impl && impl.select) impl.select(null);
  stopTourByUser();
}

function selectStation(id, opts) {
  if (!STATIONS[id]) return;
  opts = opts || {};
  openPanel(id);
  if (impl && impl.select) impl.select(id, { focus: !!opts.focus });
}

/* 点位按钮条 */
function buildDock() {
  if (!dock) return;
  ORDER.forEach(function (id) {
    const s = STATIONS[id];
    const btn = doc.createElement("button");
    btn.type = "button";
    btn.className = "dock-btn";
    btn.setAttribute("data-zone", id);
    btn.setAttribute("aria-pressed", "false");
    btn.innerHTML = '<span class="db-l">' + (id === "FB" ? "F后" : id) + '</span><span class="db-n">' + s.dock + "</span>";
    btn.addEventListener("click", function () {
      stopTourByUser();
      if (impl && impl.walkActive && impl.walkActive()) {
        selectStation(id, { focus: false });
      } else {
        selectStation(id, { focus: true });
      }
    });
    dock.appendChild(btn);
    dockBtns.push(btn);
  });
}

/* 兜底平面图点位 */
Array.prototype.slice.call(doc.querySelectorAll(".hf-zone")).forEach(function (g) {
  g.addEventListener("click", function () {
    stopTourByUser();
    selectStation(g.getAttribute("data-zone"), { focus: false });
  });
});

function showFallback() {
  if (fallbackEl) fallbackEl.hidden = false;
  if (frame) frame.classList.remove("hall-ready");
}

/* 导览 */
function endTour() {
  if (tour) {
    clearTimeout(tour.timer);
    tour = null;
  }
  if (btnTour) {
    btnTour.classList.remove("is-on");
    btnTour.textContent = "导览";
  }
}
function stopTourByUser() {
  if (tour) endTour();
}
function nextTourStep() {
  if (!tour) return;
  tour.idx++;
  if (tour.idx >= ORDER.length) {
    endTour();
    return;
  }
  selectStation(ORDER[tour.idx], { focus: true });
  tour.timer = setTimeout(nextTourStep, 6800);
}
function startTour() {
  if (!impl || !impl.isReady || tour) return;
  if (impl.walkActive && impl.walkActive()) impl.exitWalk();
  closePanel();
  tour = { idx: -1, timer: 0 };
  if (btnTour) {
    btnTour.classList.add("is-on");
    btnTour.textContent = "停止导览";
  }
  nextTourStep();
}

/* 顶栏按钮 */
if (btnReset) {
  btnReset.addEventListener("click", function () {
    stopTourByUser();
    if (impl && impl.walkActive && impl.walkActive()) impl.exitWalk();
    closePanel();
    if (impl && impl.overview) impl.overview();
  });
}
if (btnTop) {
  btnTop.addEventListener("click", function () {
    if (!impl || !impl.isReady) return;
    stopTourByUser();
    if (impl.walkActive && impl.walkActive()) impl.exitWalk();
    closePanel();
    impl.top();
  });
}
if (btnTour) {
  btnTour.addEventListener("click", function () {
    if (tour) endTour();
    else startTour();
  });
}
if (btnWalk) {
  btnWalk.addEventListener("click", function () {
    if (!impl || !impl.isReady) return;
    stopTourByUser();
    if (impl.walkActive && impl.walkActive()) impl.exitWalk();
    else impl.enterWalk();
  });
}

doc.addEventListener("keydown", function (e) {
  if (e.key !== "Escape") return;
  if (impl && impl.walkActive && impl.walkActive()) {
    impl.exitWalk();
    return;
  }
  if (panel && !panel.hidden) closePanel();
  else if (tour) endTour();
});

/* ---------------------------------------------------------------------------
   3. Three.js 场景
   --------------------------------------------------------------------------- */
function initScene() {
  if (!canvas || !frame) return false;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas: canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
  } catch (err) {
    console.warn("[hall] WebGL unavailable:", err);
    return false;
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;
  renderer.setClearColor(0x000000, 0);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 140);
  camera.rotation.order = "YXZ";

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.075;
  controls.minDistance = 2.2;
  controls.maxDistance = 46;
  controls.minPolarAngle = 0.08;
  controls.maxPolarAngle = Math.PI * 0.485;
  controls.screenSpacePanning = true;
  controls.addEventListener("start", function () {
    stopTourByUser();
  });

  /* ---- 灯光 ---- */
  scene.add(new THREE.HemisphereLight(0xfff6ea, 0x2a2a34, 1.18));
  const sun = new THREE.DirectionalLight(0xfff1df, 2.5);
  sun.position.set(8, 15, 9);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -11;
  sun.shadow.camera.right = 11;
  sun.shadow.camera.top = 11;
  sun.shadow.camera.bottom = -11;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 42;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.02;
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xd8e0ff, 0.95);
  fill.position.set(-9, 7, -10);
  scene.add(fill);
  const fill2 = new THREE.DirectionalLight(0xfff1e2, 0.45);
  fill2.position.set(-5, 6, 9);
  scene.add(fill2);

  /* ---- 材质 / 工具 ---- */
  const C = {
    paper: 0xfafaf8,
    wall: 0xf1efe9,
    ink: 0x1a1a1a,
    red: 0xb33a2a,
    dark: 0x242428,
  };
  const matCache = {};
  function stdMat(color, rough) {
    const key = color + "|" + (rough == null ? 0.92 : rough);
    if (!matCache[key]) {
      matCache[key] = new THREE.MeshStandardMaterial({
        color: color,
        roughness: rough == null ? 0.92 : rough,
        metalness: 0,
      });
    }
    return matCache[key];
  }
  const wallEdgeMat = new THREE.LineBasicMaterial({ color: 0x1a1a1a, transparent: true, opacity: 0.6 });
  const inkEdgeMat = new THREE.LineBasicMaterial({ color: 0x1a1a1a, transparent: true, opacity: 0.55 });

  const world = new THREE.Group();
  scene.add(world);
  const pickables = [];

  function addBox(parent, w, h, d, x, y, z, color, opts) {
    opts = opts || {};
    const geo = new THREE.BoxGeometry(w, h, d);
    const m = new THREE.Mesh(geo, opts.material || stdMat(color, opts.rough));
    m.position.set(x, y, z);
    if (opts.rotY) m.rotation.y = opts.rotY;
    if (opts.rotX) m.rotation.x = opts.rotX;
    if (opts.rotZ) m.rotation.z = opts.rotZ;
    m.castShadow = opts.cast !== false;
    m.receiveShadow = opts.receive !== false;
    parent.add(m);
    if (opts.edges) {
      const e = new THREE.LineSegments(new THREE.EdgesGeometry(geo), opts.edgeMat || inkEdgeMat);
      m.add(e);
    }
    if (opts.zone) {
      m.userData.zone = opts.zone;
      pickables.push(m);
    }
    return m;
  }

  function makeCanvasTexture(w, h, draw) {
    const c = doc.createElement("canvas");
    c.width = w;
    c.height = h;
    const g = c.getContext("2d");
    draw(g, w, h);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    return { canvas: c, ctx: g, tex: tex, w: w, h: h };
  }

  /* ---- 地面 / 底座 ---- */
  const floorTexC = makeCanvasTexture(256, 256, function (g) {
    g.fillStyle = "#FAFAF8";
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = "rgba(26,26,26,0.085)";
    g.lineWidth = 3;
    g.strokeRect(0, 0, 256, 256);
  });
  floorTexC.tex.wrapS = THREE.RepeatWrapping;
  floorTexC.tex.wrapT = THREE.RepeatWrapping;
  floorTexC.tex.repeat.set(14, 10);

  addBox(world, 14.7, 0.28, 10.7, 0, -0.15, 0, 0x16161a, { cast: false, receive: true, rough: 0.98 });
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 10),
    new THREE.MeshStandardMaterial({ map: floorTexC.tex, roughness: 1, metalness: 0 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0.002;
  floor.receiveShadow = true;
  world.add(floor);

  /* ---- 墙体（剖切模型：北 / 西为高墙，南 / 东为矮墙） ---- */
  function addWall(x1, z1, x2, z2, h, t) {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const cx = (x1 + x2) / 2;
    const cz = (z1 + z2) / 2;
    const horizontal = Math.abs(z1 - z2) < 0.001;
    const w = horizontal ? len : t;
    const d = horizontal ? t : len;
    return addBox(world, w, h, d, cx, h / 2, cz, C.wall, { edges: true, edgeMat: wallEdgeMat, rough: 1 });
  }
  // 北墙（高）、西墙（高）
  addWall(-7, -5, 7, -5, 2.05, 0.14);
  addWall(-7, -5, -7, 5, 2.05, 0.14);
  // 东墙（矮）、南墙（矮，留入口 2.2 → 3.8）
  addWall(7, -5, 7, 5, 0.95, 0.14);
  addWall(-7, 5, 2.2, 5, 0.75, 0.14);
  addWall(3.8, 5, 7, 5, 0.75, 0.14);
  // F / F 背后 的隔墙
  addWall(-5.3, -3.15, -0.7, -3.15, 1.62, 0.14);

  /* ---- 入口地垫 ---- */
  const matC = makeCanvasTexture(512, 192, function (g, w, h) {
    g.fillStyle = "#B33A2A";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(250,250,248,0.55)";
    g.lineWidth = 2;
    g.strokeRect(12, 12, w - 24, h - 24);
    g.fillStyle = "#FAFAF8";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = '700 54px "Noto Sans SC", "Microsoft YaHei", sans-serif';
    g.fillText("入口  ENTRANCE", w / 2, h / 2 - 14);
    g.font = '500 24px "JetBrains Mono", monospace';
    g.fillStyle = "rgba(250,250,248,0.8)";
    g.fillText("SALTART SPACE · 2027", w / 2, h / 2 + 44);
  });
  const matPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(1.55, 0.58),
    new THREE.MeshBasicMaterial({ map: matC.tex })
  );
  matPlane.rotation.x = -Math.PI / 2;
  matPlane.position.set(3.0, 0.012, 4.55);
  world.add(matPlane);

  /* ---- 地面字母标识 ---- */
  function floorLetter(letter, x, z, size) {
    const c = makeCanvasTexture(256, 256, function (g) {
      g.clearRect(0, 0, 256, 256);
      g.fillStyle = "rgba(26,26,26,0.2)";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.font = '900 ' + (letter.length > 1 ? 104 : 176) + 'px Georgia, "Times New Roman", serif';
      g.fillText(letter, 128, 136);
    });
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(size, size),
      new THREE.MeshBasicMaterial({ map: c.tex, transparent: true, depthWrite: false })
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.016, z);
    world.add(m);
  }
  floorLetter("A", -5.65, -1.1, 1.1);
  floorLetter("B", -5.6, 2.6, 1.1);
  floorLetter("C", 5.55, 0.9, 1.0);
  floorLetter("D", -1.4, 0.55, 1.0);
  floorLetter("E", 5.35, -4.15, 1.1);
  floorLetter("F", -4.55, -2.35, 1.0);
  floorLetter("FB", -4.65, -4.1, 0.95);

  /* ---- B 项目介绍 ---- */
  const gB = new THREE.Group();
  world.add(gB);
  const bScreen = makeCanvasTexture(640, 360, function (g, w, h) {
    g.fillStyle = "#141417";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#B33A2A";
    g.fillRect(46, 46, 16, 16);
    g.fillStyle = "rgba(250,250,248,0.56)";
    g.font = '500 19px "JetBrains Mono", monospace';
    g.fillText("SALT OF LIFE / 2026 — 2027", 76, 61);
    g.fillStyle = "#FAFAF8";
    g.font = '900 82px "Noto Serif SC", "Songti SC", "SimSun", serif';
    g.fillText("生命之盐", 44, 178);
    g.fillStyle = "rgba(250,250,248,0.62)";
    g.font = '400 23px "Noto Sans SC", "Microsoft YaHei", sans-serif';
    g.fillText("项目简介 · 时间线 · 驻留与艺术家", 46, 232);
    g.fillText("研究路线与地图 · 授权文献 · 公共活动", 46, 266);
    g.strokeStyle = "rgba(250,250,248,0.2)";
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(46, 298);
    g.lineTo(w - 46, 298);
    g.stroke();
    g.fillStyle = "#B33A2A";
    g.fillRect(46, 312, 152, 5);
    g.fillStyle = "rgba(250,250,248,0.35)";
    g.fillRect(206, 312, 388, 5);
  });
  addBox(gB, 0.07, 0.96, 1.68, -6.89, 1.17, 2.5, C.ink, { edges: true, zone: "B", rough: 0.55 });
  const bFace = new THREE.Mesh(
    new THREE.PlaneGeometry(1.56, 0.86),
    new THREE.MeshBasicMaterial({ map: bScreen.tex })
  );
  bFace.rotation.y = Math.PI / 2;
  bFace.position.set(-6.85, 1.17, 2.5);
  bFace.userData.zone = "B";
  pickables.push(bFace);
  gB.add(bFace);
  // 二维码立牌
  addBox(gB, 0.36, 0.6, 0.36, -6.68, 0.3, 3.92, C.paper, { edges: true, zone: "B" });
  addBox(gB, 0.26, 0.02, 0.18, -6.68, 0.62, 3.9, C.red, { rotX: -0.45, zone: "B" });

  /* ---- A 作品对话 · 柜架 ---- */
  const gA = new THREE.Group();
  world.add(gA);
  addBox(gA, 0.58, 0.82, 2.75, -6.64, 0.41, -1.1, C.paper, { edges: true, zone: "A" });
  addBox(gA, 0.025, 0.06, 2.75, -6.34, 0.74, -1.1, C.red, { zone: "A" });
  // 柜面陈列
  addBox(gA, 0.32, 0.05, 0.42, -6.62, 0.845, -0.42, C.red, { zone: "A" });
  addBox(gA, 0.34, 0.1, 0.26, -6.66, 0.87, -1.9, C.ink, { zone: "A" });
  addBox(gA, 0.26, 0.28, 0.26, -6.62, 0.96, -1.2, C.paper, { edges: true, zone: "A" });
  addBox(gA, 0.3, 0.04, 0.22, -6.58, 0.84, -0.85, C.paper, { edges: true, zone: "A" });
  // 墙面作品（西墙内侧）
  addBox(gA, 0.05, 0.98, 0.72, -6.89, 1.5, -1.75, C.red, { edges: true, zone: "A" });
  addBox(gA, 0.05, 0.8, 0.6, -6.89, 1.42, -0.86, C.ink, { edges: true, zone: "A" });
  addBox(gA, 0.05, 0.68, 0.48, -6.89, 1.36, -0.08, C.paper, { edges: true, zone: "A" });

  /* ---- D 主交互桌 ---- */
  const gD = new THREE.Group();
  world.add(gD);
  addBox(gD, 2.05, 0.07, 0.92, -1.4, 0.755, 1.55, C.paper, { edges: true, zone: "D" });
  [[-2.3, 1.14], [-0.5, 1.14], [-2.3, 1.96], [-0.5, 1.96]].forEach(function (p) {
    addBox(gD, 0.07, 0.72, 0.07, p[0], 0.36, p[1], C.ink, { zone: "D" });
  });
  // 凳子
  function stool(x, z) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.46, 20), stdMat(C.ink, 0.7));
    m.position.set(x, 0.23, z);
    m.castShadow = true;
    m.receiveShadow = true;
    m.userData.zone = "D";
    pickables.push(m);
    gD.add(m);
  }
  stool(-2.05, 2.42);
  stool(-0.75, 2.42);
  // 桌面：卡片 + 平板
  addBox(gD, 0.24, 0.025, 0.32, -1.92, 0.805, 1.55, C.red, { zone: "D" });
  addBox(gD, 0.24, 0.04, 0.32, -1.64, 0.812, 1.68, C.paper, { edges: true, zone: "D" });
  addBox(gD, 0.22, 0.02, 0.3, -1.4, 0.803, 1.42, C.ink, { zone: "D" });
  addBox(gD, 0.3, 0.022, 0.22, -0.82, 0.805, 1.4, C.ink, { zone: "D" });
  addBox(gD, 0.3, 0.022, 0.22, -0.74, 0.805, 1.72, C.ink, { zone: "D" });
  addBox(gD, 0.25, 0.004, 0.17, -0.82, 0.82, 1.4, C.paper, { zone: "D", cast: false });
  addBox(gD, 0.25, 0.004, 0.17, -0.74, 0.82, 1.72, C.paper, { zone: "D", cast: false });

  /* ---- C 靠墙备选 ---- */
  const gC = new THREE.Group();
  world.add(gC);
  addBox(gC, 0.5, 0.78, 1.5, 6.68, 0.39, 0.9, C.paper, { edges: true, zone: "C" });
  addBox(gC, 0.28, 0.022, 0.2, 6.6, 0.795, 0.55, C.ink, { zone: "C" });
  addBox(gC, 0.24, 0.004, 0.16, 6.58, 0.81, 0.55, C.paper, { zone: "C", cast: false });
  addBox(gC, 0.22, 0.06, 0.3, 6.6, 0.81, 1.26, C.red, { zone: "C" });

  /* ---- E 影像重现 ---- */
  const gE = new THREE.Group();
  world.add(gE);
  addBox(gE, 2.62, 1.47, 0.07, 3.2, 1.39, -4.9, C.ink, { edges: true, zone: "E", rough: 0.55 });
  const eCycles = [
    { no: "CH. 01", t: "问题", s: "从一句话开始" },
    { no: "CH. 02", t: "照片 / 视频", s: "已授权的影像与短镜头" },
    { no: "CH. 03", t: "转场", s: "问题 — 照片 / 视频 — 转场" },
  ];
  let eIdx = 0;
  const eScreen = makeCanvasTexture(768, 408, function () {});
  function drawScreenE() {
    const g = eScreen.ctx;
    const w = eScreen.w;
    const h = eScreen.h;
    const c = eCycles[eIdx % eCycles.length];
    g.fillStyle = "#131315";
    g.fillRect(0, 0, w, h);
    // 细线框
    g.strokeStyle = "rgba(250,250,248,0.14)";
    g.lineWidth = 1;
    g.strokeRect(18, 18, w - 36, h - 36);
    g.fillStyle = "#B33A2A";
    g.fillRect(44, 44, 14, 14);
    g.fillStyle = "rgba(250,250,248,0.58)";
    g.font = '500 20px "JetBrains Mono", monospace';
    g.fillText("E / 影像重现 · " + c.no, 70, 57);
    g.fillStyle = "#FAFAF8";
    g.font = '900 112px "Noto Serif SC", "Songti SC", "SimSun", serif';
    g.fillText(c.t, 42, 236);
    g.fillStyle = "rgba(250,250,248,0.6)";
    g.font = '400 27px "Noto Sans SC", "Microsoft YaHei", sans-serif';
    g.fillText(c.s, 46, 290);
    // 章节进度
    for (let i = 0; i < 3; i++) {
      g.fillStyle = i === eIdx % 3 ? "#B33A2A" : "rgba(250,250,248,0.2)";
      g.fillRect(46 + i * 96, h - 54, 82, 5);
    }
    eScreen.tex.needsUpdate = true;
  }
  drawScreenE();
  const eFace = new THREE.Mesh(
    new THREE.PlaneGeometry(2.46, 1.3),
    new THREE.MeshBasicMaterial({ map: eScreen.tex })
  );
  eFace.position.set(3.2, 1.39, -4.86);
  eFace.userData.zone = "E";
  pickables.push(eFace);
  gE.add(eFace);
  // 长凳
  addBox(gE, 1.9, 0.42, 0.5, 3.2, 0.21, -2.2, C.paper, { edges: true, zone: "E" });

  /* ---- F 驻留回顾（隔墙南面） ---- */
  const gF = new THREE.Group();
  world.add(gF);
  function dotBoard(cx, seed) {
    addBox(gF, 1.55, 1.02, 0.06, cx, 0.95, -3.05, C.paper, { edges: true, zone: "F" });
    addBox(gF, 1.55, 0.05, 0.02, cx, 1.41, -3.012, C.red, { zone: "F", cast: false });
    const dotGeo = new THREE.CylinderGeometry(0.048, 0.048, 0.016, 18);
    for (let i = 0; i < 12; i++) {
      const red = (i * 7 + seed * 3) % 4 === 0;
      const m = new THREE.Mesh(dotGeo, stdMat(red ? C.red : C.ink, 0.6));
      m.rotation.x = Math.PI / 2;
      m.position.set(cx - 0.55 + (i % 4) * 0.37 + ((i * seed) % 3) * 0.03, 1.22 - Math.floor(i / 4) * 0.3 - ((i * seed) % 2) * 0.04, -3.008);
      m.userData.zone = "F";
      pickables.push(m);
      gF.add(m);
    }
  }
  dotBoard(-4.1, 1);
  dotBoard(-2.0, 2);
  // 翻页卡矮台
  addBox(gF, 1.0, 0.55, 0.4, -3.0, 0.275, -2.55, C.paper, { edges: true, zone: "F" });
  addBox(gF, 0.32, 0.05, 0.24, -3.22, 0.575, -2.55, C.red, { zone: "F" });
  addBox(gF, 0.32, 0.05, 0.24, -2.82, 0.575, -2.55, C.ink, { zone: "F" });

  /* ---- FB 可能的以后（隔墙北侧通道） ---- */
  const gFB = new THREE.Group();
  world.add(gFB);
  addBox(gFB, 1.35, 0.74, 0.42, -3.2, 0.37, -4.55, C.paper, { edges: true, zone: "FB" });
  // 立牌 / 明信片板
  addBox(gFB, 0.05, 0.96, 0.05, -3.72, 1.02, -4.72, C.ink, { zone: "FB" });
  addBox(gFB, 0.05, 0.96, 0.05, -2.68, 1.02, -4.72, C.ink, { zone: "FB" });
  addBox(gFB, 0.94, 0.6, 0.05, -3.2, 1.18, -4.72, C.paper, { edges: true, zone: "FB" });
  addBox(gFB, 0.18, 0.24, 0.014, -3.44, 1.19, -4.688, C.red, { rotZ: 0.05, zone: "FB" });
  addBox(gFB, 0.18, 0.22, 0.014, -3.2, 1.15, -4.688, C.ink, { rotZ: -0.04, zone: "FB" });
  addBox(gFB, 0.18, 0.24, 0.014, -2.96, 1.2, -4.688, C.red, { rotZ: -0.09, zone: "FB" });
  addBox(gFB, 0.26, 0.02, 0.2, -3.55, 0.75, -4.55, C.red, { zone: "FB" });
  addBox(gFB, 0.26, 0.04, 0.2, -3.18, 0.76, -4.56, C.paper, { edges: true, zone: "FB" });

  /* ---- 点位高亮环 ---- */
  const rings = {};
  ORDER.forEach(function (id) {
    const a = ANCHORS[id];
    const r = a.ring[2];
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(r, r + 0.075, 64),
      new THREE.MeshBasicMaterial({ color: C.red, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(a.ring[0], 0.028, a.ring[1]);
    ring.visible = false;
    world.add(ring);
    rings[id] = ring;
  });

  /* ---- 三维标签（HTML 叠加，带重叠避让） ---- */
  const labelItems = [];
  function makeLabel(id) {
    const s = STATIONS[id];
    const el = doc.createElement("button");
    el.type = "button";
    el.className = "hlabel";
    el.setAttribute("data-zone", id);
    el.setAttribute("aria-pressed", "false");
    el.setAttribute("aria-label", "查看点位 " + (id === "FB" ? "F 背后" : id) + "：" + s.name);
    el.innerHTML = '<span class="hl-l">' + (id === "FB" ? "F后" : id) + '</span><span class="hl-n">' + s.name + "</span>";
    el.addEventListener("click", function () {
      stopTourByUser();
      if (labelModeWalk()) selectStation(id, { focus: false });
      else selectStation(id, { focus: true });
    });
    labelsEl.appendChild(el);
    labelItems.push({
      id: id,
      el: el,
      w: 72,
      h: 24,
      anchor: new THREE.Vector3(ANCHORS[id].label[0], ANCHORS[id].label[1], ANCHORS[id].label[2]),
    });
  }
  ORDER.forEach(makeLabel);
  function labelModeWalk() {
    return mode === "walk";
  }
  function measureLabels() {
    for (let i = 0; i < labelItems.length; i++) {
      const item = labelItems[i];
      const prev = item.el.style.display;
      item.el.style.display = "";
      item.w = item.el.offsetWidth || item.w;
      item.h = item.el.offsetHeight || item.h;
      item.el.style.display = prev;
    }
  }
  measureLabels();

  const _v = new THREE.Vector3();
  function updateLabels() {
    if (!labelItems.length) return;
    const w = frame.clientWidth;
    const h = frame.clientHeight;
    // 选中项优先显示，其余按创建顺序；重叠时隐藏后者（点位条仍可访问）
    const list = [];
    if (panelZone) {
      for (let i = 0; i < labelItems.length; i++) {
        if (labelItems[i].id === panelZone) list.push(labelItems[i]);
      }
    }
    for (let i = 0; i < labelItems.length; i++) {
      if (labelItems[i].id !== panelZone) list.push(labelItems[i]);
    }
    const placed = [];
    for (let i = 0; i < list.length; i++) {
      const item = list[i];
      _v.copy(item.anchor).project(camera);
      const ok = _v.z > -1 && _v.z < 1;
      let x = (_v.x * 0.5 + 0.5) * w;
      let y = (-_v.y * 0.5 + 0.5) * h;
      const lw = item.w;
      const lh = item.h;
      if (!ok || x < -60 || x > w + 60 || y < -30 || y > h + 40) {
        if (item.el.style.display !== "none") item.el.style.display = "none";
        continue;
      }
      // 贴边时把标签推回画框内，避免被裁切
      x = Math.max(lw / 2 + 6, Math.min(w - lw / 2 - 6, x));
      y = Math.max(lh + 6, Math.min(h - 4, y));
      const r = [x - lw / 2 - 4, y - lh - 4, lw + 8, lh + 8];
      let hit = false;
      for (let j = 0; j < placed.length; j++) {
        const p = placed[j];
        if (r[0] < p[0] + p[2] && r[0] + r[2] > p[0] && r[1] < p[1] + p[3] && r[1] + r[3] > p[1]) {
          hit = true;
          break;
        }
      }
      if (hit) {
        if (item.el.style.display !== "none") item.el.style.display = "none";
        continue;
      }
      placed.push(r);
      if (item.el.style.display === "none") item.el.style.display = "";
      item.el.style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0) translate(-50%,-100%)";
    }
  }

  /* ---- 视角 / 相机控制 ---- */
  let flight = null;
  let mode = "orbit";
  const savedOrbit = { p: new THREE.Vector3(), t: new THREE.Vector3() };
  const walk = { yaw: 0, pitch: -0.04, keys: { f: false, b: false, l: false, r: false }, dragging: false, lastX: 0, lastY: 0 };

  function aspectFactor() {
    const a = camera.aspect || 1.6;
    return a < 1.35 ? Math.min(2.15, 1.35 / a) : 1;
  }
  function resolveView(name) {
    const v = VIEWS[name] || VIEWS.overview;
    let k = 1;
    if (name === "overview" || name === "top") {
      k = aspectFactor();
    } else {
      const a = camera.aspect || 1.6;
      if (a < 1.15) k = Math.min(1.75, 1.15 / a);
    }
    if (k === 1) return { p: v.p.slice(), t: v.t.slice() };
    const dx = v.p[0] - v.t[0];
    const dy = v.p[1] - v.t[1];
    const dz = v.p[2] - v.t[2];
    return { p: [v.t[0] + dx * k, v.t[1] + dy * k, v.t[2] + dz * k], t: v.t.slice() };
  }
  function setCamera(pos, tgt) {
    camera.position.set(pos[0], pos[1], pos[2]);
    controls.target.set(tgt[0], tgt[1], tgt[2]);
    camera.lookAt(controls.target);
    controls.update();
  }
  function flyTo(name, dur) {
    if (mode !== "orbit") return;
    const v = resolveView(name);
    const d = dur == null ? 1050 : dur;
    if (reduced || d === 0) {
      flight = null;
      controls.enabled = true;
      setCamera(v.p, v.t);
      return;
    }
    flight = {
      p0: camera.position.clone(),
      t0: controls.target.clone(),
      p1: new THREE.Vector3(v.p[0], v.p[1], v.p[2]),
      t1: new THREE.Vector3(v.t[0], v.t[1], v.t[2]),
      start: performance.now(),
      dur: d,
    };
    controls.enabled = false;
  }

  /* ---- 第一人称漫游 ---- */
  const BLOCKERS = [
    [-5.45, -0.55, -3.42, -2.88], // 隔墙
    [-2.62, -0.18, 0.95, 2.32],   // D 桌与凳
    [-6.98, -6.2, -2.62, 0.38],   // A 柜架
    [6.22, 7.0, 0.05, 1.75],      // C 备选
    [2.12, 4.28, -2.6, -1.8],     // E 长凳
    [-3.65, -2.35, -2.82, -2.28], // F 矮台
    [-3.95, -2.45, -4.85, -4.25], // FB 桌
  ];
  function blocked(x, z) {
    if (x < -6.42 || x > 6.42 || z < -4.42 || z > 4.42) return true;
    const r = 0.27;
    for (let i = 0; i < BLOCKERS.length; i++) {
      const b = BLOCKERS[i];
      if (x > b[0] - r && x < b[1] + r && z > b[2] - r && z < b[3] + r) return true;
    }
    return false;
  }
  function applyLook() {
    camera.rotation.order = "YXZ";
    camera.rotation.set(walk.pitch, walk.yaw, 0);
  }
  function resetWalkKeys() {
    walk.keys.f = walk.keys.b = walk.keys.l = walk.keys.r = false;
  }
  function enterWalk() {
    if (mode === "walk") return;
    flight = null;
    savedOrbit.p.copy(camera.position);
    savedOrbit.t.copy(controls.target);
    mode = "walk";
    controls.enabled = false;
    camera.position.set(3.0, 1.58, 4.12);
    walk.yaw = 0;
    walk.pitch = -0.05;
    applyLook();
    resetWalkKeys();
    doc.body.classList.add("walk-on");
    if (btnWalk) {
      btnWalk.classList.add("is-on");
      btnWalk.textContent = "退出漫游";
    }
    if (walkPad) walkPad.hidden = false;
    setHint("W A S D / 方向键移动 · 拖拽环视 · 点击点位");
    closePanel();
  }
  function exitWalk() {
    if (mode !== "walk") return;
    mode = "orbit";
    walk.dragging = false;
    resetWalkKeys();
    camera.position.copy(savedOrbit.p);
    controls.target.copy(savedOrbit.t);
    camera.lookAt(controls.target);
    controls.enabled = true;
    controls.update();
    doc.body.classList.remove("walk-on");
    if (btnWalk) {
      btnWalk.classList.remove("is-on");
      btnWalk.textContent = "漫游";
    }
    if (walkPad) walkPad.hidden = true;
    setHint("拖拽旋转 · 滚轮缩放 · 点击点位查看");
    closePanel();
  }
  function updateWalk(dt) {
    if (mode !== "walk") return;
    const fwd = (walk.keys.f ? 1 : 0) - (walk.keys.b ? 1 : 0);
    const strafe = (walk.keys.r ? 1 : 0) - (walk.keys.l ? 1 : 0);
    if (!fwd && !strafe) return;
    const len = Math.hypot(fwd, strafe) || 1;
    const sin = Math.sin(walk.yaw);
    const cos = Math.cos(walk.yaw);
    const speed = 2.5 * dt;
    const mx = ((-sin * fwd + cos * strafe) / len) * speed;
    const mz = ((-cos * fwd - sin * strafe) / len) * speed;
    const nx = camera.position.x + mx;
    if (!blocked(nx, camera.position.z)) camera.position.x = nx;
    const nz = camera.position.z + mz;
    if (!blocked(camera.position.x, nz)) camera.position.z = nz;
    applyLook();
  }

  const KEYMAP = {
    KeyW: "f", ArrowUp: "f",
    KeyS: "b", ArrowDown: "b",
    KeyA: "l", ArrowLeft: "l",
    KeyD: "r", ArrowRight: "r",
  };
  doc.addEventListener("keydown", function (e) {
    if (mode !== "walk") return;
    const t = e.target;
    if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return;
    const k = KEYMAP[e.code];
    if (!k) return;
    walk.keys[k] = true;
    e.preventDefault();
  });
  doc.addEventListener("keyup", function (e) {
    if (mode !== "walk") return;
    const k = KEYMAP[e.code];
    if (k) walk.keys[k] = false;
  });
  if (walkPad) {
    Array.prototype.slice.call(walkPad.querySelectorAll("button")).forEach(function (b) {
      const dir = b.getAttribute("data-move");
      const on = function (e) {
        e.preventDefault();
        walk.keys[dir] = true;
        try { b.setPointerCapture(e.pointerId); } catch (err) {}
      };
      const off = function () { walk.keys[dir] = false; };
      b.addEventListener("pointerdown", on);
      b.addEventListener("pointerup", off);
      b.addEventListener("pointercancel", off);
      b.addEventListener("pointerleave", off);
      b.addEventListener("contextmenu", function (e) { e.preventDefault(); });
    });
  }

  /* ---- 指针：选择 / 漫游环视 ---- */
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  let down = null;

  function handleClick(e) {
    const rect = canvas.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    ndc.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    ndc.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObjects(pickables, false);
    if (!hits.length) return;
    const zone = hits[0].object.userData.zone;
    if (!zone) return;
    stopTourByUser();
    selectStation(zone, { focus: mode === "orbit" });
  }

  function onPointerDown(e) {
    if (e.button != null && e.button !== 0 && mode === "walk") return;
    stopTourByUser();
    if (flight) {
      flight = null;
      controls.enabled = mode === "orbit";
      controls.update();
    }
    down = { x: e.clientX, y: e.clientY, t: performance.now(), pid: e.pointerId };
    if (mode === "walk") {
      walk.dragging = true;
      walk.lastX = e.clientX;
      walk.lastY = e.clientY;
      try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
    }
  }
  function onPointerMove(e) {
    if (mode !== "walk" || !walk.dragging) return;
    const dx = e.clientX - walk.lastX;
    const dy = e.clientY - walk.lastY;
    walk.lastX = e.clientX;
    walk.lastY = e.clientY;
    walk.yaw -= dx * 0.0042;
    walk.pitch = Math.max(-1.0, Math.min(0.55, walk.pitch - dy * 0.0036));
    applyLook();
  }
  function onPointerUp(e) {
    if (mode === "walk" && walk.dragging) {
      walk.dragging = false;
      try { canvas.releasePointerCapture(e.pointerId); } catch (err) {}
    }
    if (!down) return;
    const moved = Math.hypot(e.clientX - down.x, e.clientY - down.y);
    const dt = performance.now() - down.t;
    const same = e.pointerId === down.pid;
    down = null;
    if (same && moved < 6 && dt < 550) handleClick(e);
  }
  canvas.addEventListener("pointerdown", onPointerDown);
  canvas.addEventListener("pointermove", onPointerMove);
  canvas.addEventListener("pointerup", onPointerUp);
  canvas.addEventListener("pointercancel", function () { down = null; walk.dragging = false; });
  canvas.addEventListener("contextmenu", function (e) { e.preventDefault(); });

  /* ---- 尺寸 / 可见性 / 渲染循环 ---- */
  function resize() {
    const w = frame.clientWidth;
    const h = frame.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    measureLabels();
  }

  let running = false;
  let rafId = 0;
  let visible = true;
  let lastT = 0;

  function frameLoop(now) {
    if (!running) return;
    rafId = requestAnimationFrame(frameLoop);
    const dt = Math.min(0.05, lastT ? (now - lastT) / 1000 : 0.016);
    lastT = now;

    if (flight) {
      const k = Math.min(1, (now - flight.start) / flight.dur);
      const e = 1 - Math.pow(1 - k, 3);
      camera.position.lerpVectors(flight.p0, flight.p1, e);
      controls.target.lerpVectors(flight.t0, flight.t1, e);
      camera.lookAt(controls.target);
      if (k >= 1) {
        flight = null;
        controls.enabled = mode === "orbit";
        controls.update();
      }
    } else if (mode === "walk") {
      updateWalk(dt);
    } else {
      controls.update();
    }

    // 选中环脉动
    const sel = panelZone;
    ORDER.forEach(function (id) {
      const ring = rings[id];
      const on = sel === id;
      ring.visible = on;
      if (on) {
        if (reduced) {
          ring.material.opacity = 0.9;
          ring.scale.setScalar(1);
        } else {
          const p = 0.5 + 0.5 * Math.sin(now * 0.0032);
          ring.material.opacity = 0.62 + 0.33 * p;
          ring.scale.setScalar(1 + 0.035 * p);
        }
      }
    });

    renderer.render(scene, camera);
    updateLabels();
  }

  // E 屏幕循环用独立计时器，避免与渲染时间混在一起
  let eTimer = 0;
  function startETimer() {
    if (eTimer) return;
    eTimer = setInterval(function () {
      if (!visible || doc.hidden) return;
      eIdx = (eIdx + 1) % eCycles.length;
      drawScreenE();
    }, 3400);
  }

  function startLoop() {
    if (running || !visible || doc.hidden) return;
    running = true;
    lastT = 0;
    rafId = requestAnimationFrame(frameLoop);
  }
  function stopLoop() {
    running = false;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = 0;
  }

  resize();
  const ov = resolveView("overview");
  setCamera(ov.p, ov.t);
  resize();

  if ("ResizeObserver" in window) {
    new ResizeObserver(function () {
      resize();
    }).observe(frame);
  } else {
    window.addEventListener("resize", resize);
  }

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        visible = en.isIntersecting;
        if (visible) startLoop();
        else stopLoop();
      });
    }, { threshold: 0.05 }).observe(frame);
  } else {
    visible = true;
  }
  doc.addEventListener("visibilitychange", function () {
    if (doc.hidden) stopLoop();
    else if (visible) startLoop();
  });

  // 字体加载后重绘屏幕文字并重新量测标签
  if (doc.fonts && doc.fonts.ready && doc.fonts.ready.then) {
    doc.fonts.ready.then(function () {
      drawScreenE();
      measureLabels();
    });
  }

  startLoop();
  startETimer();
  if (fallbackEl) fallbackEl.hidden = true;
  frame.classList.add("hall-ready");

  /* ---- 对外 API ---- */
  impl = {
    isReady: true,
    walkActive: function () { return mode === "walk"; },
    enterWalk: enterWalk,
    exitWalk: exitWalk,
    overview: function () {
      flight = null;
      controls.enabled = mode === "orbit";
      flyTo("overview");
    },
    top: function () {
      flight = null;
      controls.enabled = mode === "orbit";
      flyTo("top");
    },
    select: function (id, opts) {
      opts = opts || {};
      if (!id) return;
      if (opts.focus && mode === "orbit") {
        const key = VIEWS[id] ? id : "overview";
        flyTo(key);
      }
    },
  };

  return true;
}

/* ---------------------------------------------------------------------------
   4. 启动
   --------------------------------------------------------------------------- */
buildDock();
let ok = false;
try {
  ok = initScene();
} catch (err) {
  console.warn("[hall] scene init failed:", err);
  ok = false;
}
if (!ok) showFallback();
