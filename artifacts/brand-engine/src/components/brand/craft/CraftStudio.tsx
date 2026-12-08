import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { toPng } from "html-to-image";
import { Download, ImagePlus, LayoutGrid, Loader2, Palette, RotateCcw, Sparkles, Type, Wand2, X, Image as ImageIcon, Copy, Trash2 } from "lucide-react";
import { CraftDesign, SIZES, type QCResult, type SizeKey } from "./CraftDesign";
import JSZip from "jszip";
import { ShieldCheck, ShieldAlert, ChevronDown as Chev } from "lucide-react";
import { fallbackCraft, fallbackWeekly, planBatch, planCarousel, planCraft, planWeekly } from "./craftPlan";
import { H, HIGHLY_POSES, SAMPLE, TEMPLATES, W, newId, type CraftDoc, type CraftFields, type CraftImages, type CraftTemplateId, type CraftTheme, WEEKLY } from "./craftTypes";
import { getFontEmbedCSS } from "../fontEmbed";
import { ModelPicker } from "./ModelPicker";
import { AnimateDialog } from "./AnimateDialog";
import { Film, Pause, Play } from "lucide-react";
import { fillLayout, firstText, planReference, readSaved, refineReference, writeSaved, type SavedLayout } from "./refLayout";
import { Bookmark } from "lucide-react";
import { modelApi, readModel } from "./craftTypes";

// Reference mode is parked for now (Lesly, 8 Dec): grow the template library instead.
const REF_MODE = false;

export type CraftMode = "single" | "carousel" | "batch";
export interface CraftSeed { prompt: string; template?: CraftTemplateId | "auto"; image?: string | null; refImage?: string | null; mode?: CraftMode }

const KEY = "brandEngine.craftStudio.v1";
// The compare-and-fix pass made layouts drift; detection-first is more accurate on its own.
const ENABLE_REF_QC = false;
const load = (): { docs: CraftDoc[]; cur: string | null; prompt: string } => {
  try {
    const j = JSON.parse(localStorage.getItem(KEY) || "");
    if (Array.isArray(j?.docs)) {
      // older designs (before generations were tagged) are dropped, except the one that is open
      j.docs = j.docs.filter((d: CraftDoc) => d.gen || d.id === j.cur).map((d: CraftDoc) => ({ ...d, gen: d.gen || d.id, fields: d.set?.kind === "carousel" ? d.fields : { ...d.fields, slide: undefined } }));
      return j;
    }
  } catch { /* empty */ }
  return { docs: [], cur: null, prompt: "" };
};

function readFile(f: File): Promise<string> {
  return new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.onerror = no; r.readAsDataURL(f); });
}

/** Scaled, read-only preview of a design. */
export function Thumb({ doc, images, w }: { doc: CraftDoc; images: CraftImages; w: number }) {
  const s = w / W;
  return (
    <div style={{ width: w, height: H * s, overflow: "hidden", borderRadius: 10, position: "relative", flex: "none" }}>
      <div style={{ transform: `scale(${s})`, transformOrigin: "0 0", width: W, height: H, pointerEvents: "none" }}>
        <CraftDesign doc={doc} images={images} />
      </div>
    </div>
  );
}

export function CraftStudio({ seed, onConsumeSeed, onLegacy, motion = false }: { seed?: CraftSeed | null; onConsumeSeed?: () => void; onLegacy?: () => void; motion?: boolean }) {
  const init = useMemo(load, []);
  const [docs, setDocs] = useState<CraftDoc[]>(init.docs);
  const [cur, setCur] = useState<string | null>(init.cur);
  const [prompt, setPrompt] = useState(init.prompt);
  const [tpl, setTpl] = useState<CraftTemplateId | "auto">("auto");
  const [images, setImages] = useState<CraftImages>({});
  const [refImage, setRefImage] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [sel, setSel] = useState<string | null>(null);
  const [cutting, setCutting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [animOpen, setAnimOpen] = useState(false);
  // Craft Motion: the stage plays the design's motion on a loop
  const [playing, setPlaying] = useState(motion);
  const [pt, setPt] = useState(0);
  useEffect(() => {
    if (!playing) return;
    let raf = 0; const st = performance.now();
    const tick = (now: number) => { setPt(((now - st) / 1000) % 5.2); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, cur]);
  const [mode, setModeS] = useState<CraftMode>(() => (localStorage.getItem("brandEngine.craftMode.v1") as CraftMode) || "single");
  const setMode = (m: CraftMode) => { setModeS(m); localStorage.setItem("brandEngine.craftMode.v1", m); };
  const [slidesN, setSlidesN] = useState(5);
  const [seamless, setSeamless] = useState(true);
  const [setView, setSetView] = useState(false);
  const [zipDocs, setZipDocs] = useState<CraftDoc[] | null>(null);
  const zipRef = useRef<HTMLDivElement | null>(null);
  const [size, setSize] = useState<SizeKey>("4:5");
  const [qcs, setQcs] = useState<Partial<Record<SizeKey, QCResult>>>({});
  const [qcOpen, setQcOpen] = useState(false);
  const [dlOpen, setDlOpen] = useState(false);
  const sizeRefs = useRef<Partial<Record<SizeKey, HTMLDivElement | null>>>({});
  const [browse, setBrowse] = useState(init.docs.length === 0);
  const [saved, setSaved] = useState<SavedLayout[]>(readSaved);
  useEffect(() => { const on = () => setSaved(readSaved()); window.addEventListener("brand-engine:craft-layouts", on); return () => window.removeEventListener("brand-engine:craft-layouts", on); }, []);
  const useSaved = async (sl: SavedLayout) => {
    setBrowse(false); setTpl("auto");
    let layout = sl.layout;
    if (prompt.trim()) { setBusy(true); try { layout = await fillLayout(prompt, sl.layout, modelApi(readModel())); } catch (e) { console.warn(e); } finally { setBusy(false); } }
    const d: CraftDoc = { id: newId(), template: "custom", theme: layout.th, fields: { headline: firstText(layout) }, off: {}, layout };
    setDocs((a) => [...a, d]); setCur(d.id); setSel(null);
  };
  const stageRef = useRef<HTMLDivElement | null>(null);
  const exportRef = useRef<HTMLDivElement | null>(null);
  const [scale, setScale] = useState(.5);
  const shotIn = useRef<HTMLInputElement | null>(null), photoIn = useRef<HTMLInputElement | null>(null), refIn = useRef<HTMLInputElement | null>(null);

  const doc = docs.find((d) => d.id === cur) || docs[0] || null;
  // strip: newest first, carousel/batch members kept together and in order
  const groups = useMemo(() => {
    const out: { key: string; set?: CraftDoc["set"]; docs: CraftDoc[] }[] = [];
    const cg = doc?.gen ?? doc?.id;
    for (const d of docs.slice().reverse()) {
      if ((d.gen ?? d.id) !== cg) continue; // only the current generation
      const key = d.set?.id || d.id;
      const g = out.find((x) => x.key === key);
      if (g) g.docs.push(d); else out.push({ key, set: d.set, docs: [d] });
    }
    for (const g of out) g.docs.sort((a, b) => (a.set?.i ?? 0) - (b.set?.i ?? 0));
    return out;
  }, [docs, doc?.gen, doc?.id]);
  const setDocsOf = doc?.set ? docs.filter((d) => d.set?.id === doc.set!.id).sort((a, b) => a.set!.i - b.set!.i) : [];
  useEffect(() => { localStorage.setItem(KEY, JSON.stringify({ docs: docs.slice(-40), cur, prompt })); }, [docs, cur, prompt]);

  // fit the canvas to the stage
  useLayoutEffect(() => {
    const el = stageRef.current; if (!el) return;
    const fitIt = () => { const r = el.getBoundingClientRect(); const S = SIZES[size]; setScale(Math.max(.15, Math.min((r.height - (el.querySelector(".cs-bottom") ? 140 : 64)) / S.h, (r.width - 28) / S.w))); };
    fitIt(); const ro = new ResizeObserver(fitIt); ro.observe(el); return () => ro.disconnect();
  }, [browse, doc?.id, size, docs.length]);

  const update = (d: CraftDoc) => setDocs((all) => all.map((x) => (x.id === d.id ? d : x)));

  const generate = async (p = prompt, t = tpl, ref = refImage, m: CraftMode = mode) => {
    if (!p.trim()) return;
    setBusy(true); setErr(null); setBrowse(false); setSetView(m !== "single");
    try {
      let out: CraftDoc[];
      // "5 ways…", "3 tips…": one slide per point + cover + end card
      let nSlides = slidesN;
      const counted = /\b(\d{1,2})\s+(ways?|tips?|steps?|things|reasons|mistakes|ideas|hacks|secrets|workflows|features|benefits)\b/i.exec(p);
      if (m === "carousel" && counted) { nSlides = Math.min(8, Math.max(3, +counted[1] + 2)); setSlidesN(nSlides); }
      const weekly = t !== "auto" && WEEKLY.includes(t);
      if (weekly) setSetView(true);
      try { out = weekly ? await planWeekly(p, modelApi(readModel())) : m === "carousel" ? await planCarousel(p, nSlides, seamless, modelApi(readModel())) : m === "batch" ? await planBatch(p, modelApi(readModel())) : ref ? await planReference(p, ref, modelApi(readModel())) : await planCraft({ prompt: p, template: t }, modelApi(readModel())); }
      catch (e) { console.warn("[craft] planner failed, using fallback", e); out = weekly ? fallbackWeekly(p) : fallbackCraft({ prompt: p, template: t }); setErr("AI copy unavailable right now, showing layouts with your words."); }
      const gen = newId(); out = out.map((d) => ({ ...d, gen }));
      setDocs((all) => [...all, ...out].slice(-40));
      setCur(out[0].id); setSel(null);
      if (ENABLE_REF_QC && ref && out[0]?.layout) {
        // Self-QC: render, compare with the reference, fix, once.
        setStage("Matching the reference…");
        try {
          await new Promise((r) => setTimeout(r, 900));
          await document.fonts?.ready;
          const node = exportRef.current?.firstElementChild as HTMLElement | null;
          if (node) {
            const png = await toPng(node, { width: W, height: H, pixelRatio: 2 / 3, cacheBust: true });
            const fixed = await refineReference(p, ref, png, out[0].layout, modelApi(readModel()));
            const ids = new Set(out.map((d) => d.id));
            setDocs((all) => all.map((d) => (ids.has(d.id) ? { ...d, layout: { ...fixed, th: d.theme }, fields: { headline: firstText(fixed) }, off: {} } : d)));
          }
        } catch (e) { console.warn("[craft] reference QC pass failed", e); }
      }
    } finally { setBusy(false); setStage(null); }
  };

  // a prompt handed over from the Craft start screen
  useEffect(() => {
    if (!seed) return;
    setPrompt(seed.prompt); if (seed.template) setTpl(seed.template);
    if (seed.refImage) setRefImage(seed.refImage);
    if (seed.image) void addImage(seed.image, "auto");
    onConsumeSeed?.();
    if (seed.mode) setMode(seed.mode);
    void generate(seed.prompt, seed.template || "auto", seed.refImage || null, seed.mode || mode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seed]);

  async function addImage(url: string, kind: "shot" | "photo" | "auto") {
    const k = kind === "auto" ? ((doc && ["course", "photo"].includes(doc.template)) ? "photo" : "shot") : kind;
    // weekly feature slides each keep their own screenshot
    if (k === "shot" && doc?.template === "nfslide") { update({ ...doc, fields: { ...doc.fields, shot: url } }); return; }
    if (k === "shot") { setImages((i) => ({ ...i, shot: url })); return; }
    setImages((i) => ({ ...i, photo: url }));
    setCutting(true);
    try {
      const { removeBackground } = await import("@imgly/background-removal");
      const blob = await removeBackground(url);
      const cut = await readFile(new File([blob], "cut.png", { type: "image/png" }));
      setImages((i) => ({ ...i, photo: cut }));
    } catch (e) { console.warn("[craft] cutout failed", e); } finally { setCutting(false); }
  }

  const [warn, setWarn] = useState<{ t: CraftTemplateId; msg: string } | null>(null);
  // a little attitude when a template clearly does not fit what was asked
  const misfit = (t: CraftTemplateId): boolean => {
    const p = prompt.toLowerCase();
    if (mode === "carousel" && !["cover", "feature", "steps", "benefits", "bignum", "prompt", "endcard", ...WEEKLY].includes(t)) return true;
    if (t === "offer") return !/(off|%|deal|sale|discount|black friday|cyber|promo|offer|price|free)/.test(p);
    if (t === "course") return !/(course|webinar|event|class|session|host|workshop|live)/.test(p);
    if (t === "quote") return !/(quote|said|testimonial|"|“|customer|client says)/.test(p);
    if (t === "photo") return !images.photo && !/(story|photo|customer|team|founder)/.test(p);
    if (t === "bignum" || t === "stats") return !/\d/.test(p);
    return false;
  };
  const SASS = [
    (n: string) => `Dude. A ${n}? I really don't think this is the way you want to go. Tap it again if you mean it.`,
    (n: string) => `Bold choice. ${n} for this one? Tap again and I will pretend I didn't see anything.`,
    (n: string) => `Hmm. I have seen better ideas, but you are the boss. Tap ${n} again to go for it.`,
    (n: string) => `${n}? With this prompt? Brave. Tap again if you are sure.`,
  ];
  const pickTemplate = (t: CraftTemplateId | "auto") => {
    if (t !== "auto" && misfit(t) && warn?.t !== t) {
      const name = TEMPLATES.find((x) => x.id === t)?.name || t;
      setWarn({ t, msg: SASS[Math.floor(Math.random() * SASS.length)](name) });
      return;
    }
    setWarn(null);
    setTpl(t);
    if (t === "auto" || !doc || doc.template === "custom") return;
    const meta = TEMPLATES.find((x) => x.id === t)!;
    update({ ...doc, template: t, theme: meta.themes.includes(doc.theme) ? doc.theme : meta.themes[0], fields: { ...SAMPLE[t], ...doc.fields, items: doc.fields.items?.length ? doc.fields.items : SAMPLE[t].items }, off: {} });
  };

  const setField = (k: keyof CraftFields, v: any) => doc && update({ ...doc, fields: { ...doc.fields, [k]: v } });

  const fileBase = () => (doc?.fields.headline || "craft").replace(/[^a-z0-9]+/gi, "_").slice(0, 40);
  const renderSize = async (k: SizeKey) => {
    const node = sizeRefs.current[k]?.firstElementChild as HTMLElement | null;
    if (!node) throw new Error("render missing");
    const fontEmbedCSS = await getFontEmbedCSS();
    return toPng(node, { width: SIZES[k].w, height: SIZES[k].h, pixelRatio: 1, cacheBust: true, fontEmbedCSS });
  };
  const save = (url: string, name: string) => { const a = document.createElement("a"); a.href = url; a.download = name; a.click(); };
  const download = async (all = false) => {
    if (!doc) return;
    setExporting(true); setDlOpen(false);
    try {
      if (!all) { save(await renderSize(size), `${fileBase()}_${size.replace(":", "x")}.png`); return; }
      const zip = new JSZip();
      for (const k of Object.keys(SIZES) as SizeKey[]) {
        const url = await renderSize(k);
        zip.file(`${fileBase()}_${k.replace(":", "x")}.png`, url.split(",")[1], { base64: true });
      }
      const blob = await zip.generateAsync({ type: "blob" });
      save(URL.createObjectURL(blob), `${fileBase()}_all_sizes.zip`);
    } finally { setExporting(false); }
  };
  // export a whole carousel / batch at the current size
  useEffect(() => {
    if (!zipDocs) return;
    let alive = true;
    void (async () => {
      try {
        await new Promise((r) => setTimeout(r, 900)); await document.fonts?.ready;
        const fontEmbedCSS = await getFontEmbedCSS();
        const zip = new JSZip();
        const nodes = [...(zipRef.current?.querySelectorAll<HTMLElement>("[data-craft-design]") || [])];
        for (let i = 0; i < nodes.length; i++) {
          const url = await toPng(nodes[i], { width: SIZES[size].w, height: SIZES[size].h, pixelRatio: 1, cacheBust: true, fontEmbedCSS });
          const d = zipDocs[i];
          const name = d.set?.kind === "carousel" ? `slide_${String(i + 1).padStart(2, "0")}` : `${String(i + 1).padStart(2, "0")}_${(d.set?.title || d.fields.headline || "post").replace(/[^a-z0-9]+/gi, "_").slice(0, 30)}`;
          zip.file(`${name}_${size.replace(":", "x")}.png`, url.split(",")[1], { base64: true });
        }
        const blob = await zip.generateAsync({ type: "blob" });
        if (alive) save(URL.createObjectURL(blob), `${zipDocs[0].set?.kind === "carousel" ? "carousel" : "batch"}_${size.replace(":", "x")}.zip`);
      } finally { if (alive) { setZipDocs(null); setExporting(false); } }
    })();
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zipDocs]);
  const qc = qcs[size];
  useEffect(() => { (window as any).__craftQC = qcs; }, [qcs]);
  const passed = qc ? qc.checks.filter((c) => c.ok).length : 0;

  const used = doc && doc.template !== "custom" ? fieldsFor(doc.template) : [];

  return (
    <div className="cs">
      {/* ---------- left: brief + controls ---------- */}
      <div className="ui-form cs-side">
        <div>
          <h6 className="ca-h"><i className="tl-ic"><Sparkles size={14} /></i>What should we make?</h6>
          <div className="cs-prompt">
            <div className="cs-modes" role="tablist" aria-label="What to make">
              {(["single", "carousel", "batch"] as CraftMode[]).map((m) => <button key={m} role="tab" aria-selected={mode === m} className={mode === m ? "on" : ""} onClick={() => setMode(m)}>{m === "single" ? "Single" : m === "carousel" ? "Carousel" : "Batch"}</button>)}
            </div>
            {mode === "carousel" && (
              <div className="cs-copts">
                <label>Slides<select value={slidesN} onChange={(e) => setSlidesN(+e.target.value)}>{[3, 4, 5, 6, 7, 8].map((n) => <option key={n} value={n}>{n}</option>)}</select></label>
                <button className={`cs-tog ${seamless ? "on" : ""}`} onClick={() => setSeamless((v) => !v)} aria-pressed={seamless}><i />Seamless scroll</button>
              </div>
            )}
            <textarea rows={mode === "batch" ? 7 : 3} value={prompt} onChange={(e) => setPrompt(e.target.value)} placeholder={mode === "batch" ? "Paste release notes or a feature list. One post per feature." : mode === "carousel" ? "e.g. 3 workflows every agency should run this week" : "e.g. Launch post: QR codes are now live in Calendars"}
              onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) void generate(); }} />
            <div className="cs-att">
              {refImage && <span className="cs-chip"><img src={refImage} alt="" />Reference<button onClick={() => setRefImage(null)} aria-label="Remove reference"><X size={12} /></button></span>}
            </div>
            <div className="cs-row">
              <ModelPicker />
              {REF_MODE && <button className="tt" onClick={() => refIn.current?.click()} title="Attach a post you like; we match its layout"><ImageIcon size={15} />Ref</button>}
              <button className="cs-go" disabled={busy || !prompt.trim()} onClick={() => void generate()}>{busy ? <Loader2 size={16} className="animate-spin" /> : <Wand2 size={16} />}{busy ? (stage || "Writing…") : "Generate"}</button>
            </div>
            <input ref={refIn} type="file" accept="image/*" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (f) setRefImage(await readFile(f)); e.target.value = ""; }} />
          </div>
          {err && <div className="cs-err">{err}</div>}
        </div>

        <div>
          <h6 className="ca-h"><i className="tl-ic"><LayoutGrid size={14} /></i>Template<button className="cs-link" onClick={() => setBrowse(true)}>Browse all</button></h6>
          <div className="cs-tpls">
            <button className={tpl === "auto" ? "on" : ""} onClick={() => pickTemplate("auto")}><Sparkles size={14} />Auto</button>
            {TEMPLATES.map((t) => <button key={t.id} className={(doc?.template === t.id && tpl !== "auto") || tpl === t.id ? "on" : ""} onClick={() => pickTemplate(t.id)} title={t.hint}>{t.name}</button>)}
          </div>
          {warn && (
            <div className="cs-sass" role="status">
              <span>{warn.msg}</span>
              <div><button onClick={() => setWarn(null)}>Fair, never mind</button><button className="go" onClick={() => pickTemplate(warn.t)}>Do it anyway</button></div>
            </div>
          )}
          {saved.length > 0 && (<>
            <div className="cs-sub">My templates</div>
            <div className="cs-saved">
              {saved.map((sl) => (
                <div key={sl.id} className="cs-sv" title={prompt.trim() ? "Use this layout with your prompt" : "Open this layout"} onClick={() => void useSaved(sl)}>
                  <Thumb doc={{ id: sl.id, template: "custom", theme: sl.layout.th, fields: { headline: sl.name }, off: {}, layout: sl.layout }} images={images} w={64} />
                  <button className="x" aria-label="Delete template" onClick={(e) => { e.stopPropagation(); writeSaved(saved.filter((x) => x.id !== sl.id)); }}><X size={11} /></button>
                </div>
              ))}
            </div>
          </>)}
        </div>

        {doc && (
          <div>
            <h6 className="ca-h"><i className="tl-ic"><Palette size={14} /></i>Theme</h6>
            <div className="cs-themes">
              {(["dark", "blue", "light"] as CraftTheme[]).map((t) => (
                <button key={t} className={doc.theme === t ? "on" : ""} onClick={() => update({ ...doc, theme: t })}><i className={`sw ${t}`} />{t === "dark" ? "Dark" : t === "blue" ? "Blue" : "Light"}</button>
              ))}
            </div>
          </div>
        )}

        {doc && doc.template === "custom" && doc.layout && (
          <div className="cs-fields">
            <h6 className="ca-h"><i className="tl-ic"><Type size={14} /></i>Text<span className="cs-tip">or double-click text on the design</span></h6>
            {doc.layout.els.map((e, i) => (["text", "pill", "btn", "num", "search"].includes(e.t) ? (
              <label key={i} className="tl-f"><span>{e.t === "num" ? "Number" : e.t === "pill" ? "Tag" : e.t === "btn" ? "Button" : e.t === "search" ? "Prompt bar" : (e.s ?? 0) >= 60 ? "Headline" : "Text"}</span>
                <input value={e.tx || ""} onChange={(ev) => { const els = doc.layout!.els.slice(); els[i] = { ...e, tx: ev.target.value }; update({ ...doc, layout: { ...doc.layout!, els } }); }} /></label>
            ) : null))}
          </div>
        )}

        {doc && doc.template !== "custom" && (
          <div className="cs-fields">
            <h6 className="ca-h"><i className="tl-ic"><Type size={14} /></i>Text<span className="cs-tip">or double-click text on the design</span></h6>
            {used.includes("kicker") && <label className="tl-f"><span>Lead-in</span><input value={doc.fields.kicker || ""} onChange={(e) => setField("kicker", e.target.value)} /></label>}
            {used.includes("number") && <label className="tl-f"><span>Big number</span><input value={doc.fields.number || ""} onChange={(e) => setField("number", e.target.value)} /></label>}
            {doc.template !== "words" && <label className="tl-f tl-big"><span>{doc.template === "quote" ? "Quote" : "Headline"}</span><textarea rows={2} value={doc.fields.headline} onChange={(e) => setField("headline", e.target.value)} /></label>}
            {used.includes("highlight") && <label className="tl-f"><span>Accent words<em>must be in the headline</em></span><input value={doc.fields.highlight || ""} onChange={(e) => setField("highlight", e.target.value)} /></label>}
            {used.includes("badge") && <label className="tl-f"><span>{doc.template === "offer" ? "Offer" : "Yellow box"}</span><input value={doc.fields.badge || ""} onChange={(e) => setField("badge", e.target.value)} /></label>}
            {used.includes("sub") && <label className="tl-f"><span>{doc.template === "quote" ? "Who said it" : "Supporting text"}</span><textarea rows={2} value={doc.fields.sub || ""} onChange={(e) => setField("sub", e.target.value)} /></label>}
            {used.includes("pills") && <label className="tl-f"><span>{doc.template === "words" ? "Chips" : "Tags"}<em>comma separated</em></span><input value={(doc.fields.pills || []).join(", ")} onChange={(e) => setField("pills", e.target.value.split(",").map((s) => s.trim()).filter(Boolean))} /></label>}
            {used.includes("items") && <label className="tl-f"><span>{itemLabel(doc.template)}<em>one per line{["steps", "stats"].includes(doc.template) ? ", title — detail" : ""}</em></span>
              <textarea rows={4} value={(doc.fields.items || []).map((i) => (i.text ? `${i.title} — ${i.text}` : i.title)).join("\n")}
                onChange={(e) => setField("items", e.target.value.split("\n").map((l, idx) => { const [a, ...b] = l.split(/\s+[—–-]\s+/); return { title: a.trim(), text: b.join(" - ").trim() || undefined, icon: doc.fields.items?.[idx]?.icon }; }).filter((i) => i.title))} /></label>}
            {used.includes("cta") && <label className="tl-f"><span>{doc.template === "prompt" ? "Prompt in the bar" : doc.template === "offer" ? "Deadline" : "Button"}</span><input value={doc.fields.cta || ""} onChange={(e) => setField("cta", e.target.value)} /></label>}
            {used.includes("host") && <label className="tl-f"><span>Hosted by</span><input value={doc.fields.host || ""} onChange={(e) => setField("host", e.target.value)} /></label>}
            {used.includes("tape") && <label className="tl-f"><span>Banner</span><input value={doc.fields.tape || ""} onChange={(e) => setField("tape", e.target.value)} /></label>}
            {used.includes("highly") && (
              <div className="cs-poses">
                {doc.template === "endcard" && <button className={!doc.fields.highly || doc.fields.highly === "none" ? "on none" : "none"} onClick={() => setField("highly", "none")} title="No Highly">None</button>}
                {Object.entries(HIGHLY_POSES).map(([k, f]) => (
                  <button key={k} className={(doc.fields.highly || (doc.template === "endcard" ? "none" : defaultPose(doc.template))) === k ? "on" : ""} onClick={() => setField("highly", k)} title={k}><img src={`${import.meta.env.BASE_URL}assets/craft/${f}`} alt={k} /></button>
                ))}
              </div>
            )}
          </div>
        )}

        <div>
          <h6 className="ca-h"><i className="tl-ic"><ImagePlus size={14} /></i>Images</h6>
          <div className="cs-imgs">
            {doc?.template === "nfslide"
              ? <button onClick={() => shotIn.current?.click()}>{doc.fields.shot ? <img src={doc.fields.shot} alt="" /> : <ImagePlus size={18} />}<b>Slide screenshot</b><small>{doc.fields.shot ? "Replace" : "For this slide"}</small></button>
              : <button onClick={() => shotIn.current?.click()}>{images.shot ? <img src={images.shot} alt="" /> : <ImagePlus size={18} />}<b>Screenshot</b><small>{images.shot ? "Replace" : "Product UI"}</small></button>}
            <button onClick={() => photoIn.current?.click()}>{images.photo ? <img src={images.photo} alt="" className="ct" /> : <ImagePlus size={18} />}<b>Person photo</b><small>{cutting ? "Removing background…" : images.photo ? "Replace" : "Background removed"}</small></button>
          </div>
          {(images.shot || images.photo) && <button className="cs-link" style={{ marginTop: 8 }} onClick={() => setImages({})}>Clear images</button>}
          <input ref={shotIn} type="file" accept="image/*" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (f) void addImage(await readFile(f), "shot"); e.target.value = ""; }} />
          <input ref={photoIn} type="file" accept="image/*" hidden onChange={async (e) => { const f = e.target.files?.[0]; if (f) void addImage(await readFile(f), "photo"); e.target.value = ""; }} />
        </div>
      </div>

      {/* ---------- centre: variants + editor ---------- */}
      <div className="cs-main ui-stage">
        <div className="cs-top">
          {busy ? <div className="cs-busy"><Loader2 size={15} className="animate-spin" />{stage || "Writing…"}</div> : <div style={{ flex: 1 }} />}
          {doc && !browse && (
            <div className="cs-acts">
              {doc.set && <button className={setView ? "on" : ""} onClick={() => setSetView((v) => !v)} title={doc.set.kind === "carousel" ? "See all slides together" : "See all posts"}><LayoutGrid size={15} />{doc.set.kind === "carousel" ? "All slides" : "All posts"}</button>}
              {doc.set && <button onClick={() => { setExporting(true); setZipDocs(setDocsOf); }} disabled={exporting} title="Download every slide/post at this size"><Download size={15} />All {setDocsOf.length} · ZIP</button>}
              <button onClick={() => { const c = { ...doc, id: newId(), set: undefined, gen: doc.gen }; setDocs((a) => [...a, c]); setCur(c.id); }} title="Duplicate"><Copy size={15} /></button>
              <button onClick={() => update({ ...doc, off: {} })} title="Reset positions"><RotateCcw size={15} /></button>
              {doc.template === "custom" && doc.layout && <button onClick={() => {
                const layout = { ...doc.layout!, th: doc.theme, els: doc.layout!.els.map((e, i) => { const o = doc.off[`e${i}`]; return o ? { ...e, x: e.x + o.x, y: e.y + o.y, w: e.w ? e.w * o.s : e.w, s: e.s ? e.s * o.s : e.s } : e; }) };
                writeSaved([{ id: newId(), name: firstText(layout), layout, at: Date.now() }, ...saved]);
              }} title="Save this layout as a template"><Bookmark size={15} />Save as template</button>}
              {sel && <button onClick={() => { const off = { ...doc.off }; off[sel] = { x: 0, y: 0, s: 1 }; update({ ...doc, off }); }} title="Reset selected"><Trash2 size={15} /></button>}
              {motion && <button className={playing ? "on" : ""} onClick={() => setPlaying((p) => !p)} title={playing ? "Stop the motion preview to edit" : "Play the motion"}>{playing ? <Pause size={15} /> : <Play size={15} />}{playing ? "Edit" : "Play"}</button>}
              <button className="anim" onClick={() => setAnimOpen(true)} title="Bring this design to life and save an MP4"><Film size={15} />{motion ? "Make video" : "Animate"}</button>
              <div className="cs-dl">
                <button className="dl" onClick={() => void download(false)} disabled={exporting}>{exporting ? <Loader2 size={15} className="animate-spin" /> : <Download size={15} />}Download {size}</button>
                <button className="dl more" onClick={() => setDlOpen((o) => !o)} aria-label="More download options"><Chev size={15} /></button>
                {dlOpen && <div className="cs-menu"><button onClick={() => void download(false)}>This size ({size}) · PNG</button><button onClick={() => void download(true)}>All 4 sizes · ZIP</button></div>}
              </div>
            </div>
          )}
        </div>

        {doc && !browse && (
          <div className="cs-sizes">
            {(Object.keys(SIZES) as SizeKey[]).map((k) => (
              <button key={k} className={size === k ? "on" : ""} onClick={() => { setSize(k); setSel(null); }}>
                <i className={`dot ${qcs[k] ? (qcs[k]!.ok ? "ok" : "bad") : ""}`} /><b>{k}</b><span>{SIZES[k].use}</span>
              </button>
            ))}
            {qc && (
              <div className="cs-qc">
                <button className={qc.ok ? "ok" : "bad"} onClick={() => setQcOpen((o) => !o)}>{qc.ok ? <ShieldCheck size={15} /> : <ShieldAlert size={15} />}Brand {qc.ok ? "✓" : "check"} {passed}/{qc.checks.length}</button>
                {qcOpen && <div className="cs-menu right">{qc.checks.map((c) => <div key={c.id} className={`qi ${c.ok ? "ok" : "bad"}`}>{c.ok ? "✓" : "✕"} {c.name}{!c.ok && c.detail ? <small>{c.detail}</small> : null}</div>)}</div>}
              </div>
            )}
          </div>
        )}

        {browse ? (
          <div className="cs-gallery">
            {TEMPLATES.map((t) => (
              <div key={t.id} className="cs-g">
                <div className="cs-gh"><b>{t.name}</b><span>{t.group}</span></div>
                <div className="cs-gt">
                  {t.themes.map((th) => {
                    const d: CraftDoc = { id: `${t.id}-${th}`, template: t.id, theme: th, fields: SAMPLE[t.id], off: {} };
                    return <button key={th} onClick={() => { const c = { ...d, id: newId() }; setDocs((a) => [...a, c]); setCur(c.id); setTpl(t.id); setBrowse(false); }}><Thumb doc={d} images={images} w={150} /></button>;
                  })}
                </div>
              </div>
            ))}
          </div>
        ) : doc && setView && doc.set ? (
          <div className={`cs-setview ${doc.set.kind}${doc.set.seamless ? " seamless" : ""}`}>
            <div className="cs-sv-h"><b>{doc.set.kind === "carousel" ? `Carousel · ${setDocsOf.length} slides` : `Batch · ${setDocsOf.length} posts`}</b><span>{doc.set.kind === "carousel" && doc.set.seamless ? "Seamless: one background flows across all slides." : "Click any one to edit it."}</span></div>
            <div className="cs-sv-row">
              {setDocsOf.map((d) => (
                <button key={d.id} className={d.id === doc.id ? "on" : ""} onClick={() => { setCur(d.id); setSetView(false); setSel(null); }}>
                  <Thumb doc={d} images={images} w={doc.set!.kind === "carousel" ? 250 : 220} />
                  {doc.set!.kind === "batch" && <span>{d.set?.title || d.fields.headline}</span>}
                </button>
              ))}
            </div>
          </div>
        ) : doc ? (
          <div className="cs-stage" ref={stageRef}>
            <div style={{ width: SIZES[size].w * scale, height: SIZES[size].h * scale, position: "relative", boxShadow: "0 30px 70px rgba(11,45,94,.25)", borderRadius: 12, overflow: "hidden" }}>
              <div style={{ transform: `scale(${scale})`, transformOrigin: "0 0", width: SIZES[size].w, height: SIZES[size].h }}>
                {playing
                  ? <CraftDesign doc={doc} images={images} size={size} anim={{ t: pt, dur: 5 }} />
                  : <CraftDesign doc={doc} images={images} editable scale={scale} onChange={update} sel={sel} onSel={setSel} size={size} />}
              </div>
            </div>
            {groups.reduce((n, g) => n + g.docs.length, 0) > 1 && (
              <div className="cs-bottom">
              <div className="cs-vars">
                {groups.map((g) => (
                  <div key={g.key} className={`cs-grp ${g.set ? `set ${g.set.kind}${g.set.seamless ? " seamless" : ""}` : ""}`} title={g.set ? `${g.set.kind === "carousel" ? "Carousel" : "Batch"} · ${g.docs.length}` : undefined}>
                    {g.docs.map((d) => (
                      <div key={d.id} className={`cs-var ${!browse && d.id === doc?.id ? "on" : ""}`} onClick={() => { setCur(d.id); setBrowse(false); setSel(null); setSetView(false); }}>
                        <Thumb doc={d} images={images} w={44} />
                        <button className="x" aria-label="Remove" onClick={(e) => { e.stopPropagation(); setDocs((all) => all.filter((x) => (g.set ? x.set?.id !== g.set.id : x.id !== d.id))); }}><X size={11} /></button>
                      </div>
                    ))}
                  </div>
                ))}
              </div>
              </div>
            )}
            <div className="cs-hint">{playing ? "Motion preview · press Edit to change text and layout" : "Drag to move · drag the corner dot to resize · double-click text to edit"}</div>
          </div>
        ) : (
          <div className="cs-empty"><Sparkles size={22} /><b>Type what you need and press Generate</b><span>Or browse the templates and start from one.</span></div>
        )}
      </div>

      {animOpen && doc && <AnimateDialog doc={doc} images={images} size={size} onClose={() => setAnimOpen(false)} />}
      {/* full-size, clean copy used for export */}
      <div ref={exportRef} style={{ position: "fixed", left: -20000, top: 0, width: W, height: H, pointerEvents: "none" }} aria-hidden>
        {doc && <CraftDesign doc={doc} images={images} />}
      </div>
      {zipDocs && <div ref={zipRef} style={{ position: "fixed", left: -60000, top: 0, pointerEvents: "none" }} aria-hidden>{zipDocs.map((d) => <CraftDesign key={d.id} doc={d} images={images} size={size} />)}</div>}
      {doc && (Object.keys(SIZES) as SizeKey[]).map((k, i) => (
        <div key={k} ref={(el) => { sizeRefs.current[k] = el; }} style={{ position: "fixed", left: -30000 - i * 2500, top: 0, pointerEvents: "none" }} aria-hidden>
          <CraftDesign doc={doc} images={images} size={k} onQC={(r) => setQcs((q) => (JSON.stringify(q[k]) === JSON.stringify(r) ? q : { ...q, [k]: r }))} />
        </div>
      ))}
    </div>
  );
}

const defaultPose = (t: CraftTemplateId) => (t === "quote" ? "heart-eyes" : t === "offer" ? "money-eyes" : t === "steps" ? "pointing-left" : "laptop");
const itemLabel = (t: CraftTemplateId) => (t === "stats" ? "Stats" : t === "steps" ? "Steps" : t === "words" ? "Words" : t === "offer" ? "Products" : t === "prompt" ? "Chips" : "Points");

function fieldsFor(t: CraftTemplateId): string[] {
  const m: Record<CraftTemplateId, string[]> = {
    feature: ["pills", "highlight", "sub", "slide"], prompt: ["highlight", "sub", "cta"], bignum: ["number", "highlight", "sub", "cta"],
    highly: ["kicker", "highlight", "sub", "cta", "highly"], course: ["pills", "sub", "host"], photo: ["pills", "highlight", "sub"],
    quote: ["highlight", "sub", "highly"], cover: ["kicker", "badge", "sub", "slide"], steps: ["kicker", "highlight", "items", "highly"],
    benefits: ["highlight", "sub", "items", "cta"], stats: ["highlight", "sub", "items"], growth: ["highlight", "sub"],
    words: ["items", "pills", "sub"], endcard: ["highlight", "sub", "cta", "highly"], offer: ["kicker", "tape", "sub", "badge", "cta", "items", "highly"],
    nfcover: ["kicker", "sub", "highly"], nfslide: ["sub"],
  };
  return m[t];
}
