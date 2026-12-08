// Reference mode: Claude reads a reference post and returns a layout map.
// We rebuild it with HighLevel's own kit (type, colours, logo, Highly, glass pieces),
// so the arrangement follows the reference while every pixel stays on brand.
import { HIGHLY_POSES, ICON_KEYS, newId, type CraftDoc, type CraftTheme } from "./craftTypes";

export type ElType = "text" | "pill" | "btn" | "num" | "logo" | "shot" | "phone" | "photo" | "highly" | "icon" | "spark" | "cursor" | "ring" | "arrows" | "circle" | "card" | "line" | "bars" | "search";
export type ColorTok = "tx" | "acc" | "mut" | "wh" | "nv" | "yl" | "bl" | "sky" | "gr";

export interface El {
  t: ElType;
  x: number; y: number; w?: number; h?: number;   // px on the 1080 x 1350 canvas
  tx?: string; hl?: string;                        // text + accent words
  s?: number; wt?: number; al?: "l" | "c" | "r";  // font size px, weight, align
  c?: ColorTok; v?: string; n?: string; pose?: string; r?: number; rot?: number;
}
export interface Glow { x: number; y: number; r: number; c: ColorTok; o?: number }
export interface RefLayout { th: CraftTheme; g?: Glow[]; grid?: boolean; dots?: boolean; els: El[] }

const API = `${import.meta.env.BASE_URL}api/`;

const KIT = `Canvas: 1080 wide x 1350 tall (4:5). All x,y,w,h are pixels on this canvas. x,y = TOP-LEFT corner of the element, EXCEPT ring, circle and arrows where x,y = their CENTER.
If the reference is square or another ratio, keep the same arrangement and stretch it to 4:5 (more vertical breathing room).

Element types (t) and their keys:
- text: x,y,w,h (h = height of the text block; one line ~ 1.1 x s) tx, s (font px: big headline 70-130, sub 26-36, small 20-24), wt (300-800), al (l|c|r), c (colour), hl (accent words copied from tx)
- num: big number/stat. x,y,w, tx, s (150-480), wt, v (grad|solid|outline), al
- pill: small rounded tag. x,y, tx, s (18-28), v (glass|blue|yellow|outline|live|white|navy)
- btn: button. x,y, tx, s (22-30), v (white|blue|navy|outline), n ("arrow" to add an arrow icon)
- logo: HighLevel logo. x,y,w (160-320). v (dark on white/light cards or light backgrounds | white on dark or blue | auto). Put it where the reference has its logo/brand name. Always include exactly one.
- shot: product screenshot/app window. x,y,w,h, v (glass|plain|tilt)
- phone: phone mockup with app inside. x,y,w (h is auto, 2:1)
- photo: person/photo. x,y,w,h, v (rect|round|circle|arch|cutout)
- highly: HighLevel robot mascot (use where the reference has a 3D character/robot/hero object). x,y,w, pose (${Object.keys(HIGHLY_POSES).join("|")})
- icon: x,y,w, n (${ICON_KEYS.join("|")}), v (glass|plain|tile|outline)
- spark: 4-point sparkle star. x,y,w, c
- cursor: mouse pointer. x,y,w
- ring: circle outline. x,y,w, v (thin|thick|glow|dashed), c
- arrows: two curved arrows forming a circle (refresh / cycle). x,y,w, c
- circle: filled disc. x,y,w, c, v (solid|glass|glow)
- card: rounded panel. x,y,w,h, v (glass|white|blue|navy), r (radius px), rot (deg)
- line: thin divider. x,y,w, c
- bars: rising bar chart. x,y,w,h
- search: search/prompt bar with text. x,y,w, tx
Optional on any element: rot (degrees).

Colours (c): tx = main text for the theme, acc = brand accent gradient, mut = muted text, wh = white, nv = navy, yl = yellow #FFD000, bl = blue #2896FB, sky = light blue #7CC4FF, gr = green #17D94B.
Background: th = dark (navy) | blue (vivid blue gradient) | light (white/ice blue). g = up to 4 soft glows {x,y,r,c,o} (o 0.1-0.8). grid/dots = faint pattern.
Order elements back to front.`;

const RULES = `Rules:
- Copy the reference's LAYOUT closely: same positions, sizes, alignment, number and kind of elements, same visual rhythm and empty space.
- Replace the reference's brand with HighLevel. Never copy the reference's brand name, logo text, handles, emails or website.
- Words: write NEW copy for the user's request in the same slots. Use ONLY what the user gave; tighten it, never invent facts or numbers.
  If the reference has more text slots than the user's request can fill, drop those slots (or turn a slot into a decorative element) instead of inventing.
- Keep text lengths close to what fits the slot: one text element = one block; if a headline wraps, give it one element with h for both lines (never stack two elements that collide). Headlines 2-6 words.
- Write all copy in English (or the language of the user request). Never keep the reference's language or words.
- Map colours to the nearest brand colour token; choose th to match the reference's overall lightness.
- Reply with ONLY compact JSON (no spaces, no code fence): {"th":"..","g":[..],"grid":false,"els":[..]}. Max 24 elements.`;

function parse(text: string): any {
  const s = text.replace(/^```[a-z]*\s*/i, "").replace(/```\s*$/, "");
  return JSON.parse(s.slice(s.indexOf("{"), s.lastIndexOf("}") + 1));
}

const num = (v: any, d = 0) => (Number.isFinite(+v) ? +v : d);
const TYPES: ElType[] = ["text", "pill", "btn", "num", "logo", "shot", "phone", "photo", "highly", "icon", "spark", "cursor", "ring", "arrows", "circle", "card", "line", "bars", "search"];

export function cleanLayout(j: any, prompt = ""): RefLayout {
  const th: CraftTheme = j?.th === "light" || j?.th === "blue" ? j.th : "dark";
  let els: El[] = (Array.isArray(j?.els) ? j.els : []).filter((e: any) => TYPES.includes(e?.t)).slice(0, 28).map((e: any) => ({
    ...e, x: num(e.x), y: num(e.y), w: e.w != null ? Math.max(8, num(e.w)) : undefined, h: e.h != null ? Math.max(8, num(e.h)) : undefined,
    s: e.s != null ? Math.max(12, Math.min(520, num(e.s))) : undefined, tx: e.tx != null ? String(e.tx) : undefined,
    pose: e.pose && HIGHLY_POSES[e.pose] ? e.pose : undefined, n: e.n && (ICON_KEYS as readonly string[]).includes(e.n) ? e.n : e.n,
  }));
  const ident = /@|www\.|https?:|\.com\b|\.io\b|\.ai\b/i;
  els = els.filter((e) => !(e.tx && ident.test(e.tx) && !prompt.toLowerCase().includes(e.tx.toLowerCase())));
  if (!els.some((e) => e.t === "logo")) els = [...els, { t: "logo", x: 70, y: 66, w: 240 }];
  const g: Glow[] = (Array.isArray(j?.g) ? j.g : []).slice(0, 5).map((x: any) => ({ x: num(x.x), y: num(x.y), r: Math.max(50, num(x.r, 400)), c: x.c || "bl", o: Math.max(.05, Math.min(.9, num(x.o, .4))) }));
  return { th, g, grid: !!j?.grid, dots: !!j?.dots, els };
}

async function ask(content: any, model: string, arr = false): Promise<any> {
  const res = await fetch(`${API}brand-brain`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ model, messages: [{ role: "user", content }] }) });
  if (!res.ok) throw new Error(`Reference mode failed (${res.status})`);
  const t = String((await res.json()).text || "");
  if (arr) { const s2 = t.replace(/^```[a-z]*\s*/i, "").replace(/```\s*$/, ""); return JSON.parse(s2.slice(s2.indexOf("["), s2.lastIndexOf("]") + 1)); }
  return parse(t);
}

/** Stretch the reference onto the 4:5 target canvas and draw a labelled pixel grid, so positions are measured, not guessed. */
export function gridded(dataUrl: string, opts: { grid?: boolean } = { grid: true }): Promise<{ mediaType: string; data: string }> {
  return new Promise((ok, no) => {
    const img = new Image();
    img.onload = () => {
      const Wc = 1080, Hc = 1350;
      const c = document.createElement("canvas"); c.width = Wc; c.height = Hc;
      const x = c.getContext("2d")!;
      x.drawImage(img, 0, 0, Wc, Hc);
      if (opts.grid) {
        x.lineWidth = 1; x.font = "bold 18px sans-serif";
        for (let gx = 0; gx <= 1080; gx += 54) { x.strokeStyle = gx % 108 ? "rgba(255,120,160,.5)" : "rgba(255,0,80,.6)"; x.beginPath(); x.moveTo(gx, 0); x.lineTo(gx, Hc); x.stroke(); if (gx % 108 === 0) { x.fillStyle = "#FF0050"; x.fillText(String(gx), gx + 2, 18); } }
        for (let gy = 0; gy <= 1350; gy += 54) { x.strokeStyle = gy % 108 ? "rgba(255,120,160,.5)" : "rgba(255,0,80,.6)"; x.beginPath(); x.moveTo(0, gy); x.lineTo(Wc, gy); x.stroke(); if (gy % 108 === 0) { x.fillStyle = "#FF0050"; x.fillText(String(gy), 2, gy + 18); } }
      }
      ok({ mediaType: "image/jpeg", data: c.toDataURL("image/jpeg", .85).split(",")[1] });
    };
    img.onerror = no; img.src = dataUrl;
  });
}

const GRID_NOTE = `The reference image has been stretched onto the 1080x1350 target canvas with a red measuring grid: lines every 54px, labels every 108px (x along the top, y down the left). The grid itself is NOT part of the design.`;

export interface Detected { k: string; x: number; y: number; w: number; h: number; tx?: string; size?: number; color?: string; note?: string }

/** Pass 1: measure every element of the reference (detection only = far more accurate boxes). */
export async function detectReference(refImage: string, model: string): Promise<Detected[]> {
  const img = await gridded(refImage);
  const text = `IGNORE your usual format. ${GRID_NOTE}
Detect EVERY visible element of the design: each text block, chip/tag, button, icon, logo/brand mark, photo/person, 3D object or character, card/panel, circle, ring/arc, arrow, line, chart, phone/laptop/app window, sparkle, cursor, glow.
For each, read its exact bounding box off the grid. For text give the words, the number of lines and the font size (cap-to-baseline height is about 0.7 of font size; estimate the font size px). Give the main colour (white, navy, black, blue, light-blue, yellow, green, grey) and a 2-6 word note (e.g. "thin outline ring", "glass card", "bold headline").
Reply ONLY compact JSON array: [{"k":"text|chip|button|icon|logo|photo|object|card|circle|ring|arrow|line|chart|device|sparkle|cursor|glow","x":0,"y":0,"w":0,"h":0,"tx":"","lines":1,"size":0,"color":"","note":""}]`;
  const j = await ask([{ type: "image", mediaType: img.mediaType, data: img.data }, { type: "text", text }], model, true);
  return Array.isArray(j) ? j : [];
}

/** Pass 2: rebuild those exact boxes with the HighLevel kit and new copy. */
export async function planReference(prompt: string, refImage: string, model: string): Promise<CraftDoc[]> {
  const det = await detectReference(refImage, model);
  const img = await gridded(refImage, { grid: false });
  const text = `IGNORE your usual design-idea format. You are a layout engineer rebuilding a reference post for HighLevel, as close to the reference as possible.
These elements were MEASURED on the reference (1080x1350 canvas). They are ground truth: keep every element's x,y,w,h exactly (round to whole px); only choose the kit type, colours and the new words.
Measured: ${JSON.stringify(det)}
Mapping: text -> text (s = font size measured; one element per measured block, h = measured h), chip -> pill, button -> btn, logo/brand mark/handle chip -> ONE HighLevel logo in the same spot (sized to the box), photo/person -> photo (or highly if it is a 3D character/object), device -> shot or phone, ring/arc -> ring (x,y = CENTER), circle/glow -> circle or a background glow, arrow (circular) -> arrows, card -> card, icon -> icon, sparkle -> spark, cursor -> cursor, chart -> bars, line -> line.
${KIT}

${RULES}
- Remove anything that is the reference's own identity: @handles, emails, websites, names, prices, the brand name. Never invent an email, handle or URL.

User request (the only source of words and facts): """${prompt}"""`;
  const j = await ask([{ type: "image", mediaType: img.mediaType, data: img.data }, { type: "text", text }], model);
  return toDocs(cleanLayout(j, prompt));
}

export function toDocs(layout: RefLayout): CraftDoc[] {
  const others = (["dark", "blue", "light"] as CraftTheme[]).filter((t) => t !== layout.th);
  return [layout.th, ...others].map((th) => ({ id: newId(), template: "custom", theme: th, fields: { headline: firstText(layout) }, off: {}, layout: { ...layout, th } }));
}

/** Self-QC: compare our render with the reference and fix positions, sizes and missing pieces. */
export async function refineReference(prompt: string, refImage: string, renderPng: string, layout: RefLayout, model: string): Promise<RefLayout> {
  const ref = await gridded(refImage);
  const ours = await gridded(renderPng);
  const text = `IGNORE your usual design-idea format. You are QC for a layout rebuild.
Image 1 = the REFERENCE. Image 2 = OUR REBUILD rendered from the JSON below. Both are on the same 1080x1350 canvas with the same red grid (the grid is not part of either design).
${GRID_NOTE}
Compare them element by element and fix our JSON so image 2 matches image 1's layout as closely as possible:
- move/resize anything that is off by more than ~20px, match type sizes and weights, alignment, spacing and empty space;
- add decorative elements we missed (rings, arcs, glows, cards, chips, icons, lines) and remove ones the reference does not have;
- fix overlaps and text that collides or overflows;
- keep the HighLevel logo, brand colours and the words (only shorten words if they do not fit). Words must stay in English and only use the user's facts.
User request: """${prompt}"""
${KIT}
Current JSON: ${JSON.stringify(layout)}
Reply with ONLY the corrected compact JSON, same shape.`;
  const j = await ask([{ type: "image", mediaType: ref.mediaType, data: ref.data }, { type: "image", mediaType: ours.mediaType, data: ours.data }, { type: "text", text }], model);
  return cleanLayout(j);
}

/** Reuse a saved layout with new words: only the text slots change. */
export async function fillLayout(prompt: string, layout: RefLayout, model: string): Promise<RefLayout> {
  const slots = layout.els.map((e, i) => (["text", "pill", "btn", "num", "search"].includes(e.t) ? { i, t: e.t, tx: e.tx, max: (e.tx || "").length } : null)).filter(Boolean);
  const text = `IGNORE your usual format. Reply ONLY with compact JSON {"i":"new text",...} keyed by slot index.
Rewrite these text slots of a HighLevel social post for the new request. Keep each about as long as "max" characters (never longer by more than 20%).
Use ONLY facts and words from the request; for slots the request cannot fill, return "" to hide them.
Slots: ${JSON.stringify(slots)}
Request: """${prompt}"""`;
  const j = await ask(text, model);
  return { ...layout, els: layout.els.map((e, i) => (j[i] === undefined ? e : { ...e, tx: String(j[i]), hl: j[i] && e.hl && String(j[i]).includes(e.hl) ? e.hl : undefined })).filter((e) => !(["text", "pill", "btn", "search"].includes(e.t) && e.tx === "")) };
}

export const firstText = (l: RefLayout) => l.els.filter((e) => e.t === "text").sort((a, b) => (b.s || 0) - (a.s || 0))[0]?.tx || "Custom layout";

/* ---------- saved layouts ("Save as template") ---------- */
const LIB = "brandEngine.craftLayouts.v1";
export interface SavedLayout { id: string; name: string; layout: RefLayout; at: number }
export const readSaved = (): SavedLayout[] => { try { return JSON.parse(localStorage.getItem(LIB) || "[]"); } catch { return []; } };
export const writeSaved = (all: SavedLayout[]) => { localStorage.setItem(LIB, JSON.stringify(all.slice(0, 40))); window.dispatchEvent(new Event("brand-engine:craft-layouts")); };
