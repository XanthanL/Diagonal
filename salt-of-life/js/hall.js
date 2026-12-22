/* ============================================================================
   生命之盐 · 展厅云版本 — Three.js 可探索空间模型
   按 SaltArt Space 实测平面图搭建：开间 3300 × 进深 5600 mm，隔墙距入口 1850，
   隔墙长 2100 / 西侧通道宽 1200；暖纸模型 / 墨线建筑 / 品牌红点位。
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
    dock: "网站",
    title: "项目介绍 · 网站",
    place: "入口区东墙 · 网站屏幕",
    desc: "东墙入口区的网站屏幕投放互动网站，作为展览的数字延伸和长期档案库；现场配二维码，观众可用手机访问。",
    content:
      "项目简介、按时间顺序的时间线、驻留计划与艺术家、研究路线与地图、经授权文献、编辑后的摄影与视频、公共活动记录、MMPC 通俗介绍、展览信息与远程资源。公共网站与受限研究数据分离——原始访谈、可识别参与者记录和机密材料不公开。",
    interact: "屏幕浏览、扫码进入网站；非记录浏览。",
  },
  A: {
    idx: "02",
    name: "平板与实物",
    dock: "平板与实物",
    title: "作品对话 · 平板与实物",
    place: "西墙中段 · 平板与实物展台",
    desc: "陈列部分作品、明信片、已授权二创作品与日常物实物。从日常物中提取元素——风扇、菜叶、泡菜坛、盐袋、竹筐、天车、厂门、柚子、照片等，融合各艺术家作品思想与地方记忆，形成多个「物件故事」。",
    content: "部分作品、明信片、已授权二创作品与日常物元素卡；可自由取阅、上手看。",
    interact: "二维码、问题卡；观看、取阅、选卡。",
  },
  D: {
    idx: "02",
    name: "互动竖屏",
    dock: "互动竖屏",
    title: "作品对话 · 互动竖屏",
    place: "西墙北段 · 落地竖屏",
    desc: "观众自由选取日常物小卡，放置到交互装置，或按卡面编号 / 二维码进入竖屏、平板或手机页面，选择故事模板，接续、反驳或跳过前序匿名片段，共同完成故事叙述。",
    content:
      "日常物小卡 + 互动竖屏 / 平板 / 手机。首期以「预置素材 + 基础文本选项」为稳妥版；AI 生成内容仅作叙事提示与视觉转场，需标注「AI 辅助」，不作为研究证据，不默认保存。",
    interact: "选卡 — 放置 / 编号 — 竖屏或手机接续故事 — 可选保存。观众可跳过问题、不录音、不提交个人信息。",
  },
  C: {
    idx: "02",
    name: "靠墙备选",
    dock: "靠墙备选",
    title: "作品对话 · 靠墙备选",
    place: "主厅东墙靠隔墙处 · 靠墙小台",
    desc: "日常物小卡 + 平板，作为低流量 / 高峰分流 / 设备备份。",
    content: "与互动竖屏相同的选卡与叙述流程，靠墙布置，不占中央通道。",
    interact: "选卡、平板叙述，可跳过。",
  },
  E: {
    idx: "03",
    name: "影像重现",
    dock: "循环大屏",
    title: "影像重现 · 循环大屏",
    place: "北墙居中 · 循环大屏",
    desc: "北墙居中的循环大屏播放已授权影像和短镜头，采用章节式循环：问题 — 照片 / 视频 — 转场。",
    content:
      "风格保持温和、浪漫、平稳、抽象、模糊、笼统；可参考梦核、里世界、亚空间，但避免很土、过度猎奇，或让视觉冲击压过内容。视频之间保留特色转场。",
    interact: "暂不设置；默认语音回答可跳过，非记录模式。配字幕、耳机或分时外放，避免高人流噪音。",
  },
  F: {
    idx: "04",
    name: "驻留回顾",
    dock: "驻留回顾",
    title: "驻留回顾",
    place: "隔墙背面 + 东墙上段（墙面照片）",
    desc: "以翻页卡加圆点贴纸形成匿名、低门槛的回顾互动，重现选取的考察地点与 2026 年的驻留活动；东墙上段墙面照片作为驻留记录一并呈现。",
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
    place: "隔墙正面 · 面向入口的未来出口",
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

/* 房间坐标（米）：x ∈ [-1.65, 1.65] 西→东；z ∈ [-2.8, 2.8] 北→南（入口在南 +z） */
const ROOM = { w: 3.3, d: 5.6 };
const PARTITION_Z = 0.95;   // 隔墙中心线（距入口 1850 mm）
const GAP_X = -0.45;        // 隔墙西端（西侧通道宽 1200 mm）

/* 视角：目标 -> 机位 */
const VIEWS = {
  overview: { p: [-4.5, 5.3, 7.0], t: [0.05, 0.3, -0.35] },
  top: { p: [0, 12.6, 1.3], t: [0, 0, -0.05] },
  B: { p: [-0.75, 1.85, 2.09], t: [1.55, 1.15, 1.78] },
  A: { p: [0.35, 1.6, 0.5], t: [-1.35, 0.76, -0.95] },
  D: { p: [0.95, 2.15, -0.35], t: [-1.42, 1.02, -2.25] },
  C: { p: [-0.45, 2.0, 0.78], t: [1.4, 0.72, 0.11] },
  E: { p: [0.11, 1.85, 0.45], t: [0.11, 1.58, -2.72] },
  F: { p: [0.62, 1.75, -1.15], t: [0.62, 1.22, 0.86] },
  FB: { p: [0.68, 1.85, 3.0], t: [0.6, 1.2, 1.02] },
};

/* 机位锚点（三维标签与点位高亮环）：ring = [x, z, radius] */
const ANCHORS = {
  A: { label: [-1.42, 1.22, -0.95], ring: [-0.95, -0.95, 0.42] },
  B: { label: [1.42, 2.0, 1.78], ring: [0.92, 1.78, 0.42] },
  C: { label: [1.36, 1.06, 0.11], ring: [0.95, 0.11, 0.4] },
  D: { label: [-1.42, 2.0, -2.25], ring: [-0.92, -2.25, 0.42] },
  E: { label: [0.11, 2.18, -2.66], ring: [0.11, -1.95, 0.5] },
  F: { label: [0.45, 1.72, 0.84], ring: [0.45, 0.3, 0.45] },
  FB: { label: [0.82, 1.72, 1.04], ring: [0.95, 1.42, 0.4] },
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
const btnExplore = doc.getElementById("btn-explore");
const deckOn = doc.documentElement.classList.contains("deck");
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
      '<p class="hp-note">仅作线索预览；现场在竖屏 / 平板 / 手机上接续、反驳或跳过前序匿名片段，不默认保存。</p>' +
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
if (btnExplore) {
  btnExplore.addEventListener("click", function () {
    if (!impl || !impl.isReady) return;
    if (impl.walkActive && impl.walkActive()) impl.exitWalk();
    else impl.toggleGate();
  });
}

doc.addEventListener("keydown", function (e) {
  if (e.key !== "Escape") return;
  if (impl && impl.walkActive && impl.walkActive()) {
    impl.exitWalk();
    return;
  }
  if (panel && !panel.hidden) { closePanel(); return; }
  if (tour) { endTour(); return; }
  if (impl && impl.gateOn && impl.gateOn()) impl.setGate(false);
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
  const camera = new THREE.PerspectiveCamera(36, 1, 0.05, 80);
  camera.rotation.order = "YXZ";

  const controls = new OrbitControls(camera, canvas);
  controls.enableDamping = true;
  controls.dampingFactor = 0.075;
  controls.minDistance = 0.9;
  controls.maxDistance = 26;
  controls.minPolarAngle = 0.08;
  controls.maxPolarAngle = Math.PI * 0.485;
  controls.screenSpacePanning = true;
  controls.addEventListener("start", function () {
    stopTourByUser();
  });

  /* 缩放推进模式：默认把滚轮 / 拖拽让给翻层，点「自由探索」才由 3D 接管 */
  let gate = !deckOn;
  let sceneOn = true;
  if (deckOn) {
    const hallScene = frame.closest("[data-scene]");
    sceneOn = !!hallScene && hallScene.classList.contains("is-front");
  }
  controls.enabled = gate;
  if (canvas) canvas.style.touchAction = gate ? "none" : "pan-y";

  /* ---- 灯光 ---- */
  scene.add(new THREE.HemisphereLight(0xfff6ea, 0x2a2a34, 1.2));
  const sun = new THREE.DirectionalLight(0xfff1df, 2.45);
  sun.position.set(4.5, 9, 6);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  sun.shadow.camera.left = -4.5;
  sun.shadow.camera.right = 4.5;
  sun.shadow.camera.top = 5.5;
  sun.shadow.camera.bottom = -5.5;
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 26;
  sun.shadow.bias = -0.0005;
  sun.shadow.normalBias = 0.015;
  scene.add(sun);
  const fill = new THREE.DirectionalLight(0xd8e0ff, 0.85);
  fill.position.set(-5, 6, -6);
  scene.add(fill);
  const fill2 = new THREE.DirectionalLight(0xfff1e2, 0.5);
  fill2.position.set(-3, 5, 6);
  scene.add(fill2);

  /* ---- 材质 / 工具 ---- */
  const C = {
    paper: 0xfafaf8,
    wall: 0xf1efe9,
    ink: 0x1a1a1a,
    red: 0xb33a2a,
    dark: 0x242428,
    grey: 0xcfc9bd,
    steel: 0x8f9aa6,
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
  const wallEdgeMat = new THREE.LineBasicMaterial({ color: 0x1a1a1a, transparent: true, opacity: 0.55 });
  const inkEdgeMat = new THREE.LineBasicMaterial({ color: 0x1a1a1a, transparent: true, opacity: 0.5 });

  const world = new THREE.Group();
  scene.add(world);
  const pickables = [];

  function addBox(parent, w, h, d, x, y, z, color, opts) {
    opts = opts || {};
    const geo = new THREE.BoxGeometry(w, h, d);
    const m = new THREE.Mesh(geo, opts.material || stdMat(color, opts.rough));
    m.position.set(x, y, z);
    if (opts.rotX) m.rotation.x = opts.rotX;
    if (opts.rotY) m.rotation.y = opts.rotY;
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

  function makePlane(parent, w, h, tex, x, y, z, rotY, zone) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex }));
    m.position.set(x, y, z);
    if (rotY) m.rotation.y = rotY;
    if (zone) {
      m.userData.zone = zone;
      pickables.push(m);
    }
    parent.add(m);
    return m;
  }

  /* ---- 地面 / 底座 ---- */
  const floorTexC = makeCanvasTexture(256, 256, function (g) {
    g.fillStyle = "#FAFAF8";
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = "rgba(26,26,26,0.09)";
    g.lineWidth = 3;
    g.strokeRect(0, 0, 256, 256);
  });
  floorTexC.tex.wrapS = THREE.RepeatWrapping;
  floorTexC.tex.wrapT = THREE.RepeatWrapping;
  floorTexC.tex.repeat.set(6, 10);

  addBox(world, ROOM.w + 0.72, 0.2, ROOM.d + 0.72, 0, -0.11, 0, 0x15151a, { cast: false, receive: true, rough: 0.98 });
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(ROOM.w, ROOM.d),
    new THREE.MeshStandardMaterial({ map: floorTexC.tex, roughness: 1, metalness: 0 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = 0.002;
  floor.receiveShadow = true;
  world.add(floor);

  /* ---- 墙体（剖切模型：北 / 东为高墙，西 / 南为矮剖切墙） ---- */
  const WALL_H = 2.55;
  // 北墙（高，内表面 z = -2.8）
  addBox(world, ROOM.w + 0.28, WALL_H, 0.14, 0, WALL_H / 2, -2.87, C.wall, { edges: true, edgeMat: wallEdgeMat, rough: 1 });
  // 东墙（高，内表面 x = 1.65；承载墙面照片与网站屏）
  addBox(world, 0.14, WALL_H, ROOM.d + 0.28, 1.72, WALL_H / 2, 0, C.wall, { edges: true, edgeMat: wallEdgeMat, rough: 1 });
  // 西墙（剖切矮墙，内表面 x = -1.65）
  addBox(world, 0.14, 0.72, ROOM.d, -1.72, 0.36, 0, C.wall, { edges: true, edgeMat: wallEdgeMat, rough: 1 });
  // 南墙（剖切矮墙，入口门洞 x ∈ [-0.28, 0.82]，宽 1.1 m）
  addBox(world, 1.44, 0.42, 0.14, -1.0, 0.21, 2.87, C.wall, { edges: true, edgeMat: wallEdgeMat, rough: 1 });
  addBox(world, 0.9, 0.42, 0.14, 1.27, 0.21, 2.87, C.wall, { edges: true, edgeMat: wallEdgeMat, rough: 1 });
  // 隔墙：x ∈ [-0.45, 1.65]，z = 0.95，厚 0.10，通高 2.55（与北 / 东墙同高）
  addBox(world, 2.1, WALL_H, 0.1, 0.6, WALL_H / 2, PARTITION_Z, C.wall, { edges: true, edgeMat: wallEdgeMat, rough: 1 });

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
    new THREE.PlaneGeometry(1.05, 0.4),
    new THREE.MeshBasicMaterial({ map: matC.tex })
  );
  matPlane.rotation.x = -Math.PI / 2;
  matPlane.position.set(0.27, 0.012, 2.56);
  world.add(matPlane);

  /* ---- 地面动线（按平面图：入口 → 向西 → 穿 1.2 m 通道 → 主厅中部） ---- */
  const routeC = makeCanvasTexture(660, 1120, function (g, w, h) {
    g.clearRect(0, 0, w, h);
    function P(x, z) {
      return [((x + ROOM.w / 2) / ROOM.w) * w, ((z + ROOM.d / 2) / ROOM.d) * h];
    }
    const pts = [
      [0.27, 2.58], [0.27, 1.42], [-0.95, 1.42], [-0.95, 0.30],
      [-0.72, -0.30], [0.02, -0.48], [0.02, -1.2],
    ];
    g.strokeStyle = "rgba(179,58,42,0.92)";
    g.lineWidth = 7;
    g.lineJoin = "round";
    g.setLineDash([16, 12]);
    g.beginPath();
    pts.forEach(function (p, i) {
      const q = P(p[0], p[1]);
      if (i === 0) g.moveTo(q[0], q[1]);
      else g.lineTo(q[0], q[1]);
    });
    g.stroke();
    g.setLineDash([]);
    const end = P(0.02, -1.2);
    g.fillStyle = "rgba(179,58,42,0.95)";
    g.beginPath();
    g.moveTo(end[0], end[1] - 18);
    g.lineTo(end[0] - 11, end[1] + 6);
    g.lineTo(end[0] + 11, end[1] + 6);
    g.closePath();
    g.fill();
  });
  const routePlane = new THREE.Mesh(
    new THREE.PlaneGeometry(ROOM.w, ROOM.d),
    new THREE.MeshBasicMaterial({ map: routeC.tex, transparent: true, depthWrite: false })
  );
  routePlane.rotation.x = -Math.PI / 2;
  routePlane.position.set(0, 0.014, 0);
  world.add(routePlane);

  /* ---- D 互动竖屏（西墙北段，落地竖屏） ---- */
  const gD = new THREE.Group();
  world.add(gD);
  const dScreen = makeCanvasTexture(420, 1120, function () {});
  function drawScreenD() {
    const g = dScreen.ctx;
    const w = dScreen.w;
    const h = dScreen.h;
    g.fillStyle = "#141417";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#B33A2A";
    g.fillRect(28, 32, 12, 12);
    g.fillStyle = "rgba(250,250,248,0.56)";
    g.font = '500 17px "JetBrains Mono", monospace';
    g.fillText("D / 互动竖屏 · 作品对话", 50, 44);
    g.fillStyle = "#FAFAF8";
    g.font = '900 64px "Noto Serif SC", "Songti SC", "SimSun", serif';
    g.fillText("作品", 28, 130);
    g.fillText("对话", 28, 200);
    g.fillStyle = "rgba(250,250,248,0.6)";
    g.font = '400 21px "Noto Sans SC", "Microsoft YaHei", sans-serif';
    g.fillText("选一张日常物卡，接续一段故事", 28, 242);
    const cards = [
      ["01", "风扇 × 菜叶", "#B33A2A", "#FAFAF8"],
      ["02", "泡菜坛 × 花", "#FAFAF8", "#1A1A1A"],
      ["03", "竹筐 × 盐袋", "#26262b", "#FAFAF8"],
      ["04", "天车 × 高射炮", "#FAFAF8", "#1A1A1A"],
      ["05", "厂门 / 照片", "#26262b", "#FAFAF8"],
      ["06", "柚子 × 老街", "#B33A2A", "#FAFAF8"],
    ];
    cards.forEach(function (c, i) {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = 28 + col * 194;
      const y = 272 + row * 196;
      g.fillStyle = c[2];
      g.fillRect(x, y, 170, 176);
      g.strokeStyle = "rgba(26,26,26,0.2)";
      g.lineWidth = 1.5;
      g.strokeRect(x, y, 170, 176);
      g.fillStyle = c[3];
      g.font = '500 16px "JetBrains Mono", monospace';
      g.globalAlpha = 0.6;
      g.fillText(c[0], x + 16, y + 32);
      g.globalAlpha = 1;
      g.font = '600 21px "Noto Sans SC", "Microsoft YaHei", sans-serif';
      const parts = c[1].split(" ");
      parts.forEach(function (p, k) {
        g.fillText(p, x + 16, y + 112 + k * 32);
      });
    });
    g.strokeStyle = "rgba(250,250,248,0.18)";
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(28, h - 112);
    g.lineTo(w - 28, h - 112);
    g.stroke();
    g.fillStyle = "rgba(250,250,248,0.72)";
    g.font = '500 19px "Noto Sans SC", "Microsoft YaHei", sans-serif';
    g.fillText("选卡 — 放置 — 接续故事", 28, h - 68);
    g.fillStyle = "rgba(250,250,248,0.4)";
    g.font = '400 16px "Noto Sans SC", "Microsoft YaHei", sans-serif';
    g.fillText("非记录浏览 · 可跳过 · 不提交个人信息", 28, h - 38);
    dScreen.tex.needsUpdate = true;
  }
  drawScreenD();
  // 屏体：贴西墙内侧，朝东（+x）
  addBox(gD, 0.07, 1.74, 0.66, -1.5, 1.08, -2.25, C.ink, { edges: true, zone: "D", rough: 0.55 });
  makePlane(gD, 0.58, 1.6, dScreen.tex, -1.46, 1.08, -2.25, Math.PI / 2, "D");
  // 底座
  addBox(gD, 0.4, 0.1, 0.5, -1.47, 0.05, -2.25, C.ink, { zone: "D", rough: 0.7 });

  /* ---- A 平板与实物（西墙中段展台） ---- */
  const gA = new THREE.Group();
  world.add(gA);
  addBox(gA, 0.46, 0.78, 1.12, -1.36, 0.39, -0.95, C.paper, { edges: true, zone: "A" });
  addBox(gA, 0.02, 0.05, 1.12, -1.12, 0.68, -0.95, C.red, { zone: "A", cast: false });
  // 台面平板（两块）
  addBox(gA, 0.26, 0.02, 0.2, -1.42, 0.79, -1.35, C.ink, { rotY: 0.1, zone: "A", rough: 0.5 });
  addBox(gA, 0.22, 0.004, 0.16, -1.42, 0.802, -1.35, C.paper, { rotY: 0.1, zone: "A", cast: false });
  addBox(gA, 0.26, 0.02, 0.2, -1.35, 0.79, -0.52, C.ink, { rotY: -0.08, zone: "A", rough: 0.5 });
  addBox(gA, 0.22, 0.004, 0.16, -1.35, 0.802, -0.52, C.paper, { rotY: -0.08, zone: "A", cast: false });
  // 明信片与卡片
  addBox(gA, 0.17, 0.01, 0.22, -1.25, 0.786, -1.02, C.red, { rotY: 0.22, zone: "A", cast: false });
  addBox(gA, 0.16, 0.01, 0.2, -1.31, 0.792, -0.85, C.paper, { rotY: -0.14, zone: "A", edges: true, cast: false });
  // 实物小件：坛、盒、册
  const jar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 0.17, 18), stdMat(C.red, 0.7));
  jar.position.set(-1.45, 0.865, -0.7);
  jar.castShadow = true;
  jar.userData.zone = "A";
  pickables.push(jar);
  gA.add(jar);
  addBox(gA, 0.12, 0.16, 0.14, -1.47, 0.86, -1.62, C.ink, { zone: "A", edges: true });
  addBox(gA, 0.22, 0.035, 0.18, -1.28, 0.8, -0.72, C.grey, { zone: "A", rotY: 0.3 });

  /* ---- E 影像重现（北墙居中循环大屏） ---- */
  const gE = new THREE.Group();
  world.add(gE);
  addBox(gE, 1.52, 0.9, 0.07, 0.11, 1.62, -2.76, C.ink, { edges: true, zone: "E", rough: 0.55 });
  const eCycles = [
    { no: "CH. 01", t: "问题", s: "从一句话开始" },
    { no: "CH. 02", t: "照片 / 视频", s: "已授权的影像与短镜头" },
    { no: "CH. 03", t: "转场", s: "问题 — 照片 / 视频 — 转场" },
  ];
  let eIdx = 0;
  const eScreen = makeCanvasTexture(768, 430, function () {});
  function drawScreenE() {
    const g = eScreen.ctx;
    const w = eScreen.w;
    const h = eScreen.h;
    const c = eCycles[eIdx % eCycles.length];
    g.fillStyle = "#131315";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(250,250,248,0.14)";
    g.lineWidth = 1;
    g.strokeRect(18, 18, w - 36, h - 36);
    g.fillStyle = "#B33A2A";
    g.fillRect(44, 40, 14, 14);
    g.fillStyle = "rgba(250,250,248,0.58)";
    g.font = '500 20px "JetBrains Mono", monospace';
    g.fillText("E / 影像重现 · " + c.no, 70, 53);
    g.fillStyle = "#FAFAF8";
    g.font = '900 108px "Noto Serif SC", "Songti SC", "SimSun", serif';
    g.fillText(c.t, 42, 232);
    g.fillStyle = "rgba(250,250,248,0.6)";
    g.font = '400 26px "Noto Sans SC", "Microsoft YaHei", sans-serif';
    g.fillText(c.s, 46, 288);
    for (let i = 0; i < 3; i++) {
      g.fillStyle = i === eIdx % 3 ? "#B33A2A" : "rgba(250,250,248,0.2)";
      g.fillRect(46 + i * 96, h - 54, 82, 5);
    }
    eScreen.tex.needsUpdate = true;
  }
  drawScreenE();
  makePlane(gE, 1.4, 0.78, eScreen.tex, 0.11, 1.62, -2.72, 0, "E");

  /* ---- 墙面照片（东墙上段，z -2.53 → -0.59，作为 F 驻留回顾的一部分） ---- */
  const gP = new THREE.Group();
  world.add(gP);
  function photoTex(kind) {
    return makeCanvasTexture(320, 400, function (g, w, h) {
      if (kind === 0) {
        g.fillStyle = "#d9d2c4";
        g.fillRect(0, 0, w, h);
        g.fillStyle = "#1a1a1a";
        g.fillRect(0, h * 0.62, w, h * 0.12);
        g.strokeStyle = "#b33a2a";
        g.lineWidth = 10;
        g.beginPath();
        g.arc(w * 0.62, h * 0.36, 78, Math.PI * 0.15, Math.PI * 1.15);
        g.stroke();
        g.fillStyle = "rgba(26,26,26,0.25)";
        g.fillRect(0, 0, w, 16);
      } else if (kind === 1) {
        g.fillStyle = "#b9c2cc";
        g.fillRect(0, 0, w, h);
        g.fillStyle = "rgba(250,250,248,0.7)";
        for (let i = 0; i < 4; i++) g.fillRect(28, 40 + i * 86, w - 56 - (i % 2) * 60, 46);
        g.fillStyle = "#1a1a1a";
        g.fillRect(w - 60, 0, 60, h);
      } else if (kind === 2) {
        g.fillStyle = "#fafaf8";
        g.fillRect(0, 0, w, h);
        g.fillStyle = "#b33a2a";
        g.beginPath();
        g.arc(w * 0.42, h * 0.46, 86, 0, Math.PI * 2);
        g.fill();
        g.strokeStyle = "#1a1a1a";
        g.lineWidth = 6;
        g.beginPath();
        g.moveTo(0, h * 0.8);
        g.lineTo(w, h * 0.62);
        g.stroke();
      } else {
        g.fillStyle = "#3c3a42";
        g.fillRect(0, 0, w, h);
        g.fillStyle = "#e8dfd0";
        g.fillRect(30, 40, w - 60, h * 0.46);
        g.fillStyle = "#b33a2a";
        g.fillRect(30, h * 0.66, w * 0.42, 46);
        g.fillStyle = "rgba(250,250,248,0.5)";
        g.fillRect(w * 0.62, h * 0.78, w * 0.28, 8);
      }
    }).tex;
  }
  const photoTexes = [photoTex(0), photoTex(1), photoTex(2), photoTex(3)];
  function addPhoto(z, y, w, h, texIdx) {
    addBox(gP, 0.025, h, w, 1.636, y, z, C.paper, { edges: true, zone: "F", cast: false });
    makePlane(gP, w - 0.07, h - 0.07, photoTexes[texIdx % photoTexes.length], 1.62, y, z, -Math.PI / 2, "F");
  }
  addPhoto(-2.28, 1.66, 0.5, 0.62, 0);
  addPhoto(-1.72, 1.78, 0.44, 0.5, 1);
  addPhoto(-1.72, 1.22, 0.44, 0.42, 2);
  addPhoto(-1.14, 1.58, 0.56, 0.74, 3);
  addPhoto(-0.76, 1.44, 0.34, 0.46, 0);

  /* ---- B 项目介绍（入口区东墙 · 网站屏幕） ---- */
  const gB = new THREE.Group();
  world.add(gB);
  const bScreen = makeCanvasTexture(620, 820, function () {});
  function drawScreenB() {
    const g = bScreen.ctx;
    const w = bScreen.w;
    const h = bScreen.h;
    g.fillStyle = "#FAFAF8";
    g.fillRect(0, 0, w, h);
    // 顶栏
    g.fillStyle = "#B33A2A";
    g.fillRect(34, 34, 12, 12);
    g.fillStyle = "#1A1A1A";
    g.font = '700 17px "JetBrains Mono", monospace';
    g.fillText("SALT OF LIFE", 56, 46);
    g.fillStyle = "rgba(26,26,26,0.55)";
    g.font = '500 14px "JetBrains Mono", monospace';
    g.textAlign = "right";
    g.fillText("2026 / 2027", w - 34, 46);
    g.textAlign = "left";
    g.strokeStyle = "rgba(26,26,26,0.2)";
    g.lineWidth = 1;
    g.beginPath();
    g.moveTo(34, 66);
    g.lineTo(w - 34, 66);
    g.stroke();
    // 标题
    g.fillStyle = "#1A1A1A";
    g.font = '900 56px "Noto Serif SC", "Songti SC", "SimSun", serif';
    g.fillText("日常物、记忆", 32, 146);
    g.fillText("与未竟的对话", 32, 212);
    g.fillStyle = "rgba(26,26,26,0.62)";
    g.font = '400 18px "Noto Sans SC", "Microsoft YaHei", sans-serif';
    g.fillText("生命之盐 · 项目回顾展", 34, 250);
    g.fillText("2027.02.06 — 03.05 · 自贡 SaltArt Space", 34, 278);
    // 导航
    g.fillStyle = "#B33A2A";
    g.fillRect(34, 306, 552, 3);
    g.fillStyle = "#1A1A1A";
    g.font = '500 15px "JetBrains Mono", "Noto Sans SC", sans-serif';
    const nav = ["项目", "时间线", "艺术家", "路线与地图", "文献", "活动"];
    let nx = 34;
    nav.forEach(function (n) {
      g.fillText(n, nx, 340);
      nx += g.measureText(n).width + 26;
    });
    // 时间线
    const rows = [
      ["2026.03", "生命之盐 1.0 · 驻留启动"],
      ["2026.07", "材料实验 · 物件故事"],
      ["2026.10", "重走盐路 · 社区工作坊"],
      ["2026.12", "公开展览与论坛"],
    ];
    rows.forEach(function (r, i) {
      const y = 404 + i * 78;
      g.fillStyle = "#B33A2A";
      g.fillRect(34, y - 14, 8, 8);
      g.fillStyle = "#1A1A1A";
      g.font = '500 15px "JetBrains Mono", monospace';
      g.fillText(r[0], 56, y - 4);
      g.font = '500 21px "Noto Sans SC", "Microsoft YaHei", sans-serif';
      g.fillText(r[1], 56, y + 26);
      g.strokeStyle = "rgba(26,26,26,0.14)";
      g.beginPath();
      g.moveTo(34, y + 46);
      g.lineTo(w - 34, y + 46);
      g.stroke();
    });
    // 底栏
    g.fillStyle = "#1A1A1A";
    g.fillRect(0, h - 62, w, 62);
    g.fillStyle = "#FAFAF8";
    g.font = '500 15px "JetBrains Mono", monospace';
    g.fillText("SALT OF LIFE / PUBLIC ARCHIVE", 34, h - 24);
    g.fillStyle = "#B33A2A";
    g.fillRect(w - 60, h - 36, 26, 8);
    bScreen.tex.needsUpdate = true;
  }
  drawScreenB();
  // 立式大屏：屏体 + 屏面（朝西 / -x）+ 立柱底座
  addBox(gB, 0.08, 1.24, 0.96, 1.56, 1.14, 1.78, C.ink, { edges: true, zone: "B", rough: 0.55 });
  makePlane(gB, 0.9, 1.16, bScreen.tex, 1.518, 1.14, 1.78, -Math.PI / 2, "B");
  addBox(gB, 0.14, 0.5, 0.5, 1.56, 0.25, 1.78, C.ink, { zone: "B", rough: 0.7 });
  addBox(gB, 0.3, 0.03, 0.7, 1.56, 0.015, 1.78, C.ink, { zone: "B", cast: false });

  /* ---- F 驻留回顾（隔墙背面：圆点板 + 翻页卡矮台） ---- */
  const gF = new THREE.Group();
  world.add(gF);
  function dotTitleTex(text) {
    return makeCanvasTexture(512, 84, function (g, w, h) {
      g.clearRect(0, 0, w, h);
      g.fillStyle = "#1A1A1A";
      g.textAlign = "center";
      g.textBaseline = "middle";
      g.font = '600 28px "Noto Sans SC", "Microsoft YaHei", sans-serif';
      g.fillText(text, w / 2, h / 2 + 2);
    }).tex;
  }
  function dotBoard(cx, seed, title) {
    const bw = 0.74;
    addBox(gF, bw, 0.86, 0.05, cx, 1.14, 0.865, C.paper, { edges: true, zone: "F" });
    addBox(gF, bw, 0.045, 0.015, cx, 1.545, 0.836, C.red, { zone: "F", cast: false });
    const titlePlane = new THREE.Mesh(
      new THREE.PlaneGeometry(bw - 0.1, ((bw - 0.1) * 84) / 512),
      new THREE.MeshBasicMaterial({ map: dotTitleTex(title), transparent: true })
    );
    titlePlane.position.set(cx, 1.455, 0.837);
    titlePlane.rotation.y = Math.PI;
    gF.add(titlePlane);
    const dotGeo = new THREE.CylinderGeometry(0.042, 0.042, 0.016, 18);
    for (let i = 0; i < 12; i++) {
      const red = (i * 7 + seed * 3) % 4 === 0;
      const m = new THREE.Mesh(dotGeo, stdMat(red ? C.red : C.ink, 0.6));
      m.rotation.x = Math.PI / 2;
      m.position.set(cx - 0.24 + (i % 4) * 0.16, 1.28 - Math.floor(i / 4) * 0.2, 0.834);
      m.userData.zone = "F";
      pickables.push(m);
      gF.add(m);
    }
  }
  dotBoard(-0.04, 1, "驻留考察 · 你想去 / 记得的地点");
  dotBoard(0.86, 2, "驻留活动 · 你想参与的活动");
  // 翻页卡矮台（贴隔墙北面）
  addBox(gF, 0.76, 0.55, 0.32, 0.4, 0.275, 0.71, C.paper, { edges: true, zone: "F" });
  addBox(gF, 0.26, 0.05, 0.22, 0.24, 0.575, 0.68, C.red, { zone: "F" });
  addBox(gF, 0.26, 0.05, 0.22, 0.56, 0.575, 0.68, C.ink, { zone: "F" });

  /* ---- FB 可能的以后（隔墙正面，朝入口 +z） ---- */
  const gFB = new THREE.Group();
  world.add(gFB);
  addBox(gFB, 1.3, 0.84, 0.04, 0.55, 1.16, 1.02, C.paper, { edges: true, zone: "FB" });
  const fbTitle = makeCanvasTexture(512, 84, function (g, w, h) {
    g.clearRect(0, 0, w, h);
    g.fillStyle = "#1A1A1A";
    g.textAlign = "center";
    g.textBaseline = "middle";
    g.font = '600 24px "Noto Sans SC", "Microsoft YaHei", sans-serif';
    g.fillText("可能的以后 · 数字记忆明信片", w / 2, h / 2 + 2);
  });
  const fbTitlePlane = new THREE.Mesh(
    new THREE.PlaneGeometry(1.14, (1.14 * 84) / 512),
    new THREE.MeshBasicMaterial({ map: fbTitle.tex, transparent: true })
  );
  fbTitlePlane.position.set(0.55, 1.48, 1.041);
  gFB.add(fbTitlePlane);
  // 板上明信片小样
  addBox(gFB, 0.17, 0.22, 0.012, 0.14, 1.12, 1.047, C.red, { rotZ: 0.05, zone: "FB", cast: false });
  addBox(gFB, 0.17, 0.2, 0.012, 0.38, 1.1, 1.047, C.ink, { rotZ: -0.04, zone: "FB", cast: false });
  addBox(gFB, 0.17, 0.22, 0.012, 0.62, 1.13, 1.047, C.paper, { rotZ: 0.08, zone: "FB", edges: true, cast: false });
  addBox(gFB, 0.17, 0.2, 0.012, 0.86, 1.1, 1.047, C.red, { rotZ: -0.07, zone: "FB", cast: false });
  addBox(gFB, 0.17, 0.21, 0.012, 1.08, 1.12, 1.047, C.ink, { rotZ: 0.04, zone: "FB", cast: false });

  /* ---- C 靠墙备选（主厅东墙靠隔墙处） ---- */
  const gC = new THREE.Group();
  world.add(gC);
  addBox(gC, 0.44, 0.76, 0.9, 1.43, 0.38, 0.11, C.paper, { edges: true, zone: "C" });
  addBox(gC, 0.02, 0.05, 0.9, 1.2, 0.66, 0.11, C.red, { zone: "C", cast: false });
  addBox(gC, 0.26, 0.022, 0.2, 1.43, 0.775, -0.12, C.ink, { rotY: 0.08, zone: "C", rough: 0.5 });
  addBox(gC, 0.22, 0.004, 0.16, 1.43, 0.788, -0.12, C.paper, { rotY: 0.08, zone: "C", cast: false });
  addBox(gC, 0.16, 0.012, 0.22, 1.43, 0.772, 0.28, C.red, { rotY: -0.14, zone: "C", cast: false });
  addBox(gC, 0.16, 0.012, 0.2, 1.4, 0.778, 0.41, C.paper, { rotY: 0.1, zone: "C", edges: true, cast: false });

  /* ---- 原有展架（入口区西南角，按平面图保留） ---- */
  const gS = new THREE.Group();
  world.add(gS);
  addBox(gS, 1.3, 0.95, 0.3, -0.95, 0.475, 2.62, C.paper, { edges: true });
  addBox(gS, 1.26, 0.03, 0.02, -0.95, 0.48, 2.47, C.red, { cast: false });
  addBox(gS, 1.26, 0.02, 0.02, -0.95, 0.78, 2.47, C.ink, { cast: false });
  // 架上小册
  addBox(gS, 0.22, 0.04, 0.18, -1.36, 0.97, 2.6, C.red);
  addBox(gS, 0.2, 0.05, 0.18, -1.08, 0.975, 2.6, C.ink);
  addBox(gS, 0.22, 0.03, 0.18, -0.78, 0.965, 2.6, C.paper, { edges: true });
  addBox(gS, 0.2, 0.06, 0.16, -0.5, 0.98, 2.62, C.grey);

  /* ---- 点位高亮环 ---- */
  const rings = {};
  ORDER.forEach(function (id) {
    const a = ANCHORS[id];
    const r = a.ring[2];
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(r, r + 0.06, 64),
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
    el.setAttribute("aria-label", "查看点位 " + id + "：" + s.name);
    el.innerHTML = '<span class="hl-l">' + id + '</span><span class="hl-n">' + s.name + "</span>";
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

  function syncInteract() {
    controls.enabled = gate && mode === "orbit" && !flight;
    if (canvas) canvas.style.touchAction = gate ? "none" : "pan-y";
    if (deckOn) doc.body.classList.toggle("hall-live", gate);
    if (btnExplore) {
      btnExplore.classList.toggle("is-on", gate);
      btnExplore.textContent = gate ? "退出探索" : "自由探索";
    }
  }
  function deckHint() {
    return gate ? "拖拽旋转 · 滚轮缩放 · 点击点位查看" : "点击点位查看 · 点「自由探索」可拖拽 / 缩放";
  }
  function setGate(on) {
    gate = !!on;
    syncInteract();
    if (mode !== "walk") setHint(deckHint());
  }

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
      if (a < 1.15) k = Math.min(1.6, 1.15 / a);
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
      syncInteract();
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
    [-0.52, 1.72, 0.87, 1.07],     // 隔墙
    [0.0, 0.82, 0.53, 0.9],        // F 翻页卡矮台
    [-1.7, -1.24, -2.66, -1.86],   // D 互动竖屏
    [-1.7, -1.04, -1.55, -0.35],   // A 平板与实物展台
    [1.13, 1.7, -0.39, 0.61],      // C 靠墙备选
    [1.34, 1.7, 1.25, 2.31],       // B 网站屏
    [-1.7, -0.25, 2.42, 2.9],      // 原有展架
  ];
  function blocked(x, z) {
    if (x < -1.48 || x > 1.48 || z < -2.62 || z > 2.62) return true;
    const r = 0.22;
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
    if (deckOn) { gate = true; syncInteract(); }
    else controls.enabled = false;
    camera.position.set(0.3, 1.56, 2.5);
    walk.yaw = 0;
    walk.pitch = -0.16;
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
    if (deckOn) gate = false;
    syncInteract();
    controls.update();
    doc.body.classList.remove("walk-on");
    if (btnWalk) {
      btnWalk.classList.remove("is-on");
      btnWalk.textContent = "漫游";
    }
    if (walkPad) walkPad.hidden = true;
    setHint(deckHint());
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
    const speed = 2.0 * dt;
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
      syncInteract();
      controls.update();
    }
    down = { x: e.clientX, y: e.clientY, t: performance.now(), pid: e.pointerId };
    if (mode === "walk" && gate) {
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
        syncInteract();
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
    if (running || !visible || doc.hidden || !sceneOn) return;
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
    else if (visible && sceneOn) startLoop();
  });

  /* 缩放推进：只有展厅这一层在前台时才渲染，滚走即停 */
  doc.addEventListener("deck:scene", function (e) {
    sceneOn = !!(e.detail && e.detail.hall);
    if (sceneOn) {
      resize();
      startLoop();
    } else {
      stopLoop();
    }
  });

  // 字体加载后重绘屏幕文字并重新量测标签
  if (doc.fonts && doc.fonts.ready && doc.fonts.ready.then) {
    doc.fonts.ready.then(function () {
      drawScreenE();
      drawScreenD();
      drawScreenB();
      measureLabels();
    });
  }

  syncInteract();
  if (deckOn) setHint(deckHint());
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
    gateOn: function () { return gate; },
    setGate: setGate,
    toggleGate: function () { setGate(!gate); },
    overview: function () {
      flight = null;
      syncInteract();
      flyTo("overview");
    },
    top: function () {
      flight = null;
      syncInteract();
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
