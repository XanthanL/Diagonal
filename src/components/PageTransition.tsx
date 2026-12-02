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
 *    白屏修复 / getAnimations()。这里刻意一行不动、也不渲染新 DOM —— 语义上首屏是
 *    「揭幕」，页间是「压印」，动作不同但共用色板与字体。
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
        {phase === "intro" && (
        <div className="pt-carriage">
          <div className="pt-sheet">
            <span className="pt-mark">
              {lang === "zh" ? "对角线计划 · DIAGONAL" : "DIAGONAL"}
            </span>
            {/* 加载指示：纯 CSS 滑动，hydration 还没跑完时它已经在转 */}
            <span className="pt-loading">
              <span className="pt-loading-track">
                <span className="pt-loading-bar animate-atlasProgress" />
              </span>
              <span className="pt-loading-label">{lang === "zh" ? "加载中" : "Loading"}</span>
            </span>
          </div>
          {/* 两条先行线：各跑在自己方向上的纸边之前，把对角母题变成转场的指针 */}
          <div className="pt-rule" />
          <div className="pt-rule pt-rule-lead" />
        </div>
        )}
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
