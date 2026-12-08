import { Calendar, QrCode, MessageSquare, Phone, Mail, Star, DollarSign, CreditCard, Users, Filter, Bot, Sparkles, Zap, BarChart3, Clock, ShieldCheck, Globe, Link2, CheckCircle2, Rocket, Workflow, Megaphone, Heart, Target, type LucideIcon } from "lucide-react";
import { createContext, useContext, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { El, RefLayout, ColorTok } from "./refLayout";
import { Mock } from "./Mocks";
import { H, HIGHLY_POSES, W, type CraftDoc, type CraftFields, type CraftImages, type CraftTheme, type LayerOffset } from "./craftTypes";

const A = `${import.meta.env.BASE_URL}assets/`;
const LOGO = { light: `${A}logos/Lockup=Full Horizontal, Color=Light.png`, dark: `${A}logos/Lockup=Full Horizontal, Color=Dark.png`, white: `${A}logos/Lockup=Full Horizontal, Color=AllWhite.png` };
const LUCIDE: Record<string, LucideIcon> = { calendar: Calendar, qr: QrCode, message: MessageSquare, phone: Phone, mail: Mail, star: Star, dollar: DollarSign, card: CreditCard, users: Users, funnel: Filter, bot: Bot, sparkles: Sparkles, zap: Zap, chart: BarChart3, clock: Clock, shield: ShieldCheck, globe: Globe, link: Link2, check: CheckCircle2, rocket: Rocket, workflow: Workflow, megaphone: Megaphone, heart: Heart, target: Target };
const FALLBACK_ICONS = ["check", "zap", "star", "rocket", "target"];
const ICONS = ["ic-capture-med.png", "ic-nurture-med.png", "ic-close-med.png", "ic-reactivate-med.png", "ic-evangelize-med.png", "ic-capture-dark.png"];
const FONT = "Poppins, sans-serif";

/* ---------------- theme palette ---------------- */
type Pal = { tx: string; sub: string; acc: string; accSolid: string; chip: string; chipB: string; chipTx: string; card: string; cardB: string; logo: string; isLight: boolean };
const PAL: Record<CraftTheme, Pal> = {
  dark: { tx: "#FFFFFF", sub: "rgba(222,234,255,.82)", acc: "linear-gradient(180deg,#BFE3FF 0%,#5DB2FF 45%,#2896FB 100%)", accSolid: "#5DB2FF", chip: "rgba(255,255,255,.07)", chipB: "rgba(140,195,255,.38)", chipTx: "#EAF3FF", card: "rgba(14,34,78,.72)", cardB: "rgba(120,180,255,.35)", logo: LOGO.light, isLight: false },
  blue: { tx: "#FFFFFF", sub: "rgba(235,244,255,.88)", acc: "linear-gradient(180deg,#FFFFFF 0%,#BFE6FF 100%)", accSolid: "#A9E0FF", chip: "rgba(255,255,255,.16)", chipB: "rgba(255,255,255,.5)", chipTx: "#FFFFFF", card: "rgba(255,255,255,.14)", cardB: "rgba(255,255,255,.45)", logo: LOGO.light, isLight: false },
  light: { tx: "#0B1B3F", sub: "#46557A", acc: "linear-gradient(180deg,#4DA8FF 0%,#2896FB 45%,#0A5FD0 100%)", accSolid: "#2896FB", chip: "rgba(255,255,255,.85)", chipB: "rgba(40,150,251,.35)", chipTx: "#0B3E91", card: "rgba(255,255,255,.88)", cardB: "rgba(40,150,251,.22)", logo: LOGO.dark, isLight: true },
};

/* ---------------- editor context ---------------- */
type Ctx = {
  editable: boolean; scale: number; off: Record<string, LayerOffset>; sel: string | null;
  setSel: (id: string | null) => void; setOff: (id: string, o: LayerOffset) => void;
  editing: string | null; setEditing: (f: string | null) => void; setField: (f: keyof CraftFields, v: string) => void;
  map: Record<string, { tx: number; ty: number; k: number }>;
  cw: number; ch: number; setGuides: (g: { x: number[]; y: number[] }) => void;
  anim?: { t: number; dur: number };
};
const EdCtx = createContext<Ctx | null>(null);

function Layer({ id, x, y, w, h, z = 2, field, style, children, center }: { id: string; x: number; y: number; w?: number; h?: number; z?: number; field?: keyof CraftFields; style?: CSSProperties; children: ReactNode; center?: boolean }) {
  const c = useContext(EdCtx);
  const o = c?.off[id] ?? { x: 0, y: 0, s: 1 };
  type Box = { l: number; t: number; w: number; h: number };
  const drag = useRef<{ sx: number; sy: number; o: LayerOffset; mode: "move" | "size"; me?: Box; others?: Box[] } | null>(null);
  const left = center && w ? x - w / 2 : x;
  const m = c?.map[id] ?? { tx: 0, ty: 0, k: 1 };
  // "Animate this": each layer arrives top to bottom (fade + rise); visuals also grow in a touch
  let rise = 0, grow = 1, fade = 1;
  if (c?.anim) {
    const visual = /^(shot|photo|highly|card|recap|bars|number|panel)/.test(id);
    const d = id === "logo" ? 0.15 : 0.3 + Math.min(1, Math.max(0, y) / H) * 1.1 + (visual ? 0.15 : 0);
    const p = Math.max(0, Math.min(1, (c.anim.t - d) / (visual ? 0.9 : 0.65)));
    const e = 1 - Math.pow(1 - p, 3);
    fade = e; rise = (1 - e) * (visual ? 70 : 42); grow = visual ? 0.94 + 0.06 * e : 1;
  }
  const st: CSSProperties = { position: "absolute", left, top: y, width: w, height: h, zIndex: z, transform: `translate(${o.x + m.tx}px,${o.y + m.ty + rise}px) scale(${o.s * m.k * grow})`, transformOrigin: "center", ...style, ...(c?.anim ? { opacity: fade } : null) };
  if (!c?.editable) return <div style={st} data-lid={id}>{children}</div>;
  const isSel = c.sel === id;
  const down = (mode: "move" | "size") => (e: React.PointerEvent) => {
    if (c.editing && mode === "move") return;
    e.stopPropagation(); e.preventDefault();
    c.setSel(id);
    // measure this layer and the others once, in design pixels, for smart guides
    const el = e.currentTarget.closest("[data-lid]") as HTMLElement | null;
    const root = el?.closest("[data-craft-design]") as HTMLElement | null;
    let me: Box | undefined, others: Box[] | undefined;
    if (el && root) {
      const R = root.getBoundingClientRect();
      const box = (n: Element): Box => { const r = n.getBoundingClientRect(); return { l: (r.left - R.left) / c.scale, t: (r.top - R.top) / c.scale, w: r.width / c.scale, h: r.height / c.scale }; };
      me = box(el);
      others = [...root.querySelectorAll("[data-lid]")].filter((n) => n !== el && (n as HTMLElement).offsetWidth < c.cw - 20).map(box);
    }
    drag.current = { sx: e.clientX, sy: e.clientY, o, mode, me, others };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  };
  const move = (e: React.PointerEvent) => {
    const d = drag.current; if (!d) return;
    const dx = (e.clientX - d.sx) / c.scale, dy = (e.clientY - d.sy) / c.scale; // screen px -> design px
    if (d.mode === "move") {
      let ddx = dx, ddy = dy;
      const gx: number[] = [], gy: number[] = [];
      if (d.me) {
        const T = 10 / Math.max(c.scale, .3) * .5 + 4; // snap distance in design px
        const cx = d.me.l + dx + d.me.w / 2, lx = d.me.l + dx, rx = lx + d.me.w;
        const cy = d.me.t + dy + d.me.h / 2;
        // vertical guides: canvas centre, other layers' centres and edges
        const xs: [number, number][] = [[c.cw / 2, cx]];
        for (const b of d.others || []) xs.push([b.l + b.w / 2, cx], [b.l, lx], [b.l + b.w, rx]);
        let best: { diff: number; at: number } | null = null;
        for (const [at, cur] of xs) { const diff = at - cur; if (Math.abs(diff) < T && (!best || Math.abs(diff) < Math.abs(best.diff))) best = { diff, at }; }
        if (best) { ddx += best.diff; gx.push(best.at); }
        const ys: [number, number][] = [[c.ch / 2, cy]];
        for (const b of d.others || []) ys.push([b.t + b.h / 2, cy]);
        let bestY: { diff: number; at: number } | null = null;
        for (const [at, cur] of ys) { const diff = at - cur; if (Math.abs(diff) < T && (!bestY || Math.abs(diff) < Math.abs(bestY.diff))) bestY = { diff, at }; }
        if (bestY) { ddy += bestY.diff; gy.push(bestY.at); }
      }
      c.setGuides({ x: gx, y: gy });
      c.setOff(id, { ...d.o, x: Math.round(d.o.x + ddx), y: Math.round(d.o.y + ddy) });
    }
    else c.setOff(id, { ...d.o, s: Math.max(.3, Math.min(3, +(d.o.s * (1 + (dx + dy) / 500)).toFixed(3))) });
  };
  const up = () => { drag.current = null; c.setGuides({ x: [], y: [] }); };
  return (
    <div style={{ ...st, cursor: c.editing === field && field ? "text" : "move", outline: isSel ? `${2 / o.s}px solid #2896FB` : undefined, outlineOffset: 6 }}
      className="cd-layer" data-lid={id} onPointerDown={down("move")} onPointerMove={move} onPointerUp={up}
      onDoubleClick={() => field && c.setEditing(field)}>
      {children}
      {isSel && <span className="cd-h" onPointerDown={down("size")} onPointerMove={move} onPointerUp={up} style={{ transform: `scale(${1 / (o.s * c.scale)})` }} />}
    </div>
  );
}

/** Text bound to a field: double-click to edit in place. Accent words keep the brand gradient. */
function Txt({ f, value, hl, pal, style, max, one }: { f: keyof CraftFields; value: string; hl?: string; pal: Pal; style?: CSSProperties; max?: number; one?: boolean }) {
  const c = useContext(EdCtx);
  const box = useRef<HTMLDivElement | null>(null);
  const base = Number(style?.fontSize) || 0;
  // Auto-QC: shrink the type until it fits its slot (height) and never spills sideways.
  useLayoutEffect(() => {
    const el = box.current; if (!el || !base) return;
    const run = () => {
      let size = base; el.style.fontSize = `${size}px`;
      for (let i = 0; i < 24; i++) {
        const tooTall = max ? el.scrollHeight > max : false;
        const limit = one ? Math.min(el.clientWidth, el.parentElement?.clientWidth || el.clientWidth) : el.clientWidth;
        const tooWide = (one ? el.getBoundingClientRect().width / (c?.scale || 1) > (el.parentElement?.getBoundingClientRect().width || 1e9) / (c?.scale || 1) + 2 : false) || el.scrollWidth > limit + 2;
        if (!tooTall && !tooWide) break;
        if (size <= base * (one ? .4 : .5)) break;
        size = Math.floor(size * .95); el.style.fontSize = `${size}px`;
      }
    };
    run();
    document.fonts?.ready.then(run);
  }, [value, base, max, hl, one]);
  if (c?.editable && c.editing === f) {
    return (
      <div contentEditable suppressContentEditableWarning style={{ ...style, outline: "none", cursor: "text" }}
        ref={(el) => { if (el && document.activeElement !== el) { el.focus(); const r = document.createRange(); r.selectNodeContents(el); const s = window.getSelection(); s?.removeAllRanges(); s?.addRange(r); } }}
        onPointerDown={(e) => e.stopPropagation()}
        onKeyDown={(e) => { if (e.key === "Escape" || (e.key === "Enter" && !e.shiftKey)) { e.preventDefault(); (e.currentTarget as HTMLElement).blur(); } }}
        onBlur={(e) => { c.setField(f, e.currentTarget.innerText.replace(/\n+/g, " ").trim()); c.setEditing(null); }}>
        {value}
      </div>
    );
  }
  return <div ref={box} style={{ ...style, overflowWrap: "normal", ...(one ? { whiteSpace: "nowrap", maxWidth: "100%" } : null) }}>{accent(value, hl, pal)}</div>;
}

function accent(text: string, hl: string | undefined, pal: Pal): ReactNode {
  const parts = (hl || "").split("|").map((s) => s.trim()).filter(Boolean);
  if (!parts.length) return text;
  const re = new RegExp(`(${parts.map((p) => p.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`, "ig");
  return text.split(re).map((seg, i) => (parts.some((p) => p.toLowerCase() === seg.toLowerCase())
    ? <span key={i} style={{ backgroundImage: pal.acc, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent", WebkitTextFillColor: "transparent", padding: "0 .02em" }}>{seg}</span>
    : <span key={i}>{seg}</span>));
}

const fit = (t: string | undefined, base: number, chars: number, min = .55) => {
  const n = (t || "").length || 1;
  return Math.round(n <= chars ? base : Math.max(base * min, base * Math.sqrt(chars / n)));
};

/* ---------------- backgrounds ---------------- */
function Bg({ theme, v = 0 }: { theme: CraftTheme; v?: number }) {
  const flip = v % 2 === 1;
  if (theme === "light") {
    return (
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg,#F7FAFF 0%,#EAF2FF 55%,#DCE9FF 100%)", overflow: "hidden" }}>
        <div style={{ position: "absolute", inset: 0, backgroundImage: "linear-gradient(rgba(40,150,251,.06) 1px,transparent 1px),linear-gradient(90deg,rgba(40,150,251,.06) 1px,transparent 1px)", backgroundSize: "54px 54px", WebkitMaskImage: "radial-gradient(70% 60% at 50% 30%,#000,transparent)", maskImage: "radial-gradient(70% 60% at 50% 30%,#000,transparent)" }} />
        <div style={{ position: "absolute", width: 1200, height: 900, left: flip ? -500 : 380, top: 900, borderRadius: "50%", background: "radial-gradient(closest-side,rgba(40,150,251,.42),rgba(40,150,251,0))" }} />
        <div style={{ position: "absolute", width: 900, height: 700, left: flip ? 500 : -380, top: -300, borderRadius: "50%", background: "radial-gradient(closest-side,rgba(124,196,255,.35),rgba(124,196,255,0))" }} />
      </div>
    );
  }
  if (theme === "blue") {
    return (
      <div style={{ position: "absolute", inset: 0, background: "linear-gradient(165deg,#0A2F9E 0%,#0F4FD6 45%,#2B86F5 100%)", overflow: "hidden" }}>
        <div style={{ position: "absolute", width: 1100, height: 1100, left: flip ? -420 : 420, top: -420, borderRadius: "50%", background: "radial-gradient(closest-side,rgba(160,215,255,.55),rgba(160,215,255,0))" }} />
        <div style={{ position: "absolute", width: 1000, height: 800, left: flip ? 380 : -380, top: 900, borderRadius: "50%", background: "radial-gradient(closest-side,rgba(6,22,90,.55),rgba(6,22,90,0))" }} />
        <div style={{ position: "absolute", inset: 0, backgroundImage: "radial-gradient(rgba(255,255,255,.12) 1.4px,transparent 1.6px)", backgroundSize: "36px 36px", WebkitMaskImage: "linear-gradient(180deg,#000,transparent 55%)", maskImage: "linear-gradient(180deg,#000,transparent 55%)" }} />
      </div>
    );
  }
  // dark navy with HighLevel light streaks
  return (
    <div style={{ position: "absolute", inset: 0, background: "linear-gradient(175deg,#06112B 0%,#0A1E4F 50%,#0B2A70 100%)", overflow: "hidden" }}>
      <div style={{ position: "absolute", width: 1500, height: 900, left: -210, top: 960, borderRadius: "50%", background: "radial-gradient(closest-side,rgba(40,150,251,.55),rgba(40,150,251,0))" }} />
      <svg width="100%" height="100%" style={{ position: "absolute", inset: 0 }} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice">
        <defs>
          <linearGradient id="bm" x1="0" x2="1"><stop offset="0" stopColor="#4FB0FF" stopOpacity="0" /><stop offset=".55" stopColor="#7CC8FF" stopOpacity=".9" /><stop offset="1" stopColor="#4FB0FF" stopOpacity="0" /></linearGradient>
          <filter id="bl" x="-20%" y="-200%" width="140%" height="500%"><feGaussianBlur stdDeviation="7" /></filter>
          <filter id="bl2" x="-20%" y="-200%" width="140%" height="500%"><feGaussianBlur stdDeviation="2" /></filter>
        </defs>
        <g transform={flip ? `translate(${W},0) scale(-1,1)` : undefined}>
          <g transform="rotate(-28 0 0)" opacity=".85">
            <rect x="-260" y="300" width="900" height="16" fill="url(#bm)" filter="url(#bl)" />
            <rect x="-200" y="306" width="820" height="2.5" fill="url(#bm)" filter="url(#bl2)" />
            <rect x="-300" y="360" width="700" height="9" fill="url(#bm)" filter="url(#bl)" opacity=".6" />
          </g>
          <g transform="rotate(24 1080 0)" opacity=".7">
            <rect x="760" y="-120" width="760" height="12" fill="url(#bm)" filter="url(#bl)" />
            <rect x="800" y="-116" width="660" height="2" fill="url(#bm)" filter="url(#bl2)" />
          </g>
          <ellipse cx="540" cy="1640" rx="1100" ry="420" fill="none" stroke="#5DB2FF" strokeOpacity=".55" strokeWidth="3" filter="url(#bl2)" />
          <ellipse cx="540" cy="1640" rx="1100" ry="420" fill="none" stroke="#2896FB" strokeOpacity=".4" strokeWidth="26" filter="url(#bl)" />
        </g>
      </svg>
    </div>
  );
}

/* ---------------- shared pieces ---------------- */
const Logo = ({ pal, w = 270 }: { pal: Pal; w?: number }) => <img src={pal.logo} alt="HighLevel" style={{ width: w, display: "block" }} draggable={false} />;

function Sparkle({ size = 60, color = "#7CC8FF", style }: { size?: number; color?: string; style?: CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" style={style}>
      <path d="M50 0 C54 34 66 46 100 50 C66 54 54 66 50 100 C46 66 34 54 0 50 C34 46 46 34 50 0Z" fill={color} />
    </svg>
  );
}

function Cursor({ size = 70, style }: { size?: number; style?: CSSProperties }) {
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" style={{ filter: "drop-shadow(0 6px 10px rgba(0,0,0,.25))", ...style }}>
      <path d="M8 4 L32 20 L21 22 L26 34 L21 36 L16 24 L8 31 Z" fill="#fff" stroke="#2896FB" strokeWidth="2.2" strokeLinejoin="round" />
    </svg>
  );
}

function Pill({ text, pal, tone = "glass", size: size0 = 26, maxW = 900 }: { text: string; pal: Pal; tone?: "glass" | "blue" | "yellow" | "live" | "green" | "outline" | "white" | "navy"; size?: number; maxW?: number }) {
  const size = fit(text, size0, Math.round(maxW / (size0 * .72)), .55);
  const base: CSSProperties = { maxWidth: maxW, overflow: "hidden", textOverflow: "ellipsis", display: "inline-flex", alignItems: "center", gap: 10, height: size * 1.9, padding: `0 ${size * .9}px`, borderRadius: 999, fontFamily: FONT, fontWeight: 600, fontSize: size, letterSpacing: ".04em", whiteSpace: "nowrap" };
  if (tone === "blue") return <span style={{ ...base, background: "linear-gradient(180deg,#5DB2FF,#2896FB)", color: "#05204F", boxShadow: "0 8px 24px rgba(40,150,251,.45)" }}>{text}</span>;
  if (tone === "white") return <span style={{ ...base, background: "#fff", color: "#0B1B3F", boxShadow: "0 8px 20px rgba(0,20,80,.15)" }}>{text}</span>;
  if (tone === "navy") return <span style={{ ...base, background: "#0B1B3F", color: "#fff" }}>{text}</span>;
  if (tone === "yellow") return <span style={{ ...base, background: "#FFD000", color: "#0B1B3F" }}>{text}</span>;
  if (tone === "green") return <span style={{ ...base, background: "#17D94B", color: "#06210F", fontWeight: 700 }}>{text}</span>;
  if (tone === "live") return <span style={{ ...base, background: pal.isLight ? "rgba(23,217,75,.12)" : "rgba(23,217,75,.16)", color: pal.isLight ? "#0B7A2E" : "#B7FFCB", border: "2px solid rgba(23,217,75,.6)" }}><i style={{ width: size * .5, height: size * .5, borderRadius: 99, background: "#17D94B", boxShadow: "0 0 12px #17D94B" }} />{text}</span>;
  if (tone === "outline") return <span style={{ ...base, border: `2px solid ${pal.isLight ? "rgba(11,27,63,.35)" : "rgba(255,255,255,.7)"}`, color: pal.tx }}>{text}</span>;
  return <span style={{ ...base, background: pal.chip, border: `2px solid ${pal.chipB}`, color: pal.chipTx, backdropFilter: "blur(8px)" }}>{text}</span>;
}

const pillTone = (t: string): "live" | "yellow" | "outline" | "blue" =>
  /^live$/i.test(t.trim()) ? "live" : /labs|beta|new/i.test(t) ? "yellow" : /plan|pro|unlimited|agency/i.test(t) ? "outline" : "blue";

function GlassCard({ pal, children, style }: { pal: Pal; children: ReactNode; style?: CSSProperties }) {
  return <div style={{ background: pal.card, border: `2px solid ${pal.cardB}`, borderRadius: 30, backdropFilter: "blur(14px)", boxShadow: pal.isLight ? "0 24px 50px rgba(20,70,160,.16)" : "0 24px 60px rgba(0,8,30,.45), inset 0 1px 0 rgba(255,255,255,.12)", ...style }}>{children}</div>;
}

/** Stylised HighLevel app window, used until a real screenshot is added. */
function AppMock({ light }: { light?: boolean }) {
  const bg = light ? "#FFFFFF" : "#F5F8FD", line = "#E3EAF5", soft = "#EEF3FA";
  return (
    <div style={{ width: "100%", height: "100%", background: bg, display: "flex", fontFamily: FONT }}>
      <div style={{ width: "17%", background: "#0E1B36", padding: "18px 12px", display: "flex", flexDirection: "column", gap: 10 }}>
        <div style={{ height: 14, width: "70%", borderRadius: 4, background: "#2896FB" }} />
        {[0, 1, 2, 3, 4, 5].map((i) => <div key={i} style={{ height: 10, width: `${80 - i * 6}%`, borderRadius: 4, background: i === 1 ? "#5DB2FF" : "rgba(255,255,255,.22)", marginTop: 6 }} />)}
      </div>
      <div style={{ flex: 1, padding: 20, display: "flex", flexDirection: "column", gap: 14 }}>
        <div style={{ display: "flex", justifyContent: "space-between" }}><div style={{ height: 16, width: 180, borderRadius: 5, background: "#0E1B36" }} /><div style={{ height: 22, width: 90, borderRadius: 6, background: "#2896FB" }} /></div>
        <div style={{ display: "flex", gap: 12 }}>{["#2896FB", "#17D94B", "#FFD000"].map((c) => <div key={c} style={{ flex: 1, height: 64, borderRadius: 10, background: soft, border: `1px solid ${line}`, padding: 10 }}><div style={{ height: 8, width: "50%", background: "#C8D3E6", borderRadius: 3 }} /><div style={{ height: 14, width: "40%", background: c, borderRadius: 3, marginTop: 10 }} /></div>)}</div>
        <div style={{ display: "flex", gap: 12, flex: 1 }}>
          <div style={{ flex: 1.6, borderRadius: 10, border: `1px solid ${line}`, padding: 12, display: "flex", alignItems: "flex-end", gap: 8 }}>{[40, 62, 48, 80, 58, 92, 74].map((h, i) => <div key={i} style={{ flex: 1, height: `${h}%`, borderRadius: 4, background: i === 5 ? "#2896FB" : "#BBD8FA" }} />)}</div>
          <div style={{ flex: 1, borderRadius: 10, border: `1px solid ${line}`, padding: 12, display: "flex", flexDirection: "column", gap: 10 }}>{[0, 1, 2, 3].map((i) => <div key={i} style={{ display: "flex", gap: 8, alignItems: "center" }}><div style={{ width: 18, height: 18, borderRadius: 99, background: soft, border: `1px solid ${line}` }} /><div style={{ height: 8, flex: 1, background: "#D5DEEC", borderRadius: 3 }} /></div>)}</div>
        </div>
      </div>
    </div>
  );
}

function Shot({ src, pal, style, tilt, kind, vdata }: { src?: string | null; pal: Pal; style?: CSSProperties; tilt?: boolean; kind?: string; vdata?: Record<string, any> }) {
  return (
    <div style={{ padding: 14, borderRadius: 34, background: pal.isLight ? "rgba(255,255,255,.7)" : "rgba(120,180,255,.12)", border: `2px solid ${pal.isLight ? "rgba(40,150,251,.35)" : "rgba(140,200,255,.55)"}`, boxShadow: pal.isLight ? "0 30px 70px rgba(20,70,160,.22)" : "0 0 70px rgba(40,150,251,.55), 0 30px 80px rgba(0,8,30,.55)", transform: tilt ? "perspective(1600px) rotateX(14deg)" : undefined, ...style }}>
      <div style={{ width: "100%", height: "100%", borderRadius: 22, overflow: "hidden", background: "#fff" }}>
        {src ? <img src={src} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "top" }} draggable={false} /> : (kind && kind !== "dashboard" ? <Mock kind={kind} data={vdata} /> : <AppMock />)}
      </div>
    </div>
  );
}

const Highly = ({ pose, style }: { pose?: string; style?: CSSProperties }) =>
  <img src={`${A}craft/${HIGHLY_POSES[pose || "waving"] || HIGHLY_POSES.waving}`} alt="Highly" draggable={false} style={{ width: "100%", display: "block", filter: "drop-shadow(0 30px 40px rgba(0,10,40,.45))", ...style }} />;

const Person = ({ src, style }: { src?: string | null; style?: CSSProperties }) =>
  <img src={src || `${A}craft/person-shaun.png`} alt="" draggable={false} style={{ width: "100%", display: "block", ...style }} />;

const H1 = (pal: Pal, size: number, align: CSSProperties["textAlign"] = "center", weight = 700): CSSProperties =>
  ({ fontFamily: FONT, fontWeight: weight, fontSize: size, lineHeight: 1.08, letterSpacing: "-.025em", color: pal.tx, textAlign: align });
const P = (pal: Pal, size = 30, align: CSSProperties["textAlign"] = "center"): CSSProperties =>
  ({ fontFamily: FONT, fontWeight: 400, fontSize: size, lineHeight: 1.4, color: pal.sub, textAlign: align });

/* ---------------- templates ---------------- */
type TP = { f: CraftFields; pal: Pal; theme: CraftTheme; img: CraftImages };

function Feature({ f, pal, img }: TP) {
  const hs = fit(f.headline, 92, 22);
  const hy = f.pills?.length ? 262 : 210;
  // keep the stack tight: the screenshot sits right under the headline, whatever its line count
  const lines = Math.min(3, Math.max(1, Math.ceil((f.headline.length * hs * .56) / 960)));
  const shotY = Math.round(hy + lines * hs * 1.08 + 56);
  const shotH = Math.min(600, H - 70 - (f.sub ? 120 : 30) - shotY);
  return (<>
    <Layer id="logo" x={540} y={66} w={280} center><Logo pal={pal} w={280} /></Layer>
    {f.slide && <Layer id="slide" x={940} y={60} w={90}><span style={{ display: "inline-block", padding: "8px 18px", borderRadius: 99, background: "rgba(0,0,0,.35)", color: "#fff", fontFamily: FONT, fontSize: 22, fontWeight: 500 }}>{f.slide}</span></Layer>}
    {!!f.pills?.length && <Layer id="pills" x={540} y={186} w={980} center><div style={{ display: "flex", justifyContent: "center", gap: 14 }}>{f.pills.slice(0, 3).map((p) => <Pill key={p} text={p.toUpperCase()} pal={pal} tone={pillTone(p)} size={22} maxW={420} />)}</div></Layer>}
    <Layer id="headline" x={540} y={hy} w={960} center field="headline"><Txt f="headline" value={f.headline} hl={f.highlight} pal={pal} style={H1(pal, hs, "center", 800)} max={lines * hs * 1.12 + 6} /></Layer>
    <Layer id="shot" x={540} y={shotY} w={930} h={shotH} center z={1}><Shot src={img.shot} pal={pal} kind={f.visual} vdata={f.vdata} style={{ width: "100%", height: "100%" }} /></Layer>
    {f.sub && <Layer id="sub" x={540} y={shotY + shotH + 36} w={900} center field="sub"><Txt f="sub" value={f.sub} pal={pal} style={P(pal, 30)} max={90} /></Layer>}
  </>);
}

function Prompt({ f, pal, img }: TP) {
  return (<>
    <Layer id="logo" x={540} y={70} w={250} center><Logo pal={pal} w={250} /></Layer>
    <Layer id="headline" x={540} y={190} w={940} center field="headline"><Txt f="headline" value={f.headline} hl={f.highlight} pal={pal} style={H1(pal, fit(f.headline, 96, 20), "center", 700)}  max={205} /></Layer>
    {f.sub && <Layer id="sub" x={540} y={410} w={860} center field="sub"><Txt f="sub" value={f.sub} pal={pal} style={P(pal, 32)}  max={80} /></Layer>}
    <Layer id="bar" x={540} y={500} w={820} center z={4}>
      <div style={{ height: 96, borderRadius: 99, background: pal.isLight ? "#fff" : "rgba(255,255,255,.95)", display: "flex", alignItems: "center", gap: 18, padding: "0 16px 0 30px", boxShadow: "0 20px 50px rgba(0,20,80,.3), 0 0 0 8px rgba(255,255,255,.18)" }}>
        <img src={`${A}logos/Lockup=Icon, Color=Full.png`} alt="" style={{ width: 38, height: 38, objectFit: "contain" }} />
        <span style={{ flex: 1, fontFamily: FONT, fontSize: 27, color: "#0B1B3F", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{f.cta || "Describe what you want to build"}</span>
        <span style={{ width: 66, height: 66, borderRadius: 99, background: "linear-gradient(180deg,#4DA8FF,#0A5FD0)", display: "grid", placeItems: "center" }}><svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round"><path d="M12 19V5M5 12l7-7 7 7" /></svg></span>
      </div>
    </Layer>
    <Layer id="cursor" x={760} y={570} w={80} z={5}><Cursor size={80} /></Layer>
    <Layer id="shot" x={540} y={690} w={900} h={640} center z={1}><Shot src={img.shot} pal={pal} kind={f.visual} vdata={f.vdata} style={{ width: "100%", height: "100%" }} /></Layer>
  </>);
}

function BigNum(props: TP) {
  const { f, pal } = props;
  if (!f.center) return <BigNumLeft {...props} />;
  return (<>
    <Layer id="logo" x={540} y={80} w={270} center><Logo pal={pal} w={270} /></Layer>
    <Layer id="number" x={540} y={250} w={1000} center field="number"><BigNumber value={f.number || "24/7"} pal={pal} center /></Layer>
    <Layer id="headline" x={540} y={740} w={940} center field="headline"><Txt f="headline" value={f.headline} hl={f.highlight} pal={pal} style={H1(pal, fit(f.headline, 84, 22), "center", 700)} max={190} /></Layer>
    {f.sub && <Layer id="sub" x={540} y={f.headline.length > 20 ? 950 : 860} w={860} center field="sub"><Txt f="sub" value={f.sub} pal={pal} style={P(pal, 32)} max={96} /></Layer>}
    {f.cta && <Layer id="cta" x={540} y={f.headline.length > 20 ? 1080 : 990} w={700} center><div style={{ display: "flex", justifyContent: "center" }}><Pill text={f.cta} pal={pal} tone="blue" size={36} maxW={700} /></div></Layer>}
  </>);
}

function BigNumLeft({ f, pal }: TP) {
  return (<>
    <Layer id="logo" x={90} y={80} w={250}><Logo pal={pal} w={250} /></Layer>
    <Layer id="number" x={90} y={400} w={940} field="number">
      <BigNumber value={f.number || "3.0"} pal={pal} />
    </Layer>
    <Layer id="headline" x={90} y={860} w={900} field="headline"><Txt f="headline" value={f.headline} hl={f.highlight} pal={pal} style={H1(pal, fit(f.headline, 84, 24), "left", 600)} max={190} /></Layer>
    {f.sub && <Layer id="sub" x={90} y={f.headline.length > 22 ? 1060 : 975} w={860} field="sub"><Txt f="sub" value={f.sub} pal={pal} style={P(pal, 34, "left")} max={100} /></Layer>}
    {f.cta && <Layer id="cta" x={90} y={f.headline.length > 22 ? 1160 : 1080} w={700}><Pill text={f.cta} pal={pal} tone="blue" size={38} maxW={700} /></Layer>}
  </>);
}

function BigNumber({ value, pal, center }: { value: string; pal: Pal; center?: boolean }) {
  const c = useContext(EdCtx);
  const size = fit(value, 440, 3, .5);
  const fill: CSSProperties = { display: "inline-block", backgroundImage: pal.isLight ? "linear-gradient(180deg,#6BB8FF 0%,#2896FB 55%,#0A5FD0 100%)" : "linear-gradient(180deg,#FFFFFF 0%,#BFE3FF 60%,#5DB2FF 100%)", WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent", WebkitTextFillColor: "transparent", filter: pal.isLight ? "drop-shadow(0 30px 40px rgba(40,150,251,.3))" : "drop-shadow(0 20px 50px rgba(40,150,251,.5))" };
  if (c?.editable && c.editing === "number") return <Txt f="number" value={value} pal={pal} style={{ fontFamily: FONT, fontWeight: 800, fontSize: size, lineHeight: 1, textAlign: "left", color: pal.tx }} />;
  const parts = /^\d+\.\d+$/.test(value.trim()) ? value.split(".") : [value];
  return (
    <div style={{ display: "flex", justifyContent: center ? "center" : "flex-start", alignItems: "flex-end", fontFamily: FONT, fontWeight: 800, fontSize: size, lineHeight: 1, letterSpacing: "-.04em" }}>
      {parts.map((p, i) => (
        <span key={i} style={{ display: "flex", alignItems: "flex-end" }}>
          {i > 0 && <span style={fill}>.</span>}
          <span style={fill}>{p}</span>
        </span>
      ))}
    </div>
  );
}

function HighlyHero({ f, pal }: TP) {
  return (<>
    <Layer id="logo" x={540} y={66} w={270} center><Logo pal={pal} w={270} /></Layer>
    {f.kicker && <Layer id="kicker" x={80} y={210} w={900} field="kicker"><Txt f="kicker" value={f.kicker} pal={pal} style={{ ...P(pal, 30, "left"), fontWeight: 600, color: pal.accSolid }} one /></Layer>}
    <Layer id="headline" x={80} y={f.kicker ? 260 : 220} w={900} field="headline"><Txt f="headline" value={f.headline} hl={f.highlight} pal={pal} style={H1(pal, fit(f.headline, 98, 22), "left", 800)}  max={360} /></Layer>
    {f.sub && <Layer id="sub" x={80} y={640} w={520} field="sub"><Txt f="sub" value={f.sub} pal={pal} style={P(pal, 32, "left")}  max={220} /></Layer>}
    {f.cta && <Layer id="cta" x={80} y={880} w={460}><Pill text={f.cta} pal={pal} tone="blue" size={28} maxW={460} /></Layer>}
    <Layer id="highly" x={560} y={600} w={560} z={3}><Highly pose={f.highly || "laptop"} /></Layer>
  </>);
}

function Course({ f, pal, img }: TP) {
  const tag = f.pills?.[0] || "NEW COMMUNITY COURSE";
  return (<>
    <Layer id="logo" x={540} y={62} w={270} center><Logo pal={pal} w={270} /></Layer>
    <Layer id="pills" x={540} y={166} w={700} center><div style={{ display: "flex", justifyContent: "center" }}><Pill text={tag.toUpperCase()} pal={pal} tone="blue" size={24} maxW={640} /></div></Layer>
    <Layer id="headline" x={540} y={244} w={960} center field="headline"><Txt f="headline" value={f.headline} hl={f.highlight} pal={pal} style={H1(pal, fit(f.headline, 88, 22), "center", 700)} max={110} one /></Layer>
    {f.sub && <Layer id="sub" x={540} y={356} w={820} center field="sub"><Txt f="sub" value={f.sub} pal={pal} style={P(pal, 29)} max={84} /></Layer>}
    {/* host: big cut-out anchored to the bottom edge, so the body never ends mid-canvas */}
    <Layer id="photo" x={250} y={H - 880} w={1180} h={880} z={3}>
      <div style={{ position: "relative", width: "100%", height: "100%" }}>
        <img src={img.photo || `${A}craft/person-shaun.png`} alt="" draggable={false} style={{ position: "absolute", left: 0, bottom: 0, width: "100%", height: "100%", objectFit: "contain", objectPosition: "bottom center", WebkitMaskImage: "linear-gradient(180deg,#000 62%,transparent 96%)", maskImage: "linear-gradient(180deg,#000 62%,transparent 96%)" }} />
      </div>
    </Layer>
    <Layer id="card" x={150} y={560} w={440} z={2}>
      <div style={{ transform: "rotate(-6deg)", background: "#fff", borderRadius: 26, padding: "26px 28px 24px", boxShadow: "0 30px 70px rgba(0,10,40,.45)", fontFamily: FONT }}>
        <img src={LOGO.dark} alt="" style={{ width: 120 }} />
        <div style={{ fontWeight: 700, fontSize: fit(f.headline, 42, 20, .55), lineHeight: 1.05, color: "#0B1B3F", marginTop: 18, letterSpacing: "-.02em", maxHeight: 150, overflow: "hidden" }}>{f.headline}</div>
        <div style={{ fontSize: 20, color: "#46557A", marginTop: 6 }}>(Community Course)</div>
        <div style={{ height: 110, borderRadius: 14, marginTop: 16, background: "linear-gradient(135deg,#0A2F9E,#2896FB)", position: "relative", overflow: "hidden" }}>
          <div style={{ position: "absolute", left: 16, bottom: 14, right: 16, display: "flex", gap: 8 }}>{[0, 1, 2].map((i) => <div key={i} style={{ height: 8, flex: 1, borderRadius: 4, background: i === 0 ? "#fff" : "rgba(255,255,255,.35)" }} />)}</div>
          <svg width="34" height="34" viewBox="0 0 24 24" style={{ position: "absolute", left: "50%", top: "38%", transform: "translate(-50%,-50%)" }}><circle cx="12" cy="12" r="11" fill="rgba(255,255,255,.95)" /><path d="M10 8l6 4-6 4z" fill="#2896FB" /></svg>
        </div>
        <div style={{ fontSize: 19, color: "#46557A", marginTop: 14, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>By {f.host || "HighLevel"}</div>
      </div>
    </Layer>
    <Layer id="shade" x={0} y={H - 300} w={W} h={300} z={3}>
      <div style={{ width: "100%", height: "100%", background: pal.isLight ? "linear-gradient(180deg, rgba(234,242,255,0), rgba(234,242,255,.92) 78%)" : "linear-gradient(180deg, rgba(4,12,38,0), rgba(4,12,38,.78) 80%)" }} />
    </Layer>
    <Layer id="host" x={60} y={1214} w={960} z={4}>
      <div style={{ textAlign: "right", fontFamily: FONT, fontWeight: 700, fontSize: fit(`Hosted by: ${f.host || ""}`, 56, 26, .55), letterSpacing: "-.01em", color: pal.isLight ? "#0B1B3F" : "#fff", whiteSpace: "nowrap", textShadow: pal.isLight ? "none" : "0 4px 18px rgba(0,0,0,.35)" }}>
        Hosted by: <span style={{ backgroundImage: pal.acc, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent", WebkitTextFillColor: "transparent" }}>{f.host || "Host name"}</span>
      </div>
    </Layer>
  </>);
}

function Photo({ f, pal, img }: TP) {
  return (<>
    <Layer id="photo" x={0} y={0} w={W} h={800} z={1}>
      <div style={{ width: "100%", height: "100%", overflow: "hidden", borderBottomRightRadius: 420, position: "relative", background: "radial-gradient(70% 80% at 60% 40%,#2B86F5,#0A2F9E)" }}>
        {img.photo ? <img src={img.photo} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} /> : <Person style={{ position: "absolute", width: 1100, left: -10, bottom: -40 }} />}
        <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg,rgba(0,0,0,0) 55%,rgba(6,17,43,.35))" }} />
      </div>
    </Layer>
    <Layer id="logo" x={70} y={66} w={230} z={3}><Logo pal={{ ...pal, logo: LOGO.light }} w={230} /></Layer>
    {!!f.pills?.length && <Layer id="pills" x={80} y={860} w={600}><Pill text={f.pills[0].toUpperCase()} pal={pal} tone="glass" size={22} /></Layer>}
    <Layer id="headline" x={80} y={f.pills?.length ? 945 : 880} w={920} field="headline"><Txt f="headline" value={f.headline} hl={f.highlight} pal={pal} style={H1(pal, fit(f.headline, 74, 26), "left", 700)}  max={(f.pills?.length ? 240 : 300)} /></Layer>
    {f.sub && <Layer id="sub" x={80} y={1200} w={900} field="sub"><Txt f="sub" value={f.sub} pal={pal} style={P(pal, 28, "left")}  max={110} /></Layer>}
  </>);
}

function Quote({ f, pal }: TP) {
  return (<>
    <Layer id="mark" x={90} y={190} w={200}><svg width="170" height="140" viewBox="0 0 100 80"><path d="M0 80V44C0 18 12 4 38 0l4 10C28 14 22 24 22 36h18v44H0Zm56 0V44C56 18 68 4 94 0l4 10C84 14 78 24 78 36h18v44H56Z" fill={pal.accSolid} /></svg></Layer>
    <Layer id="headline" x={90} y={400} w={900} field="headline"><Txt f="headline" value={f.headline} hl={f.highlight} pal={pal} style={{ ...H1(pal, fit(f.headline, 92, 34, .5), "left", 500), lineHeight: 1.2 }}  max={590} /></Layer>
    {f.sub && <Layer id="sub" x={90} y={1020} w={640} field="sub"><Txt f="sub" value={`— ${f.sub.replace(/^[-—\s]+/, "")}`} pal={pal} style={{ ...P(pal, 32, "left"), fontWeight: 600 }} max={130} /></Layer>}
    <Layer id="logo" x={90} y={1200} w={260}><Logo pal={pal} w={260} /></Layer>
    <Layer id="highly" x={760} y={1000} w={260} z={3}><Highly pose={f.highly || "heart-eyes"} /></Layer>
  </>);
}

function Cover(props: TP) {
  const { f, pal, img } = props;
  if (!f.visual) return <CoverClassic {...props} />;
  // carousel cover: big left headline + the topic's product screen rising from the bottom
  const hs = fit(f.headline, 128, 14, .5), hy = f.kicker ? 268 : 230;
  const lines = Math.min(3, Math.max(1, Math.ceil((f.headline.length * hs * .56) / 920)));
  const by = Math.round(hy + lines * hs * 1.04 + 36);
  const sy = Math.max(560, f.badge ? by + 130 : by + 20);
  return (<>
    <Layer id="logo" x={80} y={76} w={250}><Logo pal={pal} w={250} /></Layer>
    {f.kicker && <Layer id="kicker" x={80} y={214} w={920} field="kicker"><Txt f="kicker" value={f.kicker} pal={pal} style={{ ...P(pal, 36, "left"), color: pal.isLight ? "#2896FB" : "#8FD3FF", fontWeight: 600 }} one /></Layer>}
    <Layer id="headline" x={80} y={f.kicker ? 268 : 230} w={920} field="headline"><Txt f="headline" value={f.headline} hl={f.highlight} pal={pal} style={{ ...H1(pal, hs, "left", 800), lineHeight: 1.02 }} max={lines * hs * 1.06 + 6} /></Layer>
    {f.badge && <Layer id="badge" x={80} y={by} w={900} field="badge"><div style={{ display: "flex" }}><Txt f="badge" value={f.badge} pal={pal} style={{ background: "#FFD000", color: "#0B1B3F", fontFamily: FONT, fontWeight: 700, fontSize: fit(f.badge, 52, 22), padding: "8px 26px", borderRadius: 14, boxShadow: "0 16px 40px rgba(0,0,0,.25)" }} one /></div></Layer>}
    <Layer id="shot" x={120} y={sy} w={1000} h={780} z={1}><Shot src={img.shot} pal={pal} kind={f.visual} vdata={f.vdata} tilt style={{ width: "100%", height: "100%" }} /></Layer>
  </>);
}

function CoverClassic({ f, pal }: TP) {
  // big gradient hook, the whole stack centred on the canvas
  const hs = fit(f.headline, 230, 6, .42);
  const lines = Math.min(3, Math.max(1, Math.ceil((f.headline.length * hs * .5) / 1000)));
  const hh = lines * hs * 1.02;
  const total = (f.kicker ? 70 : 0) + hh + (f.badge ? 150 : 0) + (f.sub ? 70 : 0);
  let y = Math.max(190, Math.round(H / 2 - total / 2 + 20));
  const ky = y; if (f.kicker) y += 70;
  const hy = y; y += hh + 40;
  const by = y; if (f.badge) y += 130;
  const sy = y;
  const grad: CSSProperties = { backgroundImage: pal.isLight ? "linear-gradient(180deg,#5DB2FF 0%,#2896FB 50%,#0A4FC0 100%)" : "linear-gradient(180deg,#FFFFFF 0%,#D6EDFF 45%,#6BBEFF 100%)", WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent", WebkitTextFillColor: "transparent", filter: pal.isLight ? "drop-shadow(0 18px 30px rgba(40,150,251,.25))" : "drop-shadow(0 18px 40px rgba(40,150,251,.45))" };
  return (<>
    <Layer id="logo" x={540} y={70} w={270} center><Logo pal={pal} w={270} /></Layer>
    {f.slide && <Layer id="slide" x={930} y={66} w={100}><span style={{ display: "inline-block", padding: "8px 18px", borderRadius: 99, background: "rgba(0,0,0,.3)", color: "#fff", fontFamily: FONT, fontSize: 22 }}>{f.slide}</span></Layer>}
    {f.kicker && <Layer id="kicker" x={540} y={ky} w={940} center field="kicker"><Txt f="kicker" value={f.kicker} pal={pal} style={{ ...P(pal, 42), color: pal.isLight ? "#2896FB" : "#8FD3FF", fontWeight: 500 }} one /></Layer>}
    <Layer id="headline" x={540} y={hy} w={1000} center field="headline"><Txt f="headline" value={f.headline} pal={pal} style={{ ...H1(pal, hs, "center", 800), lineHeight: 1.02, letterSpacing: "-.035em", ...grad }} max={hh + 10} /></Layer>
    {f.badge && <Layer id="badge" x={540} y={by} w={940} center field="badge"><div style={{ display: "flex", justifyContent: "center" }}><Txt f="badge" value={f.badge} pal={pal} style={{ background: "#FFD000", color: "#0B1B3F", fontFamily: FONT, fontWeight: 700, fontSize: fit(f.badge, 66, 20), padding: "10px 32px", borderRadius: 16, boxShadow: "0 16px 40px rgba(0,0,0,.25)", textAlign: "center" }} one /></div></Layer>}
    {f.sub && <Layer id="sub" x={540} y={sy} w={900} center field="sub"><Txt f="sub" value={f.sub} pal={pal} style={{ ...P(pal, 38), color: pal.tx }} max={110} /></Layer>}
    {f.slide && <Layer id="swipe" x={860} y={1240} w={170}><span style={{ fontFamily: FONT, fontSize: 26, color: pal.sub }}>Swipe →</span></Layer>}
  </>);
}

function Steps({ f, pal }: TP) {
  const items = (f.items || []).slice(0, 5);
  const top = 520, gap = Math.min(165, 700 / Math.max(items.length, 1));
  return (<>
    <Layer id="logo" x={540} y={66} w={260} center><Logo pal={pal} w={260} /></Layer>
    {f.kicker && <Layer id="kicker" x={540} y={190} w={900} center field="kicker"><Txt f="kicker" value={f.kicker} pal={pal} style={{ ...P(pal, 30), color: pal.accSolid, fontWeight: 600 }} one /></Layer>}
    <Layer id="headline" x={540} y={f.kicker ? 240 : 200} w={960} center field="headline"><Txt f="headline" value={f.headline} hl={f.highlight} pal={pal} style={H1(pal, fit(f.headline, 80, 26), "center", 700)}  max={(f.kicker ? 260 : 300)} /></Layer>
    {items.map((it, i) => (
      <Layer key={i} id={`item${i}`} x={110} y={top + i * gap} w={860}>
        <div style={{ display: "flex", alignItems: "center", gap: 26, height: gap - 26, borderRadius: 999, background: pal.chip, border: `2px solid ${pal.chipB}`, padding: "0 34px 0 14px", backdropFilter: "blur(10px)" }}>
          <span style={{ width: gap - 54, height: gap - 54, flex: "none", borderRadius: 99, background: pal.isLight ? "linear-gradient(180deg,#4DA8FF,#0A5FD0)" : "#fff", color: pal.isLight ? "#fff" : "#0A2A6E", display: "grid", placeItems: "center", fontFamily: FONT, fontWeight: 700, fontSize: 36 }}>{String(i + 1).padStart(2, "0")}</span>
          <span style={{ fontFamily: FONT, lineHeight: 1.2 }}><b style={{ display: "block", fontSize: fit(it.title, 36, 26, .65), fontWeight: 600, color: pal.tx, whiteSpace: "nowrap" }}>{it.title}</b>{it.text && <span style={{ fontSize: fit(it.text, 25, 38, .7), color: pal.sub, whiteSpace: "nowrap" }}>{it.text}</span>}</span>
        </div>
      </Layer>
    ))}
    {items.length <= 3 && <Layer id="highly" x={700} y={1000} w={330} z={4}><Highly pose={f.highly || "pointing-left"} /></Layer>}
  </>);
}

function Benefits({ f, pal }: TP) {
  const items = (f.items || []).slice(0, 5);
  return (<>
    <Layer id="logo" x={540} y={66} w={260} center><Logo pal={pal} w={260} /></Layer>
    <Layer id="headline" x={540} y={190} w={960} center field="headline"><Txt f="headline" value={f.headline} hl={f.highlight} pal={pal} style={H1(pal, fit(f.headline, 80, 26), "center", 700)}  max={200} /></Layer>
    {f.sub && <Layer id="sub" x={540} y={410} w={860} center field="sub"><Txt f="sub" value={f.sub} pal={pal} style={P(pal, 30)} max={100} /></Layer>}
    {items.map((it, i) => (
      <Layer key={i} id={`item${i}`} x={170} y={530 + i * 130} w={740}>
        <div style={{ display: "flex", alignItems: "center", gap: 24 }}>
          <GlassIcon name={it.icon || FALLBACK_ICONS[i % FALLBACK_ICONS.length]} />
          <span style={{ flex: 1, height: 84, display: "flex", alignItems: "center", padding: "0 34px", borderRadius: 999, background: pal.isLight ? "#fff" : pal.chip, border: `2px solid ${pal.chipB}`, fontFamily: FONT, fontSize: fit(it.title, 32, 26, .65), fontWeight: 600, color: pal.isLight ? "#0B1B3F" : pal.tx, fontStyle: "italic", whiteSpace: "nowrap", overflow: "hidden" }}>{it.title}</span>
        </div>
      </Layer>
    ))}
    {f.cta && <Layer id="cta" x={540} y={1210} w={700} center><div style={{ display: "flex", justifyContent: "center" }}><Pill text={f.cta} pal={pal} tone="outline" size={26} maxW={700} /></div></Layer>}
  </>);
}

function GlassIcon({ name, size = 100 }: { name: string; size?: number }) {
  const I = LUCIDE[name] || CheckCircle2;
  return (
    <span style={{ width: size, height: size, flex: "none", borderRadius: 99, display: "grid", placeItems: "center", background: "radial-gradient(circle at 35% 30%,#8FD0FF 0%,#2896FB 45%,#0A4FC0 100%)", boxShadow: "inset 0 3px 6px rgba(255,255,255,.55), inset 0 -6px 12px rgba(0,30,90,.35), 0 14px 26px rgba(10,60,160,.35)" }}>
      <I size={size * .46} color="#fff" strokeWidth={2.2} />
    </span>
  );
}

function Stats({ f, pal }: TP) {
  const items = (f.items || []).slice(0, 3);
  const spots = [[90, 640, -4], [440, 790, 3], [130, 1000, -2]];
  return (<>
    <Layer id="logo" x={540} y={66} w={260} center><Logo pal={pal} w={260} /></Layer>
    <Layer id="headline" x={80} y={190} w={920} field="headline"><Txt f="headline" value={f.headline} hl={f.highlight} pal={pal} style={H1(pal, fit(f.headline, 92, 24), "left", 800)}  max={300} /></Layer>
    {f.sub && <Layer id="sub" x={80} y={510} w={800} field="sub"><Txt f="sub" value={f.sub} pal={pal} style={P(pal, 30, "left")} max={100} /></Layer>}
    {items.map((it, i) => (
      <Layer key={i} id={`item${i}`} x={spots[i][0]} y={spots[i][1]} w={540} z={3 + i}>
        <GlassCard pal={pal} style={{ transform: `rotate(${spots[i][2]}deg)`, padding: "26px 34px", display: "flex", alignItems: "center", gap: 26 }}>
          <span style={{ fontFamily: FONT, fontWeight: 800, fontSize: 92, lineHeight: 1, letterSpacing: "-.03em", backgroundImage: pal.acc, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent", WebkitTextFillColor: "transparent" }}>{it.title}</span>
          <span style={{ fontFamily: FONT, fontSize: 28, lineHeight: 1.25, color: pal.tx, fontWeight: 500 }}>{it.text}</span>
        </GlassCard>
      </Layer>
    ))}
    <Layer id="arrow" x={780} y={560} w={240} z={2}>
      <svg width="240" height="240" viewBox="0 0 100 100" fill="none" stroke={pal.accSolid} strokeWidth="5" strokeLinecap="round" strokeLinejoin="round" style={{ filter: `drop-shadow(0 0 14px ${pal.accSolid})` }}><path d="M8 88 L38 58 L56 72 L92 22" /><path d="M70 20 H93 V43" /></svg>
    </Layer>
  </>);
}

function Growth({ f, pal }: TP) {
  const bars = [180, 260, 230, 360, 330, 470, 600];
  return (<>
    <Layer id="logo" x={90} y={74} w={240}><Logo pal={pal} w={240} /></Layer>
    <Layer id="headline" x={90} y={200} w={900} field="headline"><Txt f="headline" value={f.headline} hl={f.highlight} pal={pal} style={H1(pal, fit(f.headline, 92, 24), "left", 600)}  max={300} /></Layer>
    {f.sub && <Layer id="sub" x={90} y={520} w={620} field="sub"><Txt f="sub" value={f.sub} pal={pal} style={P(pal, 30, "left")} max={150} /></Layer>}
    <Layer id="bars" x={60} y={700} w={960} h={560} z={1}>
      <div style={{ display: "flex", alignItems: "flex-end", gap: 14, height: "100%" }}>
        {bars.map((h, i) => <div key={i} style={{ flex: 1, height: h, borderRadius: "18px 18px 6px 6px", background: pal.isLight ? `linear-gradient(180deg,rgba(77,168,255,${.55 + i * .06}),rgba(40,150,251,.12))` : `linear-gradient(180deg,rgba(124,200,255,${.5 + i * .07}),rgba(40,150,251,.08))`, border: `2px solid ${pal.isLight ? "rgba(255,255,255,.9)" : "rgba(160,210,255,.45)"}`, boxShadow: "inset 0 2px 0 rgba(255,255,255,.6)" }} />)}
      </div>
    </Layer>
  </>);
}

function Words({ f, pal }: TP) {
  const words = (f.items || []).slice(0, 5);
  const chips = (f.pills || []).slice(0, 4);
  const lh = Math.min(190, 760 / Math.max(words.length, 1));
  return (<>
    {words.map((w, i) => <Layer key={i} id={`w${i}`} x={70} y={130 + i * lh} w={980}><div style={{ ...H1(pal, lh * .78, "left", 700), letterSpacing: "-.035em", whiteSpace: "nowrap" }}>{w.title}</div></Layer>)}
    {chips.length > 0 && <Layer id="chips" x={70} y={130 + words.length * lh + 10} w={940}><div style={{ display: "flex", flexWrap: "wrap", gap: 12 }}>{chips.map((c, i) => <Pill key={i} text={c} pal={pal} tone={i % 2 ? "glass" : "blue"} size={26} maxW={460} />)}</div></Layer>}
    {f.sub && <Layer id="sub" x={70} y={1110} w={700} field="sub"><Txt f="sub" value={f.sub} pal={pal} style={P(pal, 32, "left")} max={100} /></Layer>}
    <Layer id="logo" x={70} y={1240} w={250}><Logo pal={pal} w={250} /></Layer>
  </>);
}

function Offer({ f, pal }: TP) {
  const chips = (f.items || []).slice(0, 6);
  const tape = `${f.tape || "LIMITED OFFER"}  ·  `.repeat(6);
  return (<>
    {f.kicker && <Layer id="kicker" x={60} y={56} w={680} field="kicker"><Txt f="kicker" value={f.kicker} pal={pal} style={{ fontFamily: "'Bebas Neue', sans-serif", fontSize: 92, lineHeight: .9, color: pal.tx, letterSpacing: ".01em" }} one /></Layer>}
    <Layer id="logo" x={790} y={70} w={230}><Logo pal={pal} w={230} /></Layer>
    <Layer id="headline" x={540} y={190} w={1000} center field="headline"><Txt f="headline" value={f.headline} pal={pal} style={{ ...H1(pal, fit(f.headline, 100, 18), "center", 800), backgroundImage: "linear-gradient(180deg,#E8FF6B,#17D94B)", WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent", WebkitTextFillColor: "transparent" }}  max={160} /></Layer>
    <Layer id="panel" x={540} y={360} w={760} center z={1}>
      <GlassCard pal={pal} style={{ padding: 30, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 16 }}>
        {chips.map((c, i) => <span key={i} style={{ height: 66, borderRadius: 99, background: "linear-gradient(180deg,#2B8AF0,#1559C9)", border: "2px solid rgba(160,210,255,.6)", display: "flex", alignItems: "center", gap: 12, padding: "0 22px", fontFamily: FONT, fontSize: fit(c.title, 25, 16, .6), fontWeight: 600, color: "#fff", whiteSpace: "nowrap", overflow: "hidden" }}>{c.title}</span>)}
      </GlassCard>
    </Layer>
    <Layer id="tape" x={-60} y={700} w={1200} z={3}>
      <div style={{ transform: "rotate(-7deg)" }}>
        <div style={{ background: "#E8FF3B", color: "#0B1B3F", fontFamily: FONT, fontWeight: 800, fontStyle: "italic", fontSize: 28, padding: "12px 0", whiteSpace: "nowrap", overflow: "hidden", boxShadow: "0 10px 30px rgba(0,0,0,.35)" }}>{tape}</div>
      </div>
    </Layer>
    {f.sub && <Layer id="sub" x={540} y={880} w={960} center field="sub"><Txt f="sub" value={f.sub} pal={pal} style={{ ...H1(pal, 50, "center", 600) }} one /></Layer>}
    {f.badge && <Layer id="badge" x={540} y={970} w={900} center field="badge"><div style={{ display: "flex", justifyContent: "center" }}><Txt f="badge" value={f.badge} pal={pal} style={{ border: "3px solid #E8FF3B", borderRadius: 18, padding: "12px 34px", fontFamily: FONT, fontWeight: 700, fontSize: 48, color: pal.tx }} one /></div></Layer>}
    {f.cta && <Layer id="cta" x={540} y={1110} w={600} center><div style={{ display: "flex", justifyContent: "center" }}><Pill text={f.cta} pal={pal} tone="green" size={28} maxW={600} /></div></Layer>}
    <Layer id="highly" x={800} y={1080} w={250} z={4}><Highly pose={f.highly || "money-eyes"} /></Layer>
  </>);
}


function EndCard({ f, pal }: TP) {
  const withHighly = !!f.highly && f.highly !== "none";
  const recap = (f.items || []).slice(0, 5);
  const arrow = <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>;
  const button = (y: number) => f.cta ? (
    <Layer id="cta" x={540} y={y} w={760} center>
      <div style={{ display: "flex", justifyContent: "center" }}>
        <span style={{ display: "inline-flex", alignItems: "center", gap: 18, height: 108, padding: "0 50px", borderRadius: 999, background: "linear-gradient(180deg,#4DA8FF,#1E7FE8)", color: "#fff", fontFamily: FONT, fontWeight: 700, fontSize: fit(f.cta, 42, 18, .6), whiteSpace: "nowrap", boxShadow: "0 20px 44px rgba(40,150,251,.45)" }}>{f.cta}{arrow}</span>
      </div>
    </Layer>
  ) : null;
  if (recap.length >= 2 && !withHighly) {
    const rowH = 92, cardH = recap.length * rowH + 56, cardY = 480;
    return (<>
      <Layer id="logo" x={540} y={80} w={280} center><Logo pal={pal} w={280} /></Layer>
      <Layer id="headline" x={540} y={210} w={940} center field="headline"><Txt f="headline" value={f.headline} hl={f.highlight} pal={pal} style={H1(pal, fit(f.headline, 92, 22), "center", 800)} max={210} /></Layer>
      <Layer id="recap" x={150} y={cardY} w={780} z={2}>
        <GlassCard pal={pal} style={{ padding: "28px 40px", height: cardH, display: "flex", flexDirection: "column", justifyContent: "center", gap: 0 }}>
          {recap.map((it, k) => (
            <div key={k} style={{ height: rowH, display: "flex", alignItems: "center", gap: 22, borderTop: k ? `1.5px solid ${pal.isLight ? "rgba(11,27,63,.08)" : "rgba(255,255,255,.1)"}` : "none" }}>
              <span style={{ width: 46, height: 46, borderRadius: 99, flex: "none", display: "grid", placeItems: "center", background: "linear-gradient(180deg,#4DA8FF,#1E7FE8)" }}><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg></span>
              <span style={{ fontFamily: FONT, fontSize: fit(it.title, 32, 24, .65), fontWeight: 600, color: pal.tx, whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{it.title}</span>
            </div>
          ))}
        </GlassCard>
      </Layer>
      {button(cardY + cardH + 60)}
      {f.sub && <Layer id="sub" x={540} y={cardY + cardH + 196} w={820} center field="sub"><Txt f="sub" value={f.sub} pal={pal} style={P(pal, 28)} max={70} /></Layer>}
    </>);
  }
  return (<>
    <Layer id="logo" x={540} y={84} w={300} center><Logo pal={pal} w={300} /></Layer>
    <Layer id="headline" x={540} y={withHighly ? 300 : 470} w={940} center field="headline"><Txt f="headline" value={f.headline} hl={f.highlight} pal={pal} style={H1(pal, fit(f.headline, 104, 20), "center", 800)} max={240} /></Layer>
    {f.sub && <Layer id="sub" x={540} y={withHighly ? 560 : 740} w={820} center field="sub"><Txt f="sub" value={f.sub} pal={pal} style={P(pal, 34)} max={96} /></Layer>}
    {button(withHighly ? 670 : 870)}
    {withHighly && <Layer id="highly" x={540} y={850} w={380} center z={3}><Highly pose={f.highly} /></Layer>}
  </>);
}

/* ---------------- carousel: one panorama across all slides ---------------- */
function Pano({ theme, i, n, cw = W, ch = H }: { theme: CraftTheme; i: number; n: number; cw?: number; ch?: number }) {
  const total = n * cw;
  const base = theme === "light" ? "linear-gradient(180deg,#F7FAFF 0%,#EAF2FF 55%,#DCE9FF 100%)" : theme === "blue" ? "linear-gradient(165deg,#0A2F9E 0%,#0F4FD6 50%,#2B86F5 100%)" : "linear-gradient(175deg,#06112B 0%,#0A1E4F 50%,#0B2A70 100%)";
  return (
    <div style={{ position: "absolute", top: 0, left: -i * cw, width: total, height: ch, background: base, overflow: "hidden" }}>
      {Array.from({ length: n + 1 }, (_, k) => (
        <div key={k} style={{ position: "absolute", width: 900 * (ch / H), height: 900 * (ch / H), left: k * cw - 450 * (ch / H), top: k % 2 ? -260 * (ch / H) : 760 * (ch / H), borderRadius: "50%", background: `radial-gradient(closest-side, ${theme === "light" ? "rgba(40,150,251,.30)" : "rgba(40,150,251,.45)"}, transparent)` }} />
      ))}
    </div>
  );
}

function SlideChrome({ i, n, pal }: { i: number; n: number; pal: Pal }) {
  return (<>
    <div style={{ position: "absolute", right: 44, top: 44, zIndex: 60, padding: "8px 18px", borderRadius: 99, background: pal.isLight ? "rgba(11,27,63,.08)" : "rgba(255,255,255,.12)", color: pal.tx, fontFamily: FONT, fontSize: 22, fontWeight: 600 }}>{i + 1}/{n}</div>
    {i < n - 1 && <div style={{ position: "absolute", right: 48, bottom: 30, zIndex: 60, fontFamily: FONT, fontSize: 24, fontWeight: 600, color: pal.sub }}>Swipe →</div>}
  </>);
}

/* ---------------- reference mode (custom layouts) ---------------- */
const TOK: Record<string, string> = { wh: "#FFFFFF", nv: "#0B1B3F", yl: "#FFD000", bl: "#2896FB", sky: "#7CC4FF", gr: "#17D94B" };
const solid = (c: ColorTok | undefined, pal: Pal, fb: string) => {
  if (!c) return fb;
  if (c === "tx") return pal.tx; if (c === "mut") return pal.sub; if (c === "acc") return pal.accSolid;
  // keep contrast when the theme flips: white text on a light theme, navy on dark
  if (c === "wh" && pal.isLight) return pal.tx;
  if (c === "nv" && !pal.isLight) return pal.tx;
  return TOK[c] || fb;
};

function CustomBg({ layout, theme }: { layout: RefLayout; theme: CraftTheme }) {
  const base = theme === "light" ? "linear-gradient(180deg,#F7FAFF 0%,#EAF2FF 60%,#DCE9FF 100%)" : theme === "blue" ? "linear-gradient(165deg,#0A2F9E 0%,#0F4FD6 50%,#2B86F5 100%)" : "linear-gradient(175deg,#06112B 0%,#0A1E4F 55%,#0B2A70 100%)";
  const pal = PAL[theme];
  return (
    <div style={{ position: "absolute", inset: 0, background: base, overflow: "hidden" }}>
      {(layout.g || []).map((g, i) => {
        const col = solid(g.c, pal, "#2896FB");
        return <div key={i} style={{ position: "absolute", left: g.x - g.r, top: g.y - g.r, width: g.r * 2, height: g.r * 2, borderRadius: "50%", background: `radial-gradient(closest-side, ${col}, transparent)`, opacity: g.o ?? .4 }} />;
      })}
      {layout.grid && <div style={{ position: "absolute", inset: 0, backgroundImage: `linear-gradient(${pal.isLight ? "rgba(40,150,251,.07)" : "rgba(255,255,255,.05)"} 1px,transparent 1px),linear-gradient(90deg,${pal.isLight ? "rgba(40,150,251,.07)" : "rgba(255,255,255,.05)"} 1px,transparent 1px)`, backgroundSize: "54px 54px" }} />}
      {layout.dots && <div style={{ position: "absolute", inset: 0, backgroundImage: `radial-gradient(${pal.isLight ? "rgba(40,150,251,.18)" : "rgba(255,255,255,.12)"} 1.4px,transparent 1.6px)`, backgroundSize: "34px 34px" }} />}
    </div>
  );
}

function Arrows({ size, color }: { size: number; color: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 200 200" fill="none" style={{ filter: `drop-shadow(0 0 18px ${color}66)` }}>
      <path d="M40 100a60 60 0 0 1 98-46" stroke={color} strokeWidth="10" strokeLinecap="round" />
      <path d="M160 100a60 60 0 0 1-98 46" stroke={color} strokeWidth="10" strokeLinecap="round" />
      <path d="M126 30l18 26-31 6" stroke={color} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M74 170l-18-26 31-6" stroke={color} strokeWidth="10" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function PhoneMock({ w, src }: { w: number; src?: string | null }) {
  return (
    <div style={{ width: w, height: w * 2.05, borderRadius: w * .16, background: "#0B0F19", padding: w * .035, boxShadow: "0 30px 70px rgba(0,10,40,.45), inset 0 0 0 2px #2A3145" }}>
      <div style={{ width: "100%", height: "100%", borderRadius: w * .13, overflow: "hidden", background: "#fff", position: "relative" }}>
        {src ? <img src={src} alt="" style={{ width: "100%", height: "100%", objectFit: "cover", objectPosition: "top" }} /> : <AppMock />}
        <div style={{ position: "absolute", top: w * .03, left: "50%", transform: "translateX(-50%)", width: w * .3, height: w * .07, borderRadius: 99, background: "#0B0F19" }} />
      </div>
    </div>
  );
}

function RefEl({ e, i, pal, img }: { e: El; i: number; pal: Pal; img: CraftImages }) {
  const id = `e${i}`, f = `el${i}` as keyof CraftFields;
  const w = e.w ?? 300, h = e.h;
  const rot = e.rot ? { transform: `rotate(${e.rot}deg)` } : undefined;
  const round = e.t === "ring" || e.t === "circle" || e.t === "arrows";
  const ex = round ? e.x - w / 2 : e.x, ey = round ? e.y - w / 2 : e.y;
  const wrap = (child: ReactNode, opts: { field?: boolean; ww?: number; hh?: number; z?: number } = {}) =>
    <Layer id={id} x={ex} y={ey} w={opts.ww ?? e.w} h={opts.hh} z={opts.z ?? (opts.field ? 100 + i : 2 + i)} field={opts.field ? f : undefined}><div style={rot} data-ei={i} data-et={e.t}>{child}</div></Layer>;
  switch (e.t) {
    case "text": {
      const s = e.s ?? 40, acc = e.c === "acc";
      const style: CSSProperties = { fontFamily: FONT, fontWeight: e.wt ?? (s > 60 ? 700 : 400), fontSize: s, lineHeight: s > 60 ? 1.06 : 1.32, letterSpacing: s > 60 ? "-.025em" : "0", textAlign: e.al === "c" ? "center" : e.al === "r" ? "right" : "left",
        ...(acc ? { backgroundImage: pal.acc, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent", WebkitTextFillColor: "transparent" } : { color: solid(e.c, pal, pal.tx) }) };
      return wrap(<Txt f={f} value={e.tx || ""} hl={acc ? undefined : e.hl} pal={pal} style={style} max={h ? h * 1.2 : undefined} />, { field: true });
    }
    case "num": {
      const s = e.s ?? 300;
      const style: CSSProperties = { fontFamily: FONT, fontWeight: e.wt ?? 800, fontSize: s, lineHeight: 1, letterSpacing: "-.04em", textAlign: e.al === "c" ? "center" : e.al === "r" ? "right" : "left", whiteSpace: "nowrap",
        ...(e.v === "outline" ? { color: "transparent", WebkitTextStroke: `3px ${solid(e.c, pal, pal.accSolid)}` } : e.v === "solid" ? { color: solid(e.c, pal, pal.tx) } : { backgroundImage: pal.isLight ? "linear-gradient(180deg,#6BB8FF,#2896FB 55%,#0A5FD0)" : "linear-gradient(180deg,#FFFFFF,#BFE3FF 60%,#5DB2FF)", WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent", WebkitTextFillColor: "transparent" }) };
      return wrap(<Txt f={f} value={e.tx || ""} pal={pal} style={style} one />, { field: true });
    }
    case "pill": {
      const tone = (["glass", "blue", "yellow", "outline", "live", "white", "navy"].includes(e.v || "") ? e.v : "glass") as "glass";
      return wrap(<Pill text={e.tx || ""} pal={pal} tone={tone} size={e.s ?? 24} maxW={Math.max(200, W - e.x - 40)} />, { field: true, ww: undefined });
    }
    case "btn": {
      const s = e.s ?? 26, v = e.v || "white";
      const bg = v === "blue" ? "linear-gradient(180deg,#4DA8FF,#1E7FE8)" : v === "navy" ? "#0B1B3F" : v === "outline" ? "transparent" : "#FFFFFF";
      const col = v === "white" ? "#0B1B3F" : v === "outline" ? pal.tx : "#FFFFFF";
      return wrap(
        <span style={{ display: "inline-flex", alignItems: "center", gap: 14, height: s * 2.3, padding: `0 ${s * 1.1}px`, borderRadius: 999, background: bg, color: col, border: v === "outline" ? `2px solid ${pal.isLight ? "rgba(11,27,63,.3)" : "rgba(255,255,255,.6)"}` : "none", fontFamily: FONT, fontWeight: 600, fontSize: fit(e.tx, s, 22, .6), whiteSpace: "nowrap", boxShadow: v === "outline" ? "none" : "0 12px 28px rgba(0,20,80,.22)" }}>
          {e.tx}{e.n === "arrow" && <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round"><path d="M5 12h14M13 6l6 6-6 6" /></svg>}
        </span>, { field: true });
    }
    case "logo": return wrap(<Logo pal={e.v === "white" ? { ...pal, logo: LOGO.light } : e.v === "dark" ? { ...pal, logo: LOGO.dark } : pal} w={w} />);
    case "shot": return wrap(<Shot src={img.shot} pal={pal} tilt={e.v === "tilt"} style={{ width: w, height: h ?? w * .62, ...(e.v === "plain" ? { padding: 0, border: "none", background: "transparent" } : null) }} />, { z: 1 + i });
    case "phone": return wrap(<PhoneMock w={w} src={img.shot} />);
    case "photo": {
      const hh = h ?? w * 1.1, v = e.v || "rect";
      if (v === "cutout") return wrap(<Person src={img.photo} style={{ width: w }} />);
      const radius = v === "circle" ? "50%" : v === "arch" ? `${w / 2}px ${w / 2}px 24px 24px` : v === "round" ? 48 : 24;
      return wrap(
        <div style={{ width: w, height: hh, borderRadius: radius, overflow: "hidden", position: "relative", background: "radial-gradient(70% 80% at 60% 40%,#2B86F5,#0A2F9E)" }}>
          {img.photo ? <img src={img.photo} alt="" style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} /> : <Person style={{ position: "absolute", width: "130%", left: "-15%", bottom: 0 }} />}
        </div>, { z: 1 + i });
    }
    case "highly": return wrap(<Highly pose={e.pose} style={{ width: w }} />);
    case "icon": {
      const v = e.v || "glass", I = LUCIDE[e.n || ""] || Sparkles;
      if (v === "glass") return wrap(<GlassIcon name={e.n || "sparkles"} size={w} />);
      if (v === "tile") return wrap(<span style={{ width: w, height: w, borderRadius: w * .26, display: "grid", placeItems: "center", background: "linear-gradient(160deg,#4DA8FF,#0A5FD0)", boxShadow: "inset 0 2px 0 rgba(255,255,255,.4), 0 14px 26px rgba(10,60,160,.3)" }}><I size={w * .5} color="#fff" strokeWidth={2.2} /></span>);
      if (v === "outline") return wrap(<span style={{ width: w, height: w, borderRadius: 99, display: "grid", placeItems: "center", border: `2px solid ${solid(e.c, pal, pal.accSolid)}` }}><I size={w * .5} color={solid(e.c, pal, pal.accSolid)} strokeWidth={2} /></span>);
      return wrap(<I size={w} color={solid(e.c, pal, pal.accSolid)} strokeWidth={2} />);
    }
    case "spark": return wrap(<Sparkle size={w} color={solid(e.c, pal, pal.accSolid)} />);
    case "cursor": return wrap(<Cursor size={w} />, { z: 40 + i });
    case "ring": {
      const col = solid(e.c, pal, pal.accSolid), v = e.v || "thin";
      return wrap(<div style={{ width: w, height: w, borderRadius: "50%", border: `${v === "thick" ? 18 : v === "glow" ? 4 : 2.5}px ${v === "dashed" ? "dashed" : "solid"} ${col}`, opacity: v === "thin" ? .6 : 1, boxShadow: v === "glow" ? `0 0 40px ${col}, inset 0 0 40px ${col}55` : undefined }} />, { z: 1 + i });
    }
    case "arrows": return wrap(<Arrows size={w} color={solid(e.c, pal, pal.isLight ? "#2896FB" : "#9CD3FF")} />);
    case "circle": {
      const col = solid(e.c, pal, "#2896FB"), v = e.v || "solid";
      const bg = v === "glass" ? (pal.isLight ? "rgba(255,255,255,.6)" : "rgba(255,255,255,.08)") : v === "glow" ? `radial-gradient(closest-side, ${col}aa 0%, ${col}55 55%, transparent 100%)` : col;
      return wrap(<div style={{ width: w, height: w, borderRadius: "50%", background: bg, border: v === "glass" ? `2px solid ${pal.chipB}` : undefined, backdropFilter: v === "glass" ? "blur(12px)" : undefined }} />, { z: 1 + i });
    }
    case "card": {
      const v = e.v || "glass";
      const bg = v === "white" ? "#FFFFFF" : v === "blue" ? "linear-gradient(160deg,#3FA2FF,#0F4FD6)" : v === "navy" ? "#0B1B3F" : pal.card;
      return wrap(<div style={{ width: w, height: h ?? w * .6, borderRadius: e.r ?? 28, background: bg, border: v === "glass" ? `2px solid ${pal.cardB}` : undefined, backdropFilter: v === "glass" ? "blur(14px)" : undefined, boxShadow: pal.isLight ? "0 24px 50px rgba(20,70,160,.16)" : "0 24px 60px rgba(0,8,30,.4)" }} />, { z: 1 + i });
    }
    case "line": return wrap(<div style={{ width: w, height: 3, borderRadius: 3, background: solid(e.c, pal, pal.accSolid), opacity: .7 }} />);
    case "bars": {
      const hh = h ?? 400, bars = [.3, .45, .4, .62, .56, .8, 1];
      return wrap(<div style={{ width: w, height: hh, display: "flex", alignItems: "flex-end", gap: 12 }}>{bars.map((b, k) => <div key={k} style={{ flex: 1, height: `${b * 100}%`, borderRadius: "16px 16px 6px 6px", background: `linear-gradient(180deg,rgba(124,200,255,${.5 + k * .07}),rgba(40,150,251,.1))`, border: "2px solid rgba(160,210,255,.45)" }} />)}</div>, { z: 1 + i });
    }
    case "search": return wrap(
      <div style={{ width: w, height: 92, borderRadius: 99, background: "#fff", display: "flex", alignItems: "center", gap: 16, padding: "0 14px 0 28px", boxShadow: "0 20px 50px rgba(0,20,80,.25)" }}>
        <img src={`${A}logos/Lockup=Icon, Color=Full.png`} alt="" style={{ width: 34, height: 34, objectFit: "contain" }} /><span style={{ flex: 1, fontFamily: FONT, fontSize: 26, color: "#0B1B3F", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{e.tx}</span>
        <span style={{ width: 64, height: 64, borderRadius: 99, background: "linear-gradient(180deg,#4DA8FF,#0A5FD0)", display: "grid", placeItems: "center" }}><svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2.6" strokeLinecap="round"><path d="M12 19V5M5 12l7-7 7 7" /></svg></span>
      </div>, { field: true });
  }
  return null;
}

function Custom({ layout, pal, img }: { layout: RefLayout; pal: Pal; img: CraftImages }) {
  const host = useRef<HTMLSpanElement | null>(null);
  // Auto-QC: a text block that runs into the element below it shrinks until it clears.
  useLayoutEffect(() => {
    const root = host.current?.parentElement; if (!root) return;
    const run = () => {
      const nodes = [...root.querySelectorAll<HTMLElement>("[data-ei]")];
      const at = (n: HTMLElement) => n.getBoundingClientRect();
      for (const n of nodes) {
        if (n.dataset.et !== "text") continue;
        const tx = n.querySelector<HTMLElement>("div") || n; const base = parseFloat(getComputedStyle(tx).fontSize);
        const i = +(n.dataset.ei || 0), me = layout.els[i];
        const below = nodes.filter((m) => m !== n && ["text", "pill", "btn", "search", "num"].includes(m.dataset.et || "") && layout.els[+(m.dataset.ei || 0)].y > me.y);
        for (let k = 0; k < 16; k++) {
          const r = at(n); const hit = below.some((m) => { const q = at(m); return q.top > r.top + r.height * .5 && q.top < r.bottom - 2 && q.left < r.right && q.right > r.left; });
          if (!hit) break;
          const size = parseFloat(getComputedStyle(tx).fontSize) * .94; if (size < base * .5) break; tx.style.fontSize = `${size}px`;
        }
      }
    };
    run(); document.fonts?.ready.then(run);
  }, [layout]);
  return <><span ref={host} style={{ display: "none" }} />{layout.els.map((e, i) => <RefEl key={i} e={e} i={i} pal={pal} img={img} />)}</>;
}


/* ---------------- New Features of the Week (Isa's weekly carousel) ---------------- */
const NF_GRAD = "linear-gradient(180deg,#9FD8FF 0%,#4DB0FF 42%,#1F7FEA 100%)";
function NFCover({ f }: TP) {
  const ns = fit(f.headline, 330, 4, .45), ks = fit(f.kicker, 180, 8, .5), ss = fit(f.sub, 76, 12, .55);
  const tx = (size: number, extra: CSSProperties): CSSProperties => ({ fontFamily: FONT, fontWeight: 900, fontSize: size, lineHeight: .9, letterSpacing: "-.03em", textAlign: "center", textTransform: "uppercase", whiteSpace: "nowrap", ...extra });
  return (<>
    <Layer id="headline" x={540} y={90} w={1000} center field="headline"><Txt f="headline" value={f.headline} pal={PAL.dark} one style={tx(ns, { backgroundImage: NF_GRAD, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent", WebkitTextFillColor: "transparent", filter: "drop-shadow(0 10px 30px rgba(40,150,251,.45))" })} /></Layer>
    {f.kicker && <Layer id="kicker" x={540} y={90 + ns * .86} w={1000} center z={3} field="kicker"><Txt f="kicker" value={f.kicker} pal={PAL.dark} one style={tx(ks, { color: "#FFD000", textTransform: "none", letterSpacing: "-.02em", textShadow: "0 8px 26px rgba(0,8,40,.55)" })} /></Layer>}
    {f.sub && <Layer id="sub" x={540} y={90 + ns * .86 + ks * .98} w={1000} center field="sub"><Txt f="sub" value={f.sub} pal={PAL.dark} one style={tx(ss, { color: "#FFFFFF", letterSpacing: ".01em" })} /></Layer>}
    <div style={{ position: "absolute", left: 140, top: 760, width: 800, height: 520, borderRadius: "50%", background: "radial-gradient(closest-side,rgba(40,150,251,.55),rgba(40,150,251,0))", zIndex: 1 }} />
    <Layer id="highly" x={540} y={700} w={640} center z={2}><Highly pose={f.highly || "flying"} /></Layer>
  </>);
}
function NFSlide({ f, pal, img }: TP) {
  const hs = fit(f.headline, 74, 32, .6);
  const lines = Math.min(3, Math.max(1, Math.ceil((f.headline.length * hs * .55) / 940)));
  const hy = 190;
  const shotY = Math.round(hy + lines * hs * 1.12 + 48);
  const subH = f.sub ? Math.min(220, Math.ceil((f.sub.length * 30 * .5) / 900) * 30 * 1.4 + 10) : 0;
  const shotH = Math.max(380, Math.min(620, H - 80 - (subH ? subH + 50 : 20) - shotY));
  return (<>
    <Layer id="logo" x={540} y={78} w={300} center><Logo pal={pal} w={300} /></Layer>
    <Layer id="headline" x={540} y={hy} w={960} center field="headline"><Txt f="headline" value={f.headline} pal={pal} style={{ ...H1(pal, hs, "center", 700), color: "#FFFFFF", lineHeight: 1.12 }} max={lines * hs * 1.16 + 8} /></Layer>
    <Layer id="shot" x={540} y={shotY} w={900} h={shotH} center z={1}>
      {(f.shot || img.shot)
        // whole screenshot, never cropped: the glass card hugs the image's own shape
        ? <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center" }}>
            <div style={{ padding: 12, borderRadius: 30, background: "rgba(120,180,255,.12)", border: "2px solid rgba(140,200,255,.55)", boxShadow: "0 0 70px rgba(40,150,251,.55), 0 30px 80px rgba(0,8,30,.55)", maxWidth: "100%", maxHeight: "100%", display: "flex" }}>
              <img src={(f.shot || img.shot)!} alt="" draggable={false} style={{ display: "block", maxWidth: 876, maxHeight: shotH - 28, width: "auto", height: "auto", borderRadius: 20, background: "#fff" }} />
            </div>
          </div>
        : <Shot src={null} pal={pal} style={{ width: "100%", height: "100%" }} />}
    </Layer>
    {f.sub && <Layer id="sub" x={540} y={shotY + shotH + 44} w={900} center field="sub"><Txt f="sub" value={f.sub} pal={pal} style={{ ...P(pal, 30), color: "#FFFFFF", lineHeight: 1.4 }} max={230} /></Layer>}
  </>);
}

const RENDER: Record<string, (p: TP) => JSX.Element> = {
  feature: Feature, prompt: Prompt, bignum: BigNum, highly: HighlyHero, course: Course, photo: Photo, quote: Quote,
  cover: Cover, steps: Steps, benefits: Benefits, stats: Stats, growth: Growth, words: Words, offer: Offer, endcard: EndCard,
  nfcover: NFCover, nfslide: NFSlide,
};

/** Everything has arrived by this time (s); later frames are identical, so export reuses them. */
export const ANIM_SETTLE = 2.6;

/* ---------------- sizes: reflow + QC ---------------- */
export type SizeKey = "4:5" | "1:1" | "9:16" | "16:9";
export const SIZES: Record<SizeKey, { w: number; h: number; label: string; use: string }> = {
  "4:5": { w: 1080, h: 1350, label: "4:5", use: "Feed post" },
  "1:1": { w: 1080, h: 1080, label: "1:1", use: "Square" },
  "9:16": { w: 1080, h: 1920, label: "9:16", use: "Story / Reel" },
  "16:9": { w: 1920, h: 1080, label: "16:9", use: "LinkedIn / Ads" },
};
export interface QCCheck { id: string; name: string; ok: boolean; detail?: string }
export interface QCResult { size: SizeKey; ok: boolean; checks: QCCheck[] }

type R4 = { id: string; x: number; y: number; w: number; h: number; text: boolean; bleed: boolean; minFont: number };
const TEXT_ID = /^(logo|pills|chips|kicker|headline|sub|cta|host|badge|slide|swipe|recap|item\d+|w\d+|chip\d+)$/;
// bounding box of what is actually on the master canvas (parts hanging off the edge do not count)
const union = (rs: R4[]) => rs.length ? rs.reduce((b, r) => ({ x: Math.min(b.x, Math.max(0, r.x)), y: Math.min(b.y, Math.max(0, r.y)), x2: Math.max(b.x2, Math.min(W, r.x + r.w)), y2: Math.max(b.y2, Math.min(H, r.y + r.h)) }), { x: 1e9, y: 1e9, x2: -1e9, y2: -1e9 }) : null;

/** Map every layer of the 4:5 master onto another canvas, then check it. Pure maths on measured boxes. */
function reflow(rects: R4[], size: SizeKey): { map: Record<string, { tx: number; ty: number; k: number }>; qc: QCResult } {
  const { w: cw, h: ch } = SIZES[size];
  const map: Record<string, { tx: number; ty: number; k: number }> = {};
  const place = (r: R4, cx: number, cy: number, k: number) => {
    // things sitting on the bottom edge (people cut-outs, shades) stay on the bottom edge
    if (r.y + r.h >= H - 2 && !r.text) cy = ch - (r.h * k) / 2;
    map[r.id] = { tx: cx - (r.x + r.w / 2), ty: cy - (r.y + r.h / 2), k };
  };
  const solve = (shrink: number) => {
    for (const k of Object.keys(map)) delete map[k];
    if (size === "4:5") return;
    // thin full-width bands (tapes, shades) stretch across; big full-bleed photos act as visuals in 16:9
    for (const r of rects) if (r.bleed && r.h < 320) { map[r.id] = { tx: cw / 2 - (r.x + r.w / 2), ty: (r.y + r.h / 2) * (ch / H) - (r.y + r.h / 2), k: Math.max(1, cw / W) }; }
    const content = rects.filter((r) => !r.bleed);
    const B = union(content); if (!B) return;
    const Bw = B.x2 - B.x, Bh = B.y2 - B.y, Bcx = (B.x + B.x2) / 2, Bcy = (B.y + B.y2) / 2;
    if (size === "1:1") {
      // sizes shrink a little, gaps shrink more: type stays readable
      const ky = Math.min(1, (ch - 120) / Bh) * shrink;
      const k = Math.min(1, (cw - 120) / Bw, Math.max(.82, ky)) * shrink;
      for (const r of rects) { if (r.bleed && r.h < 320) continue; const cx = r.x + r.w / 2, cy = r.y + r.h / 2; r.bleed ? place(r, cw / 2 + (cx - W / 2) * (cw / W), cy * (ch / H), Math.max(k, ch / H)) : place(r, cw / 2 + (cx - Bcx) * k, ch / 2 + (cy - Bcy) * ky, k); }
    } else if (size === "9:16") {
      const ky = Math.min(1.35, (ch - 260) / Bh);
      const k = Math.min(1, (cw - 100) / Bw) * shrink;
      for (const r of rects) { if (r.bleed && r.h < 320) continue; const cx = r.x + r.w / 2, cy = r.y + r.h / 2; r.bleed ? place(r, cx, cy * (ch / H), ch / H) : place(r, cw / 2 + (cx - Bcx) * k, ch / 2 + (cy - Bcy) * ky, k); }
    } else {
      const T = rects.filter((r) => r.text && !r.bleed), V = rects.filter((r) => !r.text && (!r.bleed || r.h >= 320));
      const TB = union(T), VB = union(V);
      if (!VB || !TB) {
        const k = Math.min(1, (ch - 120) / Bh, (cw - 200) / Bw) * shrink;
        for (const r of rects) { if (r.bleed && r.h < 320) continue; place(r, cw / 2 + (r.x + r.w / 2 - Bcx) * k, ch / 2 + (r.y + r.h / 2 - Bcy) * k, k); }
      } else {
        const kTy = Math.min(1, (ch - 140) / (TB.y2 - TB.y)) * shrink;
        const kT = Math.min(1, 840 / (TB.x2 - TB.x), Math.max(.85, kTy)) * shrink;
        const kV = Math.min(1, 860 / (VB.x2 - VB.x), (ch - 100) / (VB.y2 - VB.y)) * shrink;
        const tcx = (TB.x + TB.x2) / 2, tcy = (TB.y + TB.y2) / 2, vcx = (VB.x + VB.x2) / 2, vcy = (VB.y + VB.y2) / 2;
        for (const r of T) place(r, 520 + (r.x + r.w / 2 - tcx) * kT, ch / 2 + (r.y + r.h / 2 - tcy) * kTy, kT);
        for (const r of V) place(r, 1420 + (r.x + r.w / 2 - vcx) * kV, ch / 2 + (r.y + r.h / 2 - vcy) * kV, kV);
      }
    }
  };
  const check = (): QCResult => {
    const out = rects.map((r) => { const m = map[r.id] ?? { tx: 0, ty: 0, k: 1 }; const cx = r.x + r.w / 2 + m.tx, cy = r.y + r.h / 2 + m.ty; return { ...r, x: cx - r.w * m.k / 2, y: cy - r.h * m.k / 2, w: r.w * m.k, h: r.h * m.k, k: m.k }; });
    const txt = out.filter((r) => r.text && r.w > 2 && r.h > 2);
    const M = 24;
    const outside = txt.filter((r) => r.x < M - 1 || r.y < M - 1 || r.x + r.w > cw - M + 1 || r.y + r.h > ch - M + 1);
    const hits: string[] = [];
    for (let i = 0; i < txt.length; i++) for (let j = i + 1; j < txt.length; j++) {
      const a = txt[i], b = txt[j];
      const ix = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), iy = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
      if (ix > 6 && iy > 6 && ix * iy > .04 * Math.min(a.w * a.h, b.w * b.h)) hits.push(`${a.id}/${b.id}`);
    }
    const small = txt.filter((r) => r.id !== "slide" && r.id !== "swipe" && r.minFont > 0 && r.minFont * r.k < 18 * (Math.min(cw, ch) / 1080));
    const logo = out.some((r) => r.id === "logo" || r.id.startsWith("logo") || (r as any).isLogo);
    const checks: QCCheck[] = [
      { id: "logo", name: "HighLevel logo", ok: logo },
      { id: "safe", name: "Inside safe area", ok: !outside.length, detail: outside.map((r) => r.id).join(", ") },
      { id: "overlap", name: "No text overlaps", ok: !hits.length, detail: hits.join(", ") },
      { id: "size", name: "Text readable", ok: !small.length, detail: small.map((r) => r.id).join(", ") },
    ];
    return { size, ok: checks.every((c) => c.ok), checks };
  };
  let qc: QCResult = { size, ok: true, checks: [] };
  for (const shrink of [1, .92, .85, .78]) { solve(shrink); qc = check(); if (qc.ok) break; }
  return { map: { ...map }, qc };
}

/* ---------------- public component ---------------- */
export function CraftDesign({ doc, images, editable = false, scale = 1, onChange, sel, onSel, exportName, size = "4:5", onQC, anim }: {
  doc: CraftDoc; images: CraftImages; editable?: boolean; scale?: number; onChange?: (d: CraftDoc) => void;
  sel?: string | null; onSel?: (id: string | null) => void; exportName?: string; size?: SizeKey; onQC?: (r: QCResult) => void;
  anim?: { t: number; dur: number };
}) {
  const [editing, setEditing] = useState<string | null>(null);
  const [map, setMap] = useState<Ctx["map"]>({});
  const [guides, setGuides] = useState<{ x: number[]; y: number[] }>({ x: [], y: [] });
  const root = useRef<HTMLDivElement | null>(null);
  const pal = PAL[doc.theme];
  const R = RENDER[doc.template] ?? Feature;
  const { w: cw, h: ch } = SIZES[size];
  const ctx: Ctx = {
    editable, scale, off: doc.off, sel: sel ?? null, setSel: (id) => onSel?.(id), map, cw, ch, anim, setGuides: (g) => setGuides((p) => (JSON.stringify(p) === JSON.stringify(g) ? p : g)),
    setOff: (id, o) => onChange?.({ ...doc, off: { ...doc.off, [id]: o } }),
    editing, setEditing: (f) => setEditing(f),
    setField: (f, v) => {
      const m = /^el(\d+)$/.exec(String(f));
      if (m && doc.layout) { const els = doc.layout.els.slice(); els[+m[1]] = { ...els[+m[1]], tx: v }; onChange?.({ ...doc, layout: { ...doc.layout, els } }); return; }
      onChange?.({ ...doc, fields: { ...doc.fields, [f]: v } });
    },
  };
  // measure the master layout, reflow it for this size, and QC the result
  useLayoutEffect(() => {
    const el = root.current; if (!el) return;
    const run = () => {
      const rects: R4[] = [...el.querySelectorAll<HTMLElement>("[data-lid]")].map((n) => {
        const id = n.dataset.lid || "";
        const inner = n.querySelector<HTMLElement>("[data-et]");
        const et = inner?.dataset.et;
        const isText = doc.template === "custom" ? ["text", "pill", "btn", "num", "search", "logo"].includes(et || "") : TEXT_ID.test(id);
        const fonts = [...n.querySelectorAll<HTMLElement>("*")].filter((q) => q.childNodes.length && [...q.childNodes].some((c) => c.nodeType === 3 && (c.textContent || "").trim())).map((q) => parseFloat(getComputedStyle(q).fontSize));
        const r: R4 & { isLogo?: boolean } = { id, x: n.offsetLeft, y: n.offsetTop, w: n.offsetWidth, h: n.offsetHeight, text: isText, bleed: n.offsetWidth >= W - 20 && n.offsetLeft <= 10, minFont: fonts.length ? Math.min(...fonts) : 0 };
        if (et === "logo") r.isLogo = true;
        return r;
      });
      const { map: m, qc } = reflow(rects, size);
      setMap((prev) => (JSON.stringify(prev) === JSON.stringify(m) ? prev : m));
      onQC?.(qc);
    };
    run();
    document.fonts?.ready.then(run);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [doc, size, images.shot, images.photo]);
  const v = doc.id.charCodeAt(0) % 2;
  return (
    <EdCtx.Provider value={ctx}>
      <div ref={root} data-output="" data-craft-design data-export-name={exportName} onPointerDown={() => { if (editable) { onSel?.(null); } }}
        style={{ position: "relative", width: cw, height: ch, overflow: "hidden", fontFamily: FONT, userSelect: editable ? "none" : undefined }}>
        {doc.template === "custom" && doc.layout ? <>
          <CustomBg layout={doc.layout} theme={doc.theme} />
          <Custom layout={doc.layout} pal={pal} img={images} />
        </> : <>
          <div style={{ position: "absolute", inset: 0, transform: anim ? `scale(${1.05 - 0.05 * (1 - Math.pow(1 - Math.min(1, anim.t / ANIM_SETTLE), 3))})` : undefined, transformOrigin: "50% 40%" }}>
            {doc.set?.kind === "carousel" && doc.set.seamless ? <Pano theme={doc.theme} i={doc.set.i} n={doc.set.n} cw={cw} ch={ch} /> : <Bg theme={doc.theme} v={v} />}
          </div>
          <R f={doc.set?.kind === "carousel" ? { ...doc.fields, slide: undefined } : doc.fields} pal={pal} theme={doc.theme} img={images} />
          {doc.set?.kind === "carousel" && <SlideChrome i={doc.set.i} n={doc.set.n} pal={pal} />}
        </>}
        {editable && guides.x.map((gx, k) => <div key={`gx${k}`} style={{ position: "absolute", left: gx - 1 / scale, top: 0, width: 2 / scale, height: ch, background: "#FF3B9A", zIndex: 999, pointerEvents: "none", boxShadow: "0 0 0 .5px rgba(255,255,255,.4)" }} />)}
        {editable && guides.y.map((gy, k) => <div key={`gy${k}`} style={{ position: "absolute", top: gy - 1 / scale, left: 0, height: 2 / scale, width: cw, background: "#FF3B9A", zIndex: 999, pointerEvents: "none", boxShadow: "0 0 0 .5px rgba(255,255,255,.4)" }} />)}
      </div>
    </EdCtx.Provider>
  );
}
