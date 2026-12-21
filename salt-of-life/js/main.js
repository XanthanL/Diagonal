/* 生命之盐 · 项目回顾展 — 页面交互（无依赖） */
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

  function updateCurrent() {
    if (!sections.length) return;
    var probe = window.scrollY + window.innerHeight * 0.38;
    var current = "";
    for (var i = 0; i < sections.length; i++) {
      if (sections[i].offsetTop <= probe) current = sections[i].id;
    }
    if (window.innerHeight + window.scrollY >= doc.documentElement.scrollHeight - 4) {
      current = sectionIds[sectionIds.length - 1];
    }
    navLinks.forEach(function (a) {
      var href = a.getAttribute("href") || "";
      var on = current && href === "#" + current;
      a.classList.toggle("is-active", !!on);
      if (on) a.setAttribute("aria-current", "true");
      else a.removeAttribute("aria-current");
    });
  }

  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    window.requestAnimationFrame(function () {
      ticking = false;
      if (bar) bar.classList.toggle("scrolled", window.scrollY > 10);
      updateCurrent();
    });
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  onScroll();

  doc.addEventListener("keydown", function (e) {
    if (e.key === "Escape") setMenu(false);
  });

  /* ---------- 滚动揭示 ---------- */
  var reveals = Array.prototype.slice.call(doc.querySelectorAll(".reveal"));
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
