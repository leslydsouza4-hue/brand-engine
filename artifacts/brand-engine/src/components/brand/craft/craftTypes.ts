// Craft Magic template engine: every post is a fixed, on-brand HighLevel layout.
// AI only writes the copy (fields); layout, type, colour and assets come from here.

export type CraftTheme = "dark" | "blue" | "light";

export type CraftTemplateId =
  | "feature" | "course" | "cover" | "offer" | "bignum" | "steps" | "benefits"
  | "stats" | "quote" | "highly" | "prompt" | "photo" | "words" | "growth" | "endcard"
  | "nfcover" | "nfslide";

export interface CraftItem { title: string; text?: string; icon?: string }

export interface CraftFields {
  kicker?: string;      // small line above the headline
  headline: string;
  highlight?: string;   // words of the headline drawn in the accent colour ("a|b" for several)
  sub?: string;         // supporting sentence
  pills?: string[];     // status tags: ALL PLANS, LIVE, NEW COMMUNITY COURSE…
  cta?: string;         // button / pill text
  number?: string;      // big number for "bignum"
  items?: CraftItem[];  // steps, benefits, stats, chips
  host?: string;        // "Hosted by" names
  badge?: string;       // yellow highlight box (cover) / offer line
  tape?: string;        // diagonal banner text (offer)
  highly?: string;      // Highly pose key
  slide?: string;       // "1/6"
  visual?: string;      // product mock-up that shows the feature (qr, chat, payment…)
  vdata?: Record<string, any>; // words shown inside that mock-up, written for this post
  center?: boolean;     // centre-aligned variant (carousel slides)
  shot?: string;        // this slide's own screenshot (weekly features carousel), overrides the shared one
}

export interface CraftImages { shot?: string | null; photo?: string | null }
export type LayerOffset = { x: number; y: number; s: number };

export interface CraftDoc {
  id: string;
  template: CraftTemplateId | "custom";
  layout?: import("./refLayout").RefLayout; // only for "custom" (reference mode / saved layouts)
  theme: CraftTheme;
  fields: CraftFields;
  off: Record<string, LayerOffset>;
  set?: CraftSet; // carousel slide or batch post
  gen?: string;   // which generation it came from (the strip shows only the current one)
}
export interface CraftSet { id: string; kind: "carousel" | "batch"; i: number; n: number; seamless?: boolean; title?: string }

export const W = 1080;
export const H = 1350;

export const TEMPLATES: { id: CraftTemplateId; name: string; hint: string; group: string; themes: CraftTheme[] }[] = [
  { id: "feature", name: "Feature launch", hint: "New feature with status pills and a product screenshot", group: "Product", themes: ["dark", "blue", "light"] },
  { id: "prompt", name: "AI prompt", hint: "Glass prompt bar, floating chips and an app window", group: "Product", themes: ["blue", "dark", "light"] },
  { id: "bignum", name: "Big number", hint: "Version or headline number, like 3.0 is here", group: "Product", themes: ["light", "blue", "dark"] },
  { id: "highly", name: "Highly hero", hint: "Bold two-tone headline with the Highly mascot", group: "Product", themes: ["dark", "blue", "light"] },
  { id: "course", name: "Course / event", hint: "Community course or webinar with host photo", group: "Community", themes: ["dark", "blue", "light"] },
  { id: "photo", name: "Photo story", hint: "Person photo with headline below", group: "Community", themes: ["dark", "blue", "light"] },
  { id: "quote", name: "Quote", hint: "Customer or leader quote", group: "Community", themes: ["blue", "dark", "light"] },
  { id: "cover", name: "Carousel cover", hint: "Big hook with a yellow highlight box", group: "Carousel", themes: ["blue", "dark", "light"] },
  { id: "steps", name: "Steps / list", hint: "Numbered 01 02 03 list", group: "Carousel", themes: ["dark", "blue", "light"] },
  { id: "benefits", name: "Benefits", hint: "Checklist with glass icons", group: "Carousel", themes: ["light", "dark", "blue"] },
  { id: "stats", name: "Stats", hint: "Glass stat cards with growth numbers", group: "Data", themes: ["dark", "blue", "light"] },
  { id: "growth", name: "Growth bars", hint: "Rising glass bars with a statement", group: "Data", themes: ["light", "blue", "dark"] },
  { id: "words", name: "Word stack", hint: "Short punchy words stacked with chips", group: "Brand", themes: ["blue", "dark", "light"] },
  { id: "offer", name: "Offer / promo", hint: "Sale or limited offer with deadline", group: "Brand", themes: ["dark", "blue", "light"] },
  { id: "nfcover", name: "New Features of the Week", hint: "Weekly features carousel: cover + one slide per feature", group: "Weekly", themes: ["dark"] },
  { id: "nfslide", name: "Weekly feature slide", hint: "Feature title, its screenshot and a short paragraph", group: "Weekly", themes: ["dark"] },
  { id: "endcard", name: "End card", hint: "Last carousel slide: call to action", group: "Carousel", themes: ["dark", "blue", "light"] },
];

export const HIGHLY_POSES: Record<string, string> = {
  waving: "hl-highly-waving.png",
  hi: "hl-highly-hi-1.png",
  laptop: "hl-highly-happy-laptop.png",
  "heart-laptop": "hl-highly-heart-laptop.png",
  pointing: "hl-highly-happy-pointing.png",
  "pointing-left": "hl-highly-pointing-left.png",
  "pointing-up": "hl-highly-pointing-up.png",
  hover: "hl-highly-happy-hover.png",
  "heart-eyes": "hl-highly-heart-eyes-hover.png",
  "money-eyes": "hl-highly-money-eyes.png",
  professor: "hl-highly-professor.png",
  tablet: "hl-highly-tablet.png",
  thinking: "hl-highly-thinking.png",
  working: "hl-highly-working.png",
  flying: "hl-highly-flying-1.png",
  grab: "hl-highly-pose-grabright-1.png",
};

export const ICON_KEYS = ["calendar", "qr", "message", "phone", "mail", "star", "dollar", "card", "users", "funnel", "bot", "sparkles", "zap", "chart", "clock", "shield", "globe", "link", "check", "rocket", "workflow", "megaphone", "heart", "target"] as const;

/** Brand-named generators shown to users; each maps to a Claude model on the server. */
export const MODELS = [
  { id: "highly-5.5", name: "Pro", tag: "Best", desc: "Sharpest copy and layout picks", api: "claude-opus-4-7" },
  { id: "highly-1.2", name: "Lite", tag: "Fast", desc: "Quick drafts in a few seconds", api: "claude-sonnet-4-6" },
] as const;
export type CraftModelId = (typeof MODELS)[number]["id"];
const MODEL_KEY = "brandEngine.craftModel.v1";
export const readModel = (): CraftModelId => (localStorage.getItem(MODEL_KEY) === "highly-1.2" ? "highly-1.2" : "highly-5.5");
export const saveModel = (m: CraftModelId) => localStorage.setItem(MODEL_KEY, m);
export const modelApi = (m: CraftModelId) => MODELS.find((x) => x.id === m)!.api;

export const newId = () => Math.random().toString(36).slice(2, 10);

/** Sample copy so every template looks finished before the AI fills it. */
export const SAMPLE: Record<CraftTemplateId, CraftFields> = {
  feature: { headline: "Share QR codes in Calendars", highlight: "QR codes", pills: ["ALL PLANS", "LIVE"], sub: "Scan, book, done.", visual: "qr" },
  prompt: { visual: "dashboard", headline: "Build faster with AI", highlight: "with AI", sub: "Describe it. AI Studio builds it.", cta: "Create a booking funnel for my salon", items: [{ title: "Assist" }, { title: "Create" }, { title: "Launch" }] },
  bignum: { number: "24/7", headline: "Never miss a lead.", highlight: "a lead.", sub: "AI Employee answers day and night.", cta: "Turn it on" },
  highly: { headline: "Your AI employee never clocks out", highlight: "never clocks out", sub: "Answers every lead, day or night.", cta: "Try AI Employee", highly: "laptop" },
  course: { pills: ["NEW COMMUNITY COURSE"], headline: "Sales team strategy", sub: "Know which leads to work first.", host: "Shaun Clark" },
  photo: { headline: "Automation that makes the difference", highlight: "makes the difference", pills: ["AGENCY STORY"], sub: "20 hours saved every week." },
  quote: { headline: "HighLevel gave us clarity and room to grow.", highlight: "clarity|room to grow", sub: "Agency owner, Texas" },
  cover: { kicker: "What if it all lived in", headline: "One place", badge: "With AI following up", sub: "on every lead" },
  steps: { kicker: "Save time this week", headline: "3 workflows every agency needs", highlight: "every agency", items: [{ title: "Missed-call text back" }, { title: "Review requests" }, { title: "Lead nurture" }] },
  benefits: { headline: "Why agencies switch to HighLevel", highlight: "switch", sub: "One platform, not ten tools.", items: [{ title: "Capture every lead", icon: "funnel" }, { title: "Close more deals", icon: "target" }, { title: "Get paid faster", icon: "dollar" }, { title: "Keep clients longer", icon: "heart" }], cta: "See all features" },
  stats: { headline: "AI replies move the numbers", highlight: "move the numbers", sub: "After 90 days", items: [{ title: "+44%", text: "More booked calls" }, { title: "3x", text: "Faster replies" }, { title: "-30%", text: "Less admin time" }] },
  growth: { headline: "Automate inspiring workflows", highlight: "workflows", sub: "Built into HighLevel." },
  words: { items: [{ title: "Capture." }, { title: "Nurture." }, { title: "Close." }, { title: "Grow." }], pills: ["Workflows", "AI Employee", "Calendars", "Payments"], sub: "All inside HighLevel" },
  endcard: { headline: "Try it in HighLevel today", highlight: "today", cta: "Start free trial", sub: "Save this post for later" },
  nfcover: { headline: "New", kicker: "Features", sub: "Of the week", highly: "flying" },
  nfslide: { headline: "Loyalty and Referral now in Labs", sub: "Turn one-time buyers into loyal customers with HighLevel's new Loyalty & Referral programs, now in Labs for Founder plan agencies!" },
  offer: { kicker: "BLACK FRIDAY", tape: "BLACK FRIDAY WEEK", headline: "Free AI to build.", sub: "Become a HighLevel Founder", badge: "50% off your first 3 months!", cta: "ENDS 11:59 PST", items: [{ title: "AI Studio" }, { title: "Ask AI" }, { title: "Content AI" }, { title: "Voice AI" }, { title: "Workflow AI" }, { title: "Reviews AI" }] },
};

/** Weekly sets (New Features of the Week) are built by their own planner, never picked for single posts. */
export const WEEKLY: CraftTemplateId[] = ["nfcover", "nfslide"];
