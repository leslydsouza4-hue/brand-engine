import { useEffect, useState } from "react";

/** Light / dark appearance for the app chrome. Outputs never change. */
export type UiTheme = "light" | "dark";
const KEY = "brandEngine.uiTheme.v1";
const EVT = "brand-engine:ui-theme";

export function readUiTheme(): UiTheme {
  try { return localStorage.getItem(KEY) === "dark" ? "dark" : "light"; } catch { return "light"; }
}

export function applyUiTheme(t: UiTheme) {
  document.documentElement.classList.toggle("ui-dark", t === "dark");
}

export function useUiTheme(): [UiTheme, (t: UiTheme) => void] {
  const [theme, setTheme] = useState<UiTheme>(readUiTheme);
  useEffect(() => {
    applyUiTheme(theme);
    const on = () => setTheme(readUiTheme());
    window.addEventListener(EVT, on);
    return () => window.removeEventListener(EVT, on);
  }, [theme]);
  const set = (t: UiTheme) => {
    try { localStorage.setItem(KEY, t); } catch { /* storage blocked */ }
    applyUiTheme(t);
    setTheme(t);
    window.dispatchEvent(new Event(EVT));
  };
  return [theme, set];
}
