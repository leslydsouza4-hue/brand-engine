import { useState, useRef, useCallback, useEffect, useLayoutEffect } from "react";
import { Move, RotateCcw, Type } from "lucide-react";
import { LivePreview } from "./LivePreview";
import { DownloadButton } from "./DownloadButton";
import { useExport } from "./useExport";
import { useSessionState } from "./sessions/useSessionState";
import bgUrl from "@/assets/release-radar/bg.jpg";
import fadesUrl from "@/assets/release-radar/fades.webp";
import labelUrl from "@/assets/release-radar/label.webp";
import logoUrl from "@/assets/release-radar/logo.webp";
import chaseUrl from "@/assets/release-radar/chase.webp";
import ryanUrl from "@/assets/release-radar/ryan.webp";
import emmaUrl from "@/assets/release-radar/emma.webp";

/** Release Radar YouTube thumbnail (1920x1080), rebuilt from Isa's rr.psd.
 *  Everything that changes week to week is live: title, dates, subline, host pair, sizes, host position. */

const W = 1920;
const cq = (px: number) => `${(px / W) * 100}cqw`;

type HostKey = "chase" | "ryan" | "emma";
const HOSTS: Record<HostKey, { name: string; src: string; x: number; y: number; w: number; h: number }> = {
  chase: { name: "Chase", src: chaseUrl, x: 507, y: 157, w: 1567, h: 1937 },
  ryan: { name: "Ryan", src: ryanUrl, x: 1419, y: 157, w: 501, h: 1095 },
  emma: { name: "Emma", src: emmaUrl, x: 805, y: 180, w: 860, h: 1108 },
};
const PAIRS = [
  { id: "chase-ryan", label: "Chase + Ryan", hosts: ["ryan", "chase"] as HostKey[] },
  { id: "ryan-emma", label: "Ryan + Emma", hosts: ["ryan", "emma"] as HostKey[] },
];
type Adj = { dx: number; dy: number; s: number };
const ADJ0: Adj = { dx: 0, dy: 0, s: 100 };

const SIZE0 = { title: 136, date: 35, sub: 125 };
const GRAD = "linear-gradient(90deg, #46AEF7 0%, #1DD5E6 100%)";
const WHITE = "#FAF6F6";

/** Shrinks a text box's font until it fits its box (never grows past the chosen size). */
function useFit(deps: unknown[]) {
  const ref = useRef<HTMLDivElement>(null);
  const [fit, setFit] = useState(1);
  const [fontTick, setFontTick] = useState(0);
  useEffect(() => { // re-fit once webfonts land (fallback fonts are wider and would leave the text shrunk)
    const f = document.fonts; if (!f) return;
    const bump = () => setFontTick((t) => t + 1);
    f.ready.then(bump); f.addEventListener?.("loadingdone", bump);
    return () => f.removeEventListener?.("loadingdone", bump);
  }, []);
  useLayoutEffect(() => { setFit(1); }, [...deps, fontTick]); // eslint-disable-line react-hooks/exhaustive-deps
  useLayoutEffect(() => {
    const el = ref.current; if (!el) return;
    const t = el.firstElementChild as HTMLElement | null; if (!t) return;
    // line boxes only (tight line-height makes glyphs ink past the box, which is fine)
    if ((t.offsetHeight > el.clientHeight + 1 || t.scrollWidth > el.clientWidth + 1) && fit > 0.45) setFit((f) => +(f * 0.96).toFixed(3));
  });
  return [ref, fit] as const;
}

function Slider({ name, value, min, max, onChange }: { name: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
return (
  <div className="mb-[10px]">
    <div className="flex justify-between text-[11px] font-medium text-[#64748B] mb-[4px]">{name} <span className="font-semibold text-[#94A3B8]">{value}</span></div>
    <input type="range" min={min} max={max} value={value} onChange={(e) => onChange(Number(e.target.value))} className="w-full h-[4px] rounded-[4px] bg-[rgba(255,255,255,0.06)] outline-none appearance-none" />
  </div>
);
}

export function ReleaseRadarWorkspace() {
  const { isExporting, handleExport } = useExport();
  const previewRef = useRef<HTMLDivElement>(null);

  const [title, setTitle] = useSessionState("rr.title", "Agent Studio:\nVibe Code Agents");
  const [date, setDate] = useSessionState("rr.date", "Feb 23rd - 27th, 2026");
  const [sub, setSub] = useSessionState("rr.sub", "+ More Features\nYou’ll Love!");
  const [showSub, setShowSub] = useSessionState("rr.showSub", true);
  const [pairId, setPairId] = useSessionState("rr.pair", "chase-ryan");
  const [sizes, setSizes] = useSessionState("rr.sizes", SIZE0);
  const [adj, setAdj] = useSessionState<Record<string, Adj>>("rr.adj", {});
  const pair = PAIRS.find((p) => p.id === pairId) || PAIRS[0];
  const [active, setActive] = useState<HostKey>(pair.hosts[1]);
  useEffect(() => { if (!pair.hosts.includes(active)) setActive(pair.hosts[1]); }, [pairId]); // eslint-disable-line react-hooks/exhaustive-deps

  const a = (k: HostKey) => adj[k] || ADJ0;
  const setA = (k: HostKey, p: Partial<Adj>) => setAdj({ ...adj, [k]: { ...a(k), ...p } });

  const [titleRef, titleFit] = useFit([title, sizes.title]);
  const [subRef, subFit] = useFit([sub, sizes.sub, showSub]);

  // drag the selected host on the preview
  const drag = useRef<{ x: number; y: number; dx: number; dy: number; k: HostKey } | null>(null);
  const [dragging, setDragging] = useState(false);
  const onDown = (cx: number, cy: number) => { drag.current = { x: cx, y: cy, dx: a(active).dx, dy: a(active).dy, k: active }; setDragging(true); };
  const onMove = useCallback((cx: number, cy: number) => {
    const d = drag.current, el = previewRef.current; if (!d || !el) return;
    const k = W / el.getBoundingClientRect().width;
    setAdj((prev: Record<string, Adj>) => ({ ...prev, [d.k]: { ...(prev[d.k] || ADJ0), dx: Math.round(d.dx + (cx - d.x) * k), dy: Math.round(d.dy + (cy - d.y) * k) } }));
  }, [setAdj]);
  useEffect(() => {
    if (!dragging) return;
    const mm = (e: MouseEvent) => onMove(e.clientX, e.clientY);
    const tm = (e: TouchEvent) => { if (e.touches[0]) onMove(e.touches[0].clientX, e.touches[0].clientY); };
    const up = () => { drag.current = null; setDragging(false); };
    window.addEventListener("mousemove", mm); window.addEventListener("mouseup", up);
    window.addEventListener("touchmove", tm, { passive: false }); window.addEventListener("touchend", up);
    return () => { window.removeEventListener("mousemove", mm); window.removeEventListener("mouseup", up); window.removeEventListener("touchmove", tm); window.removeEventListener("touchend", up); };
  }, [dragging, onMove]);

  const exportThumb = async (format: "png" | "jpeg" | "pdf") => { if (previewRef.current) await handleExport(format, previewRef.current); };

  const label = "text-[12.5px] font-semibold tracking-[-0.1px] text-[#B4BFD0] mb-[8px]";
  const field = "w-full py-[10px] px-[12px] bg-[rgba(0,0,0,0.15)] border border-[rgba(255,255,255,0.06)] rounded-[10px] text-[13px] text-white font-medium outline-none focus:border-[rgba(40,150,251,0.4)] placeholder:text-[#475569] resize-none leading-[1.35]";
  const seg = (on: boolean) => `flex-1 h-[34px] rounded-[9px] text-[12px] font-semibold transition-all ${on ? "bg-[#2896FB] text-white" : "bg-[rgba(255,255,255,0.04)] text-[#94A3B8] hover:text-white"}`;

  return (
    <div className="flex flex-col md:flex-row flex-1 overflow-hidden">
      <div className="ui-form w-full md:w-[340px] md:min-w-[340px] shrink-0 border-b md:border-b-0 md:border-r border-white/5 bg-[rgba(255,255,255,0.015)] overflow-y-auto">
        <div className="p-[20px] flex flex-col gap-[18px]">

          <div>
            <div className={label}>Hosts</div>
            <div className="flex gap-[6px]">
              {PAIRS.map((p) => <button key={p.id} onClick={() => setPairId(p.id)} className={seg(p.id === pair.id)}>{p.label}</button>)}
            </div>
          </div>

          <div>
            <div className={label}>Title</div>
            <textarea value={title} onChange={(e) => setTitle(e.target.value)} rows={3} maxLength={90} className={field} placeholder="Feature name" />
            <div className="text-[10px] text-[#475569] mt-[4px]">Press Enter for a new line. Long titles shrink to fit.</div>
          </div>

          <div>
            <div className={label}>Dates</div>
            <input value={date} onChange={(e) => setDate(e.target.value)} maxLength={40} className={field} placeholder="Feb 23rd - 27th, 2026" />
          </div>

          <div>
            <div className="flex items-center justify-between mb-[8px]">
              <span className={label.replace(" mb-[8px]", "")}>Bottom line</span>
              <label className="flex items-center gap-[6px] text-[11px] text-[#94A3B8] cursor-pointer">
                <input type="checkbox" checked={showSub} onChange={(e) => setShowSub(e.target.checked)} /> Show
              </label>
            </div>
            <textarea value={sub} onChange={(e) => setSub(e.target.value)} rows={2} maxLength={60} disabled={!showSub} className={`${field} ${showSub ? "" : "opacity-40"}`} />
          </div>

          <div>
            <div className="flex items-center justify-between mb-[8px]">
              <span className={`${label.replace(" mb-[8px]", "")} flex items-center gap-[5px]`}><Type className="w-[11px] h-[11px]" /> Text size</span>
              <button onClick={() => setSizes(SIZE0)} className="flex items-center gap-[4px] py-[3px] px-[8px] rounded-[6px] border border-[rgba(255,255,255,0.06)] text-[10px] font-medium text-[#64748B] hover:text-[#2896FB]"><RotateCcw className="w-[9px] h-[9px]" /> Reset</button>
            </div>
            <Slider name="Title" value={sizes.title} min={70} max={170} onChange={(v) => setSizes({ ...sizes, title: v })} />
            <Slider name="Dates" value={sizes.date} min={22} max={60} onChange={(v) => setSizes({ ...sizes, date: v })} />
            <Slider name="Bottom line" value={sizes.sub} min={60} max={150} onChange={(v) => setSizes({ ...sizes, sub: v })} />
          </div>

          <div>
            <div className="flex items-center justify-between mb-[8px]">
              <span className={`${label.replace(" mb-[8px]", "")} flex items-center gap-[5px]`}><Move className="w-[11px] h-[11px]" /> Host position</span>
              <button onClick={() => setA(active, ADJ0)} className="flex items-center gap-[4px] py-[3px] px-[8px] rounded-[6px] border border-[rgba(255,255,255,0.06)] text-[10px] font-medium text-[#64748B] hover:text-[#2896FB]"><RotateCcw className="w-[9px] h-[9px]" /> Reset</button>
            </div>
            <div className="flex gap-[6px] mb-[10px]">
              {[...pair.hosts].reverse().map((k) => <button key={k} onClick={() => setActive(k)} className={seg(k === active)}>{HOSTS[k].name}</button>)}
            </div>
            <div className="flex items-center gap-[6px] mb-[10px] p-[8px] rounded-[10px] bg-[rgba(40,150,251,0.05)] border border-[rgba(40,150,251,0.12)]">
              <Move className="w-[12px] h-[12px] text-[#2896FB] shrink-0" />
              <span className="text-[10px] text-[#2896FB] font-medium">Drag on the preview to move {HOSTS[active].name}</span>
            </div>
            <Slider name="Size" value={a(active).s} min={50} max={160} onChange={(v) => setA(active, { s: v })} />
          </div>

          <DownloadButton onExport={exportThumb} isExporting={isExporting} label="Download PNG" />
        </div>
      </div>

      <LivePreview>
        <div className="w-full overflow-hidden rounded-[14px] shadow-[0_30px_80px_rgba(0,0,0,0.5)]" style={{ maxWidth: "min(100%, calc((100vh - 200px) * 1.778))" }}>
        <div
          ref={previewRef} data-output="" data-session-preview data-export-preview data-export-name="Release Radar"
          className="relative overflow-hidden w-full select-none"
          style={{ aspectRatio: "1920 / 1080", containerType: "inline-size", background: "#0B1F3A", cursor: dragging ? "grabbing" : "grab" }}
          onMouseDown={(e) => { e.preventDefault(); onDown(e.clientX, e.clientY); }}
          onTouchStart={(e) => { if (e.touches[0]) onDown(e.touches[0].clientX, e.touches[0].clientY); }}
        >
          <img src={bgUrl} alt="" draggable={false} className="absolute inset-0 w-full h-full pointer-events-none" />

          {pair.hosts.map((k) => {
            const h = HOSTS[k], o = a(k);
            return (
              <img key={k} src={h.src} alt="" draggable={false} className="absolute pointer-events-none max-w-none"
                style={{ left: cq(h.x + o.dx), top: cq(h.y + o.dy), width: cq(h.w), height: cq(h.h), transform: `scale(${o.s / 100})`, transformOrigin: "50% 20%" }} />
            );
          })}

          <img src={fadesUrl} alt="" draggable={false} className="absolute inset-0 w-full h-full pointer-events-none" />

          <img src={logoUrl} alt="HighLevel" draggable={false} className="absolute pointer-events-none" style={{ left: cq(100), top: cq(81), width: cq(273) }} />
          <img src={labelUrl} alt="Release Radar" draggable={false} className="absolute pointer-events-none" style={{ left: cq(102), top: cq(167), width: cq(625) }} />

          <div className="absolute pointer-events-none whitespace-nowrap" style={{ left: cq(103), top: cq(271.4 - 0.839 * sizes.date), fontFamily: "'Poppins', sans-serif", fontWeight: 500, fontSize: cq(sizes.date), lineHeight: 0.978, letterSpacing: "-0.02em", textTransform: "uppercase", color: WHITE }}>
            {date || " "}
          </div>

          <div ref={titleRef} className="absolute pointer-events-none flex flex-col justify-center" style={{ left: cq(96), top: cq(316), width: cq(1130), height: cq(412) }}>
            <div style={{ width: "fit-content", maxWidth: "100%", fontFamily: "'Poppins', sans-serif", fontWeight: 900, fontSize: cq(sizes.title * titleFit), lineHeight: 0.978, letterSpacing: "-0.02em", textTransform: "uppercase", whiteSpace: "pre-line", overflowWrap: "break-word", backgroundImage: GRAD, WebkitBackgroundClip: "text", backgroundClip: "text", color: "transparent", WebkitTextFillColor: "transparent" }}>
              {title || " "}
            </div>
          </div>

          {showSub && <>
            <div className="absolute pointer-events-none" style={{ left: cq(99), top: cq(753), width: cq(1110), height: cq(17), backgroundImage: GRAD }} />
            <div ref={subRef} className="absolute pointer-events-none overflow-hidden" style={{ left: cq(100), top: cq(801.8), width: cq(1160), height: cq(270) }}>
              <div style={{ fontFamily: "'Poppins', sans-serif", fontWeight: 900, fontSize: cq(sizes.sub * subFit), lineHeight: 0.8895, letterSpacing: "-0.02em", textTransform: "uppercase", whiteSpace: "pre-line", color: WHITE }}>
                {sub || " "}
              </div>
            </div>
          </>}
        </div>
        </div>
      </LivePreview>
    </div>
  );
}
