import { VDATA_HINT, VISUALS } from "./Mocks";
import { HIGHLY_POSES, ICON_KEYS, SAMPLE, TEMPLATES, WEEKLY, newId, type CraftDoc, type CraftFields, type CraftTemplateId, type CraftTheme } from "./craftTypes";

const API = `${import.meta.env.BASE_URL}api/`;

const VIS_NOTE = `Product visuals for the "visual" field: ${VISUALS.join(", ")} (qr = booking with QR code, chat = SMS/web chat, payment = text-to-pay, contacts = companies with SMS). Always pick the one that shows the feature, and ALWAYS add "vdata" so the screen shows exactly what the post says (a review-link post shows the SMS with the review link; a workflow post shows its real trigger and steps).\n${VDATA_HINT}`;
const GUIDE = `You are the creative brain of Craft Magic, HighLevel's in-house social design tool. You think like HighLevel's best social copywriter.

ABOUT HIGHLEVEL (true facts you may use)
- HighLevel (gohighlevel) is the all-in-one sales and marketing platform for agencies and small businesses: it replaces 10+ tools with one login.
- Audience: marketing agencies, SaaS resellers (white-label), coaches, local service businesses (salons, dentists, gyms, roofers, med spas, real estate).
- Products: CRM and pipelines; Conversations (SMS, email, WhatsApp, Instagram, Facebook, web chat in one inbox); AI Employee (Conversation AI, Voice AI, Content AI, Reviews AI, Workflow AI, Agent Studio / AI Studio); Workflows (automations); Funnels and websites; Calendars and booking (incl. QR codes); Forms and surveys; Payments, invoices, text-to-pay, Tap to Pay; Reputation management and Google reviews; Social Planner; Email marketing; Memberships, courses and communities; Phone system and missed-call text back; Reporting and attribution; Mobile app; White-label SaaS mode for agencies; HighLevel Marketplace and App Store.
- Brand voice: confident, plain, specific, benefit first, a little playful. Real HighLevel examples: "Share QR codes in Calendars", "What if it all lived in One place", "Free AI to build.", "Field Services: now live on the Founder's Plan", "Set your preferences once and let your meetings do the rest!"

HOW TO READ THE REQUEST
1) Product / feature / announcement: use ONLY the user's facts (no invented features, dates, prices or numbers). Tighten their words.
2) Trend / pop culture / news / season / meme / event (e.g. a game launch like GTA 6, a big match, a holiday, a viral moment): make a clever HighLevel tie-in. Hook on the trend in the headline, then pay it off with a REAL HighLevel benefit from the list above. Examples of the thinking: "GTA 6 took 12 years. Your next funnel takes 12 minutes." / "Plan your heist. Automate your follow-up." Keep it witty, never mean.
   For trends: never use their logos, characters, artwork or trademarks as visuals; never imply a partnership or endorsement; no made-up statistics about the trend; refer to it by name only in words.
3) Vague request (e.g. "post on Google reviews"): pick the single most useful HighLevel angle and build the post around it.
Always: the post must make sense to a HighLevel follower in 2 seconds and point to a real HighLevel capability.

COPY RULES
Keep copy minimal. headline: 2-7 words. sub: optional, max 12 words. kicker: optional, max 5 words. pills: max 2, only real status words (LIVE, NEW, ALL PLANS, LIVE IN LABS). highlight: 1-2 words copied EXACTLY from the headline. items: 2-5 words each, text max 6 words.
Never invent a statistic: a number appears only if the user gave it or it is a plain product truth (e.g. "1 login", "24/7").
No hype words (revolutionary, unleash, game-changer, supercharge, elevate), no emojis, no hashtags.`;

const TEMPLATE_FIELDS: Record<CraftTemplateId, string> = {
  feature: "pills(2), headline, highlight, sub, visual (REQUIRED: the product screen that literally shows this feature), vdata (REQUIRED: the words inside that screen)",
  prompt: "headline, highlight, sub, cta (an example prompt a user types, 4-8 words), visual, vdata",
  bignum: "number (e.g. 3.0, 10x, 24/7), headline, highlight, sub, cta",
  highly: "kicker(optional), headline (4-7 words), highlight, sub, cta, highly (pose)",
  course: "pills(['NEW COMMUNITY COURSE'] or ['FREE WEBINAR']), headline, sub, host (names)",
  photo: "pills(1), headline, highlight, sub",
  quote: "headline (the quote, max 22 words), highlight, sub (who said it)",
  cover: "kicker (lead-in, 3-6 words), headline (1-3 words, huge), badge (yellow box, 3-5 words), sub (2-5 words)",
  steps: "kicker, headline, highlight, items(3-4 with title+text)",
  benefits: "headline, highlight, sub, items(4 with short title + icon), cta",
  stats: "headline, highlight, sub, items(1-3 with number title + label text; ONLY numbers the user gave)",
  growth: "headline (3-5 words), highlight, sub",
  words: "items(4 single words each ending with a period), pills(4 product names), sub",
  endcard: "headline (call to action, 3-6 words), highlight, cta (button, 2-4 words), sub (optional, e.g. Save this post). Do NOT set highly.",
  nfcover: "fixed cover (NEW / Features / Of the week)",
  nfslide: "headline (feature title, 3-8 words), sub (2 sentences, max 32 words)",
  offer: "kicker (event, 1-2 words), tape (banner, 2-4 words), headline (3-5 words), sub, badge (the offer), cta (deadline), items(6 product names)",
};

export interface PlanInput {
  prompt: string;
  template?: CraftTemplateId | "auto";
  theme?: CraftTheme | "auto";
  refImage?: string | null; // data URL
}

function buildMessage(inp: PlanInput) {
  const forced = inp.template && inp.template !== "auto" ? inp.template : null;
  const list = TEMPLATES.filter((t) => !WEEKLY.includes(t.id)).map((t) => `- ${t.id}: ${t.hint}. Fields: ${TEMPLATE_FIELDS[t.id]}`).join("\n");
  const text = `${GUIDE}

IGNORE your usual design-idea format. Reply with ONLY one JSON object, no prose, no code fence.

Templates:
${list}

Highly mascot poses: ${Object.keys(HIGHLY_POSES).join(", ")}.
Product visuals (field "visual"): qr = calendar booking with a QR code; chat = SMS/web chat conversation; payment = invoice + text-to-pay link; calendar = week of appointments; workflow = automation steps; reviews = star ratings; contacts = companies/contacts list with SMS; email = email builder; ai = AI Employee chat; dashboard = reporting. Pick the one that SHOWS what the post says (QR feature -> qr, payments -> payment, SMS -> chat or contacts).
${VDATA_HINT}
Whenever you set "visual", also set "vdata" so the words inside the screen match the post exactly.
Item icons (benefits): ${ICON_KEYS.join(", ")}.

Request: """${inp.prompt}"""
${forced ? `Use template "${forced}" for all 3 variants.` : "Pick the best-fit template for each variant; variants may use different templates."}
${inp.theme && inp.theme !== "auto" ? `Theme: "${inp.theme}" for all.` : `Themes: choose from dark, blue, light; give the 3 variants different themes.`}
${inp.refImage ? "A reference image is attached: match its layout type and tone when choosing templates." : ""}

Write 3 variants. Same facts, different short wording or layout. Shape:
{"variants":[{"template":"feature","theme":"dark","fields":{"headline":"...","highlight":"...","sub":"...","pills":["..."],"items":[{"title":"...","text":"..."}],"kicker":"...","cta":"...","number":"...","host":"...","badge":"...","tape":"...","highly":"waving"}}]}
Only include fields the template uses, and skip optional ones the user gave nothing for.`;
  if (!inp.refImage) return text;
  const m = inp.refImage.match(/^data:(image\/[a-z]+);base64,(.*)$/);
  if (!m) return text;
  return [{ type: "image", mediaType: m[1], data: m[2] }, { type: "text", text }];
}

function parseJson(text: string): any {
  const s = text.replace(/^```[a-z]*\s*/i, "").replace(/```\s*$/, "");
  const a = s.indexOf("{"), b = s.lastIndexOf("}");
  try { return JSON.parse(s.slice(a, b + 1)); } catch { /* maybe cut off at the token limit */ }
  // recover a reply that was cut off: keep everything up to the last complete item in the main list
  const body = s.slice(a);
  for (let k = body.lastIndexOf("}"), tries = 0; k > 0 && tries < 80; k = body.lastIndexOf("}", k - 1), tries++) {
    for (const close of ["]}", "]}}", "}]}", "]"]) {
      try { const j = JSON.parse(body.slice(0, k + 1) + close); if (j && typeof j === "object") return j; } catch { /* keep trying */ }
    }
  }
  throw new Error("Could not read the plan");
}

const isTpl = (t: any): t is CraftTemplateId => TEMPLATES.some((x) => x.id === t) && !WEEKLY.includes(t);
const isTheme = (t: any): t is CraftTheme => t === "dark" || t === "blue" || t === "light";

function clean(f: any, tpl: CraftTemplateId): CraftFields {
  const need: Partial<CraftFields> = {};
  // only structural fields fall back to samples, never extra copy
  if (["steps", "benefits", "stats", "words", "offer"].includes(tpl)) need.items = SAMPLE[tpl].items;
  if (tpl === "bignum") need.number = SAMPLE.bignum.number;
  const out: CraftFields = { headline: "", ...need, ...(f || {}) };
  delete out.slide; // slide counters only come from real carousels
  if (typeof out.headline !== "string" || !out.headline.trim()) out.headline = SAMPLE[tpl].headline;
  if (out.items && !Array.isArray(out.items)) out.items = SAMPLE[tpl].items;
  if (out.items) out.items = out.items.map((i: any) => (typeof i === "string" ? { title: i } : { title: String(i?.title ?? ""), text: i?.text ? String(i.text) : undefined, icon: (ICON_KEYS as readonly string[]).includes(i?.icon) ? i.icon : undefined })).filter((i) => i.title);
  if (out.pills && !Array.isArray(out.pills)) out.pills = [String(out.pills)];
  if (out.highly && !HIGHLY_POSES[out.highly]) out.highly = undefined;
  if (out.visual && !(VISUALS as readonly string[]).includes(out.visual)) out.visual = undefined;
  if (out.vdata && typeof out.vdata !== "object") out.vdata = undefined;
  // keep the highlight only if it really appears in the headline
  if (out.highlight) out.highlight = out.highlight.split("|").filter((h) => out.headline.toLowerCase().includes(h.trim().toLowerCase())).join("|") || undefined;
  return out;
}

/** Ask Claude for copy only; the look always comes from the templates. */
export async function planCraft(inp: PlanInput, model = "claude-opus-4-7"): Promise<CraftDoc[]> {
  const res = await fetch(`${API}brand-brain`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ model, messages: [{ role: "user", content: buildMessage(inp) }] }),
  });
  if (!res.ok) throw new Error(`Planner failed (${res.status})`);
  const data = await res.json();
  const j = parseJson(String(data.text || ""));
  const vs: any[] = Array.isArray(j?.variants) ? j.variants : [];
  if (!vs.length) throw new Error("No variants returned");
  const forced = inp.template && inp.template !== "auto" ? inp.template : null;
  const themes: CraftTheme[] = ["dark", "blue", "light"];
  return vs.slice(0, 3).map((v, i) => {
    const tpl: CraftTemplateId = forced || (isTpl(v?.template) ? v.template : "feature");
    const theme: CraftTheme = inp.theme && inp.theme !== "auto" ? inp.theme : isTheme(v?.theme) ? v.theme : themes[i % 3];
    return { id: newId(), template: tpl, theme, fields: clean(v?.fields, tpl), off: {} };
  });
}

/** Offline fallback: sample layouts with the prompt as the headline. */
export function fallbackCraft(inp: PlanInput): CraftDoc[] {
  const forced = inp.template && inp.template !== "auto" ? inp.template : null;
  const picks: CraftTemplateId[] = forced ? [forced, forced, forced] : ["feature", "highly", "cover"];
  const themes: CraftTheme[] = inp.theme && inp.theme !== "auto" ? [inp.theme, inp.theme, inp.theme] : ["dark", "blue", "light"];
  const words = inp.prompt.replace(/\s+/g, " ").trim().split(" ").slice(0, 6).join(" ");
  return picks.map((t, i) => ({ id: newId(), template: t, theme: themes[i], fields: { ...SAMPLE[t], headline: words || SAMPLE[t].headline, highlight: undefined }, off: {} }));
}


/* ---------------- carousel + batch ---------------- */
import type { CraftSet } from "./craftTypes";

async function askJson(text: string, model: string): Promise<any> {
  const res = await fetch(`${API}brand-brain`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ model, messages: [{ role: "user", content: text }] }) });
  if (!res.ok) throw new Error(`Planner failed (${res.status})`);
  return parseJson(String((await res.json()).text || ""));
}

// carousel slides are always centre-aligned, so only centred layouts are offered
const SLIDE_TEMPLATES: CraftTemplateId[] = ["cover", "feature", "steps", "benefits", "bignum", "prompt", "endcard"];

/** One idea told across N slides: cover -> content -> end card, same theme, continuous story. */
export async function planCarousel(prompt: string, n: number, seamless: boolean, model: string, theme?: CraftTheme | "auto"): Promise<CraftDoc[]> {
  const list = SLIDE_TEMPLATES.map((t) => `- ${t}: ${TEMPLATES.find((x) => x.id === t)?.hint}. Fields: ${TEMPLATE_FIELDS[t]}`).join("\n");
  const text = `${GUIDE}

IGNORE your usual design-idea format. Reply with ONLY one compact JSON object (no spaces or line breaks), no prose.
Plan an Instagram carousel of exactly ${n} slides for this request: """${prompt}"""
Slide 1 = "cover" (a hook that makes people swipe). Last slide = "endcard" (call to action). Middle slides: one idea each, keep the story flowing.
Variety is required: no template may be used for more than one middle slide when there are 4+ slides (max twice otherwise). Use feature (product screen), steps, benefits, bignum and prompt; vary them.
No pills/tags unless the user wrote that status (LIVE, NEW, ALL PLANS).
${VIS_NOTE}
Every slide's words come only from the request; keep each slide to a few words.
Templates:
${list}
Shape: {"theme":"dark|blue|light","slides":[{"template":"cover","fields":{...}}]}`;
  const j = await askJson(text, model);
  // long replies can be cut off: ask once more for whatever is missing, so the carousel is always complete
  const got: any[] = Array.isArray(j?.slides) ? j.slides.filter((sl: any) => sl?.fields?.headline) : [];
  const hasEnd = got.some((sl: any) => sl?.template === "endcard");
  if (got.length < n || !hasEnd) {
    const missing = Math.max(1, n - got.length);
    try {
      const more = await askJson(`${GUIDE}

IGNORE your usual design-idea format. Reply with ONLY one compact JSON object (no spaces or line breaks).
We are planning a ${n}-slide carousel for: """${prompt}"""
Slides already written: ${JSON.stringify(got.map((sl: any) => ({ template: sl.template, headline: sl.fields?.headline })))}
Write ONLY the remaining ${missing} slide(s), continuing the story. The final one MUST be template "endcard" (call to action). Keep fields short; vdata tiny.
Templates:
${list}
Shape: {"slides":[{"template":"...","fields":{...}}]}`, model);
      if (Array.isArray(more?.slides)) j.slides = [...got.filter((sl: any) => sl.template !== "endcard"), ...more.slides];
    } catch (e) { console.warn("[craft] carousel top-up failed", e); }
  }
  // a slide without its own headline is dropped (never filled with sample text); the end card is always kept
  const raw: any[] = Array.isArray(j?.slides) ? j.slides.slice(0, n) : [];
  const slides: any[] = raw.filter((sl, i) => i === raw.length - 1 || (typeof sl?.fields?.headline === "string" && sl.fields.headline.trim()));
  if (!slides.length) throw new Error("No slides");
  const th: CraftTheme = theme && theme !== "auto" ? theme : isTheme(j?.theme) ? j.theme : "dark";
  const set: CraftSet = { id: newId(), kind: "carousel", i: 0, n: slides.length, seamless, title: prompt.slice(0, 60) };
  return slides.map((sl, i) => {
    if (sl?.fields) delete sl.fields.highly; // end card and slides stay mascot-free unless the user adds it
    const tpl: CraftTemplateId = i === slides.length - 1 ? "endcard" : i === 0 ? "cover" : SLIDE_TEMPLATES.includes(sl?.template) && sl.template !== "cover" && sl.template !== "endcard" ? sl.template : "feature";
    return { id: newId(), template: tpl, theme: th, fields: clean(sl?.fields, tpl), off: {}, set: { ...set, i } };
  }).map((d, i, all) => {
    // cover shows the topic's product screen; end card recaps the middle slides (no new words invented)
    const middle = all.slice(1, -1);
    if (i === 0) return { ...d, fields: { ...d.fields, visual: undefined, center: true } };
    if (i === all.length - 1) return { ...d, fields: { ...d.fields, center: true, items: middle.map((m) => ({ title: m.fields.headline })).filter((x) => x.title) } };
    return { ...d, fields: { ...d.fields, center: true } };
  });
}

/** Paste release notes or a feature list: one finished post per feature. */
export async function planBatch(notes: string, model: string, theme?: CraftTheme | "auto"): Promise<CraftDoc[]> {
  const list = TEMPLATES.filter((t) => t.id !== "endcard" && !WEEKLY.includes(t.id)).map((t) => `- ${t.id}: ${t.hint}. Fields: ${TEMPLATE_FIELDS[t.id]}`).join("\n");
  const text = `${GUIDE}

IGNORE your usual design-idea format. Reply with ONLY one compact JSON object (no spaces or line breaks), no prose.
Below are release notes / a list of features. Make ONE social post per feature (max 12). Skip bug fixes and tiny changes unless they are the only items.
For each post pick the best template ("feature" fits most launches; use others when they fit better) and write copy ONLY from that feature's text.
${VIS_NOTE}
Templates:
${list}
Release notes:
"""${notes.slice(0, 12000)}"""
Shape: {"posts":[{"feature":"short name","template":"feature","theme":"dark|blue|light","fields":{...}}]}`;
  const j = await askJson(text, model);
  const posts: any[] = (Array.isArray(j?.posts) ? j.posts.slice(0, 12) : []).filter((p: any) => typeof p?.fields?.headline === "string" && p.fields.headline.trim());
  if (!posts.length) throw new Error("No posts");
  const set: CraftSet = { id: newId(), kind: "batch", i: 0, n: posts.length, title: "Release batch" };
  return posts.map((p, i) => {
    const tpl: CraftTemplateId = isTpl(p?.template) && p.template !== "endcard" ? p.template : "feature";
    const th: CraftTheme = theme && theme !== "auto" ? theme : isTheme(p?.theme) ? p.theme : (["dark", "blue", "light"] as CraftTheme[])[i % 3];
    return { id: newId(), template: tpl, theme: th, fields: clean(p?.fields, tpl), off: {}, set: { ...set, i, title: String(p?.feature || "").slice(0, 40) } };
  });
}

/* ---------------- New Features of the Week ---------------- */
const weeklySet = (feats: { title: string; text: string }[]): CraftDoc[] => {
  const set: CraftSet = { id: newId(), kind: "carousel", i: 0, n: feats.length + 1, title: "New Features of the Week" };
  return [
    { id: newId(), template: "nfcover", theme: "dark", fields: { ...SAMPLE.nfcover }, off: {}, set: { ...set, i: 0 } },
    ...feats.map((f, i): CraftDoc => ({ id: newId(), template: "nfslide", theme: "dark", fields: { headline: f.title, sub: f.text }, off: {}, set: { ...set, i: i + 1 } })),
  ];
};

/** Paste this week's features (release notes, a list, rough notes): cover + one slide per feature. */
export async function planWeekly(notes: string, model: string): Promise<CraftDoc[]> {
  const text = `${GUIDE}

IGNORE your usual design-idea format. Reply with ONLY one compact JSON object, no prose.
This is HighLevel's weekly "New Features of the Week" Instagram carousel. From the notes below, pick the features (usually 5, max 8, in the order given) and for each write:
- title: the feature name plus its status, 3-8 words, title case, like "Loyalty and Referral now in Labs", "Restaurants: Now Live on the Founder's Plan", "Managed Agents: Advanced web search".
- text: 2 short sentences, max 32 words, benefit first, friendly, may end with "!", like "Set your preferences once and let your meetings do the rest! Automate recordings, transcriptions and more with HighLevel's new Meeting Room Settings."
VERBATIM RULE: if the notes already give a feature's title and/or paragraph, copy them EXACTLY, word for word (fix only obvious typos). Never add, remove or reword the user's sentences. Write a title or text yourself only when the notes do not have one.
Use ONLY facts from the notes, never add benefits or phrases that are not there. Skip bug fixes unless nothing else is there.
Notes:
"""${notes.slice(0, 12000)}"""
Shape: {"features":[{"title":"...","text":"..."}]}`;
  const j = await askJson(text, model);
  const feats = (Array.isArray(j?.features) ? j.features : []).map((f: any) => ({ title: String(f?.title || "").trim(), text: String(f?.text || "").trim() })).filter((f: { title: string }) => f.title).slice(0, 8);
  if (!feats.length) throw new Error("No features");
  return weeklySet(feats);
}

/** Offline fallback: one slide per non-empty line (or 5 sample slides). */
export function fallbackWeekly(notes: string): CraftDoc[] {
  const lines = notes.split(/\n+/).map((l) => l.replace(/^[-*\d.)\s]+/, "").trim()).filter((l) => l.length > 2).slice(0, 8);
  const feats = lines.length > 1 ? lines.map((l) => { const [t, ...r] = l.split(/[:\u2013\u2014-]\s+/); return { title: t.slice(0, 60), text: r.join(" ").trim() || SAMPLE.nfslide.sub! }; }) : Array.from({ length: 5 }, () => ({ title: SAMPLE.nfslide.headline, text: SAMPLE.nfslide.sub! }));
  return weeklySet(feats);
}
