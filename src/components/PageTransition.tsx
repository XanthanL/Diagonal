"use client";

import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { useI18n } from "@/lib/i18n";
import { INTRO_MAX_MS } from "@/lib/introAssets";

type TransitionPhase = "idle" | "intro" | "cover" | "reveal";

const COVER_MS = 460; // 图板沿 SW→NE 轴压入盖满：与 CSS 的 .pt-cover 时长严格对齐
const HOLD_MS = 140; // 盖满后的短促定格，让图板上的编号与路径有一拍可读
const REVEAL_MS = 600; // 沿同一方向继续移出右上，揭开新页
// 首屏纸面的完整生命周期（280ms 定格 + 600ms 右移）由 globals.css 的 .pt-intro 独占，
// JS 只负责事后摘 class；两侧时长必须保持对齐。
const LOAD_TIMEOUT_MS = 2600; // 路由迟迟不提交时的强制揭幕上限

// 独立部署的子项目：主站 App Router 里没有对应路由，必须走整页跳转。
// 单一登记表在 src/lib/subsites.json（sync-sites.js 同步共用同一份）——新增子站改配置即可，
// 不必再动本文件，从根上消除"漏登记 → router.push 落到 404"。
import subsites from "@/lib/subsites.json";
const STANDALONE_DIRS: string[] = subsites.sites.map((s) => `/${s.dir}`);

function isStandaloneSubproject(pathname: string) {
  return STANDALONE_DIRS.some((p) => pathname === p || pathname.startsWith(p + "/"));
}

function isAssetLink(pathname: string) {
  return /\.(png|jpe?g|gif|webp|avif|svg|ico|pdf|mp4|webm|txt|json|xml|zip)$/i.test(pathname);
}

/**
 * 页间转场（不依赖 View Transitions API，保证 Chrome/Safari/Firefox 手感一致）：
 * 1. 点击站内链接 → 一块坐标图板沿 SW→NE 基准轴压入盖住旧页：12 列基线网格、
 *    一条 -45deg 结构基准线、一枚暗朱扫描刻痕；
 * 2. 路由在板下完成切换，盖满后定格一拍，让巨型编号与真实目标路径被读到；
 * 3. 板沿同一方向继续移出右上，揭开新页，新页同时上浮入场。
 * 全程只动 transform / opacity，方向连续、无回弹。视觉语言与 /plate 的 INDEX 同源：
 * 元数据前置、正交网格、零拟物装饰。
 *
 * ⚠ 首屏揭幕（intro 相位）是另一套：由 <head> 同步脚本 + CSS 动画独占，关联 hold /
 *    白屏修复 / getAnimations()。本组件只渲染 IntroRegistrationSheet 的静态 SSR DOM，
 *    不参与抬纸、不设定时器、不读语言状态 —— 语义上首屏是「校样曝光」，
 *    页间是「压印」，动作不同但共用色板与字体。
 *
 * 独立子项目先播放盖幕动画，再整页跳转（phase 停在 cover）；
 * 从子项目返回时若命中 bfcache（pageshow.persisted），重放揭幕防止图板卡屏。
 */
export function PageTransition({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { lang } = useI18n();
  const [phase, setPhase] = useState<TransitionPhase>("intro");
  // 盖满时显示的真实目标路径。元数据前置，不编造进度或序号。
  const [targetPath, setTargetPath] = useState("");
  const phaseRef = useRef<TransitionPhase>("idle");
  phaseRef.current = phase;
  const pendingHref = useRef<string | null>(null);
  const pendingExternal = useRef(false);
  const pendingRoute = useRef<string | null>(null);
  const fallbackTimer = useRef<number | null>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const pathnameRef = useRef(pathname);
  pathnameRef.current = pathname;

  useEffect(() => {
    if (phase !== "cover") return;
    if (!pendingHref.current) return;

    const timer = window.setTimeout(() => {
      // 盖幕期间可能又点了新链接：以触发时刻的 pendingHref 为准
      const href = pendingHref.current;
      if (!href) return;

      if (pendingExternal.current) {
        // 独立子项目：纸面盖住后直接离开当前文档
        window.location.assign(href);
        return;
      }

      router.push(href);
      // 兜底：RSC 迟迟不提交路由也要能自己抬开，绝不永远被纸面盖住。
      // 给到 2.6s 而不是 1s——纸面上已有「加载中」指示，慢路由应当继续盖着读作加载，
      // 抬早了会把旧页面重新露出来、随后再硬换一次，比多等一会儿更糟
      if (fallbackTimer.current) window.clearTimeout(fallbackTimer.current);
      fallbackTimer.current = window.setTimeout(() => {
        if (phaseRef.current === "cover") setPhase("reveal");
      }, LOAD_TIMEOUT_MS);
    }, COVER_MS);

    return () => window.clearTimeout(timer);
  }, [phase, router]);

  // 纸面完全盖住后，等 App Router 真正提交目标路由再揭幕；
  // 揭幕前刻意停顿 HOLD_MS，让 DIAGONAL 字标有一个可读的定格时刻
  useEffect(() => {
    if (phase !== "cover" || pendingExternal.current) return;
    const currentRoute = `${pathname}${typeof window !== "undefined" ? window.location.search : ""}`;
    if (pendingRoute.current && currentRoute === pendingRoute.current) {
      if (fallbackTimer.current) window.clearTimeout(fallbackTimer.current);
      fallbackTimer.current = window.setTimeout(() => {
        if (phaseRef.current === "cover") setPhase("reveal");
      }, HOLD_MS);
    }
  }, [phase, pathname]);

  useEffect(() => {
    if (phase !== "reveal") return;
    const timer = window.setTimeout(() => {
      setPhase("idle");
      pendingHref.current = null;
      pendingExternal.current = false;
      pendingRoute.current = null;
    }, REVEAL_MS);
    return () => window.clearTimeout(timer);
  }, [phase]);

  // 首次加载的揭幕由 CSS 动画自行完成（SSR 首帧落到纸面 / 到点自行右移），
  // 这里刻意不参与「抬纸」这件事：
  // ⚠️ 之前是 hydration 后才开始计时，手机上 bundle 解析 + hydration 常要几秒，
  //    那几秒屏幕被纸盖着（只有 z-index 更高的顶栏底栏露着）= 用户看到的白屏；
  // ⚠️ 也不能走 setPhase("reveal")：pt-reveal 的起始位置是「纸面盖满」，
  //    hydration 迟到时它会把 CSS 已经抬开的纸重新盖回去，屏幕闪一次再开。
  //    表现为「要加载挺久，手机才刷新出来」。
  // JS 现在的职责只剩一件事：动画跑完后把 pt-intro 摘掉，交还给 idle 的驻车态。
  // ⚠️ 摘早了会把正在揭幕的纸面当场撤走（半开的纸骤然消失），所以不问计时器，
  //    直接向动画本身要状态：还在跑就等 finished，跑完了就立刻 idle。
  //    两者的终态都在视口外（+travel / -travel），互换不可见 —— 这正是「迟到也不再盖回去」的关键。
  useEffect(() => {
    if (phase !== "intro") return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setPhase("idle");
      return;
    }
    const carriage = overlayRef.current?.querySelector<HTMLElement>(".pt-carriage");
    if (!carriage || typeof carriage.getAnimations !== "function") {
      setPhase("idle");
      return;
    }
    // 慢网络上 CSS 本身可能比 hydration 到得还晚：那时动画压根还没创建，
    // 不能干等到某个想象中的时刻，直接摘掉即可（纸面尚未出现，无中间态可跳）
    const running = carriage.getAnimations().filter((a) => a.playState !== "finished");
    if (!running.length) {
      setPhase("idle");
      return;
    }
    let cancelled = false;
    Promise.all(running.map((a) => a.finished.catch(() => {}))).then(() => {
      if (!cancelled) setPhase("idle");
    });
    return () => {
      cancelled = true;
    };
  }, [phase]);

  // 二次保险：<head> 同步脚本若被 CSP 拦下 / 中途抛错，data-intro-hold 可能
  // 永远留在 <html> 上，CSS 动画就一直 paused，纸面盖住整站。hydration 后无条件
  // 挂一个比脚本硬超时更晚的定时器解除 hold，让动画自己抬开。
  // ⚠️ 只解除 hold，绝不直接 setPhase("idle")：那会把「盖满」的纸当场撤走。
  useEffect(() => {
    const guard = window.setTimeout(() => {
      const d = document.documentElement;
      if (!d.hasAttribute("data-intro-hold")) return;
      d.removeAttribute("data-intro-hold");
      d.setAttribute("data-intro-ready", "1");
    }, INTRO_MAX_MS + 600);
    return () => window.clearTimeout(guard);
  }, []);

  // bfcache 修复：进入独立子项目是整页跳转，本组件冻结在 cover 相位；
  // 从子项目返回时浏览器可能从 bfcache 恢复本页（pageshow.persisted），
  // 纸面会永远盖住屏幕。此处直接重放揭幕动画露出页面。
  useEffect(() => {
    const onPageShow = (event: PageTransitionEvent) => {
      if (!event.persisted || phaseRef.current === "idle") return;
      if (fallbackTimer.current) window.clearTimeout(fallbackTimer.current);
      setPhase("reveal");
    };
    window.addEventListener("pageshow", onPageShow);
    return () => window.removeEventListener("pageshow", onPageShow);
  }, []);

  const navigate = useCallback(
    (href: string) => {
      const url = new URL(href, window.location.origin);
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const subproject = isStandaloneSubproject(url.pathname);

      if (reduced) {
        if (subproject) window.location.assign(href);
        else router.push(href);
        return;
      }

      // 独立子项目与普通站内路由走同一张纸面：
      // 普通路由在纸面盖满后切换，再等路由提交后继续右移揭幕。
      pendingHref.current = href;
      pendingExternal.current = subproject;
      pendingRoute.current = subproject ? null : `${url.pathname}${url.search}`;
      setTargetPath(url.pathname + url.search);
      setPhase("cover");
    },
    [router]
  );

  useEffect(() => {
    const onClick = (event: MouseEvent) => {
      // 交给浏览器原生的行为：新窗口 / 下载 / 修饰键 / 已 preventDefault / 后台页面
      if (
        event.defaultPrevented ||
        event.button !== 0 ||
        event.metaKey ||
        event.ctrlKey ||
        event.shiftKey ||
        event.altKey
      ) {
        return;
      }
      if (pathnameRef.current.startsWith("/admin")) return; // 后台不接前台转场

      const anchor = (event.target as Element | null)?.closest?.("a") as HTMLAnchorElement | null;
      if (!anchor) return;
      if (anchor.target && anchor.target !== "_self") return;
      if (anchor.hasAttribute("download")) return;

      const rawHref = anchor.getAttribute("href") ?? anchor.href;
      if (!rawHref || rawHref.startsWith("#")) return;

      const url = new URL(rawHref, window.location.origin);
      if (url.origin !== window.location.origin) return; // 外站不劫持
      if (isAssetLink(url.pathname)) return;

      // 同页 hash 导航（首页版块定位）保持浏览器默认行为
      if (url.pathname === window.location.pathname && url.hash) return;

      event.preventDefault();
      event.stopPropagation();
      navigate(url.href);
    };

    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [navigate]);

  return (
    <>
      {/* key 驱动 main 重挂载；data-nav 把相位交给 CSS，控制新页的入场时机。
          tabIndex=-1 让 skip-link 能把键盘焦点真正移进内容，而不只是滚动过去 */}
      <main id="main-content" tabIndex={-1} key={pathname} data-nav={phase}>
        {children}
      </main>

      {/* 首屏揭幕纸面：只在 intro 相位渲染；页间跳转走下方 .pt-impression */}
      <div
        ref={overlayRef}
        aria-hidden="true"
        className={`page-transition-overlay ${
          phase === "cover"
            ? "pt-cover"
            : phase === "reveal"
              ? "pt-reveal"
              : phase === "intro"
                ? "pt-intro"
                : ""
        }`}
      >
        {phase === "intro" && <IntroRegistrationSheet />}
        {phase !== "intro" && (
          <div className="pt-impression">
            <div className="pt-impression-sheet">
              <div className="pt-impression-cursor" />
            </div>
            <span className="pt-impression-numeral">000</span>
            <div className="pt-impression-foot">
              <span className="pt-impression-path">{targetPath || "/"}</span>
              <span className="pt-impression-state">
                {lang === "zh" ? "载入" : "LOADING"}
              </span>
            </div>
          </div>
        )}
      </div>
    </>
  );
}

/**
 * 首屏揭幕：登记校样 / REGISTRATION SHEET
 *
 * 旧版只有一行 10px 字标 + 一条假进度线，纸面盖住首屏的一两秒里整屏读成空白。
 * 这里改成一张「正在曝光的档案校样」：12 列编辑网格、套印错位的巨型字标、
 * 真实档案计数、沿线站点索引、印刷定位标记、0–100 刻度尺与匀速扫描游标。
 *
 * ⚠ 全部静态 SSR + 纯 CSS，不读 lang、不读状态、不设定时器 —— 揭幕由 <head>
 *   同步脚本与 .pt-carriage 的 ptIntroLift 独占，hydration 迟到时纸面必须已经
 *   完整可读。hold 只 paused carriage，内部扫描照常跑，加载期间画面是活的。
 * ⚠ 只用 --foreground 的灰阶，不引入任何红色；数字全部取自站点真实数据，
 *   不编造进度百分比（游标匀速往复表示「仍在进行」）。
 */
const REG_FACTS = [
  { num: "266", en: "ARCHIVED ENTRIES", zh: "归档条目" },
  { num: "19", en: "GEOGRAPHIC FIXES", zh: "地理定点" },
  { num: "07", en: "FIELD SITES", zh: "工作站点" },
  { num: "2024", en: "INITIATED", zh: "项目起始" },
] as const;

const REG_SITES = [
  ["01", "HEGANG", "鹤岗"],
  ["02", "HARBIN", "哈尔滨"],
  ["03", "SHENYANG", "沈阳"],
  ["04", "FUSHUN", "抚顺"],
  ["05", "CHENGDU", "成都"],
  ["06", "ZIGONG", "自贡"],
  ["07", "CHONGQING", "重庆"],
] as const;

function IntroRegistrationSheet() {
  return (
    <div className="pt-carriage">
      <div className="pt-reg-field" />
      <div className="pt-reg-axis" />
      <div className="pt-reg-exposure" />
      <div className="pt-reg-watermark" aria-hidden="true">266</div>

      <div className="pt-reg-sheet">
        <header className="pt-reg-head pt-reg-in">
          <span className="pt-reg-head-id">DIAGONAL<i>／</i>对角线计划</span>
          <span className="pt-reg-head-kind">REGISTRATION SHEET <i>·</i> 登记校样</span>
          <span className="pt-reg-head-meta">
            NO. 001 <i>·</i> 2024— <i>·</i>
            <em className="pt-reg-live" /> SYSTEM
          </span>
        </header>

        <div className="pt-reg-title">
          <div className="pt-reg-wordmark-wrap pt-reg-in">
            <span className="pt-reg-wordmark">DIAGONAL</span>
            {/* 套印错位：同一字标的空心副本，偏移几像素，是印刷校样的语言 */}
            <span className="pt-reg-wordmark pt-reg-wordmark-ghost" aria-hidden="true">
              DIAGONAL
            </span>
          </div>
          <div className="pt-reg-subline pt-reg-in">
            <span>ARCHIVE OF PERFORMANCE &amp; INTERDISCIPLINARY RESEARCH</span>
            <span>行为艺术档案 <i>·</i> 跨学科研究</span>
          </div>
          <span className="pt-reg-vertical pt-reg-in">自东北至西南 · NE → SW</span>
        </div>

        <div className="pt-reg-matrix pt-reg-in">
          {REG_FACTS.map((f) => (
            <div className="pt-reg-fact" key={f.en}>
              <span className="pt-reg-fact-num">{f.num}</span>
              <span className="pt-reg-fact-label">
                <b>{f.en}</b>
                <i>{f.zh}</i>
              </span>
            </div>
          ))}
        </div>

        <div className="pt-reg-lower">
          <div className="pt-reg-index">
            <div className="pt-reg-sites-head pt-reg-in">
              FIELD SITES <i>·</i> 沿线站点 <em>07</em>
            </div>
            <ol className="pt-reg-sites">
              {REG_SITES.map((s) => (
                <li className="pt-reg-site pt-reg-in" key={s[1]}>
                  <span className="pt-reg-site-no">{s[0]}</span>
                  <span className="pt-reg-site-en">{s[1]}</span>
                  <span className="pt-reg-site-zh">{s[2]}</span>
                  <span className="pt-reg-site-dash" />
                </li>
              ))}
            </ol>
          </div>

          <div className="pt-reg-colophon pt-reg-in">
            <div className="pt-reg-projections">
              <div className="pt-reg-proj-head">FOUR PROJECTIONS <i>·</i> 四种投影</div>
              <ol className="pt-reg-proj-list">
                {[
                  ["01", "INDEX", "坐标板"],
                  ["02", "LEDGER", "台账"],
                  ["03", "SPREAD", "图版"],
                  ["04", "ORBIT", "夜航"],
                ].map((p) => (
                  <li className="pt-reg-proj" key={p[1]}>
                    <span className="pt-reg-proj-no">{p[0]}</span>
                    <span className="pt-reg-proj-en">{p[1]}</span>
                    <span className="pt-reg-proj-zh">{p[2]}</span>
                    <span className="pt-reg-site-dash" />
                  </li>
                ))}
              </ol>
            </div>
            <div className="pt-reg-colophon-foot">
              <div className="pt-reg-seal" aria-hidden="true"><span>45°</span></div>
              <span>SHEET 01 / 01</span>
              <div className="pt-reg-greyscale" aria-hidden="true">
                <span /><span /><span /><span /><span /><span />
              </div>
            </div>
          </div>
        </div>

        <footer className="pt-reg-foot pt-reg-in">
          <span className="pt-reg-state">
            <em className="pt-reg-live" /> CALIBRATING <i>/</i> 校准中
          </span>
          <span className="pt-reg-scale"><span className="pt-reg-cursor" /></span>
          <span className="pt-reg-loading">LOADING <i>·</i> 正在载入首屏图版</span>
        </footer>
      </div>

      <div className="pt-reg-marks" aria-hidden="true">
        <span className="pt-reg-crop pt-reg-crop-tl" />
        <span className="pt-reg-crop pt-reg-crop-tr" />
        <span className="pt-reg-crop pt-reg-crop-bl" />
        <span className="pt-reg-crop pt-reg-crop-br" />
        <span className="pt-reg-target pt-reg-target-l" />
        <span className="pt-reg-target pt-reg-target-r" />
      </div>

      {/* 两条先行线：各领先自己方向上的纸边，把对角母题变成揭幕的指针 */}
      <div className="pt-rule" />
      <div className="pt-rule pt-rule-lead" />
    </div>
  );
}
