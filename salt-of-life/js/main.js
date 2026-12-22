/* 生命之盐 · 项目回顾展 — 页面交互（无依赖）
   含「缩放推进」滚动（zoom scroll）：每一层固定在视口，滚动进度驱动
   入场（深处 → 迎面）/ 离场（穿过镜头）的缩放与淡入淡出，信息逐层替换。 */
(function () {
  "use strict";

  var doc = document;
  var root = doc.documentElement;

  root.classList.remove("no-js");

  /* ---------- 顶栏：滚动态 / 移动端菜单 / 目录高亮 ---------- */
  var bar = doc.getElementById("topbar");
  var nav = doc.getElementById("nav");
  var menuBtn = doc.getElementById("menu-btn");
  var navLinks = nav ? Array.prototype.slice.call(nav.querySelectorAll("a")) : [];
  var sectionIds = ["origin", "hall", "zones", "mmpc", "ethics", "postcard"];
  var sections = sectionIds.map(function (id) { return doc.getElementById(id); }).filter(Boolean);
  var mqReduce = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null;

  function setMenu(open) {
    if (!bar || !menuBtn) return;
    bar.classList.toggle("open", open);
    menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    menuBtn.textContent = open ? "关闭" : "菜单";
  }

  if (menuBtn) {
    menuBtn.addEventListener("click", function () {
      setMenu(!bar.classList.contains("open"));
    });
  }
  if (nav) {
    nav.addEventListener("click", function (e) {
      if (e.target && e.target.closest && e.target.closest("a")) setMenu(false);
    });
  }
  doc.addEventListener("click", function (e) {
    if (!bar || !bar.classList.contains("open")) return;
    if (!e.target.closest || !e.target.closest("#topbar")) setMenu(false);
  });

  function setNavCurrent(current) {
    navLinks.forEach(function (a) {
      var href = a.getAttribute("href") || "";
      var on = current && href === "#" + current;
      a.classList.toggle("is-active", !!on);
      if (on) a.setAttribute("aria-current", "true");
      else a.removeAttribute("aria-current");
    });
  }

  /* ---------------------------- 缩放推进（zoom scroll） ---------------------------- */
  var scenes = Array.prototype.slice.call(doc.querySelectorAll("[data-scene]"));
  var spacer = doc.querySelector("[data-deck-spacer]");
  var deckOn = scenes.length > 1 && !!spacer && !(mqReduce && mqReduce.matches);

  function pad2(n) { return n < 10 ? "0" + n : "" + n; }

  function initDeck() {
    var N = scenes.length;
    var W = 0.34;          /* 每层入场 / 被覆盖的过渡宽度（单位：视口高） */
    var T = [];            /* 每层落定位置：滚到 T[i] 时第 i 层完全占满视口 */
    var acc = 0;
    for (var i = 0; i < N; i++) {
      T[i] = acc;
      var sp = parseFloat(scenes[i].getAttribute("data-span"));
      if (!(sp > 0)) sp = 1;
      acc += sp;
    }
    var uMax = T[N - 1] + 0.35; /* 末层落定后再留一点停留 */

    root.classList.add("deck");
    if (history && "scrollRestoration" in history) history.scrollRestoration = "manual";

    var rail = doc.getElementById("deck-rail");
    var prevBtn = doc.getElementById("deck-prev");
    var nextBtn = doc.getElementById("deck-next");
    var idxEl = doc.getElementById("deck-idx");
    var totalEl = doc.getElementById("deck-total");
    var hint = doc.getElementById("deck-hint");
    var ticks = [];
    if (totalEl) totalEl.textContent = pad2(N);

    if (rail) {
      scenes.forEach(function (el, i) {
        var b = doc.createElement("button");
        b.type = "button";
        b.className = "deck-tick";
        var label = el.getAttribute("data-label") || ("第 " + (i + 1) + " 层");
        b.setAttribute("aria-label", "跳到 " + label);
        b.title = label;
        var mark = doc.createElement("i");
        b.appendChild(mark);
        b.addEventListener("click", function () { goTo(i); });
        rail.appendChild(b);
        ticks.push(b);
      });
    }

    var vh = 0;
    var curFront = -1;

    function clamp01(x) { return x <= 0 ? 0 : x >= 1 ? 1 : x; }
    function smooth(x) { x = clamp01(x); return x * x * (3 - 2 * x); }
    function easeOutCubic(x) { x = clamp01(x); var y = 1 - x; return 1 - y * y * y; }

    function currentY() { return window.pageYOffset || root.scrollTop || 0; }

    function frontIndex(u) {
      var f = 0;
      for (var i = 0; i < N; i++) {
        if (u >= T[i] - W * 0.5) f = i;
      }
      return f;
    }

    function updateChrome(u, front, y) {
      /* 顶栏 / 滚动提示 / 步进按钮状态 */
      if (bar) bar.classList.toggle("scrolled", u > 0.04);
      if (hint) hint.classList.toggle("is-off", u > 0.12);
      root.classList.toggle("deck-top", u < 0.1);
      if (prevBtn) prevBtn.disabled = y <= 2;
      if (nextBtn) nextBtn.disabled = u >= T[N - 1] - 0.02;
      if (front === curFront) return;
      curFront = front;
      var chapter = scenes[front].getAttribute("data-chapter") || "";
      setNavCurrent(chapter);
      if (idxEl) idxEl.textContent = pad2(front + 1);
      ticks.forEach(function (t, i) { t.classList.toggle("is-on", i === front); });
      doc.dispatchEvent(new CustomEvent("deck:scene", {
        detail: { index: front, id: scenes[front].id, hall: scenes[front].id === "hall" }
      }));
    }

    function apply() {
      if (!vh) return;
      var y = currentY();
      var u = y / vh;
      var front = frontIndex(u);

      for (var i = 0; i < N; i++) {
        var el = scenes[i];
        var rawA = i === 0 ? 1 : (u - (T[i] - W)) / W;      /* 本层入场进度 0→1 */
        var rawC = i === N - 1 ? 0 : (u - (T[i + 1] - W)) / W; /* 下一层入场进度（本层被覆盖）0→1 */
        var on = (i === 0 || rawA > 0) && (i === N - 1 || rawC < 1);
        var isFront = i === front;

        el.classList.toggle("is-on", on);
        el.classList.toggle("is-front", isFront);
        if ("inert" in el) el.inert = !isFront;

        if (!on) {
          if (el._deckT) {
            el.style.transform = "";
            el.style.opacity = "";
            el._deckT = 0;
          }
          continue;
        }
        var scale, op;
        if (rawC > 0) {
          /* 被下一层迎面覆盖：略向镜头推进，让位给新层 */
          scale = 1 + 0.08 * smooth(rawC);
          op = 1;
        } else if (rawA < 1) {
          /* 入场：从深处（更小）放大到满屏，快速显影后落定 */
          scale = 0.72 + 0.28 * easeOutCubic(smooth(rawA));
          op = smooth(Math.min(1, rawA * 2.2));
        } else {
          scale = 1;
          op = 1;
        }
        el._deckT = 1;
        el.style.transform = "translate3d(0,0,0) scale(" + scale.toFixed(4) + ")";
        el.style.opacity = op.toFixed(3);
      }

      updateChrome(u, front, y);
    }

    function onScroll() {
      /* scroll 事件本身已按帧限流；直接同步算，避免低帧率下 rAF 排队把上一帧的状态留在屏幕上 */
      apply();
    }

    function indexForId(id) {
      if (!id) return -1;
      var el = doc.getElementById(id);
      if (!el || !el.closest) return -1;
      var sc = el.closest("[data-scene]");
      if (!sc) return -1;
      return scenes.indexOf(sc);
    }

    function goTo(i, instant) {
      i = Math.max(0, Math.min(N - 1, i));
      var y = Math.round(T[i] * vh);
      if (instant) window.scrollTo(0, y);
      else window.scrollTo({ top: y, behavior: "smooth" });
    }

    function stepNext() {
      var u = currentY() / vh;
      for (var i = 1; i < N; i++) {
        if (T[i] > u + 0.06) { goTo(i); return; }
      }
      goTo(N - 1);
    }

    function stepPrev() {
      var u = currentY() / vh;
      if (u > T[N - 1]) u = T[N - 1];
      for (var i = N - 1; i >= 0; i--) {
        if (T[i] < u - 0.06) { goTo(i); return; }
      }
      goTo(0);
    }

    function layout(initial) {
      var nv = window.innerHeight || root.clientHeight || 1;
      if (initial) {
        vh = nv;
        spacer.style.height = Math.round((uMax + 1) * vh) + "px";
        var hi = location.hash ? indexForId(location.hash.slice(1)) : -1;
        var y = Math.round((hi > -1 ? T[hi] : 0) * vh);
        window.scrollTo(0, y);
      } else {
        if (nv === vh || !vh) return;
        var u = currentY() / vh;
        vh = nv;
        spacer.style.height = Math.round((uMax + 1) * vh) + "px";
        window.scrollTo(0, Math.round(u * vh));
      }
      curFront = -1;
      apply();
    }

    /* 导航 / 页内锚点 → 对应层 */
    doc.addEventListener("click", function (e) {
      var a = e.target && e.target.closest ? e.target.closest('a[href^="#"]') : null;
      if (!a) return;
      var id = (a.getAttribute("href") || "").slice(1);
      if (!id || id === "main") return;
      var idx = indexForId(id);
      if (idx < 0) return;
      e.preventDefault();
      setMenu(false);
      goTo(idx);
    });

    if (prevBtn) prevBtn.addEventListener("click", stepPrev);
    if (nextBtn) nextBtn.addEventListener("click", stepNext);

    doc.addEventListener("keydown", function (e) {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      var t = e.target;
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT" || t.isContentEditable)) return;
      if (doc.body.classList.contains("hall-live")) return;
      var k = e.key;
      if (k === "ArrowDown" || k === "PageDown") { e.preventDefault(); stepNext(); }
      else if (k === "ArrowUp" || k === "PageUp") { e.preventDefault(); stepPrev(); }
      else if (k === "Home") { e.preventDefault(); goTo(0); }
      else if (k === "End") { e.preventDefault(); goTo(N - 1); }
      else if (k === " " && !(t && /^(BUTTON|A|SUMMARY)$/.test(t.tagName))) { e.preventDefault(); stepNext(); }
    });

    var resizeTimer = 0;
    window.addEventListener("resize", function () {
      if (resizeTimer) window.clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(function () { resizeTimer = 0; layout(false); }, 90);
    });
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("load", function () { layout(false); });

    if (mqReduce) {
      var onReduceChange = function () {
        if (!mqReduce.matches) return;
        /* 切到减少动效：退出 deck，回到普通长页 */
        window.removeEventListener("scroll", onScroll);
        root.classList.remove("deck");
        scenes.forEach(function (el) {
          el.classList.remove("is-on", "is-front");
          el.style.transform = "";
          el.style.opacity = "";
          if ("inert" in el) el.inert = false;
        });
        spacer.style.height = "";
        window.scrollTo(0, 0);
      };
      if (mqReduce.addEventListener) mqReduce.addEventListener("change", onReduceChange);
      else if (mqReduce.addListener) mqReduce.addListener(onReduceChange);
    }

    layout(true);

    return { layout: function () { layout(false); } };
  }

  /* 非 deck 模式（减少动效 / 能力不足）：保留普通长页的目录高亮 */
  function updateCurrentFallback() {
    if (!sections.length) return;
    var probe = window.scrollY + window.innerHeight * 0.38;
    var current = "";
    for (var i = 0; i < sections.length; i++) {
      if (sections[i].offsetTop <= probe) current = sections[i].id;
    }
    if (window.innerHeight + window.scrollY >= doc.documentElement.scrollHeight - 4) {
      current = sectionIds[sectionIds.length - 1];
    }
    setNavCurrent(current);
  }

  if (deckOn) {
    initDeck();
  } else {
    var onPlainScroll = function () {
      if (bar) bar.classList.toggle("scrolled", window.scrollY > 10);
      updateCurrentFallback();
    };
    window.addEventListener("scroll", onPlainScroll, { passive: true });
    window.addEventListener("resize", onPlainScroll);
    onPlainScroll();
  }

  doc.addEventListener("keydown", function (e) {
    if (e.key === "Escape") setMenu(false);
  });

  /* ---------- 滚动揭示（仅普通长页模式；deck 由整层缩放入场代替） ---------- */
  var reveals = Array.prototype.slice.call(doc.querySelectorAll(".reveal"));
  if (!deckOn) {
    if (!("IntersectionObserver" in window)) {
      reveals.forEach(function (el) { el.classList.add("is-in"); });
    } else {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            io.unobserve(entry.target);
          }
        });
      }, { rootMargin: "0px 0px -7% 0px", threshold: 0.08 });
      reveals.forEach(function (el) { io.observe(el); });
    }
  }

  /* ---------- 物件卡线索 ---------- */
  var objCards = Array.prototype.slice.call(doc.querySelectorAll(".obj-card"));
  var objPanels = Array.prototype.slice.call(doc.querySelectorAll("[data-obj-panel]"));
  objCards.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var key = btn.getAttribute("data-obj");
      objCards.forEach(function (b) {
        b.setAttribute("aria-pressed", b === btn ? "true" : "false");
      });
      objPanels.forEach(function (p) {
        var on = p.getAttribute("data-obj-panel") === key;
        p.hidden = !on;
        if (on) {
          p.classList.remove("is-swap");
          void p.offsetWidth;
          p.classList.add("is-swap");
        }
      });
    });
  });

  /* ---------- 数字记忆明信片（仅本机预览） ---------- */
  var prompts = Array.prototype.slice.call(doc.querySelectorAll(".pc-prompt"));
  var pcInput = doc.getElementById("pc-text");
  var pcMake = doc.getElementById("pc-make");
  var pcCount = doc.getElementById("pc-count");
  var pcPlaceholder = doc.getElementById("pc-placeholder");
  var pcCard = doc.getElementById("postcard-card");
  var pcQuote = doc.getElementById("pcard-quote");
  var pcNo = doc.getElementById("pcard-no");
  var lastPrompt = "给未来参与者的一句话：";

  function syncPostcard() {
    if (!pcInput || !pcMake || !pcCount) return;
    var len = pcInput.value.length;
    pcCount.textContent = len + " / 90";
    pcMake.disabled = pcInput.value.trim().length === 0;
  }

  prompts.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var promptText = btn.getAttribute("data-prompt") || "";
      prompts.forEach(function (b) {
        var on = b === btn;
        b.classList.toggle("is-on", on);
        b.setAttribute("aria-pressed", on ? "true" : "false");
      });
      if (pcInput && (pcInput.value.trim() === "" || pcInput.value === lastPrompt)) {
        pcInput.value = promptText;
        syncPostcard();
      }
      lastPrompt = promptText;
      if (pcInput) pcInput.focus();
    });
  });

  if (pcInput) {
    pcInput.addEventListener("input", syncPostcard);
    syncPostcard();
  }

  if (pcMake) {
    pcMake.addEventListener("click", function () {
      if (!pcInput || !pcCard || !pcQuote) return;
      var text = pcInput.value.trim();
      if (!text) return;
      var hash = 0;
      for (var i = 0; i < text.length; i++) {
        hash = (hash * 31 + text.charCodeAt(i)) >>> 0;
      }
      if (pcQuote) pcQuote.textContent = text;
      if (pcNo) pcNo.textContent = "NO. 2027-" + String((hash % 9000) + 1000);
      if (pcPlaceholder) pcPlaceholder.hidden = true;
      pcCard.hidden = false;
      pcCard.style.animation = "none";
      void pcCard.offsetWidth;
      pcCard.style.animation = "";
    });
  }
})();
