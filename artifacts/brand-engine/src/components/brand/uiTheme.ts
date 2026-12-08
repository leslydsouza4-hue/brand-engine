import { useEffect, useState } from "react";
import { flushSync } from "react-dom";

/** Light / dark appearance for the app chrome. Outputs never change. */
export type UiTheme = "light" | "dark";
const KEY = "brandEngine.uiTheme.v1";
const EVT = "brand-engine:ui-theme";

export function readUiTheme(): UiTheme {
  try {
    const q = new URLSearchParams(window.location.search).get("theme");
    if (q === "dark" || q === "light") localStorage.setItem(KEY, q);
    return localStorage.getItem(KEY) === "dark" ? "dark" : "light";
  } catch { return "light"; }
}

export function applyUiTheme(t: UiTheme) {
  document.documentElement.classList.toggle("ui-dark", t === "dark");
}

/** Circular "skin" wipe from the toggle: the new theme ripples out over the old one (View Transitions; instant fallback). */
export function themeWipe(apply: () => void, at?: { x: number; y: number }) {
  const d = document as Document & { startViewTransition?: (cb: () => void) => { ready: Promise<void> } };
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) { apply(); return; }
  if (!d.startViewTransition) { document.documentElement.classList.add("theme-anim"); apply(); setTimeout(() => document.documentElement.classList.remove("theme-anim"), 800); return; }
  const x = at?.x ?? 40, y = at?.y ?? window.innerHeight - 40;
  const r = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
  document.documentElement.classList.add("theme-wiping");
  const vt = d.startViewTransition(apply);
  vt.ready.then(() => {
    const a = document.documentElement.animate(
      { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`], filter: ["blur(6px) saturate(1.6)", "blur(0px) saturate(1)"] },
      { duration: 900, easing: "cubic-bezier(.65,0,.15,1)", pseudoElement: "::view-transition-new(root)" });
    a.finished.finally(() => document.documentElement.classList.remove("theme-wiping"));
  }).catch(() => document.documentElement.classList.remove("theme-wiping"));
}

export function useUiTheme(): [UiTheme, (t: UiTheme, at?: { x: number; y: number }) => void] {
  const [theme, setTheme] = useState<UiTheme>(readUiTheme);
  useEffect(() => {
    applyUiTheme(theme);
    const on = () => setTheme(readUiTheme());
    window.addEventListener(EVT, on);
    return () => window.removeEventListener(EVT, on);
  }, [theme]);
  const set = (t: UiTheme, at?: { x: number; y: number }) => {
    const go = () => {
      try { localStorage.setItem(KEY, t); } catch { /* storage blocked */ }
      applyUiTheme(t);
      flushSync(() => setTheme(t));
      window.dispatchEvent(new Event(EVT));
    };
    themeWipe(go, at);
  };
  return [theme, set];
}

/** Engine hand-off: when opened from the other engine (?from=brand|motion), the blue sweep lands here and
 *  dissolves while the UI rises in. Always plays a light entrance on first load. */
export function engineArrival(title: string) {
  const html = document.documentElement;
  applyUiTheme(readUiTheme()); // stores ?theme before it is cleaned from the URL
  const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  const u = new URL(window.location.href);
  const from = u.searchParams.get("from");
  if (from || u.searchParams.get("theme")) { u.searchParams.delete("from"); u.searchParams.delete("theme"); history.replaceState(null, "", u.pathname + (u.search ? u.search : "") + u.hash); }
  if (reduce) return;
  let o: HTMLDivElement | null = null;
  if (from) {
    o = document.createElement("div");
    o.className = "eng-in";
    o.innerHTML = `<div class="eng-in-card"><i></i><b>${title}</b></div>`;
    (document.body || html).appendChild(o);
  }
  // hold the hand-off card until the app shell is on screen, then dissolve it while the UI rises in
  const t0 = performance.now();
  const wait = () => {
    if (!document.querySelector(".ui-side") && performance.now() - t0 < 12000) { requestAnimationFrame(wait); return; }
    html.classList.remove("eng-arriving");
    html.classList.add("ui-enter");
    setTimeout(() => html.classList.remove("ui-enter"), 1800);
    if (o) { o.classList.add("go"); const el = o; setTimeout(() => el.remove(), 1500); }
  };
  requestAnimationFrame(wait);
}
