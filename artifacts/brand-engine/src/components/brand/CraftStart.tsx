import { ArrowUp, History, ImagePlus, X, Image as ImageIcon, LayoutGrid } from "lucide-react";
import { SAMPLE, TEMPLATES, type CraftDoc, type CraftTemplateId } from "./craft/craftTypes";
import { Thumb } from "./craft/CraftStudio";

const FEATURED: CraftDoc[] = ([["feature", "dark"], ["bignum", "light"], ["prompt", "blue"], ["course", "dark"], ["nfcover", "dark"]] as const).map(([t, th]) => ({ id: `f-${t}`, template: t, theme: th, fields: SAMPLE[t], off: {} }));
import { ModelPicker } from "./craft/ModelPicker";
import { useEffect, useRef, useState } from "react";
import { useUser } from "@clerk/react";
import { BRAND_THEMES } from "./brandModeStore";

// Reference mode is parked for now (Lesly, 8 Dec): grow the template library instead.
const REF_MODE = false;

const EXAMPLES = [
  "Instagram post for the AI Studio launch",
  "LinkedIn carousel: 3 ways agencies save time with Workflows",
  "Black Friday ad, bold headline, yellow offer badge",
  "Webinar promo for next Thursday's masterclass",
];

/** Empty, Gemini-style first screen of Craft Magic. Sending hands the prompt to the editor and runs it. */
export function CraftStart({ onSend, onSkip, onBrowse, motion = false }: { motion?: boolean; onSend: (prompt: string, image: string | null, template: CraftTemplateId | "auto", refImage: string | null, mode: "single" | "carousel" | "batch") => void; onSkip: () => void; onBrowse?: () => void }) {
  const { user } = useUser();
  const first = user?.firstName || user?.fullName?.split(" ")[0] || "";
  const [value, setValue] = useState("");
  const [ph, setPh] = useState("");
  const ta = useRef<HTMLTextAreaElement | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [img, setImg] = useState<string | null>(null);
  const [ref, setRef] = useState<string | null>(null);
  const [tpl, setTpl] = useState<CraftTemplateId | "auto">("auto");
  const [mode, setModeS] = useState<"single" | "carousel" | "batch">(() => (localStorage.getItem("brandEngine.craftMode.v1") as "single") || "single");
  const setMode = (m: typeof mode) => { setModeS(m); localStorage.setItem("brandEngine.craftMode.v1", m); };
  const refRef = useRef<HTMLInputElement | null>(null);
  const pick = (f?: File | null) => {
    if (!f || !f.type.startsWith("image/") || f.size > 6 * 1024 * 1024) return;
    const r = new FileReader(); r.onload = () => typeof r.result === "string" && setImg(r.result); r.readAsDataURL(f);
  };

  // Typewriter placeholder that cycles through example prompts.
  useEffect(() => {
    if (value) return;
    let ex = 0, ch = 0, del = false, t: ReturnType<typeof setTimeout>;
    const tick = () => {
      const s = EXAMPLES[ex];
      if (!del) { ch++; setPh(s.slice(0, ch)); if (ch === s.length) { del = true; t = setTimeout(tick, 2200); return; } }
      else { ch -= 2; setPh(s.slice(0, Math.max(ch, 0))); if (ch <= 0) { del = false; ex = (ex + 1) % EXAMPLES.length; } }
      t = setTimeout(tick, del ? 18 : 42);
    };
    t = setTimeout(tick, 900);
    return () => clearTimeout(t);
  }, [value]);

  useEffect(() => { ta.current?.focus(); }, []);


  const send = () => { const v = value.trim(); if (v) onSend(v, img, tpl, ref, mode); };

  return (
    <div className="cm-start">
      <div className="cm-fx" aria-hidden><div className="dots" /></div>
      <div className="cm-hero">
        <div className="cm-hlx"><img src={BRAND_THEMES.highlevel.logoIconUrl} alt="" /></div>
        <h1>Hi{first ? ` ${first}` : ""}, <span>{motion ? "what should we animate?" : "what should we craft?"}</span></h1>
        <div className="cm-box" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); pick(e.dataTransfer.files?.[0]); }} onPaste={(e) => { const f = [...e.clipboardData.files][0]; if (f) pick(f); }}>
          <textarea
            ref={ta}
            rows={2}
            value={value}
            placeholder={tpl === "nfcover" ? "Paste this week's features: release notes or one per line" : ph}
            aria-label="Describe what to craft"
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
          />
          {(img || ref) && (
            <div className="cm-atts">
              {img && <div className="cm-att"><img src={img} alt="Attached" /><button onClick={() => setImg(null)} aria-label="Remove image"><X size={12} /></button></div>}
              {ref && <div className="cm-att ref"><img src={ref} alt="Reference" /><em>Ref</em><button onClick={() => setRef(null)} aria-label="Remove reference"><X size={12} /></button></div>}
            </div>
          )}
          <div className="r">
            <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ""; }} />
            <div className="cm-modes" role="tablist" aria-label="What to make">{(["single", "carousel", "batch"] as const).map((m) => <button key={m} role="tab" aria-selected={mode === m} className={mode === m ? "on" : ""} onClick={() => setMode(m)}>{m === "single" ? "Single" : m === "carousel" ? "Carousel" : "Batch"}</button>)}</div>
            <ModelPicker up />
            <button className="tt" onClick={() => fileRef.current?.click()} title="Screenshot or person photo to use in the design"><ImagePlus size={16} /><span>Add image</span></button>
            <input ref={refRef} type="file" accept="image/*" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) { const r = new FileReader(); r.onload = () => typeof r.result === "string" && setRef(r.result); r.readAsDataURL(f); } e.target.value = ""; }} />
            {REF_MODE && <button className="tt" onClick={() => refRef.current?.click()} title="A post you like: we match its layout"><ImageIcon size={16} /><span>Reference</span></button>}
            <button className="send" disabled={!value.trim()} onClick={send} aria-label="Craft it"><ArrowUp size={18} /></button>
          </div>
        </div>
        {!motion && <div className="cm-posts" role="radiogroup" aria-label="Start from a style">
          {FEATURED.map((d) => {
            const on = tpl === d.template;
            return (
              <button key={d.id} role="radio" aria-checked={on} className={on ? "on" : ""} onClick={() => setTpl(on ? "auto" : (d.template as CraftTemplateId))} title={TEMPLATES.find((t) => t.id === d.template)?.hint}>
                <Thumb doc={d} images={{}} w={136} />
                <span>{d.template === "nfcover" ? "New Features" : TEMPLATES.find((t) => t.id === d.template)?.name}</span>
              </button>
            );
          })}
        </div>}
      </div>
    </div>
  );
}
