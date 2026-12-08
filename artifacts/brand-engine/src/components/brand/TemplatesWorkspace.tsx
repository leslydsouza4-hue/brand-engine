import { useState, useRef, useCallback, useEffect } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { LayoutTemplate, MonitorPlay, Presentation, Mail, Bot, Check, X, Upload, Image as ImageIcon, Move, AlignCenter, AlignLeft, AlignRight, ArrowUp, ArrowDown, Minus, Type, Palette, Bold, Eraser, Loader2, RotateCcw, Hand, Stamp, Sparkles, ExternalLink, Download as DownloadIcon, Edit3, Save, LayoutGrid, Wand2, type LucideIcon } from "lucide-react";
import { HIGHLY_POSES } from "./highlyData";
import { LOGO_VARIANTS, DESIGN_SCENES } from "./aiPickers";
import { LivePreview } from "./LivePreview";
import { DownloadButton } from "./DownloadButton";
import { useExport } from "./useExport";
import { PhotoroomLink } from "./PhotoroomLink";

const BASE = import.meta.env.BASE_URL;
const bg = (name: string) => `${BASE}assets/backgrounds-dark/${name}`;
const logo = (name: string) => `${BASE}assets/logos/${name}`;

interface Category {
  id: string;
  name: string;
  icon: LucideIcon;
  sizes: Size[];
}

interface Size {
  id: string;
  name: string;
  ratio: number;
}

interface Template {
  id: string;
  name: string;
  tag: string;
  categories: string[];
  bgType: "image" | "gradient";
  bgValue: string;
  textLayout: "center" | "top-left" | "bottom-left" | "minimal-center";
  textStyle: "bold" | "clean" | "futuristic" | "minimal";
  headline: string;
  subtext: string;
  overlay?: string;
  bgHasLogo?: boolean;
}

const CATEGORIES: Category[] = [
  {
    id: "social",
    name: "Social",
    icon: LayoutTemplate,
    sizes: [
      { id: "square", name: "Instagram Square (1080\u00d71080)", ratio: 1 },
      { id: "portrait", name: "Instagram Portrait (1080\u00d71350)", ratio: 1080/1350 },
      { id: "story", name: "Story / Reel (1080\u00d71920)", ratio: 1080/1920 },
      { id: "landscape", name: "Twitter / FB Landscape (1200\u00d7628)", ratio: 1200/628 }
    ]
  },
  {
    id: "ads",
    name: "Ads",
    icon: MonitorPlay,
    sizes: [
      { id: "leaderboard", name: "Leaderboard (728\u00d790)", ratio: 728/90 },
      { id: "med-rect", name: "Medium Rectangle (300\u00d7250)", ratio: 300/250 },
      { id: "wide-banner", name: "Wide Banner (1200\u00d7628)", ratio: 1200/628 },
      { id: "yt-thumb", name: "YouTube Thumbnail (1280\u00d7720)", ratio: 1280/720 }
    ]
  },
  {
    id: "presentation",
    name: "Presentation",
    icon: Presentation,
    sizes: [
      { id: "widescreen", name: "Widescreen (16:9)", ratio: 16/9 },
      { id: "standard", name: "Standard (4:3)", ratio: 4/3 },
      { id: "ultra", name: "Ultra Wide (21:9)", ratio: 21/9 },
      { id: "square", name: "Square (1:1)", ratio: 1 }
    ]
  },
  {
    id: "email",
    name: "Email",
    icon: Mail,
    sizes: [
      { id: "email-header", name: "Email Header (600×200)", ratio: 600/200 },
      { id: "email-banner", name: "Email Banner (600×300)", ratio: 600/300 },
      { id: "email-hero", name: "Email Hero (600×400)", ratio: 600/400 },
      { id: "email-square", name: "Email Square (600×600)", ratio: 1 }
    ]
  }
];

const TEMPLATES: Template[] = [
  {
    id: "core-gradient",
    name: "Core Gradient",
    tag: "Brand Core",
    categories: ["social", "ads", "presentation", "email"],
    bgType: "image",
    bgValue: bg("Type=Core Gradient.png"),
    textLayout: "center",
    textStyle: "bold",
    headline: "LAUNCH YOUR BRAND",
    subtext: "HighLevel",
    bgHasLogo: true,
  },
  {
    id: "planet-hero",
    name: "Planet Hero",
    tag: "Cinematic",
    categories: ["social", "ads", "presentation", "email"],
    bgType: "image",
    bgValue: bg("Type=Centered Planet.png"),
    textLayout: "center",
    textStyle: "futuristic",
    headline: "BEYOND LIMITS",
    subtext: "Powered by HighLevel",
    bgHasLogo: true,
  },
];

const ALIGN_MAP: Record<string, string> = {
  left: "items-start text-left",
  center: "items-center text-center",
  right: "items-end text-right",
};

const VPOS_MAP: Record<string, string> = {
  top: "justify-start",
  middle: "justify-center",
  bottom: "justify-end",
};

function buildLayout(align: string, vpos: string) {
  return {
    container: `absolute inset-0 flex flex-col ${ALIGN_MAP[align] || ALIGN_MAP.center} ${VPOS_MAP[vpos] || VPOS_MAP.middle} p-[8%] z-[3]`,
    headlineClass: "font-['Poppins'] font-black uppercase leading-[0.95] drop-shadow-[0_2px_16px_rgba(0,0,0,0.6)]",
    subtextClass: "font-['Poppins'] font-semibold uppercase tracking-[2.5px] mt-[6px] drop-shadow-[0_1px_4px_rgba(0,0,0,0.4)]",
  };
}

const TEXT_LAYOUTS: Record<string, { container: string; headlineClass: string; subtextClass: string }> = {
  "top-left": buildLayout("left", "top"),
  "top-center": buildLayout("center", "top"),
  "top-right": buildLayout("right", "top"),
  "middle-left": buildLayout("left", "middle"),
  "center": buildLayout("center", "middle"),
  "middle-right": buildLayout("right", "middle"),
  "bottom-left": buildLayout("left", "bottom"),
  "bottom-center": buildLayout("center", "bottom"),
  "bottom-right": buildLayout("right", "bottom"),
};

const TEXT_STYLES: Record<string, { headlineSize: string; subtextSize: string; headlineColor: string; subtextColor: string }> = {
  "bold": {
    headlineSize: "text-[clamp(14px,3vw,36px)]",
    subtextSize: "text-[clamp(7px,1.2vw,13px)]",
    headlineColor: "text-white",
    subtextColor: "text-[rgba(255,255,255,0.5)]",
  },
  "clean": {
    headlineSize: "text-[clamp(13px,2.5vw,30px)]",
    subtextSize: "text-[clamp(7px,1vw,12px)]",
    headlineColor: "text-white",
    subtextColor: "text-[rgba(255,255,255,0.45)]",
  },
  "futuristic": {
    headlineSize: "text-[clamp(16px,3.5vw,40px)]",
    subtextSize: "text-[clamp(7px,1vw,11px)]",
    headlineColor: "text-[#20EDF1]",
    subtextColor: "text-[rgba(255,255,255,0.4)]",
  },
  "minimal": {
    headlineSize: "text-[clamp(12px,2vw,24px)]",
    subtextSize: "text-[clamp(7px,1vw,12px)]",
    headlineColor: "text-[#1A1A2E]",
    subtextColor: "text-[rgba(0,0,0,0.4)]",
  },
};

const ALIGN_OPTIONS = [
  { id: "left", label: "Left", Icon: AlignLeft },
  { id: "center", label: "Center", Icon: AlignCenter },
  { id: "right", label: "Right", Icon: AlignRight },
] as const;

const VPOS_OPTIONS = [
  { id: "top", label: "Top", Icon: ArrowUp },
  { id: "middle", label: "Middle", Icon: Minus },
  { id: "bottom", label: "Bottom", Icon: ArrowDown },
] as const;

const STYLE_OPTIONS = [
  { id: "bold", label: "Bold" },
  { id: "clean", label: "Clean" },
  { id: "futuristic", label: "Neon" },
  { id: "minimal", label: "Minimal" },
] as const;

const COLOR_OPTIONS = [
  { id: null, label: "Default", color: "bg-gradient-to-r from-white to-[#20EDF1]" },
  { id: "text-white", label: "White", color: "bg-white" },
  { id: "text-[#20EDF1]", label: "Teal", color: "bg-[#20EDF1]" },
  { id: "text-[#2896FB]", label: "Blue", color: "bg-[#2896FB]" },
  { id: "text-[#00B2A9]", label: "Brand", color: "bg-[#00B2A9]" },
  { id: "text-[#FFD700]", label: "Gold", color: "bg-[#FFD700]" },
] as const;

const STARTER_PROMPTS: { label: string; hint: string; prompt: string }[] = [
  {
    label: "Promo / Sale",
    hint: "Discount or limited-time offer",
    prompt: `Square 1080x1080 promo. No human.

Big yellow "50% OFF" badge tilted -8° in the top-right corner, with a thin white outline and soft drop shadow. The badge is the loudest thing on the slide.

Center: bold white headline 2 lines, left-aligned, "The agency stack, half off."
Underneath the headline: subtext one line in slate grey: "Annual plans only. 14 days left."

Bottom row:
- Yellow CTA pill on the left: "CLAIM 50% OFF →"
- Small slate-grey microcopy on the right: "Use code: AGENCY50"

HighLevel wordmark top-left. Deep navy gradient background with one soft green glow orb behind the headline.`,
  },
  {
    label: "Big Stat",
    hint: "Hero number flex",
    prompt: `Square 1080x1080. No human.

Center the slide with a single massive number "1.4M" in HighLevel green #17D94B, ~520px tall, bold, with a subtle outer glow. Below it, a thin yellow underline 60% the width of the number.

Above the number: small green eyebrow caps centered: "AGENCIES ON HIGHLEVEL"
Below the number: bold white subhead 2 lines centered: "Businesses run on one platform. Theirs."

Bottom: yellow CTA pill: "JOIN THEM →"

HighLevel wordmark top-left. Deep navy gradient background. Soft green glow behind the number. Lots of whitespace.`,
  },
  {
    label: "Customer Quote",
    hint: "Testimonial pull-quote",
    prompt: `Square 1080x1080. No human.

Top-left: HighLevel wordmark. Top-right: small green eyebrow chip "CUSTOMER STORY".

Center: a giant yellow opening quote glyph " ~180px tall sitting just left of a 4-line editorial headline:
"We replaced
six tools with
HighLevel and
doubled our team."

Below the quote, a small attribution row left-aligned:
- A 56x56 rounded-square brand badge with green initials "BD" on navy
- Stacked text: "Briana Diaz" (white, semibold) / "Founder, Beacon Digital" (slate grey, smaller)

Bottom-right: small yellow CTA pill: "READ THE STORY →".

Deep navy gradient background with one soft green glow orb behind the giant quote glyph.`,
  },
  {
    label: "Webinar Invite",
    hint: "Live event / workshop promo",
    prompt: `Square 1080x1080 webinar invite. No human.

Top-left: HighLevel wordmark.
Top-right: small green pulsing dot + "LIVE WEBINAR · FREE" chip.

Center, large and bold:
- Bold white headline 2 lines: "How agencies hit $50K MRR with HighLevel."
- Subtext one line in slate grey: "60-minute workshop with the GHL growth team."

Below the subtext, a row of 3 frosted info pills evenly spaced, each with a tiny green dot:
- "● THU · APR 25"
- "● 11AM PT"
- "● LIVE Q&A"

Bottom: yellow CTA pill: "SAVE MY SEAT →".

Deep navy gradient background with two soft glow orbs (green left, blue right) behind the headline.`,
  },
  {
    label: "Product Launch",
    hint: "New feature announcement",
    prompt: `Square 1080x1080 launch announcement. No human.

Top-left: HighLevel wordmark.
Top-right: yellow "NEW" badge tilted +6°.

Center: a small green eyebrow caps row "JUST SHIPPED · AI VOICE AGENT"
Below it, bold white headline 3 lines, centered: "Your phone lines just got a brain."
Subtext one line: "AI Voice Agent answers, qualifies, and books — 24/7."

Below the text, 3 frosted feature pills in a row with tiny green checkmarks:
- "✓ Answers in 0.4s"
- "✓ Books on calendar"
- "✓ Speaks 12 languages"

Bottom: yellow CTA pill: "TURN IT ON →".

Deep navy gradient with a soft blue glow orb behind the headline. Whitespace.`,
  },
  {
    label: "Milestone",
    hint: "Celebrate a number / win",
    prompt: `Square 1080x1080 milestone celebration. No human.

Confetti background: small yellow and green rounded squares, circles, and plus shapes scattered at 15-30° rotations around the edges of the slide, never over the center text.

Center: small green eyebrow "WE DID A THING"
Bold white headline 2 lines centered: "1,000,000 businesses. One platform."
Subtext one line in slate grey: "Thanks to every agency, founder, and operator who made it happen."

Bottom: yellow CTA pill: "JOIN THE MILLION →".

HighLevel wordmark top-left. Deep navy gradient background with a soft green glow orb behind the headline.`,
  },
  {
    label: "Quick Tip",
    hint: "Educational / value post",
    prompt: `Square 1080x1080 educational tip. No human.

Top-left: HighLevel wordmark.
Top-right: small green chip "DAILY TIP · #047".

Center: large bold white headline 3 lines, left-aligned in a 75% width column: "Reply in 5 minutes. Close 9× more deals."

Below the headline, a 4-row mini list, each row left-aligned with a small green numeric badge (01, 02, 03, 04) and a single short instruction:
01 · Turn on lead-routing
02 · Set the AI auto-reply
03 · Auto-book on the calendar
04 · Send the recap text

Bottom: yellow CTA pill: "SET IT UP →".

Deep navy gradient with one subtle dotted grid pattern at 4% opacity in the background.`,
  },
  {
    label: "Case Study",
    hint: "Result-driven proof point",
    prompt: `Square 1080x1080 case study. No human.

Top-left: HighLevel wordmark. Top-right: small green chip "CASE STUDY".

Center: a 3-column row of big stats, each in its own frosted card with thin green hairline border:
- Card 1: "+312%" in green, label below "PIPELINE GROWTH"
- Card 2: "-$8.4K" in yellow, label below "MONTHLY TOOL SPEND"
- Card 3: "47s" in blue, label below "AVG LEAD RESPONSE"

Above the cards: small eyebrow caps "BEACON DIGITAL · 90 DAYS ON HIGHLEVEL"
Below the cards: bold white headline 2 lines centered: "Six tools out. One platform in. Numbers up."

Bottom: yellow CTA pill: "READ THE FULL STORY →".

Deep navy gradient background with a soft green glow orb behind the center card.`,
  },
];

export function TemplatesWorkspace({ seedPrompt, seedImage, onConsumeSeed, autoRun }: { seedPrompt?: string | null; seedImage?: string | null; onConsumeSeed?: () => void; autoRun?: boolean } = {}) {
  const { isExporting, handleExport } = useExport();
  const [activeCategory, setActiveCategory] = useState(CATEGORIES[0]);
  const [activeSize, setActiveSize] = useState(CATEGORIES[0].sizes[0]);
  const [activeTemplate, setActiveTemplate] = useState<Template | null>(null);
  const [headline, setHeadline] = useState("");
  const [subtext, setSubtext] = useState("");
  const [selectedHighly, setSelectedHighly] = useState<string | null>(null);
  const [textAlign, setTextAlign] = useState<string | null>(null);
  const [textVpos, setTextVpos] = useState<string | null>(null);
  const [textStyle, setTextStyle] = useState<string | null>(null);
  const [headlineColor, setHeadlineColor] = useState<string | null>(null);
  const [mascotPos, setMascotPos] = useState({ x: 65, y: 30 });
  const [mascotScale, setMascotScale] = useState(60);
  const [uploadedPhoto, setUploadedPhoto] = useState<string | null>(null);
  const [photoPos, setPhotoPos] = useState({ x: 50, y: 50 });
  const [photoScale, setPhotoScale] = useState(40);
  const previewRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState<"mascot" | "photo" | "text" | null>(null);
  const cleanupRef = useRef<(() => void) | null>(null);
  const [activeToolbar, setActiveToolbar] = useState<"text" | "position" | "style" | "color" | null>(null);
  const [textPos, setTextPos] = useState({ x: 50, y: 50 });
  const [textFreeMode, setTextFreeMode] = useState(false);
  const [snapGuides, setSnapGuides] = useState<{ h: number[]; v: number[] }>({ h: [], v: [] });
  const [isRemovingBg, setIsRemovingBg] = useState(false);
  const [bgRemoved, setBgRemoved] = useState(false);
  const [showLogoOverlay, setShowLogoOverlay] = useState(false);
  const [logoPlacement, setLogoPlacement] = useState<"top-left" | "bottom-left">("top-left");

  const AI_FORMATS = [
    {
      id: "social", name: "Social", icon: LayoutTemplate,
      sizes: [
        { value: "1080x1080", label: "Instagram Square (1080×1080)" },
        { value: "1080x1350", label: "Instagram Portrait (1080×1350)" },
        { value: "1080x1920", label: "Story / Reel (1080×1920)" },
        { value: "1200x628", label: "Twitter / FB Landscape (1200×628)" },
      ],
    },
    {
      id: "ads", name: "Ads", icon: MonitorPlay,
      sizes: [
        { value: "728x90", label: "Leaderboard (728×90)" },
        { value: "300x250", label: "Medium Rectangle (300×250)" },
        { value: "1200x628", label: "Wide Banner (1200×628)" },
        { value: "1280x720", label: "YouTube Thumbnail (1280×720)" },
      ],
    },
    {
      id: "presentation", name: "Presentation", icon: Presentation,
      sizes: [
        { value: "1920x1080", label: "Widescreen 16:9 (1920×1080)" },
        { value: "1024x768", label: "Standard 4:3 (1024×768)" },
        { value: "2520x1080", label: "Ultra Wide 21:9 (2520×1080)" },
        { value: "1080x1080", label: "Square 1:1 (1080×1080)" },
      ],
    },
    {
      id: "email", name: "Email", icon: Mail,
      sizes: [
        { value: "600x200", label: "Email Header (600×200)" },
        { value: "600x300", label: "Email Banner (600×300)" },
        { value: "600x400", label: "Email Hero (600×400)" },
        { value: "600x600", label: "Email Square (600×600)" },
      ],
    },
  ] as const;

  const [aiMode, setAiMode] = useState(true);
  const [aiPrompt, setAiPrompt] = useState("");
  const pendingRun = useRef(false);
  // Receive a prompt handed off from Brand Brain (or anywhere upstream).
  useEffect(() => {
    if (seedPrompt && seedPrompt.trim()) {
      setAiPrompt(seedPrompt);
      // An image attached on the Craft start screen becomes the featured item (cut out, then composited).
      if (seedImage) {
        void fetch(seedImage).then(r => r.blob()).then(b => handleCustomItemUpload(new File([b], "craft-item.png", { type: b.type || "image/png" })));
      }
      pendingRun.current = !!autoRun;
      onConsumeSeed?.();
      // Scroll the prompt textarea into view so the user sees the handoff.
      requestAnimationFrame(() => {
        const ta = document.querySelector<HTMLTextAreaElement>('textarea[data-craft-prompt]');
        ta?.focus();
        ta?.scrollIntoView({ behavior: "smooth", block: "center" });
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seedPrompt]);
  // Auto-enable HL brand-asset toggles when the prompt mentions them, so the user
  // sees visual confirmation that the real asset will be used (not a Claude approximation).
  useEffect(() => {
    const text = aiPrompt;
    if (!text) return;
    const LOGO_RE = /\blogo[s]?\b|\bwordmark\b|\bbrand\s*mark\b|\blockup\b/i;
    const HIGHLY_RE = /\bhighly\b|\bmascot[s]?\b/i;
    if (LOGO_RE.test(text)) setAiIncludeLogo(true);
    if (HIGHLY_RE.test(text)) setAiIncludeHighly(true);
  }, [aiPrompt]);
  const [aiSuggestType, setAiSuggestType] = useState("promo");
  const [aiSuggestRough, setAiSuggestRough] = useState("");
  const [aiSuggesting, setAiSuggesting] = useState(false);
  const [aiSuggestError, setAiSuggestError] = useState<string | null>(null);
  const [aiCategoryId, setAiCategoryId] = useState<typeof AI_FORMATS[number]["id"]>("social");
  const [aiAspect, setAiAspect] = useState("1080x1080");
  const [aiModel, setAiModel] = useState<"claude-sonnet-4-6" | "claude-opus-4-6" | "claude-opus-4-7">("claude-opus-4-7");
  const [aiCreativeMode, setAiCreativeMode] = useState<"safe" | "bold" | "wild">("bold");
  const [aiSlides, setAiSlides] = useState<string[]>([]);
  const [aiGeneratedAspect, setAiGeneratedAspect] = useState<string>("");
  const [aiReflowing, setAiReflowing] = useState(false);
  // "Size Pack" — opt-in: when on, server fans the same template-routed slots
  // out to square / portrait / story / landscape and returns all four. Each
  // variant uses a deterministic CSS Grid template so nothing overlaps in
  // any size, and the user can switch between them in the preview without
  // re-prompting.
  const [aiSizePack, setAiSizePack] = useState(false);
  type SizePackVariant = { aspect: string; label: string; html: string; W: number; H: number; templateUsed: string };
  const [aiSizePackResults, setAiSizePackResults] = useState<SizePackVariant[]>([]);
  const [aiSizePackIndex, setAiSizePackIndex] = useState(0);
  const [aiSizePackDownloading, setAiSizePackDownloading] = useState(false);
  const [aiSlideIndex, setAiSlideIndex] = useState(0);
  const [aiSlideCount, setAiSlideCount] = useState(1);
  const [aiSlidePrompts, setAiSlidePrompts] = useState<string[]>([]);
  const [aiEditMode, setAiEditMode] = useState(false);
  const [aiGridView, setAiGridView] = useState(false);
  const [aiSavingEdits, setAiSavingEdits] = useState(false);
  const [aiRefineInstruction, setAiRefineInstruction] = useState("");
  const [aiRefining, setAiRefining] = useState(false);
  const [aiRefineError, setAiRefineError] = useState<string | null>(null);
  const [aiRefineHistory, setAiRefineHistory] = useState<string[]>([]);
  const [aiLoadingPhrase, setAiLoadingPhrase] = useState(0);
  const [aiLoadingProgress, setAiLoadingProgress] = useState(0);
  const [aiLoadingFact, setAiLoadingFact] = useState(0);
  const [aiLoadingElapsed, setAiLoadingElapsed] = useState(0);
  const aiPreviewIframeRef = useRef<HTMLIFrameElement | null>(null);
  // Monotonic version token for size-pack variant switches. Each call to
  // handlePickSizePackVariant captures the current version; if the version
  // changes mid-flight (because a newer click started), the older invocation
  // bails out before mutating state. This prevents stale-priorIdx commits
  // that can desync aiSizePackIndex / aiSlides / persisted-html.
  const sizePackSwitchVersionRef = useRef(0);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiIncludeLogo, setAiIncludeLogo] = useState(true);
  const [aiLogoId, setAiLogoId] = useState<string>(LOGO_VARIANTS[0]?.id ?? "");
  const [aiIncludeHighly, setAiIncludeHighly] = useState(false);
  const [aiHighlyPoseId, setAiHighlyPoseId] = useState<string>(HIGHLY_POSES[0]?.id ?? "");
  const [aiSceneId, setAiSceneId] = useState<string>(DESIGN_SCENES[0]?.id ?? "auto");
  const [aiCustomItemImage, setAiCustomItemImage] = useState<string>("");
  const [aiCustomItemDescription, setAiCustomItemDescription] = useState<string>("");
  const [aiCustomItemInclude, setAiCustomItemInclude] = useState(false);
  const [aiCustomItemError, setAiCustomItemError] = useState<string | null>(null);
  const [aiRemovingBg, setAiRemovingBg] = useState(false);
  const [aiRemoveBgError, setAiRemoveBgError] = useState<string | null>(null);

  const aiAspectRatio = (() => {
    const m = aiAspect.match(/^(\d+)\s*x\s*(\d+)$/i);
    if (!m) return 1200 / 630;
    return parseInt(m[1]!, 10) / parseInt(m[2]!, 10);
  })();

  const aiCanvasDims = (() => {
    const m = aiAspect.match(/^(\d+)\s*x\s*(\d+)$/i);
    return m ? { w: parseInt(m[1]!, 10), h: parseInt(m[2]!, 10) } : { w: 1200, h: 630 };
  })();

  const wrapWithFit = (html: string, w: number, h: number) => {
    const inject = `<style>
      html, body { width: 100% !important; height: 100% !important; margin: 0 !important; padding: 0 !important; overflow: hidden !important; background: #0B1426 !important; }
      body { display: flex !important; align-items: center !important; justify-content: center !important; min-height: 100% !important; }
      body > * { flex-shrink: 0 !important; transform-origin: center center !important; }
    </style>
    <script>
      (function(){
        var W = ${w}, H = ${h};
        function fit() {
          var root = document.body && document.body.firstElementChild;
          if (!root) return;
          root.style.width = W + 'px';
          root.style.height = H + 'px';
          var s = Math.min(window.innerWidth / W, window.innerHeight / H);
          root.style.transform = 'scale(' + s + ')';
        }
        window.addEventListener('resize', fit);
        if (document.readyState === 'loading') {
          document.addEventListener('DOMContentLoaded', fit);
        } else { fit(); }
        setTimeout(fit, 60);
      })();
    </script>`;
    if (/<\/head>/i.test(html)) return html.replace(/<\/head>/i, `${inject}</head>`);
    if (/<body[^>]*>/i.test(html)) return html.replace(/<body([^>]*)>/i, `<head>${inject}</head><body$1>`);
    return `${inject}${html}`;
  };

  const aiHtml = aiSlides[aiSlideIndex] ?? null;
  const aiHtmlScaled = aiHtml ? wrapWithFit(aiHtml, aiCanvasDims.w, aiCanvasDims.h) : null;

  const wrapWithEditor = (html: string, w: number, h: number) => {
    const inject = `<style data-editor-injected>
      html, body { width: 100% !important; height: 100% !important; margin: 0 !important; padding: 0 !important; overflow: hidden !important; background: #0B1426 !important; }
      body { display: flex !important; align-items: center !important; justify-content: center !important; min-height: 100% !important; }
      body > * { flex-shrink: 0 !important; transform-origin: center center !important; }
      [data-edit-hover]:not([data-edit-active]):not([data-edit-dragging]):not([data-edit-selected]) { outline: 2px dashed #17D94B !important; outline-offset: 2px !important; cursor: grab !important; }
      [data-edit-active] { outline: 2px solid #FFC328 !important; outline-offset: 2px !important; box-shadow: 0 0 0 4px rgba(255,195,40,0.18) !important; cursor: text !important; }
      [data-edit-selected]:not([data-edit-active]) { outline: 2px solid #2896FB !important; outline-offset: 2px !important; box-shadow: 0 0 0 4px rgba(40,150,251,0.18) !important; }
      [data-edit-dragging] { outline: 2px solid #2896FB !important; outline-offset: 2px !important; box-shadow: 0 0 0 4px rgba(40,150,251,0.22) !important; cursor: grabbing !important; opacity: 0.95 !important; }
      [data-editor-handles] { position: fixed !important; top: 0 !important; left: 0 !important; pointer-events: none !important; z-index: 99999 !important; }
      [data-editor-handle] { position: fixed !important; width: 14px !important; height: 14px !important; background: #FFC328 !important; border: 2px solid #0B1426 !important; border-radius: 3px !important; pointer-events: auto !important; box-shadow: 0 0 0 1px rgba(255,195,40,0.5), 0 2px 6px rgba(0,0,0,0.45) !important; }
    </style>
    <script data-editor-injected>
      (function(){
        var W = ${w}, H = ${h};
        function fit() {
          var root = document.body && document.body.firstElementChild;
          if (!root) return;
          root.style.width = W + 'px';
          root.style.height = H + 'px';
          var s = Math.min(window.innerWidth / W, window.innerHeight / H);
          root.style.transform = 'scale(' + s + ')';
        }
        window.addEventListener('resize', fit);
        function isLeafText(el){
          if (!el || el === document.body || el === document.documentElement) return false;
          if (el.children && el.children.length > 0) return false;
          var t = (el.textContent || '').trim();
          return t.length > 0;
        }
        function isMovable(el){
          if (!el || el === document.body || el === document.documentElement) return false;
          var root = document.body && document.body.firstElementChild;
          if (!el || el === root) return false;
          if (el.closest && el.closest('[data-editor-injected]')) return false;
          if (el.closest('[data-edit-active]')) return false;
          return true;
        }
        function getScale(){
          var root = document.body && document.body.firstElementChild;
          if (!root) return 1;
          var m = (root.style.transform || '').match(/scale\\(([\\d.]+)\\)/);
          return m ? parseFloat(m[1]) : 1;
        }
        // Track the currently-editing element + its blur handler so we can deterministically
        // remove the listener (avoiding leaks if the element is detached/deleted before blur).
        var activeEditEl = null;
        var activeEditBlur = null;
        function teardownActiveEdit(){
          if (activeEditEl && activeEditBlur) {
            try { activeEditEl.removeEventListener('blur', activeEditBlur, true); } catch (_) {}
          }
          activeEditEl = null;
          activeEditBlur = null;
        }
        function clearActive(){
          // Run any pending blur-commit before tearing down the listener, so a
          // pre-blur edit still produces an undo entry.
          if (activeEditEl) {
            try { activeEditEl.blur && activeEditEl.blur(); } catch (_) {}
          }
          teardownActiveEdit();
          document.querySelectorAll('[data-edit-active]').forEach(function(n){
            n.removeAttribute('data-edit-active');
            n.removeAttribute('contenteditable');
            n.blur && n.blur();
          });
        }
        function ensureBase(el){
          if (!el.hasAttribute('data-edit-base-transform')) {
            el.setAttribute('data-edit-base-transform', el.style.transform || '');
          }
          if (!el.hasAttribute('data-edit-base-origin')) {
            var co = window.getComputedStyle(el).transformOrigin || '';
            el.setAttribute('data-edit-base-origin', el.style.transformOrigin || co);
          }
        }
        function applyTransform(el){
          var base = el.getAttribute('data-edit-base-transform') || '';
          var tx = parseFloat(el.getAttribute('data-edit-tx') || '0');
          var ty = parseFloat(el.getAttribute('data-edit-ty') || '0');
          var s = parseFloat(el.getAttribute('data-edit-scale') || '1');
          var origin = el.getAttribute('data-edit-origin') || '';
          var parts = [];
          if (tx || ty) parts.push('translate(' + tx + 'px,' + ty + 'px)');
          if (s && s !== 1) parts.push('scale(' + s + ')');
          if (base) parts.push(base);
          el.style.transform = parts.join(' ').trim();
          if (origin) el.style.transformOrigin = origin;
        }

        var selection = [];
        var selectedEl = null; // primary (last clicked) — handles attach here
        var handlesRoot = null;
        var rafId = 0;
        function buildHandles(){
          if (handlesRoot) return;
          handlesRoot = document.createElement('div');
          handlesRoot.setAttribute('data-editor-handles', '1');
          handlesRoot.setAttribute('data-editor-injected', '1');
          ['nw','ne','sw','se'].forEach(function(c){
            var h = document.createElement('div');
            h.setAttribute('data-editor-handle', c);
            h.setAttribute('data-editor-injected', '1');
            h.style.cursor = (c === 'nw' || c === 'se' ? 'nwse-resize' : 'nesw-resize');
            h.addEventListener('mousedown', function(ev){ startResize(ev, c); }, true);
            handlesRoot.appendChild(h);
          });
          // Floating toolbar (top-right, above the selection): Undo / Align / Color / Delete
          var bar = document.createElement('div');
          bar.setAttribute('data-editor-toolbar', '1');
          bar.setAttribute('data-editor-injected', '1');
          bar.style.cssText = 'position:fixed;z-index:2147483647;display:flex;align-items:center;gap:2px;padding:4px;border-radius:10px;background:#0B1426;border:1px solid rgba(255,255,255,0.14);box-shadow:0 8px 24px rgba(0,0,0,0.5);font-family:Inter,system-ui,sans-serif;pointer-events:auto;';
          function mkBtn(opts){
            var b = document.createElement('button');
            b.setAttribute('type', 'button');
            b.setAttribute('data-editor-injected', '1');
            if (opts.role) b.setAttribute('data-editor-' + opts.role, '1');
            b.setAttribute('title', opts.title || '');
            b.innerHTML = opts.svg;
            var bg = opts.bg || 'transparent';
            var bgHover = opts.bgHover || 'rgba(255,255,255,0.08)';
            var color = opts.color || '#fff';
            b.style.cssText = 'width:28px;height:28px;display:flex;align-items:center;justify-content:center;border-radius:6px;background:' + bg + ';color:' + color + ';border:0;cursor:pointer;padding:0;';
            b.addEventListener('mousedown', function(ev){ ev.preventDefault(); ev.stopPropagation(); }, true);
            b.addEventListener('mouseenter', function(){ b.style.background = opts.bgHover || bgHover; });
            b.addEventListener('mouseleave', function(){ b.style.background = bg; });
            if (opts.onClick) b.addEventListener('click', function(ev){ ev.preventDefault(); ev.stopPropagation(); opts.onClick(ev); }, true);
            return b;
          }
          function mkSep(){
            var s = document.createElement('div');
            s.setAttribute('data-editor-injected', '1');
            s.style.cssText = 'width:1px;height:18px;background:rgba(255,255,255,0.16);margin:0 2px;';
            return s;
          }
          // Undo
          bar.appendChild(mkBtn({
            role: 'undo',
            title: 'Undo (\u2318Z)',
            svg: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7v6h6"></path><path d="M3 13a9 9 0 1 0 3-7.7L3 8"></path></svg>',
            onClick: function(){ undo(); },
          }));
          bar.appendChild(mkSep());
          // Align Left
          bar.appendChild(mkBtn({
            role: 'align-left',
            title: 'Align left',
            svg: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="12" x2="14" y2="12"/><line x1="3" y1="18" x2="18" y2="18"/></svg>',
            onClick: function(){ applyAlign('left'); },
          }));
          bar.appendChild(mkBtn({
            role: 'align-center',
            title: 'Align center',
            svg: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="6" y1="12" x2="18" y2="12"/><line x1="4" y1="18" x2="20" y2="18"/></svg>',
            onClick: function(){ applyAlign('center'); },
          }));
          bar.appendChild(mkBtn({
            role: 'align-right',
            title: 'Align right',
            svg: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><line x1="3" y1="6" x2="21" y2="6"/><line x1="10" y1="12" x2="21" y2="12"/><line x1="6" y1="18" x2="21" y2="18"/></svg>',
            onClick: function(){ applyAlign('right'); },
          }));
          bar.appendChild(mkSep());
          // Color picker (hidden native input triggered by swatch button)
          var colorInput = document.createElement('input');
          colorInput.type = 'color';
          colorInput.setAttribute('data-editor-injected', '1');
          colorInput.style.cssText = 'position:absolute;width:0;height:0;opacity:0;pointer-events:none;';
          colorInput.addEventListener('input', function(ev){
            applyColor(ev.target.value);
            colorSwatch.style.background = ev.target.value;
          });
          colorInput.addEventListener('change', function(ev){
            applyColor(ev.target.value, true /* commit */);
            colorSwatch.style.background = ev.target.value;
          });
          var colorSwatch = mkBtn({
            role: 'color',
            title: 'Text color',
            svg: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 8-9 9H3v-8z"/><path d="M14 5l5 5"/></svg>',
            onClick: function(){
              // Pre-fill picker with current selection's color
              try {
                if (selectedEl) {
                  var c = window.getComputedStyle(selectedEl).color || '#FFFFFF';
                  colorInput.value = rgbToHex(c);
                }
              } catch (_) {}
              colorPickInProgress = false;
              colorSnapshot = null;
              colorInput.click();
            },
          });
          bar.appendChild(colorSwatch);
          bar.appendChild(colorInput);
          bar.appendChild(mkSep());
          // Delete
          bar.appendChild(mkBtn({
            role: 'delete',
            title: 'Delete (Del / Backspace)',
            svg: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"></path><path d="M10 11v6"></path><path d="M14 11v6"></path><path d="M9 6V4a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2"></path></svg>',
            bg: '#EF4444',
            bgHover: '#DC2626',
            onClick: function(){ deleteSelection(); },
          }));
          handlesRoot.appendChild(bar);
          document.body.appendChild(handlesRoot);
        }
        function destroyHandles(){
          if (handlesRoot && handlesRoot.parentNode) handlesRoot.parentNode.removeChild(handlesRoot);
          handlesRoot = null;
        }
        function positionHandles(){
          if (!selectedEl || !handlesRoot) return;
          // Compute combined bounding box of all selected elements so the delete
          // button + handles wrap the whole multi-selection
          var minL = Infinity, minT = Infinity, maxR = -Infinity, maxB = -Infinity;
          (selection.length ? selection : [selectedEl]).forEach(function(el){
            var rr = el.getBoundingClientRect();
            if (rr.left < minL) minL = rr.left;
            if (rr.top < minT) minT = rr.top;
            if (rr.right > maxR) maxR = rr.right;
            if (rr.bottom > maxB) maxB = rr.bottom;
          });
          var r = { left: minL, top: minT, right: maxR, bottom: maxB };
          var pts = { nw:[r.left,r.top], ne:[r.right,r.top], sw:[r.left,r.bottom], se:[r.right,r.bottom] };
          Array.prototype.forEach.call(handlesRoot.children, function(h){
            if (h.hasAttribute('data-editor-toolbar')) {
              // Measure to clamp horizontally
              var bw = h.offsetWidth || 220;
              var bh = h.offsetHeight || 36;
              var dx = Math.max(8, Math.min(window.innerWidth - bw - 8, r.right - bw));
              var dy = r.top - bh - 8;
              if (dy < 8) dy = Math.min(window.innerHeight - bh - 8, r.bottom + 8); // flip below if no room above
              h.style.left = dx + 'px';
              h.style.top = dy + 'px';
              return;
            }
            var p = pts[h.getAttribute('data-editor-handle')];
            if (!p) return;
            h.style.left = (p[0] - 7) + 'px';
            h.style.top = (p[1] - 7) + 'px';
          });
        }
        function selectElement(el){
          if (selection.length === 1 && selection[0] === el) { positionHandles(); return; }
          clearSelection();
          selection = [el];
          selectedEl = el;
          el.setAttribute('data-edit-selected', '1');
          ensureBase(el);
          buildHandles();
          positionHandles();
        }
        function toggleSelectElement(el){
          var idx = selection.indexOf(el);
          if (idx >= 0) {
            // Deselect this one
            el.removeAttribute('data-edit-selected');
            selection.splice(idx, 1);
            if (selectedEl === el) {
              selectedEl = selection.length ? selection[selection.length - 1] : null;
            }
            if (!selectedEl) destroyHandles();
            else { buildHandles(); positionHandles(); }
          } else {
            // Add to selection
            selection.push(el);
            selectedEl = el;
            el.setAttribute('data-edit-selected', '1');
            ensureBase(el);
            buildHandles();
            positionHandles();
          }
        }
        function clearSelection(){
          selection.forEach(function(s){ s.removeAttribute('data-edit-selected'); });
          selection = [];
          selectedEl = null;
          destroyHandles();
        }

        var dragState = null;
        var resizeState = null;
        var suppressClick = false;
        document.addEventListener('mouseover', function(e){
          var el = e.target;
          if (!el || !(el instanceof Element)) return;
          if (el.hasAttribute('data-editor-handle')) return;
          if (!isMovable(el)) return;
          el.setAttribute('data-edit-hover', '1');
        }, true);
        document.addEventListener('mouseout', function(e){
          var el = e.target;
          if (!el || !(el instanceof Element)) return;
          el.removeAttribute('data-edit-hover');
        }, true);
        document.addEventListener('mousedown', function(e){
          if (e.button !== 0) return;
          var el = e.target;
          if (!el || !(el instanceof Element)) return;
          if (el.hasAttribute('data-editor-handle')) return;
          // Ignore mousedowns inside any injected editor UI (toolbar, handles, color input)
          if (el.closest && el.closest('[data-editor-injected]')) return;
          if (!isMovable(el)) return;
          if (el.getAttribute('contenteditable') === 'true') return;
          ensureBase(el);
          // If the user mousedowns on an already-selected element (part of a multi-selection),
          // drag the whole group. Otherwise drag just this one (selection happens on click).
          var group = (selection.indexOf(el) >= 0 && selection.length > 1) ? selection.slice() : [el];
          group.forEach(ensureBase);
          dragState = {
            el: el,
            group: group,
            starts: group.map(function(g){
              return {
                el: g,
                tx: parseFloat(g.getAttribute('data-edit-tx') || '0'),
                ty: parseFloat(g.getAttribute('data-edit-ty') || '0'),
                scale: parseFloat(g.getAttribute('data-edit-scale') || '1'),
                origin: g.getAttribute('data-edit-origin') || '',
              };
            }),
            startX: e.clientX, startY: e.clientY,
            moved: false
          };
        }, true);
        document.addEventListener('mousemove', function(e){
          if (resizeState) {
            e.preventDefault();
            var d = Math.hypot(e.clientX - resizeState.anchor[0], e.clientY - resizeState.anchor[1]);
            var ratio = d / Math.max(resizeState.startDist, 1);
            var newScale = Math.max(0.2, Math.min(8, resizeState.startScale * ratio));
            resizeState.el.setAttribute('data-edit-scale', String(newScale));
            applyTransform(resizeState.el);
            if (!rafId) rafId = requestAnimationFrame(function(){ rafId = 0; positionHandles(); });
            return;
          }
          if (!dragState) return;
          var dx = e.clientX - dragState.startX;
          var dy = e.clientY - dragState.startY;
          if (!dragState.moved && (Math.abs(dx) + Math.abs(dy)) < 5) return;
          dragState.moved = true;
          e.preventDefault();
          var s = getScale() || 1;
          dragState.starts.forEach(function(st){
            st.el.setAttribute('data-edit-dragging', '1');
            st.el.setAttribute('data-edit-tx', String(st.tx + dx/s));
            st.el.setAttribute('data-edit-ty', String(st.ty + dy/s));
            applyTransform(st.el);
          });
          if (!rafId) rafId = requestAnimationFrame(function(){ rafId = 0; positionHandles(); });
        }, true);
        document.addEventListener('mouseup', function(e){
          if (resizeState) {
            // Commit a transform undo entry for the resize
            if (resizeState.el && resizeState.snapshot) {
              pushUndo({ type: 'transform', changes: [resizeState.snapshot] });
            }
            resizeState = null;
            suppressClick = true;
            setTimeout(function(){ suppressClick = false; }, 50);
            e.preventDefault();
            e.stopPropagation();
            return;
          }
          if (!dragState) return;
          var st = dragState; dragState = null;
          (st.group || [st.el]).forEach(function(g){ g.removeAttribute('data-edit-dragging'); });
          if (st.moved) {
            // Snapshot the pre-drag transform values for undo
            pushUndo({
              type: 'transform',
              changes: st.starts.map(function(s){
                return { el: s.el, tx: s.tx, ty: s.ty, scale: s.scale, origin: s.origin };
              }),
            });
            suppressClick = true;
            setTimeout(function(){ suppressClick = false; }, 50);
            e.preventDefault();
            e.stopPropagation();
          }
        }, true);
        function startResize(e, corner){
          if (!selectedEl) return;
          e.preventDefault();
          e.stopPropagation();
          var r = selectedEl.getBoundingClientRect();
          var anchor = ({ nw:[r.right,r.bottom], ne:[r.left,r.bottom], sw:[r.right,r.top], se:[r.left,r.top] })[corner];
          var origin = ({ nw:'bottom right', ne:'bottom left', sw:'top right', se:'top left' })[corner];
          ensureBase(selectedEl);
          var prevOrigin = selectedEl.getAttribute('data-edit-origin') || '';
          selectedEl.setAttribute('data-edit-origin', origin);
          var startScale = parseFloat(selectedEl.getAttribute('data-edit-scale') || '1');
          var startDist = Math.hypot(e.clientX - anchor[0], e.clientY - anchor[1]);
          resizeState = {
            el: selectedEl, anchor: anchor, startDist: startDist, startScale: startScale,
            snapshot: {
              el: selectedEl,
              tx: parseFloat(selectedEl.getAttribute('data-edit-tx') || '0'),
              ty: parseFloat(selectedEl.getAttribute('data-edit-ty') || '0'),
              scale: startScale,
              origin: prevOrigin,
            },
          };
        }
        window.addEventListener('scroll', positionHandles, true);
        window.addEventListener('resize', positionHandles);
        document.addEventListener('click', function(e){
          if (suppressClick) { e.preventDefault(); e.stopPropagation(); return; }
          var el = e.target;
          if (!el || !(el instanceof Element)) return;
          if (el.hasAttribute('data-editor-handle')) return;
          // Ignore clicks inside any injected editor UI (toolbar buttons, handles, color input)
          // Without this guard the document handler would fire BEFORE the toolbar button's own
          // click handler (both capture-phase) and clear the selection — destroying the toolbar
          // before the button could act.
          if (el.closest && el.closest('[data-editor-injected]')) return;
          if (!isMovable(el)) { clearActive(); clearSelection(); return; }
          e.preventDefault();
          e.stopPropagation();
          // Shift / Ctrl / Cmd + click → toggle this element in the multi-selection.
          // Multi-select disables inline text editing — only single-select can edit text.
          if (e.shiftKey || e.ctrlKey || e.metaKey) {
            clearActive();
            toggleSelectElement(el);
            return;
          }
          if (isLeafText(el)) {
            clearActive();
            selectElement(el);
            el.setAttribute('contenteditable', 'true');
            el.setAttribute('data-edit-active', '1');
            // Snapshot current text; commit on blur if changed. Register the listener
            // through the active-edit tracker so it can be deterministically removed
            // by clearActive() / teardownActiveEdit() — preventing leaks when the
            // element is deleted (or otherwise detached) before a natural blur.
            var beforeHTML = el.innerHTML;
            var onBlur = function(){
              teardownActiveEdit();
              if (el.innerHTML !== beforeHTML) {
                pushUndo({ type: 'text', el: el, oldHTML: beforeHTML });
              }
            };
            activeEditEl = el;
            activeEditBlur = onBlur;
            el.addEventListener('blur', onBlur, true);
            el.focus();
            var range = document.createRange();
            range.selectNodeContents(el);
            var sel = window.getSelection();
            sel.removeAllRanges();
            sel.addRange(range);
          } else {
            clearActive();
            selectElement(el);
          }
        }, true);
        var undoStack = [];
        function pushUndo(entry){
          undoStack.push(entry);
          if (undoStack.length > 100) undoStack.shift();
        }
        function deleteSelection(){
          if (!selection.length) return;
          // If a selected element is in active text-edit mode, flush its blur so any
          // pending text-edit undo is committed and the per-edit listener is detached
          // BEFORE the node leaves the DOM.
          if (activeEditEl && selection.indexOf(activeEditEl) >= 0) {
            try { activeEditEl.blur && activeEditEl.blur(); } catch (_) {}
            teardownActiveEdit();
          }
          // Don't delete the only top-level wrapper
          var root = document.body && document.body.firstElementChild;
          var toRemove = selection.filter(function(el){
            return el && el.parentNode && el !== document.body && el !== document.documentElement && el !== root;
          });
          if (!toRemove.length) return;
          var batch = [];
          toRemove.forEach(function(el){
            el.removeAttribute('data-edit-selected');
            el.removeAttribute('data-edit-hover');
            batch.push({ el: el, parent: el.parentNode, next: el.nextSibling });
            if (el.parentNode) el.parentNode.removeChild(el);
          });
          pushUndo({ type: 'delete', batch: batch });
          selection = [];
          selectedEl = null;
          destroyHandles();
        }
        function rgbToHex(c){
          if (!c) return '#FFFFFF';
          if (c.charAt(0) === '#') return c;
          var m = c.match(/rgba?\\(([^)]+)\\)/);
          if (!m) return '#FFFFFF';
          var p = m[1].split(',').map(function(v){ return parseInt(v.trim(), 10); });
          function h(n){ var s = (n|0).toString(16); return s.length === 1 ? '0' + s : s; }
          return '#' + h(p[0]) + h(p[1]) + h(p[2]);
        }
        function snapshotStyle(el, prop){
          return { el: el, prop: prop, oldValue: el.style[prop] || '' };
        }
        function applyAlign(value){
          var targets = selection.length ? selection.slice() : (selectedEl ? [selectedEl] : []);
          if (!targets.length) return;
          var changes = targets.map(function(el){ return snapshotStyle(el, 'textAlign'); });
          targets.forEach(function(el){ el.style.textAlign = value; });
          pushUndo({ type: 'style', changes: changes });
        }
        // Color picker uses rapid 'input' events while dragging — coalesce into one undo entry.
        var colorPickInProgress = false;
        var colorSnapshot = null;
        function applyColor(value, commit){
          var targets = selection.length ? selection.slice() : (selectedEl ? [selectedEl] : []);
          if (!targets.length) return;
          if (!colorPickInProgress) {
            colorPickInProgress = true;
            colorSnapshot = targets.map(function(el){ return snapshotStyle(el, 'color'); });
          }
          targets.forEach(function(el){ el.style.color = value; });
          if (commit) {
            if (colorSnapshot && colorSnapshot.length) pushUndo({ type: 'style', changes: colorSnapshot });
            colorPickInProgress = false;
            colorSnapshot = null;
          }
        }
        function undo(){
          var entry = undoStack.pop();
          if (!entry) return;
          if (entry.type === 'delete') {
            entry.batch.forEach(function(item){
              if (!item.parent) return;
              if (item.next && item.next.parentNode === item.parent) {
                item.parent.insertBefore(item.el, item.next);
              } else {
                item.parent.appendChild(item.el);
              }
            });
          } else if (entry.type === 'style') {
            entry.changes.forEach(function(c){
              if (!c.el) return;
              c.el.style[c.prop] = c.oldValue;
            });
          } else if (entry.type === 'transform') {
            entry.changes.forEach(function(c){
              if (!c.el) return;
              c.el.setAttribute('data-edit-tx', String(c.tx));
              c.el.setAttribute('data-edit-ty', String(c.ty));
              c.el.setAttribute('data-edit-scale', String(c.scale));
              // Restore origin precisely — empty snapshot means there was no override,
              // so remove the attribute to avoid using a stale resize pivot on subsequent edits.
              if (c.origin) c.el.setAttribute('data-edit-origin', c.origin);
              else c.el.removeAttribute('data-edit-origin');
              applyTransform(c.el);
            });
          } else if (entry.type === 'text') {
            if (entry.el) entry.el.innerHTML = entry.oldHTML;
          }
          // Re-render handles in case geometry changed
          if (selectedEl) positionHandles();
        }
        document.addEventListener('keydown', function(e){
          var ae = document.activeElement;
          var inEditable = ae && ae.getAttribute && ae.getAttribute('contenteditable') === 'true';
          if ((e.metaKey || e.ctrlKey) && (e.key === 'z' || e.key === 'Z') && !e.shiftKey) {
            if (inEditable) return;
            e.preventDefault();
            undo();
            return;
          }
          if (e.key === 'Escape') { clearActive(); clearSelection(); return; }
          if (e.key === 'Delete' || e.key === 'Backspace') {
            if (inEditable) return;
            if (!selection.length) return;
            e.preventDefault();
            deleteSelection();
          }
        }, true);
        // Expose for the floating delete button
        window.__brandEditorDelete = deleteSelection;
        window.addEventListener('message', function(ev){
          var data = ev.data || {};
          if (data && data.type === 'editor:get-html') {
            clearActive();
            document.querySelectorAll('[data-edit-hover]').forEach(function(n){ n.removeAttribute('data-edit-hover'); });
            document.querySelectorAll('[data-editor-injected]').forEach(function(n){ n.parentNode && n.parentNode.removeChild(n); });
            var root = document.body && document.body.firstElementChild;
            if (root) { root.style.transform=''; root.style.width=''; root.style.height=''; }
            var html = '<!doctype html>\\n' + document.documentElement.outerHTML;
            window.parent.postMessage({ type: 'editor:html', html: html }, '*');
          }
        });
        if (document.readyState === 'loading') {
          document.addEventListener('DOMContentLoaded', fit);
        } else { fit(); }
        setTimeout(fit, 60);
      })();
    </script>`;
    if (/<\/head>/i.test(html)) return html.replace(/<\/head>/i, `${inject}</head>`);
    if (/<body[^>]*>/i.test(html)) return html.replace(/<body([^>]*)>/i, `<head>${inject}</head><body$1>`);
    return `${inject}${html}`;
  };

  useEffect(() => {
    setAiSlidePrompts(prev => {
      if (aiSlideCount <= 1) return [];
      const next = prev.slice(0, aiSlideCount);
      while (next.length < aiSlideCount) next.push("");
      return next;
    });
  }, [aiSlideCount]);

  const composedPrompt = (() => {
    const topic = aiPrompt.trim();
    if (aiSlideCount <= 1) return topic;
    const lines = aiSlidePrompts.map((p, i) => {
      const t = (p || "").trim();
      return `Slide ${i + 1}: ${t || "(use your judgment to follow the overall theme above)"}`;
    });
    return `${topic}\n\nPer-slide breakdown (use these as the spec for each slide; keep visual rhythm across the deck):\n${lines.join("\n")}`;
  })();

  const handleReflowToSize = async () => {
    const html = aiSlides[aiSlideIndex];
    if (!html || aiReflowing) return;
    const [tw, th] = aiAspect.split("x").map(n => parseInt(n, 10));
    if (!tw || !th) return;
    setAiReflowing(true);
    setAiRefineError(null);
    try {
      const apiBase = import.meta.env.BASE_URL;
      const ratio = tw / th;
      const family = ratio < 0.85 ? "portrait" : ratio > 1.18 ? "landscape" : "square";
      const instruction = `REFLOW the design to a NEW canvas size: ${tw}×${th}px (${family} composition). Rebuild the layout from scratch for this new aspect ratio — DO NOT stretch, scale, or letterbox the old layout. Preserve all copy verbatim, all brand colors, all fonts, all images, and the overall design intent. Use the composition strategy and pixel-perfect alignment rules from the system prompt. If copy or a secondary decorative element cannot fit cleanly at the new size, shorten the subline or omit one decorative element rather than allowing overlap or misalignment. Alignment must be perfect — every shared-group text element on a single x-anchor, all spacing on a 4px grid, identical outer padding on left/right.`;
      const res = await fetch(`${apiBase}api/refine-design`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          html,
          instruction,
          mode: "reflow",
          previousAspect: aiGeneratedAspect,
          model: aiModel,
          aspect: aiAspect,
          format: aiCategoryId,
          slideIndex: aiSlideIndex,
          slideCount: aiSlides.length,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Reflow failed (${res.status})`);
      if (!data.html) throw new Error("Empty response");
      setAiSlides(prev => prev.map((s, i) => (i === aiSlideIndex ? data.html : s)));
      setAiGeneratedAspect(aiAspect);
    } catch (err: any) {
      setAiRefineError(err?.message || "Reflow failed");
    } finally {
      setAiReflowing(false);
    }
  };

  const handleRefineDesign = async () => {
    const html = aiSlides[aiSlideIndex];
    const instruction = aiRefineInstruction.trim();
    if (!html || !instruction || aiRefining) return;
    setAiRefining(true);
    setAiRefineError(null);
    try {
      const apiBase = import.meta.env.BASE_URL;
      const res = await fetch(`${apiBase}api/refine-design`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          html,
          instruction,
          model: aiModel,
          aspect: aiAspect,
          format: aiCategoryId,
          recentEdits: aiRefineHistory.slice(0, 5),
          slideIndex: aiSlideIndex,
          slideCount: aiSlides.length,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
      if (!data.html) throw new Error("Empty response");
      setAiRefineHistory(prev => [instruction, ...prev].slice(0, 6));
      setAiSlides(prev => prev.map((s, i) => (i === aiSlideIndex ? data.html : s)));
      setAiRefineInstruction("");
    } catch (err: any) {
      setAiRefineError(err?.message || "Refine failed");
    } finally {
      setAiRefining(false);
    }
  };

  const PROMPT_TYPE_OPTIONS = [
    { id: "promo", label: "Promo / Sale" },
    { id: "stat", label: "Big Stat" },
    { id: "quote", label: "Customer Quote" },
    { id: "webinar", label: "Webinar / Event" },
    { id: "launch", label: "Product Launch" },
    { id: "milestone", label: "Milestone" },
    { id: "tip", label: "Quick Tip / DYK" },
    { id: "caseStudy", label: "Case Study Win" },
    { id: "comparison", label: "Before vs After" },
    { id: "announcement", label: "Announcement" },
    { id: "feature", label: "Feature Highlight" },
    { id: "event", label: "Save-The-Date" },
  ];

  const handleSuggestPrompt = async () => {
    if (aiSuggesting) return;
    setAiSuggesting(true);
    setAiSuggestError(null);
    try {
      const apiBase = import.meta.env.BASE_URL;
      const res = await fetch(`${apiBase}api/suggest-prompt`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          promptType: aiSuggestType,
          roughIdea: aiSuggestRough.trim(),
          aspect: aiAspect,
          format: aiCategoryId,
          includeLogo: aiIncludeLogo,
          includeHighly: aiIncludeHighly,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
      if (!data.prompt) throw new Error("Empty prompt");
      setAiPrompt(data.prompt);
    } catch (err: any) {
      setAiSuggestError(err?.message || "Suggest failed");
    } finally {
      setAiSuggesting(false);
    }
  };

  const AI_LOADING_FACTS = [
    "Claude is sweating. Not in a good way.",
    "Asked Claude for one icon. It gave me 47. None of them were the right one.",
    "Generating a checkmark. Claude has invented 8 new geometries. None are checkmarks.",
    "Claude finished. Claude looked at it. Claude started over. We do this together now.",
    "Tried to render a person. Claude rendered three quarters of a person and a confused horse.",
    "Designer says \"add a glow.\" Claude adds a galaxy. We negotiate.",
    "Claude is centering things. \"Centered\" is a spectrum apparently.",
    "Asked Claude to align text. Claude is aligning vibes instead.",
    "Generating a CTA. Claude wrote five CTAs and made them argue.",
    "Claude says it knows what \"navy\" means. Claude does not know what \"navy\" means.",
    "Currently waiting for Claude to stop adding placeholder lorem.",
    "Claude is using \"unleash\" again. Working on it.",
    "Picking a font weight. Claude picked all of them. Just to be safe.",
    "Claude added a sparkle. Claude added another sparkle. We are now in a sparkle situation.",
    "Generating brand-safe colors. Claude tried teal. We had a chat.",
    "Claude is doing a vibe check on the headline. The vibe is mid.",
    "Asked for one bento card. Got a buffet. Working through it.",
    "Claude is currently rotating things by 3°. We did not ask.",
    "Removing the third gradient. Claude is upset. We are pressing on.",
    "AI image of a laptop. Six keys, no screen, vaguely wet. Regenerating.",
    "Hiring an intern would be faster. The intern is also Claude.",
    "Claude finished the layout. The layout is one giant button. Refining…",
    "Asked Claude to drop a word. Claude added two. Net positive vocabulary.",
    "Bg removal in progress. The subject's left ear has filed a missing-person report.",
    "Claude shipped a stat. The number is 11/10. We are checking sources.",
    "Claude added a yellow accent. Then a yellow background. Then a yellow CTA. We're in custard now.",
    "Generating drop shadow. Claude generated four drop shadows. They have started a band.",
    "Claude says the headline is \"poetic.\" The headline is two words. One is \"the.\"",
    "Refining the icon stroke. Claude has discovered new dimensions of \"round.\"",
    "Tried to remove the orb. Three more orbs appeared. This is how we got here.",
    "Claude is composing an email subject line. It is 41 words. We are negotiating.",
    "AI just suggested a NFT integration. We did not ask. Closing tab.",
    "Generated. Regenerated. Re-regenerated. The original was fine.",
    "Claude is being decisive. This is unsettling. Verifying.",
    "Asked Claude for editorial. Got infomercial. Tweaking.",
    "Tried \"minimal.\" Claude heard \"maximalist.\" Same letters, different energy.",
    "Claude's spacing is mathematically correct and visually wrong. Classic.",
    "Currently waiting on Claude to admit kerning matters.",
    "Generating subtle. Claude does not understand subtle. It is loud subtle.",
    "Claude offered to write a manifesto. Declined. Adding a CTA instead.",
  ];
  const AI_LOADING_PHRASES = [
    "Studying the HighLevel brand voice…",
    "Selecting palette accents…",
    "Composing the headline…",
    "Placing the focal orb…",
    "Balancing whitespace…",
    "Sketching badge clusters…",
    "Aligning the wordmark…",
    "Tuning hierarchy…",
    "Polishing the CTA pill…",
    "Rendering final pixels…",
  ];

  useEffect(() => {
    if (!aiLoading) { setAiLoadingPhrase(0); setAiLoadingProgress(0); setAiLoadingElapsed(0); return; }
    setAiLoadingFact(Math.floor(Math.random() * AI_LOADING_FACTS.length));
    setAiLoadingElapsed(0);
    const t0 = Date.now();
    const phraseTimer = window.setInterval(() => {
      setAiLoadingPhrase((p) => (p + 1) % AI_LOADING_PHRASES.length);
    }, 1700);
    const factTimer = window.setInterval(() => {
      setAiLoadingFact((p) => (p + 1) % AI_LOADING_FACTS.length);
    }, 4800);
    const progressTimer = window.setInterval(() => {
      const elapsed = (Date.now() - t0) / 1000;
      const target = 1 - Math.exp(-elapsed / 14);
      setAiLoadingProgress(Math.min(0.96, target));
    }, 120);
    const elapsedTimer = window.setInterval(() => {
      setAiLoadingElapsed(Math.floor((Date.now() - t0) / 1000));
    }, 250);
    return () => { window.clearInterval(phraseTimer); window.clearInterval(factTimer); window.clearInterval(progressTimer); window.clearInterval(elapsedTimer); };
  }, [aiLoading]);

  const handleSaveInlineEdits = useCallback(async () => {
    const iframe = aiPreviewIframeRef.current;
    const iframeWin = iframe?.contentWindow;
    if (!iframe || !iframeWin || aiSavingEdits) return;
    setAiSavingEdits(true);
    try {
      // requestId scopes the response so unrelated postMessage traffic from
      // other iframes/extensions can't be misinterpreted as our reply.
      const reqId = `editor-html-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const html: string = await new Promise((resolve, reject) => {
        const timeout = window.setTimeout(() => {
          window.removeEventListener("message", onMsg);
          reject(new Error("Timed out reading edited HTML"));
        }, 4000);
        function onMsg(ev: MessageEvent) {
          // Only accept messages from OUR iframe and matching our requestId.
          if (ev.source !== iframeWin) return;
          const d: any = ev.data;
          if (!d || d.type !== "editor:html" || typeof d.html !== "string") return;
          if (d.requestId && d.requestId !== reqId) return;
          window.clearTimeout(timeout);
          window.removeEventListener("message", onMsg);
          resolve(d.html);
        }
        window.addEventListener("message", onMsg);
        iframeWin.postMessage({ type: "editor:get-html", requestId: reqId }, "*");
      });
      let cleaned = html
        .replace(/<div\s+data-editor-handles[^>]*>[\s\S]*?<\/div>/gi, "")
        .replace(/<style\s+data-editor-injected[^>]*>[\s\S]*?<\/style>/gi, "")
        .replace(/<script\s+data-editor-injected[^>]*>[\s\S]*?<\/script>/gi, "")
        .replace(/\s+data-edit-(?:hover|active|dragging|moved|selected|base-transform|base-origin|tx|ty|scale|origin)="[^"]*"/gi, "")
        .replace(/\s+contenteditable="[^"]*"/gi, "");
      setAiSlides((prev) => {
        if (!prev.length) return prev;
        const next = prev.slice();
        next[aiSlideIndex] = cleaned;
        return next;
      });
      // Mirror saved edits into the active size-pack variant so navigating
      // between sizes preserves what the user changed.
      setAiSizePackResults((prev) => {
        if (!prev.length || aiSizePackIndex < 0 || aiSizePackIndex >= prev.length) return prev;
        const next = prev.slice();
        next[aiSizePackIndex] = { ...next[aiSizePackIndex]!, html: cleaned };
        return next;
      });
      setAiEditMode(false);
    } catch (err) {
      // swallow — leave edit mode active so user can retry
    } finally {
      setAiSavingEdits(false);
    }
  }, [aiSavingEdits, aiSlideIndex, aiSizePackIndex]);

  const handleRemoveHumanBg = async () => {
    if (aiRemovingBg) return;
    const html = aiSlides[aiSlideIndex];
    if (!html) return;
    // Find the AI human <img> tag.
    const re = /<img\b([^>]*?\bdata-ai-human\s*=\s*["']true["'][^>]*?)>/i;
    const m = html.match(re);
    if (!m) {
      setAiRemoveBgError("No AI human image found in this slide.");
      return;
    }
    const tag = m[0];
    const srcMatch = tag.match(/\bsrc\s*=\s*["']([^"']+)["']/i);
    const src = srcMatch?.[1] || "";
    if (!src.startsWith("data:")) {
      setAiRemoveBgError("Image must be a generated data URL.");
      return;
    }
    setAiRemovingBg(true);
    setAiRemoveBgError(null);
    try {
      const { removeBackground } = await import("@imgly/background-removal");
      const blob = await removeBackground(src);
      const transparentDataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(blob);
      });
      // Replace the src in the matched tag, keep all other attrs (including data-ai-human).
      const newTag = tag.replace(/\bsrc\s*=\s*["'][^"']+["']/i, `src="${transparentDataUrl}"`);
      let updated = html.replace(tag, newTag);
      // Inject a safety stylesheet so the photo's container shows the slide's brand
      // background instead of any decorative checker / grid pattern Claude may have
      // drawn behind the photo (which becomes visible once the bg is transparent).
      const safetyCss = `
<style data-removebg-safety="true">
  [data-ai-human]{
    background:transparent !important;
    -webkit-mask-image:linear-gradient(180deg,#000 0%,#000 70%,rgba(0,0,0,0.92) 84%,rgba(0,0,0,0.55) 94%,rgba(0,0,0,0) 100%),radial-gradient(120% 100% at 50% 40%,#000 65%,rgba(0,0,0,0.85) 82%,rgba(0,0,0,0) 100%) !important;
            mask-image:linear-gradient(180deg,#000 0%,#000 70%,rgba(0,0,0,0.92) 84%,rgba(0,0,0,0.55) 94%,rgba(0,0,0,0) 100%),radial-gradient(120% 100% at 50% 40%,#000 65%,rgba(0,0,0,0.85) 82%,rgba(0,0,0,0) 100%) !important;
    -webkit-mask-composite:source-in;
            mask-composite:intersect;
    filter:drop-shadow(0 30px 40px rgba(11,20,38,0.65)) drop-shadow(0 0 18px rgba(11,20,38,0.55)) saturate(0.95) contrast(1.02) !important;
  }
  *:has(> [data-ai-human]){
    background-image:none !important;
    background:radial-gradient(80% 60% at 50% 55%,#1a2a47 0%,#122036 45%,#0B1426 100%) !important;
    position:relative !important;
    overflow:hidden !important;
  }
  *:has(> [data-ai-human])::after{
    content:"" !important;
    position:absolute !important;
    inset:0 !important;
    pointer-events:none !important;
    background:linear-gradient(180deg,rgba(11,20,38,0) 60%,rgba(11,20,38,0.55) 88%,rgba(11,20,38,1) 100%) !important;
    z-index:2 !important;
  }
</style>`;
      if (!/data-removebg-safety/.test(updated)) {
        if (/<\/head>/i.test(updated)) {
          updated = updated.replace(/<\/head>/i, `${safetyCss}</head>`);
        } else {
          updated = safetyCss + updated;
        }
      }
      setAiSlides(prev => prev.map((s, i) => (i === aiSlideIndex ? updated : s)));
    } catch (err: any) {
      setAiRemoveBgError(err?.message || "Failed to remove background");
    } finally {
      setAiRemovingBg(false);
    }
  };

  const handleCustomItemUpload = (file: File | null | undefined) => {
    if (!file) return;
    setAiCustomItemError(null);
    if (file.size > 6 * 1024 * 1024) {
      setAiCustomItemError("Item image too large (max 6 MB).");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const url = typeof reader.result === "string" ? reader.result : "";
      if (!url) return;
      setAiCustomItemImage(url);
      setAiCustomItemInclude(true);
      // Auto cut out background — runs locally, no API. Always on for uploads
      // so any human/product the user drops in is immediately ready to composite.
      void (async () => {
        setAiRemovingBg(true);
        setAiRemoveBgError(null);
        try {
          const { removeBackground } = await import("@imgly/background-removal");
          const blob = await removeBackground(url);
          const cutout: string = await new Promise((resolve, reject) => {
            const r = new FileReader();
            r.onload = () => resolve(r.result as string);
            r.onerror = reject;
            r.readAsDataURL(blob);
          });
          setAiCustomItemImage(cutout);
        } catch (e: any) {
          console.error("[upload-bg-removal] failed", e);
          setAiRemoveBgError(e?.message || "Background removal failed — using original.");
        } finally {
          setAiRemovingBg(false);
        }
      })();
    };
    reader.readAsDataURL(file);
  };

  const handleGenerateAI = async () => {
    const prompt = composedPrompt.trim();
    if (!prompt || aiLoading) return;
    setAiLoading(true);
    setAiError(null);
    try {
      const apiBase = import.meta.env.BASE_URL;
      const res = await fetch(`${apiBase}api/claude-design`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          prompt,
          aspect: aiAspect,
          model: aiModel,
          creativeMode: aiCreativeMode,
          logoUrl: aiIncludeLogo ? (() => {
            const variant = LOGO_VARIANTS.find(l => l.id === aiLogoId) ?? LOGO_VARIANTS[0];
            return variant ? `${window.location.origin}${variant.file}` : "";
          })() : "",
          logoDescription: aiIncludeLogo ? (LOGO_VARIANTS.find(l => l.id === aiLogoId)?.description ?? "") : "",
          highlyUrl: aiIncludeHighly ? (() => {
            const pose = HIGHLY_POSES.find(p => p.id === aiHighlyPoseId) ?? HIGHLY_POSES[0];
            return pose ? `${window.location.origin}${pose.image}` : "";
          })() : "",
          highlyPoseDescription: aiIncludeHighly ? (HIGHLY_POSES.find(p => p.id === aiHighlyPoseId)?.description ?? "") : "",
          // Defaults so the server can auto-include the real HL assets if the prompt mentions them
          // (prevents Claude from inventing a fake HighLevel logo / mascot from scratch).
          defaultLogoUrl: (() => {
            const v = LOGO_VARIANTS[0];
            return v ? `${window.location.origin}${v.file}` : "";
          })(),
          defaultLogoDescription: LOGO_VARIANTS[0]?.description ?? "",
          defaultHighlyUrl: (() => {
            const p = HIGHLY_POSES.find(h => h.id === "happy-hover") ?? HIGHLY_POSES[0];
            return p ? `${window.location.origin}${p.image}` : "";
          })(),
          defaultHighlyDescription: (HIGHLY_POSES.find(h => h.id === "happy-hover") ?? HIGHLY_POSES[0])?.description ?? "",
          sceneName: DESIGN_SCENES.find(s => s.id === aiSceneId)?.name ?? "",
          sceneDescription: DESIGN_SCENES.find(s => s.id === aiSceneId)?.description ?? "",
          slideCount: aiSlideCount,
          hasItem: aiCustomItemInclude && !!aiCustomItemImage,
          itemDescription: aiCustomItemDescription,
          // Size pack only makes sense for single-frame designs; carousels
          // already produce multiple HTMLs (one per slide).
          sizePack: aiSizePack && aiSlideCount === 1,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || `Request failed (${res.status})`);
      let slides: string[] = Array.isArray(data.slides) && data.slides.length
        ? data.slides
        : (data.html ? [data.html] : []);
      if (!slides.length) throw new Error("No HTML returned");
      // If the server returned a size pack, prefer the variant that matches
      // the user's currently-selected aspect; otherwise fall back to the
      // first variant. This keeps the preview at the size the user picked.
      const rawPack: unknown = (data as { sizePack?: unknown }).sizePack;
      const sizePack: SizePackVariant[] = Array.isArray(rawPack)
        ? (rawPack as SizePackVariant[]).filter(v =>
            v && typeof v.html === "string" && typeof v.aspect === "string"
            && typeof v.W === "number" && typeof v.H === "number")
        : [];
      let activeAspect = aiAspect;
      if (sizePack.length) {
        const matchIdx = sizePack.findIndex(v => v.aspect === aiAspect);
        const useIdx = matchIdx >= 0 ? matchIdx : 0;
        slides = [sizePack[useIdx]!.html];
        activeAspect = sizePack[useIdx]!.aspect;
        setAiSizePackResults(sizePack);
        setAiSizePackIndex(useIdx);
      } else {
        setAiSizePackResults([]);
        setAiSizePackIndex(0);
      }
      // Swap custom-item placeholder back to its data URL (kept off the wire to save tokens).
      // The human placeholder is swapped server-side because the image is generated there.
      const itemPh = "https://placeholder.brand-engine/custom-item.png";
      slides = slides.map(s => {
        let out = s;
        if (aiCustomItemInclude && aiCustomItemImage) out = out.split(itemPh).join(aiCustomItemImage);
        return out;
      });
      setAiSlides(slides);
      setAiSlideIndex(0);
      // If we activated a size-pack variant, the displayed design might be at
      // a different aspect than the user's original pick — surface that.
      if (activeAspect !== aiAspect) setAiAspect(activeAspect);
      setAiGeneratedAspect(activeAspect);
      // Auto-cut the AI human out of its background and swap it in-place. Runs in
      // the browser via @imgly/background-removal — proper alpha channel, no API.
      void (async () => {
        try {
          const srcRe = /\bsrc\s*=\s*["'](data:[^"']+)["']/i;
          const humanSrcPrefix: string | undefined = data.humanSrcPrefix;
          // Find img tags that are EITHER tagged data-ai-human="true" OR carry
          // the exact human data URL the server returned. Belt + suspenders so
          // background removal still happens if Claude drops the attribute.
          const findHumanTags = (slide: string): string[] => {
            const tags: string[] = slide.match(/<img\b[^>]*?>/gi) ?? [];
            return tags.filter((t: string) => {
              if (/\bdata-ai-human\s*=\s*["']true["']/i.test(t)) return true;
              if (humanSrcPrefix) {
                const m = t.match(srcRe);
                if (m && m[1].startsWith(humanSrcPrefix)) return true;
              }
              return false;
            });
          };
          const needsBg = slides.some(s => findHumanTags(s).length > 0);
          if (!needsBg) return;
          const { removeBackground } = await import("@imgly/background-removal");
          const cache = new Map<string, string>();
          const processed = await Promise.all(slides.map(async (slide) => {
            let out = slide;
            const tags = findHumanTags(slide);
            for (const tag of tags) {
              const m = tag.match(srcRe);
              if (!m) continue;
              const src = m[1];
              let cutout = cache.get(src);
              if (!cutout) {
                try {
                  const blob = await removeBackground(src);
                  cutout = await new Promise<string>((resolve, reject) => {
                    const r = new FileReader();
                    r.onload = () => resolve(r.result as string);
                    r.onerror = reject;
                    r.readAsDataURL(blob);
                  });
                  cache.set(src, cutout);
                } catch (e) {
                  console.error("[bg-removal] failed for one image", e);
                  continue;
                }
              }
              const newTag = tag.replace(srcRe, `src="${cutout}"`);
              out = out.replace(tag, newTag);
            }
            // Inject safety stylesheet so the photo container shows the slide bg,
            // not any decorative checker / grid Claude may have placed behind.
            // Walk up EVERY ancestor of the photo and strip its background, border,
            // and shadow so the slide's body bg shows through cleanly. Catches the
            // case where Claude wraps the img in nested divs each with their own bg.
            const safetyCss = `<style data-removebg-safety="true">
  [data-ai-human]{
    background:transparent !important;
    /* Soft alpha feather around hair / shoulders to hide cutout halo */
    -webkit-mask-image:radial-gradient(115% 110% at 50% 50%, #000 78%, rgba(0,0,0,0.6) 92%, rgba(0,0,0,0) 100%) !important;
            mask-image:radial-gradient(115% 110% at 50% 50%, #000 78%, rgba(0,0,0,0.6) 92%, rgba(0,0,0,0) 100%) !important;
    filter:drop-shadow(0 22px 30px rgba(11,20,38,0.55)) saturate(0.97) contrast(1.02) !important;
  }
  /* Direct parent of the human img */
  :has(> [data-ai-human]){
    background:transparent !important;
    background-image:none !important;
    border:none !important;
    box-shadow:none !important;
    overflow:visible !important;
  }
  /* Any deeper ancestor too — kill nested card / panel backgrounds so the slide
     body bg is what's actually visible behind the cutout. */
  :has([data-ai-human]):not(html):not(body){
    background:transparent !important;
    background-image:none !important;
    border:none !important;
    box-shadow:none !important;
    backdrop-filter:none !important;
    -webkit-backdrop-filter:none !important;
  }
</style>`;
            if (!/data-removebg-safety/.test(out)) {
              out = /<\/head>/i.test(out)
                ? out.replace(/<\/head>/i, `${safetyCss}</head>`)
                : safetyCss + out;
            }
            return out;
          }));
          setAiSlides(processed);
        } catch (err) {
          console.error("[bg-removal] pipeline failed", err);
        }
      })();
    } catch (err: any) {
      setAiError(err?.message || "Generation failed");
    } finally {
      setAiLoading(false);
    }
  };

  const handleAIDownloadHtml = () => {
    if (!aiHtml) return;
    const blob = new Blob([aiHtml], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `claude-design-${Date.now()}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleAIOpen = () => {
    if (!aiHtml) return;
    const w = window.open("", "_blank");
    if (w) { w.document.open(); w.document.write(aiHtml); w.document.close(); }
  };

  const [aiExporting, setAiExporting] = useState<null | "png" | "jpeg" | "pdf">(null);

  const renderHtmlToCanvas = async (html: string, dimsOverride?: { w: number; h: number }): Promise<HTMLCanvasElement | null> => {
    if (!html) return null;
    // Allow callers to pin specific render dims (e.g. size-pack export, where
    // each variant has its OWN canonical width/height regardless of the
    // currently-selected aspect). Defaults to the active preview dims.
    const { w, h } = dimsOverride ?? aiCanvasDims;

    // Render the full HTML (head + body) into a host div in the PARENT document
    // so modern-screenshot can capture it. Capturing nodes inside an iframe's
    // contentDocument fails silently because the foreignObject SVG can't
    // resolve cross-document nodes/styles reliably.

    // 1. Parse the slide HTML and extract <head> assets + body content.
    const parser = new DOMParser();
    const parsed = parser.parseFromString(html, "text/html");
    const headChildren = Array.from(parsed.head.children);
    const bodyHtml = parsed.body.innerHTML;
    const bodyClass = parsed.body.className;
    const bodyStyle = parsed.body.getAttribute("style") ?? "";

    // 2. Build an isolation host: an offscreen wrapper sized exactly to the
    //    slide. Inject the head assets (fonts, styles) once, scoped to the host
    //    via a class so they don't leak into the parent app's styles.
    const SCOPE = `mse-${Math.random().toString(36).slice(2, 9)}`;
    const host = document.createElement("div");
    host.className = SCOPE;
    Object.assign(host.style, {
      position: "fixed",
      left: "-99999px",
      top: "0",
      width: `${w}px`,
      height: `${h}px`,
      overflow: "hidden",
      background: "#0B1426",
      isolation: "isolate",
      contain: "layout style paint",
    } as Partial<CSSStyleDeclaration>);

    // The body wrapper inside the host so the slide's body styles still apply.
    const bodyWrap = document.createElement("div");
    bodyWrap.setAttribute("data-slide-body", "true");
    if (bodyClass) bodyWrap.className = bodyClass;
    bodyWrap.setAttribute(
      "style",
      `margin:0;padding:0;width:${w}px;height:${h}px;display:block;position:relative;left:0;top:0;${bodyStyle}`,
    );
    bodyWrap.innerHTML = bodyHtml;
    host.appendChild(bodyWrap);

    // Inline head assets at the top of the host (style/link to fonts/script).
    for (const node of headChildren) {
      const tag = node.tagName.toUpperCase();
      if (tag === "TITLE" || tag === "META" || tag === "BASE") continue;
      host.insertBefore(node.cloneNode(true), host.firstChild);
    }

    document.body.appendChild(host);

    try {
      // Wait for images inside the host to load.
      const imgs = Array.from(host.querySelectorAll("img"));
      await Promise.all(imgs.map(img =>
        img.complete && img.naturalWidth > 0
          ? Promise.resolve()
          : new Promise<void>(r => { img.onload = () => r(); img.onerror = () => r(); setTimeout(() => r(), 8000); })
      ));
      // Wait for web fonts.
      try { if ((document as any).fonts && (document as any).fonts.ready) await (document as any).fonts.ready; } catch {}
      // Settle one frame.
      await new Promise(r => setTimeout(r, 250));

      const target = (host.querySelector(".canvas") as HTMLElement | null) ?? bodyWrap;

      const { domToCanvas } = await import("modern-screenshot");
      const EXPORT_SCALE = 3;
      const canvas = await domToCanvas(target, {
        width: w,
        height: h,
        scale: EXPORT_SCALE,
        backgroundColor: "#0B1426",
      });
      return canvas;
    } catch (err) {
      console.error("[renderHtmlToCanvas] failed", err);
      return null;
    } finally {
      document.body.removeChild(host);
    }
  };

  const renderAIToCanvas = async (): Promise<HTMLCanvasElement | null> =>
    aiHtml ? renderHtmlToCanvas(aiHtml) : null;

  const downloadBlob = (blob: Blob, filename: string) => {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleAIDownloadImage = async (kind: "png" | "jpeg") => {
    if (!aiHtml || aiExporting) return;
    setAiExporting(kind);
    try {
      const canvas = await renderAIToCanvas();
      if (!canvas) throw new Error("Render failed");
      const mime = kind === "png" ? "image/png" : "image/jpeg";
      const ext = kind === "png" ? "png" : "jpg";
      const quality = kind === "jpeg" ? 0.95 : undefined;
      await new Promise<void>((resolve) => {
        canvas.toBlob((blob) => {
          if (blob) downloadBlob(blob, `claude-design-${Date.now()}.${ext}`);
          resolve();
        }, mime, quality);
      });
    } catch (err) {
      console.error("[ai-export]", err);
      setAiError(err instanceof Error ? err.message : "Export failed");
    } finally {
      setAiExporting(null);
    }
  };

  const handleAIDownloadPdf = async () => {
    if (!aiHtml || aiExporting) return;
    setAiExporting("pdf");
    try {
      const canvas = await renderAIToCanvas();
      if (!canvas) throw new Error("Render failed");
      const { jsPDF } = await import("jspdf");
      const { w, h } = aiCanvasDims;
      const pdf = new jsPDF({
        orientation: w >= h ? "landscape" : "portrait",
        unit: "px",
        format: [w, h],
        hotfixes: ["px_scaling"],
      });
      const dataUrl = canvas.toDataURL("image/png");
      pdf.addImage(dataUrl, "PNG", 0, 0, w, h);
      pdf.save(`claude-design-${Date.now()}.pdf`);
    } catch (err) {
      console.error("[ai-export-pdf]", err);
      setAiError(err instanceof Error ? err.message : "PDF export failed");
    } finally {
      setAiExporting(null);
    }
  };

  const [aiExportAllProgress, setAiExportAllProgress] = useState<{ done: number; total: number } | null>(null);
  const handleAIDownloadAllPdf = async () => {
    if (aiSlides.length === 0 || aiExporting) return;
    setAiExporting("pdf");
    setAiExportAllProgress({ done: 0, total: aiSlides.length });
    try {
      const { jsPDF } = await import("jspdf");
      const { w, h } = aiCanvasDims;
      const pdf = new jsPDF({
        orientation: w >= h ? "landscape" : "portrait",
        unit: "px",
        format: [w, h],
        hotfixes: ["px_scaling"],
      });
      for (let i = 0; i < aiSlides.length; i++) {
        const html = aiSlides[i]!;
        const canvas = await renderHtmlToCanvas(html);
        if (!canvas) continue;
        const dataUrl = canvas.toDataURL("image/png");
        if (i > 0) pdf.addPage([w, h], w >= h ? "landscape" : "portrait");
        pdf.addImage(dataUrl, "PNG", 0, 0, w, h);
        setAiExportAllProgress({ done: i + 1, total: aiSlides.length });
      }
      pdf.save(`claude-carousel-${Date.now()}.pdf`);
    } catch (err) {
      console.error("[ai-export-all-pdf]", err);
      setAiError(err instanceof Error ? err.message : "PDF export failed");
    } finally {
      setAiExporting(null);
      setAiExportAllProgress(null);
    }
  };

  const handleAIDownloadAllPng = async () => {
    if (aiSlides.length === 0 || aiExporting) return;
    setAiExporting("png");
    setAiExportAllProgress({ done: 0, total: aiSlides.length });
    try {
      const stamp = Date.now();
      for (let i = 0; i < aiSlides.length; i++) {
        const html = aiSlides[i]!;
        const canvas = await renderHtmlToCanvas(html);
        if (!canvas) continue;
        const blob: Blob | null = await new Promise(r => canvas.toBlob(b => r(b), "image/png"));
        if (blob) downloadBlob(blob, `claude-carousel-${stamp}-slide-${String(i + 1).padStart(2, "0")}.png`);
        setAiExportAllProgress({ done: i + 1, total: aiSlides.length });
      }
    } catch (err) {
      console.error("[ai-export-all-png]", err);
      setAiError(err instanceof Error ? err.message : "Export failed");
    } finally {
      setAiExporting(null);
      setAiExportAllProgress(null);
    }
  };

  // Read the iframe's current edited HTML (cleaned of editor-injected nodes)
  // so we can persist live unsaved inline edits before swapping the preview
  // to another size-pack variant or before downloading. Returns null if the
  // iframe isn't ready or doesn't respond in time. Mirrors the cleanup done
  // in handleSaveInlineEdits to keep the persisted HTML free of editor cruft.
  const readActiveIframeHtml = useCallback(async (): Promise<string | null> => {
    const iframe = aiPreviewIframeRef.current;
    const iframeWin = iframe?.contentWindow;
    if (!iframe || !iframeWin) return null;
    try {
      // Same scoping as handleSaveInlineEdits: source-check + requestId so
      // unrelated postMessage traffic can't be misread as our reply.
      const reqId = `editor-html-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      const html: string = await new Promise((resolve, reject) => {
        const timeout = window.setTimeout(() => {
          window.removeEventListener("message", onMsg);
          reject(new Error("timeout"));
        }, 1500);
        function onMsg(ev: MessageEvent) {
          if (ev.source !== iframeWin) return;
          const d: any = ev.data;
          if (!d || d.type !== "editor:html" || typeof d.html !== "string") return;
          if (d.requestId && d.requestId !== reqId) return;
          window.clearTimeout(timeout);
          window.removeEventListener("message", onMsg);
          resolve(d.html);
        }
        window.addEventListener("message", onMsg);
        iframeWin.postMessage({ type: "editor:get-html", requestId: reqId }, "*");
      });
      return html
        .replace(/<div\s+data-editor-handles[^>]*>[\s\S]*?<\/div>/gi, "")
        .replace(/<style\s+data-editor-injected[^>]*>[\s\S]*?<\/style>/gi, "")
        .replace(/<script\s+data-editor-injected[^>]*>[\s\S]*?<\/script>/gi, "")
        .replace(/\s+data-edit-(?:hover|active|dragging|moved|selected|base-transform|base-origin|tx|ty|scale|origin)="[^"]*"/gi, "")
        .replace(/\s+contenteditable="[^"]*"/gi, "");
    } catch {
      // iframe not in editor mode (no listener) or didn't respond — fall back
      // to React state (caller handles).
      return null;
    }
  }, []);

  // Switch the preview to a different size-pack variant. We:
  //   1. Block while a save is in flight to avoid index/state desync.
  //   2. Try to read the live iframe HTML so unsaved inline edits are kept.
  //   3. Snapshot the prior variant's HTML back into the pack BEFORE swapping
  //      indices, then atomically advance everything.
  const handlePickSizePackVariant = useCallback(async (idx: number) => {
    if (idx < 0 || idx >= aiSizePackResults.length) return;
    if (idx === aiSizePackIndex) return;
    if (aiSavingEdits) return; // race guard: don't switch mid-save
    // Bump the version token. Any prior-in-flight invocation will see its
    // captured version is stale on resume and bail out before mutating state.
    const myVersion = ++sizePackSwitchVersionRef.current;
    const target = aiSizePackResults[idx]!;
    const priorIdx = aiSizePackIndex;
    // Try to capture live unsaved edits (works whether or not the user clicked
    // Save — the iframe responds when in edit mode). Falls back to state.
    const liveHtml = aiEditMode ? await readActiveIframeHtml() : null;
    // If a newer click superseded us during the await, abort: the newer
    // invocation will commit its own (more correct) state for the same prior.
    if (myVersion !== sizePackSwitchVersionRef.current) return;
    const fallbackHtml = aiSlides[0];
    const persisted = liveHtml ?? (typeof fallbackHtml === "string" ? fallbackHtml : null);
    setAiSizePackResults(prev => {
      if (!persisted || priorIdx < 0 || priorIdx >= prev.length) return prev;
      const next = prev.slice();
      next[priorIdx] = { ...next[priorIdx]!, html: persisted };
      return next;
    });
    setAiSizePackIndex(idx);
    setAiSlides([target.html]);
    setAiSlideIndex(0);
    setAiAspect(target.aspect);
    setAiGeneratedAspect(target.aspect);
    // Drop edit mode on the new variant so the iframe re-mounts cleanly with
    // the new size; the user can re-enter edit mode after it loads.
    setAiEditMode(false);
  }, [aiSizePackResults, aiSizePackIndex, aiSlides, aiSavingEdits, aiEditMode, readActiveIframeHtml]);

  // Render every size-pack variant as PNG at ITS OWN canonical dims and
  // package them all into a single ZIP download. We use a ZIP (not N
  // separate clicks) because browsers throttle/block rapid programmatic
  // downloads triggered from a single user gesture — only the first one or
  // two would actually save. One ZIP = one user-visible download = reliable.
  const handleDownloadAllSizes = async () => {
    if (!aiSizePackResults.length || aiSizePackDownloading) return;
    setAiSizePackDownloading(true);
    try {
      const stamp = Date.now();
      const variants = aiSizePackResults.slice();
      // Try live capture first, fall back to React state for the active variant.
      const liveHtml = aiEditMode ? await readActiveIframeHtml() : null;
      const persisted = liveHtml ?? (typeof aiSlides[0] === "string" ? aiSlides[0]! : null);
      if (persisted && aiSizePackIndex >= 0 && aiSizePackIndex < variants.length) {
        variants[aiSizePackIndex] = { ...variants[aiSizePackIndex]!, html: persisted };
      }
      const JSZip = (await import("jszip")).default;
      const zip = new JSZip();
      let added = 0;
      for (const v of variants) {
        // CRITICAL: pin renderHtmlToCanvas to the variant's own W/H, not the
        // currently-active aiCanvasDims (which only matches the visible one).
        const canvas = await renderHtmlToCanvas(v.html, { w: v.W, h: v.H });
        if (!canvas) continue;
        const blob: Blob | null = await new Promise(r => canvas.toBlob(b => r(b), "image/png"));
        if (!blob) continue;
        const buf = await blob.arrayBuffer();
        zip.file(`${v.label.toLowerCase()}-${v.W}x${v.H}.png`, buf);
        added++;
      }
      if (!added) throw new Error("No variants rendered");
      const zipBlob = await zip.generateAsync({ type: "blob" });
      downloadBlob(zipBlob, `claude-size-pack-${stamp}.zip`);
    } catch (err) {
      console.error("[ai-export-size-pack]", err);
      setAiError(err instanceof Error ? err.message : "Size pack export failed");
    } finally {
      setAiSizePackDownloading(false);
    }
  };

  const activeHighly = HIGHLY_POSES.find(h => h.id === selectedHighly);

  const handleRemoveBackground = async () => {
    if (!uploadedPhoto || isRemovingBg) return;
    setIsRemovingBg(true);
    try {
      const { removeBackground } = await import("@imgly/background-removal");
      const blob = await removeBackground(uploadedPhoto, {
        progress: () => {},
      });
      const reader = new FileReader();
      reader.onload = (ev) => {
        setUploadedPhoto(ev.target?.result as string);
        setBgRemoved(true);
      };
      reader.readAsDataURL(blob);
    } catch (err) {
      console.error("Background removal failed:", err);
    } finally {
      setIsRemovingBg(false);
    }
  };

  useEffect(() => {
    return () => { cleanupRef.current?.(); };
  }, []);

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      setUploadedPhoto(ev.target?.result as string);
      setBgRemoved(false);
    };
    reader.readAsDataURL(file);
  };

  const SNAP_THRESHOLD = 2;
  const SNAP_LINES = {
    v: [4, 8, 50, 92, 96],
    h: [4, 8, 50, 92, 96],
  };

  const snapValue = (val: number, lines: number[]) => {
    const guides: number[] = [];
    let snapped = val;
    for (const line of lines) {
      if (Math.abs(val - line) <= SNAP_THRESHOLD) {
        snapped = line;
        guides.push(line);
      }
    }
    return { snapped, guides };
  };

  const handleDragStart = useCallback((type: "mascot" | "photo" | "text", e: React.MouseEvent | React.TouchEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(type);

    const preview = previewRef.current;
    if (!preview) return;
    const rect = preview.getBoundingClientRect();

    const getClientPos = (ev: MouseEvent | TouchEvent) => {
      if ('touches' in ev) return { cx: ev.touches[0].clientX, cy: ev.touches[0].clientY };
      return { cx: (ev as MouseEvent).clientX, cy: (ev as MouseEvent).clientY };
    };

    const onMove = (ev: MouseEvent | TouchEvent) => {
      const { cx, cy } = getClientPos(ev);
      const rawX = Math.max(0, Math.min(100, ((cx - rect.left) / rect.width) * 100));
      const rawY = Math.max(0, Math.min(100, ((cy - rect.top) / rect.height) * 100));

      if (type === "text") {
        const sx = snapValue(rawX, SNAP_LINES.v);
        const sy = snapValue(rawY, SNAP_LINES.h);
        setTextPos({ x: sx.snapped, y: sy.snapped });
        setSnapGuides({ v: sx.guides, h: sy.guides });
      } else if (type === "mascot") {
        setMascotPos({ x: rawX, y: rawY });
      } else {
        setPhotoPos({ x: rawX, y: rawY });
      }
    };

    const cleanup = () => {
      setDragging(null);
      setSnapGuides({ h: [], v: [] });
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
      window.removeEventListener("touchmove", onMove);
      window.removeEventListener("touchend", onUp);
      cleanupRef.current = null;
    };

    const onUp = () => cleanup();

    cleanupRef.current = cleanup;
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    window.addEventListener("touchmove", onMove);
    window.addEventListener("touchend", onUp);
  }, []);

  const handleCategoryChange = (cat: Category) => {
    setActiveCategory(cat);
    setActiveSize(cat.sizes[0]);
  };

  const handleTemplateSelect = (tpl: Template) => {
    setActiveTemplate(tpl);
    setHeadline(tpl.headline);
    setSubtext(tpl.subtext);
    setTextAlign(null);
    setTextVpos(null);
    setTextStyle(null);
    setHeadlineColor(null);
    setActiveToolbar(null);
    setShowLogoOverlay(false);
    setLogoPlacement("top-left");
  };

  const filtered = TEMPLATES.filter(t => t.categories.includes(activeCategory.id));

  const LOGO_LIGHT = logo("Lockup=Full Horizontal, Color=Light.png");

  const getEffectiveLayoutKey = (tpl: Template, isCard: boolean) => {
    if (isCard) return tpl.textLayout;
    const defaultAlign = tpl.textLayout.includes("left") ? "left" : tpl.textLayout.includes("right") ? "right" : "center";
    const defaultVpos = tpl.textLayout.startsWith("top") ? "top" : tpl.textLayout.startsWith("bottom") ? "bottom" : "middle";
    const align = textAlign || defaultAlign;
    const vpos = textVpos || defaultVpos;
    if (align === "center" && vpos === "middle") return "center";
    return `${vpos}-${align}`;
  };

  const renderPreviewContent = (tpl: Template, headlineText: string, subtextText: string, isCard: boolean) => {
    const effectiveLayoutKey = getEffectiveLayoutKey(tpl, isCard);
    const effectiveStyle = isCard ? tpl.textStyle : (textStyle || tpl.textStyle);
    const layout = TEXT_LAYOUTS[effectiveLayoutKey] || TEXT_LAYOUTS["center"];
    const style = TEXT_STYLES[effectiveStyle];
    const effectiveHeadlineColor = !isCard && headlineColor ? headlineColor : style.headlineColor;
    const showDraggableMascot = !isCard && activeHighly;
    const showDraggablePhoto = !isCard && uploadedPhoto;

    return (
      <>
        {tpl.bgType === "image" ? (
          <img src={tpl.bgValue} alt="" className="absolute inset-0 w-full h-full object-cover z-0" />
        ) : (
          <div className="absolute inset-0 z-0" style={{ background: tpl.bgValue }} />
        )}

        {tpl.overlay && (
          <div className="absolute inset-0 z-[1]" style={{ backgroundColor: tpl.overlay }} />
        )}

        {!isCard && textFreeMode ? (
          <div
            className="absolute z-[3] cursor-move select-none"
            style={{
              left: `${textPos.x}%`,
              top: `${textPos.y}%`,
              transform: "translate(-50%, -50%)",
              maxWidth: "80%",
            }}
            onMouseDown={(e) => handleDragStart("text", e)}
            onTouchStart={(e) => handleDragStart("text", e)}
          >
            <div className={`${layout.headlineClass} ${style.headlineSize} ${effectiveHeadlineColor} ${textAlign === "right" ? "text-right" : textAlign === "left" ? "text-left" : "text-center"}`}>
              {headlineText}
            </div>
            <div className={`${layout.subtextClass} ${style.subtextSize} ${style.subtextColor} ${textAlign === "right" ? "text-right" : textAlign === "left" ? "text-left" : "text-center"}`}>
              {subtextText}
            </div>
          </div>
        ) : (
          <div className={`${layout.container} pointer-events-none`}
          >
            <div className={`${layout.headlineClass} ${isCard ? 'text-[clamp(7px,1.4vw,13px)]' : style.headlineSize} ${effectiveHeadlineColor}`}>
              {headlineText}
            </div>
            <div className={`${layout.subtextClass} ${isCard ? 'text-[clamp(5px,0.7vw,8px)]' : style.subtextSize} ${style.subtextColor}`}>
              {subtextText}
            </div>
          </div>
        )}

        {!isCard && dragging === "text" && (
          <>
            {snapGuides.v.map((g) => (
              <div key={`sv-${g}`} className="absolute top-0 bottom-0 z-[20] pointer-events-none" style={{ left: `${g}%`, width: "1px", background: "#FF3366", boxShadow: "0 0 4px #FF3366" }} />
            ))}
            {snapGuides.h.map((g) => (
              <div key={`sh-${g}`} className="absolute left-0 right-0 z-[20] pointer-events-none" style={{ top: `${g}%`, height: "1px", background: "#FF3366", boxShadow: "0 0 4px #FF3366" }} />
            ))}
            <div className="absolute top-0 bottom-0 z-[19] pointer-events-none opacity-20" style={{ left: "50%", width: "1px", background: "#FF3366" }} />
            <div className="absolute left-0 right-0 z-[19] pointer-events-none opacity-20" style={{ top: "50%", height: "1px", background: "#FF3366" }} />
            <div className="absolute top-0 bottom-0 z-[19] pointer-events-none opacity-10" style={{ left: "4%", width: "1px", background: "#FF3366" }} />
            <div className="absolute top-0 bottom-0 z-[19] pointer-events-none opacity-10" style={{ left: "96%", width: "1px", background: "#FF3366" }} />
            <div className="absolute left-0 right-0 z-[19] pointer-events-none opacity-10" style={{ top: "4%", height: "1px", background: "#FF3366" }} />
            <div className="absolute left-0 right-0 z-[19] pointer-events-none opacity-10" style={{ top: "96%", height: "1px", background: "#FF3366" }} />
            <div className="absolute top-0 bottom-0 z-[19] pointer-events-none opacity-10" style={{ left: "8%", width: "1px", background: "#FF3366" }} />
            <div className="absolute top-0 bottom-0 z-[19] pointer-events-none opacity-10" style={{ left: "92%", width: "1px", background: "#FF3366" }} />
            <div className="absolute left-0 right-0 z-[19] pointer-events-none opacity-10" style={{ top: "8%", height: "1px", background: "#FF3366" }} />
            <div className="absolute left-0 right-0 z-[19] pointer-events-none opacity-10" style={{ top: "92%", height: "1px", background: "#FF3366" }} />
          </>
        )}

        {showDraggablePhoto && (
          <img
            src={uploadedPhoto!}
            alt="Uploaded"
            className="absolute z-[6] object-contain cursor-move select-none"
            style={{
              left: `${photoPos.x}%`,
              top: `${photoPos.y}%`,
              transform: "translate(-50%, -50%)",
              height: `${photoScale}%`,
              maxWidth: "90%",
            }}
            onMouseDown={(e) => handleDragStart("photo", e)}
            onTouchStart={(e) => handleDragStart("photo", e)}
            draggable={false}
          />
        )}

        {showDraggableMascot && (
          <img
            src={activeHighly.image}
            alt={activeHighly.name}
            className="absolute z-[7] object-contain cursor-move select-none"
            style={{
              left: `${mascotPos.x}%`,
              top: `${mascotPos.y}%`,
              transform: "translate(-50%, -50%)",
              height: `${mascotScale}%`,
            }}
            onMouseDown={(e) => handleDragStart("mascot", e)}
            onTouchStart={(e) => handleDragStart("mascot", e)}
            draggable={false}
          />
        )}

        {!isCard && showLogoOverlay && (
          <img
            src={LOGO_LIGHT}
            alt="HighLevel"
            className="absolute z-[8] object-contain pointer-events-none select-none"
            style={{
              height: "5%",
              filter: "drop-shadow(0 2px 8px rgba(0,0,0,0.3))",
              ...(logoPlacement === "top-left" ? { top: "5%", left: "5%" } : { bottom: "5%", left: "5%" }),
            }}
            draggable={false}
          />
        )}
      </>
    );
  };

  const defaultAlign = activeTemplate?.textLayout.includes("left") ? "left" : activeTemplate?.textLayout.includes("right") ? "right" : "center";
  const defaultVpos = activeTemplate?.textLayout.startsWith("top") ? "top" : activeTemplate?.textLayout.startsWith("bottom") ? "bottom" : "middle";
  const effectiveAlign = textAlign || defaultAlign;
  const effectiveVpos = textVpos || defaultVpos;
  const effectiveStyle = textStyle || activeTemplate?.textStyle || "bold";

  // Prompt sent from the Craft Magic start screen: generate straight away.
  useEffect(() => {
    if (pendingRun.current && aiPrompt.trim()) { pendingRun.current = false; handleGenerateAI(); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [aiPrompt]);

  return (
    <div className="flex flex-col md:flex-row flex-1 overflow-hidden p-0 gap-0">

      <div className="ui-form w-full md:w-[400px] md:min-w-[400px] overflow-y-auto overflow-x-hidden py-[22px] px-[20px] md:px-[26px] pb-[36px] border-b md:border-b-0 md:border-r border-[rgba(255,255,255,0.04)] flex flex-col gap-[6px] max-h-[50vh] md:max-h-none">
        {aiMode ? (
          <>
            <div className="text-[14px] font-bold text-white mb-[1px]">Generate with Claude</div>
            <div className="text-[11.5px] text-[#475569] mb-[14px]">Trained on HighLevel brand. Describe what you want.</div>

            <div className="text-[12.5px] font-semibold tracking-[-0.1px] text-[#B4BFD0] mb-[6px]">Model</div>
            <div className="flex gap-[4px] p-[3px] mb-[12px] bg-[rgba(255,255,255,0.025)] rounded-[10px] border border-[rgba(255,255,255,0.05)]">
              {([
                { id: "claude-sonnet-4-6", label: "Sonnet 4.6", hint: "Fast" },
                { id: "claude-opus-4-6", label: "Opus 4.6", hint: "Smart" },
                { id: "claude-opus-4-7", label: "Opus 4.7", hint: "Best" },
              ] as const).map(m => (
                <button
                  key={m.id}
                  onClick={() => setAiModel(m.id)}
                  title={m.hint}
                  className={`flex-1 py-[7px] rounded-[7px] text-[10.5px] font-bold transition-all border-none cursor-pointer ${
                    aiModel === m.id ? "bg-[rgba(0,178,169,0.18)] text-[#17D94B]" : "bg-transparent text-[#64748B] hover:text-[#94A3B8]"
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <div className="text-[12.5px] font-semibold tracking-[-0.1px] text-[#B4BFD0] mb-[6px]">Format</div>
            <div className="grid grid-cols-4 gap-[6px] mb-[14px]">
              {AI_FORMATS.map(fmt => {
                const Icon = fmt.icon;
                const isActive = aiCategoryId === fmt.id;
                return (
                  <motion.button
                    key={fmt.id}
                    type="button"
                    onClick={() => {
                      setAiCategoryId(fmt.id);
                      setAiAspect(fmt.sizes[0].value);
                      // Size Pack only makes sense for the Social format
                      // (its 4 variants are social-media sizes). Auto-clear
                      // when switching to ads/email/presentation so the user
                      // doesn't accidentally generate social sizes for ads.
                      if (fmt.id !== "social") setAiSizePack(false);
                    }}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.97 }}
                    className={`flex flex-col items-center justify-center gap-[4px] py-[10px] px-[4px] rounded-[10px] cursor-pointer transition-all border ${
                      isActive
                        ? "bg-[rgba(23,217,75,0.14)] border-[rgba(23,217,75,0.55)] shadow-[0_0_20px_rgba(23,217,75,0.15)]"
                        : "bg-[rgba(255,255,255,0.04)] border-[rgba(255,255,255,0.10)] hover:bg-[rgba(255,255,255,0.07)] hover:border-[rgba(255,255,255,0.18)]"
                    }`}
                    style={{ outline: "none" }}
                  >
                    <Icon className={`w-[18px] h-[18px] ${isActive ? "text-[#17D94B]" : "text-[#94A3B8]"}`} />
                    <div className={`text-[10.5px] font-bold ${isActive ? "text-white" : "text-[#CBD5E1]"}`}>{fmt.name}</div>
                  </motion.button>
                );
              })}
            </div>

            <div className="text-[12.5px] font-semibold tracking-[-0.1px] text-[#B4BFD0] mb-[6px]">Creative Intensity</div>
            <div className="flex gap-[4px] p-[3px] mb-[14px] bg-[rgba(255,255,255,0.025)] rounded-[10px] border border-[rgba(255,255,255,0.05)]">
              {([
                { id: "safe", label: "Safe", hint: "Predictable, balanced layouts" },
                { id: "bold", label: "Bold", hint: "Editorial layouts, display type, craft details" },
                { id: "wild", label: "Wild", hint: "Standout art-directed graphic — Linear/Apple energy" },
              ] as const).map(c => (
                <button
                  key={c.id}
                  onClick={() => setAiCreativeMode(c.id)}
                  title={c.hint}
                  className={`flex-1 py-[7px] rounded-[7px] text-[10.5px] font-bold transition-all border-none cursor-pointer ${
                    aiCreativeMode === c.id
                      ? c.id === "wild"
                        ? "bg-[rgba(255,195,40,0.18)] text-[#FFC328]"
                        : c.id === "bold"
                        ? "bg-[rgba(40,150,251,0.18)] text-[#2896FB]"
                        : "bg-[rgba(0,178,169,0.18)] text-[#17D94B]"
                      : "bg-transparent text-[#64748B] hover:text-[#94A3B8]"
                  }`}
                >
                  {c.label}
                </button>
              ))}
            </div>

            {/* PROMPT FIRST — this is the main thing the user does, no scrolling required */}
            <div className="mb-[8px] text-[12.5px] font-semibold tracking-[-0.1px] text-[#B4BFD0]">
              {aiSlideCount > 1 ? "Overall Theme" : "Prompt"}
            </div>
            <textarea
              data-craft-prompt
              value={aiPrompt}
              onChange={(e) => setAiPrompt(e.target.value)}
              placeholder={aiSlideCount > 1
                ? "e.g. 'The Operator Era' — a 4-slide carousel about agencies switching to HighLevel. Dark editorial vibe, teal + yellow accents, bold display type."
                : "e.g. Launch graphic for our new AI Voice Agent — bold headline, glowing blue orb, capture-yellow accent badge"}
              rows={aiSlideCount > 1 ? 9 : 7}
              style={{ minHeight: aiSlideCount > 1 ? 200 : 160 }}
              className="w-full mb-[10px] py-[14px] px-[16px] bg-[rgba(0,0,0,0.15)] border border-[rgba(255,255,255,0.06)] rounded-[12px] font-['Poppins'] text-[12.5px] leading-[1.55] text-[#E2E8F0] outline-none focus:border-[rgba(0,178,169,0.3)] focus:bg-[rgba(0,0,0,0.25)] placeholder:text-[#475569] resize-y"
            />

            <button
              onClick={handleGenerateAI}
              disabled={!aiPrompt.trim() || aiLoading}
              className="mb-[14px] w-full flex items-center justify-center gap-[8px] py-[13px] px-[14px] rounded-[12px] text-[13px] font-bold border cursor-pointer transition-all disabled:cursor-not-allowed disabled:opacity-50"
              style={{
                background: aiLoading ? "rgba(0,178,169,0.08)" : "linear-gradient(135deg, rgba(0,178,169,0.25) 0%, rgba(40,150,251,0.2) 100%)",
                borderColor: "rgba(0,178,169,0.4)",
                color: "#17D94B",
              }}
            >
              {aiLoading ? (
                <><Loader2 className="w-[14px] h-[14px] animate-spin" /><span>Generating{aiSizePack && aiSlideCount === 1 ? " all sizes" : ""}…</span></>
              ) : (
                <><Sparkles className="w-[14px] h-[14px]" /><span>{aiSizePack && aiSlideCount === 1 ? "Generate Size Pack" : "Generate Design"}</span></>
              )}
            </button>

            {/* Prompt helpers — collapsed below the main flow but still above all config */}
            <details className="mb-[14px] group">
              <summary className="flex items-center gap-[6px] py-[6px] px-[10px] rounded-[8px] bg-[rgba(40,150,251,0.05)] border border-[rgba(40,150,251,0.18)] cursor-pointer text-[10.5px] font-bold uppercase tracking-[1.3px] text-[#2896FB] hover:bg-[rgba(40,150,251,0.1)] list-none [&::-webkit-details-marker]:hidden">
                <Sparkles className="w-[11px] h-[11px]" />
                Need help writing the prompt?
                <span className="ml-auto text-[#475569] group-open:rotate-90 transition-transform">›</span>
              </summary>
              <div className="mt-[8px] p-[12px] rounded-[10px] bg-[rgba(40,150,251,0.04)] border border-[rgba(40,150,251,0.18)]">
                <div className="grid grid-cols-[1fr_auto] gap-[6px] mb-[6px]">
                  <select
                    value={aiSuggestType}
                    onChange={(e) => setAiSuggestType(e.target.value)}
                    className="w-full py-[8px] pr-[28px] pl-[10px] bg-[rgba(0,0,0,0.25)] border border-[rgba(255,255,255,0.10)] rounded-[8px] font-inherit text-[11px] font-semibold text-white cursor-pointer outline-none appearance-none focus:border-[rgba(40,150,251,0.45)]"
                    disabled={aiSuggesting}
                  >
                    {PROMPT_TYPE_OPTIONS.map(opt => (
                      <option key={opt.id} value={opt.id} className="bg-[#0a1628]">{opt.label}</option>
                    ))}
                  </select>
                  <button
                    onClick={handleSuggestPrompt}
                    disabled={aiSuggesting}
                    className="flex items-center gap-[5px] py-[8px] px-[12px] rounded-[8px] text-[11px] font-bold border cursor-pointer transition-all disabled:cursor-not-allowed disabled:opacity-40 bg-[rgba(40,150,251,0.18)] border-[rgba(40,150,251,0.45)] text-[#7CC8FF] hover:bg-[rgba(40,150,251,0.28)]"
                  >
                    {aiSuggesting ? (<><Loader2 className="w-[11px] h-[11px] animate-spin" /><span>Thinking…</span></>) : (<><Sparkles className="w-[11px] h-[11px]" /><span>Write it for me</span></>)}
                  </button>
                </div>
                <input
                  type="text"
                  value={aiSuggestRough}
                  onChange={(e) => setAiSuggestRough(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); handleSuggestPrompt(); } }}
                  placeholder="Optional rough idea (e.g. 'AI calling launch', 'Black Friday 50% off')"
                  disabled={aiSuggesting}
                  className="w-full py-[8px] px-[10px] bg-[rgba(0,0,0,0.25)] border border-[rgba(255,255,255,0.08)] rounded-[8px] font-inherit text-[11px] text-[#E2E8F0] outline-none focus:border-[rgba(40,150,251,0.35)] placeholder:text-[#475569]"
                />
                {aiSuggestError && (<div className="text-[10px] text-[#FCA5A5] mt-[6px]">{aiSuggestError}</div>)}
                <div className="mt-[10px] pt-[10px] border-t border-[rgba(255,255,255,0.05)]">
                  <div className="text-[9.5px] font-bold uppercase tracking-[1.3px] text-[#17D94B] mb-[6px]">Or pick a starter</div>
                  <div className="flex flex-wrap gap-[5px]">
                    {STARTER_PROMPTS.map((s) => (
                      <button
                        key={s.label}
                        onClick={() => setAiPrompt(s.prompt)}
                        title={s.hint}
                        className="py-[4px] px-[9px] rounded-full text-[10px] font-semibold bg-[rgba(255,255,255,0.04)] border border-[rgba(255,255,255,0.08)] text-[#CBD5E1] hover:bg-[rgba(23,217,75,0.1)] hover:border-[rgba(23,217,75,0.4)] hover:text-[#17D94B] cursor-pointer transition-all"
                      >
                        {s.label}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </details>

            {aiSlideCount > 1 && (
              <div className="mb-[18px] p-[14px] rounded-[14px] bg-[rgba(23,217,75,0.03)] border border-[rgba(23,217,75,0.12)] flex flex-col gap-[14px]">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-[8px]">
                    <div className="w-[22px] h-[22px] flex items-center justify-center rounded-[6px] bg-[rgba(23,217,75,0.12)] border border-[rgba(23,217,75,0.3)]">
                      <LayoutGrid className="w-[12px] h-[12px] text-[#17D94B]" />
                    </div>
                    <span className="text-[12.5px] font-semibold tracking-[-0.1px] text-[#17D94B]">Per-Slide Prompts</span>
                  </div>
                  <span className="text-[9.5px] text-[#64748B]">Blank = Claude decides</span>
                </div>
                {aiSlidePrompts.map((p, i) => (
                  <div key={i} className="flex flex-col gap-[8px] pt-[4px]" style={i > 0 ? { borderTop: "1px dashed rgba(23,217,75,0.12)", paddingTop: "14px" } : undefined}>
                    <div className="flex items-center gap-[8px]">
                      <div className="w-[24px] h-[24px] flex items-center justify-center rounded-[6px] bg-[rgba(23,217,75,0.12)] border border-[rgba(23,217,75,0.3)] text-[11px] font-bold text-[#17D94B]">{i + 1}</div>
                      <span className="text-[12px] font-bold tracking-[0.02em] text-[#E2E8F0]">Slide {i + 1}</span>
                      <span className="text-[10px] text-[#64748B] ml-auto">{i === 0 ? "Hook" : i === aiSlidePrompts.length - 1 ? "CTA" : `Content ${i}`}</span>
                    </div>
                    <textarea
                      value={p}
                      onChange={(e) => setAiSlidePrompts(prev => prev.map((v, idx) => idx === i ? e.target.value : v))}
                      placeholder={i === 0 ? "Hook slide — bold headline that stops the scroll" : i === aiSlidePrompts.length - 1 ? "CTA slide — overlay headline, yellow CTA pill" : "Content card — one idea, one focal element"}
                      rows={4}
                      className="w-full py-[11px] px-[13px] bg-[rgba(0,0,0,0.25)] border border-[rgba(255,255,255,0.06)] rounded-[10px] font-['Poppins'] text-[12px] leading-[1.55] text-[#E2E8F0] outline-none focus:border-[rgba(23,217,75,0.35)] focus:bg-[rgba(0,0,0,0.35)] placeholder:text-[#475569] resize-y"
                    />
                  </div>
                ))}
              </div>
            )}

            <div className="mb-[14px] mt-[2px] flex items-center gap-[8px]">
              <div className="flex-1 h-px bg-[rgba(255,255,255,0.06)]" />
              <span className="text-[9.5px] font-bold uppercase tracking-[1.5px] text-[#475569]">Settings</span>
              <div className="flex-1 h-px bg-[rgba(255,255,255,0.06)]" />
            </div>

            <div className="text-[12.5px] font-semibold tracking-[-0.1px] text-[#B4BFD0] mb-[6px]">Size</div>
            <select
              value={aiAspect}
              onChange={(e) => setAiAspect(e.target.value)}
              className="w-full mb-[8px] py-[10px] pr-[38px] pl-[14px] bg-[rgba(255,255,255,0.025)] border border-[rgba(255,255,255,0.06)] rounded-[10px] font-inherit text-[12px] font-medium text-white cursor-pointer outline-none appearance-none focus:border-[rgba(0,178,169,0.3)]"
            >
              {(AI_FORMATS.find(f => f.id === aiCategoryId) ?? AI_FORMATS[0]).sizes.map(s => (
                <option key={s.value} value={s.value} className="bg-[#0a1628]">{s.label}</option>
              ))}
            </select>

            {/* Size Pack — opt-in. Only meaningful for single-frame Social
                designs (the 4 variants are social-media sizes) that route to
                a deterministic template (no overlaps in any size). Hidden for
                ads/email/presentation where the sizes wouldn't apply. */}
            {aiSlideCount === 1 && aiCategoryId === "social" && (
              <label
                className={`mb-[10px] flex items-start gap-[10px] p-[10px] rounded-[10px] border cursor-pointer transition-all ${
                  aiSizePack
                    ? "bg-[rgba(23,217,75,0.08)] border-[rgba(23,217,75,0.45)]"
                    : "bg-[rgba(255,255,255,0.025)] border-[rgba(255,255,255,0.06)] hover:bg-[rgba(255,255,255,0.04)]"
                }`}
              >
                <input
                  type="checkbox"
                  checked={aiSizePack}
                  onChange={(e) => setAiSizePack(e.target.checked)}
                  className="mt-[2px] w-[14px] h-[14px] cursor-pointer accent-[#17D94B]"
                />
                <div className="flex-1 min-w-0">
                  <div className={`text-[11.5px] font-bold leading-tight ${aiSizePack ? "text-[#17D94B]" : "text-white"}`}>
                    Size Pack — all 4 sizes at once
                  </div>
                  <div className="text-[10.5px] text-[#94A3B8] leading-snug mt-[2px]">
                    Square · Portrait · Story · Landscape. Same design, perfect in every size, no overlaps.
                  </div>
                </div>
              </label>
            )}
            {aiSlides.length > 0 && aiGeneratedAspect && aiGeneratedAspect !== aiAspect && (
              <button
                onClick={handleReflowToSize}
                disabled={aiReflowing}
                className="w-full mb-[12px] flex items-center justify-center gap-[6px] py-[9px] px-[12px] rounded-[10px] text-[11px] font-bold border cursor-pointer transition-all disabled:cursor-not-allowed disabled:opacity-50 bg-[rgba(255,195,40,0.10)] border-[rgba(255,195,40,0.45)] text-[#FFC328] hover:bg-[rgba(255,195,40,0.18)]"
              >
                {aiReflowing ? (<><Loader2 className="w-[12px] h-[12px] animate-spin" /><span>Reflowing to {aiAspect}…</span></>) : (<><Sparkles className="w-[12px] h-[12px]" /><span>Reflow design → {aiAspect}</span></>)}
              </button>
            )}

            <div className="grid grid-cols-2 gap-[10px] mb-[14px]">
              <div>
                <div className="text-[12.5px] font-semibold tracking-[-0.1px] text-[#B4BFD0] mb-[6px]">Scene</div>
                <select
                  value={aiSceneId}
                  onChange={(e) => setAiSceneId(e.target.value)}
                  className="w-full py-[10px] pr-[28px] pl-[12px] bg-[rgba(255,255,255,0.025)] border border-[rgba(255,255,255,0.06)] rounded-[10px] font-inherit text-[12px] font-medium text-white cursor-pointer outline-none appearance-none focus:border-[rgba(0,178,169,0.3)]"
                >
                  {DESIGN_SCENES.map(s => (
                    <option key={s.id} value={s.id} className="bg-[#0a1628]">{s.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <div className="text-[12.5px] font-semibold tracking-[-0.1px] text-[#B4BFD0] mb-[6px]">Slides</div>
                <div className="flex items-center gap-[6px] py-[5px] pl-[6px] pr-[6px] bg-[rgba(255,255,255,0.025)] border border-[rgba(255,255,255,0.06)] rounded-[10px]">
                  <button
                    onClick={() => setAiSlideCount(c => Math.max(1, c - 1))}
                    disabled={aiSlideCount <= 1 || aiLoading}
                    className="w-[26px] h-[26px] flex items-center justify-center rounded-[6px] bg-[rgba(255,255,255,0.04)] text-[#94A3B8] hover:bg-[rgba(255,255,255,0.08)] hover:text-white disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer text-[14px] font-bold"
                  >−</button>
                  <div className="flex-1 text-center text-[13px] font-bold text-white">
                    {aiSlideCount}
                    {aiSlideCount > 1 && <span className="ml-[4px] text-[10px] font-medium text-[#17D94B]">carousel</span>}
                  </div>
                  <button
                    onClick={() => setAiSlideCount(c => Math.min(10, c + 1))}
                    disabled={aiSlideCount >= 10 || aiLoading}
                    className="w-[26px] h-[26px] flex items-center justify-center rounded-[6px] bg-[rgba(255,255,255,0.04)] text-[#94A3B8] hover:bg-[rgba(255,255,255,0.08)] hover:text-white disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer text-[14px] font-bold"
                  >+</button>
                </div>
              </div>
            </div>

            <div className="text-[12.5px] font-semibold tracking-[-0.1px] text-[#B4BFD0] mb-[6px]">Brand Assets</div>
            <div className="flex flex-col gap-[6px] mb-[14px]">
              <label className="flex items-center gap-[10px] py-[8px] px-[12px] bg-[rgba(255,255,255,0.025)] border border-[rgba(255,255,255,0.06)] rounded-[10px] cursor-pointer hover:bg-[rgba(255,255,255,0.04)]">
                <input
                  type="checkbox"
                  checked={aiIncludeLogo}
                  onChange={(e) => setAiIncludeLogo(e.target.checked)}
                  className="w-[14px] h-[14px] accent-[#00B2A9]"
                />
                <span className="text-[12px] font-semibold text-[#E2E8F0]">HighLevel logo</span>
                <span className="ml-auto text-[10px] text-[#475569]">corner</span>
              </label>
            </div>

            {aiIncludeLogo && (
              <>
                <div className="text-[12.5px] font-semibold tracking-[-0.1px] text-[#B4BFD0] mb-[6px]">Logo Variant</div>
                <div className="relative flex p-[3px] mb-[14px] bg-[rgba(0,0,0,0.25)] border border-[rgba(255,255,255,0.05)] rounded-[10px]">
                  {(() => {
                    const activeIndex = Math.max(0, LOGO_VARIANTS.findIndex(l => l.id === aiLogoId));
                    return (
                      <div
                        className="absolute top-[3px] bottom-[3px] rounded-[8px] transition-all duration-200 ease-out"
                        style={{
                          left: `calc(${activeIndex * 50}% + 3px)`,
                          width: "calc(50% - 6px)",
                          background: "linear-gradient(135deg, rgba(0,178,169,0.22), rgba(40,150,251,0.18))",
                          border: "1px solid rgba(0,178,169,0.35)",
                          boxShadow: "0 4px 16px rgba(0,178,169,0.15)",
                        }}
                      />
                    );
                  })()}
                  {LOGO_VARIANTS.map(variant => {
                    const isActive = aiLogoId === variant.id;
                    const tileBg = variant.recommendedOn === "light" ? "#F8FAFC" : "#0B1426";
                    return (
                      <button
                        key={variant.id}
                        onClick={() => setAiLogoId(variant.id)}
                        title={variant.description}
                        className="relative z-[2] flex-1 flex items-center justify-center gap-[8px] py-[8px] px-[10px] rounded-[8px] cursor-pointer transition-colors bg-transparent border-none"
                      >
                        <div
                          className="flex-shrink-0 w-[40px] h-[26px] rounded-[4px] flex items-center justify-center overflow-hidden"
                          style={{ background: tileBg }}
                        >
                          <img src={variant.file} alt={variant.name} className="max-w-[82%] max-h-[80%] object-contain" />
                        </div>
                        <span className={`text-[11px] font-bold tracking-[0.02em] transition-colors ${isActive ? "text-[#17D94B]" : "text-[#64748B]"}`}>
                          {variant.recommendedOn === "dark" ? "Light" : "Dark"}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </>
            )}

            {/* Custom Item upload (humans are auto-generated server-side from the prompt) */}
            <div className="text-[12.5px] font-semibold tracking-[-0.1px] text-[#B4BFD0] mb-[6px]">Photo Assets</div>
            <div className="text-[9.5px] text-[#17D94B] mb-[8px]">Mention a person in your prompt → a photo-real human is auto-generated with Nano Banana Pro.</div>
            <div className="flex flex-col gap-[8px] mb-[14px]">
              {/* Custom item row */}
              <div className="p-[10px] bg-[rgba(255,255,255,0.025)] border border-[rgba(255,255,255,0.06)] rounded-[10px]">
                <div className="flex items-center gap-[10px]">
                  <input
                    type="checkbox"
                    checked={aiCustomItemInclude}
                    onChange={(e) => setAiCustomItemInclude(e.target.checked)}
                    disabled={!aiCustomItemImage}
                    className="w-[14px] h-[14px] accent-[#00B2A9] disabled:opacity-30"
                  />
                  <div className="flex flex-col gap-[2px]">
                    <span className="text-[12px] font-semibold text-[#E2E8F0]">Custom Item / Product</span>
                    <span className="text-[9.5px] text-[#64748B]">Upload an image to feature in the design</span>
                  </div>
                  <label className="ml-auto flex items-center gap-[5px] py-[5px] px-[10px] rounded-[6px] text-[10px] font-bold border cursor-pointer bg-[rgba(23,217,75,0.08)] border-[rgba(23,217,75,0.3)] text-[#17D94B] hover:bg-[rgba(23,217,75,0.16)]">
                    <span>{aiCustomItemImage ? "Replace" : "Upload"}</span>
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleCustomItemUpload(e.target.files?.[0])}
                      className="hidden"
                    />
                  </label>
                </div>
                {aiCustomItemImage && (
                  <div className="mt-[10px] flex gap-[10px] items-start">
                    <div className="relative w-[64px] h-[64px] shrink-0">
                      <img src={aiCustomItemImage} alt="Custom item" className="w-[64px] h-[64px] rounded-[8px] object-contain bg-[rgba(0,0,0,0.3)] border border-[rgba(255,255,255,0.08)]" style={{ backgroundImage: "linear-gradient(45deg, rgba(255,255,255,0.04) 25%, transparent 25%, transparent 75%, rgba(255,255,255,0.04) 75%), linear-gradient(45deg, rgba(255,255,255,0.04) 25%, transparent 25%, transparent 75%, rgba(255,255,255,0.04) 75%)", backgroundSize: "10px 10px", backgroundPosition: "0 0, 5px 5px" }} />
                      {aiRemovingBg && (
                        <div className="absolute inset-0 flex flex-col items-center justify-center gap-[3px] rounded-[8px] bg-[rgba(11,20,38,0.85)] backdrop-blur-sm border border-[rgba(40,150,251,0.3)]">
                          <Wand2 className="w-[14px] h-[14px] text-[#2896FB] animate-pulse" />
                          <span className="text-[7.5px] tracking-[0.1em] uppercase text-[#2896FB] font-bold">Cutting</span>
                        </div>
                      )}
                    </div>
                    <div className="flex-1 flex flex-col gap-[4px]">
                      <textarea
                        value={aiCustomItemDescription}
                        onChange={(e) => setAiCustomItemDescription(e.target.value)}
                        rows={2}
                        placeholder="What is this? (e.g. 'Our new HighLevel Voice Agent dashboard')"
                        className="w-full py-[6px] px-[8px] bg-[rgba(0,0,0,0.2)] border border-[rgba(255,255,255,0.06)] rounded-[6px] text-[10.5px] text-[#CBD5E1] outline-none focus:border-[rgba(23,217,75,0.3)] resize-y"
                      />
                      <button
                        onClick={() => { setAiCustomItemImage(""); setAiCustomItemDescription(""); setAiCustomItemInclude(false); }}
                        className="self-start text-[9.5px] text-[#64748B] hover:text-[#94A3B8] cursor-pointer"
                      >Remove</button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {aiError && (
              <div className="mt-[10px] py-[10px] px-[12px] rounded-[10px] text-[11.5px] text-[#FCA5A5] bg-[rgba(239,68,68,0.08)] border border-[rgba(239,68,68,0.25)]">
                {aiError}
              </div>
            )}

            {aiHtml && (
              <div className="mt-[16px] flex flex-col gap-[8px]">
                {/* Size Pack switcher — only shown when the response carried multiple
                    aspect variants. Each thumb swaps the preview to that size. */}
                {aiSizePackResults.length > 1 && (
                  <div className="py-[10px] px-[10px] rounded-[10px] bg-[rgba(23,217,75,0.06)] border border-[rgba(23,217,75,0.22)]">
                    <div className="flex items-center justify-between mb-[8px]">
                      <div className="flex items-center gap-[6px] text-[12.5px] font-semibold tracking-[-0.1px] text-[#17D94B]">
                        <Sparkles className="w-[11px] h-[11px]" />
                        Size Pack
                      </div>
                      <button
                        onClick={handleDownloadAllSizes}
                        disabled={aiSizePackDownloading}
                        className="flex items-center gap-[5px] py-[5px] px-[10px] rounded-[7px] text-[10.5px] font-bold bg-[rgba(0,178,169,0.14)] border border-[rgba(0,178,169,0.4)] text-[#17D94B] hover:bg-[rgba(0,178,169,0.22)] cursor-pointer transition-all disabled:opacity-50 disabled:cursor-wait"
                      >
                        {aiSizePackDownloading ? (
                          <><Loader2 className="w-[11px] h-[11px] animate-spin" />Zipping…</>
                        ) : (
                          <>Download all {aiSizePackResults.length} as ZIP</>
                        )}
                      </button>
                    </div>
                    <div className="grid grid-cols-4 gap-[6px]">
                      {aiSizePackResults.map((v, i) => {
                        const active = i === aiSizePackIndex;
                        // Tiny visual proxy of the aspect ratio so the user can
                        // see at a glance what each thumb represents.
                        const ratio = v.W / v.H;
                        const previewMaxW = 36;
                        const previewMaxH = 36;
                        const pw = ratio >= 1 ? previewMaxW : Math.round(previewMaxH * ratio);
                        const ph = ratio >= 1 ? Math.round(previewMaxW / ratio) : previewMaxH;
                        return (
                          <button
                            key={v.aspect}
                            onClick={() => handlePickSizePackVariant(i)}
                            title={`${v.label} — ${v.W}×${v.H}`}
                            className={`group flex flex-col items-center gap-[4px] py-[8px] px-[6px] rounded-[8px] border cursor-pointer transition-all ${
                              active
                                ? "bg-[rgba(23,217,75,0.18)] border-[#17D94B]"
                                : "bg-[rgba(255,255,255,0.03)] border-[rgba(255,255,255,0.08)] hover:bg-[rgba(255,255,255,0.07)] hover:border-[rgba(23,217,75,0.4)]"
                            }`}
                          >
                            <div className="h-[40px] flex items-center justify-center">
                              <div
                                style={{ width: pw, height: ph }}
                                className={`rounded-[3px] border ${
                                  active ? "bg-[rgba(23,217,75,0.35)] border-[#17D94B]" : "bg-[rgba(148,163,184,0.18)] border-[rgba(148,163,184,0.35)] group-hover:border-[rgba(23,217,75,0.45)]"
                                }`}
                              />
                            </div>
                            <div className={`text-[9.5px] font-bold leading-tight ${active ? "text-[#17D94B]" : "text-[#CBD5E1]"}`}>
                              {v.label}
                            </div>
                            <div className="text-[8.5px] text-[#64748B] leading-tight">{v.W}×{v.H}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
                {aiSlides.length > 1 && (
                  <div className="flex items-center justify-between py-[8px] px-[10px] rounded-[10px] bg-[rgba(23,217,75,0.06)] border border-[rgba(23,217,75,0.18)]">
                    <button
                      onClick={() => setAiSlideIndex(i => Math.max(0, i - 1))}
                      disabled={aiSlideIndex === 0}
                      className="w-[26px] h-[26px] flex items-center justify-center rounded-[6px] bg-[rgba(255,255,255,0.05)] text-[#17D94B] hover:bg-[rgba(255,255,255,0.1)] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer text-[14px] font-bold"
                    >‹</button>
                    <div className="flex items-center gap-[5px]">
                      {aiSlides.map((_, i) => (
                        <button
                          key={i}
                          onClick={() => setAiSlideIndex(i)}
                          className={`transition-all rounded-full cursor-pointer ${i === aiSlideIndex ? "w-[18px] h-[6px] bg-[#17D94B]" : "w-[6px] h-[6px] bg-[rgba(23,217,75,0.3)] hover:bg-[rgba(23,217,75,0.5)]"}`}
                          title={`Slide ${i + 1}`}
                        />
                      ))}
                    </div>
                    <button
                      onClick={() => setAiSlideIndex(i => Math.min(aiSlides.length - 1, i + 1))}
                      disabled={aiSlideIndex >= aiSlides.length - 1}
                      className="w-[26px] h-[26px] flex items-center justify-center rounded-[6px] bg-[rgba(255,255,255,0.05)] text-[#17D94B] hover:bg-[rgba(255,255,255,0.1)] disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer text-[14px] font-bold"
                    >›</button>
                  </div>
                )}
                <button
                  onClick={handleAIOpen}
                  className="w-full flex items-center justify-center gap-[8px] py-[10px] px-[14px] rounded-[10px] text-[12px] font-semibold bg-[rgba(255,255,255,0.04)] border border-[rgba(255,255,255,0.08)] text-[#E2E8F0] hover:bg-[rgba(255,255,255,0.07)] cursor-pointer transition-all"
                >
                  <ExternalLink className="w-[13px] h-[13px]" />
                  Open {aiSlides.length > 1 ? `slide ${aiSlideIndex + 1}` : ""} in new tab
                </button>
                <div className="grid grid-cols-3 gap-[6px]">
                  {([
                    { id: "png", label: "PNG" },
                    { id: "jpeg", label: "JPEG" },
                    { id: "pdf", label: "PDF" },
                  ] as const).map(opt => (
                    <button
                      key={opt.id}
                      onClick={() => opt.id === "pdf" ? handleAIDownloadPdf() : handleAIDownloadImage(opt.id)}
                      disabled={!!aiExporting}
                      className="flex items-center justify-center gap-[6px] py-[10px] rounded-[10px] text-[11.5px] font-bold bg-[rgba(0,178,169,0.1)] border border-[rgba(0,178,169,0.3)] text-[#17D94B] hover:bg-[rgba(0,178,169,0.18)] cursor-pointer transition-all disabled:opacity-50 disabled:cursor-wait"
                    >
                      {aiExporting === opt.id ? (
                        <Loader2 className="w-[12px] h-[12px] animate-spin" />
                      ) : (
                        <DownloadIcon className="w-[12px] h-[12px]" />
                      )}
                      {opt.label}
                    </button>
                  ))}
                </div>
                {aiSlides.length > 1 && (
                  <div className="grid grid-cols-2 gap-[6px]">
                    <button
                      onClick={handleAIDownloadAllPng}
                      disabled={!!aiExporting}
                      className="flex items-center justify-center gap-[6px] py-[10px] rounded-[10px] text-[11.5px] font-bold bg-[rgba(40,150,251,0.1)] border border-[rgba(40,150,251,0.3)] text-[#7CC8FF] hover:bg-[rgba(40,150,251,0.18)] cursor-pointer transition-all disabled:opacity-50 disabled:cursor-wait"
                    >
                      {aiExporting === "png" && aiExportAllProgress ? (
                        <><Loader2 className="w-[12px] h-[12px] animate-spin" />{aiExportAllProgress.done}/{aiExportAllProgress.total}</>
                      ) : (
                        <><DownloadIcon className="w-[12px] h-[12px]" />All PNGs</>
                      )}
                    </button>
                    <button
                      onClick={handleAIDownloadAllPdf}
                      disabled={!!aiExporting}
                      className="flex items-center justify-center gap-[6px] py-[10px] rounded-[10px] text-[11.5px] font-bold bg-[rgba(255,195,40,0.1)] border border-[rgba(255,195,40,0.3)] text-[#FFC328] hover:bg-[rgba(255,195,40,0.18)] cursor-pointer transition-all disabled:opacity-50 disabled:cursor-wait"
                    >
                      {aiExporting === "pdf" && aiExportAllProgress ? (
                        <><Loader2 className="w-[12px] h-[12px] animate-spin" />{aiExportAllProgress.done}/{aiExportAllProgress.total}</>
                      ) : (
                        <><DownloadIcon className="w-[12px] h-[12px]" />All as PDF</>
                      )}
                    </button>
                  </div>
                )}
                <button
                  onClick={handleAIDownloadHtml}
                  className="w-full flex items-center justify-center gap-[8px] py-[8px] px-[14px] rounded-[10px] text-[11px] font-semibold bg-transparent border border-[rgba(255,255,255,0.06)] text-[#64748B] hover:bg-[rgba(255,255,255,0.03)] hover:text-[#94A3B8] cursor-pointer transition-all"
                >
                  <DownloadIcon className="w-[12px] h-[12px]" />
                  Download HTML source {aiSlides.length > 1 ? `(slide ${aiSlideIndex + 1})` : ""}
                </button>
                <div className="text-[10.5px] text-[#475569] text-center mt-[2px]">Exports render at native canvas resolution.</div>
              </div>
            )}
          </>
        ) : (
        <>
        <div className="text-[14px] font-bold text-white mb-[1px]">Create something new</div>
        <div className="text-[11.5px] text-[#475569] mb-[16px]">Pick a format, size, then a template.</div>

        <div className="flex gap-[8px] mb-[16px] overflow-x-auto sidebar-scroll">
          {CATEGORIES.map(cat => {
            const Icon = cat.icon;
            const isActive = activeCategory.id === cat.id;
            return (
              <motion.div
                key={cat.id}
                onClick={() => handleCategoryChange(cat)}
                whileHover={{ y: isActive ? 0 : -2 }}
                whileTap={{ scale: 0.97 }}
                className={`flex-1 min-w-[70px] flex flex-col items-center gap-[8px] pt-[14px] px-[8px] pb-[12px] bg-[rgba(255,255,255,0.015)] border rounded-[12px] cursor-pointer transition-all duration-300 relative overflow-hidden
                  ${isActive
                    ? 'border-[rgba(0,178,169,0.25)] bg-[rgba(255,255,255,0.025)] shadow-[0_6px_24px_rgba(0,0,0,0.2)]'
                    : 'border-[rgba(255,255,255,0.04)] hover:bg-[rgba(255,255,255,0.03)] hover:border-[rgba(255,255,255,0.07)]'
                  }`}
              >
                {isActive && <div className="absolute bottom-0 left-[20%] right-[20%] h-[2px] bg-[#00B2A9]" />}
                <div className={`w-[36px] h-[36px] rounded-[10px] border flex items-center justify-center transition-all
                  ${isActive ? 'bg-[rgba(0,178,169,0.1)] border-[rgba(0,178,169,0.2)]' : 'bg-[rgba(255,255,255,0.03)] border-[rgba(255,255,255,0.04)]'}`}>
                  <Icon className={`w-[16px] h-[16px] ${isActive ? 'text-[#00B2A9]' : 'text-[#64748B]'}`} />
                </div>
                <div className={`text-[11px] font-semibold ${isActive ? 'text-white' : 'text-[#64748B]'}`}>{cat.name}</div>
              </motion.div>
            );
          })}
        </div>

        <div className="mb-[14px]">
          <select
            value={activeSize.id}
            onChange={(e) => setActiveSize(activeCategory.sizes.find(s => s.id === e.target.value) || activeCategory.sizes[0])}
            className="w-full py-[10px] pr-[38px] pl-[14px] bg-[rgba(255,255,255,0.025)] border border-[rgba(255,255,255,0.06)] rounded-[10px] font-inherit text-[12px] font-medium text-white cursor-pointer outline-none appearance-none focus:border-[rgba(0,178,169,0.3)] bg-[url('data:image/svg+xml,%3Csvg_xmlns=%22http://www.w3.org/2000/svg%22_width=%2212%22_height=%2212%22_viewBox=%220_0_24_24%22_fill=%22none%22_stroke=%22rgba(255,255,255,0.3)%22_stroke-width=%222%22%3E%3Cpolyline_points=%226_9_12_15_18_9%22/%3E%3C/svg%3E')] bg-no-repeat bg-[position:right_14px_center]"
          >
            {activeCategory.sizes.map(size => (
              <option key={size.id} value={size.id} className="bg-[#0a1628] text-white">{size.name}</option>
            ))}
          </select>
        </div>

        <div className="text-[12.5px] font-semibold tracking-[-0.1px] text-[#B4BFD0] mb-[10px]">Choose a style</div>

        <div className="grid grid-cols-2 gap-[10px] pb-[4px]">
          <AnimatePresence mode="popLayout">
            {filtered.map((tpl, i) => {
              const isActive = activeTemplate?.id === tpl.id;
              return (
                <motion.div
                  key={tpl.id}
                  layout
                  initial={{ opacity: 0, y: 12, scale: 0.97 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  transition={{ delay: i * 0.04, duration: 0.35, ease: "easeOut" }}
                  onClick={() => handleTemplateSelect(tpl)}
                  whileHover={{ y: isActive ? 0 : -4, scale: isActive ? 1 : 1.03 }}
                  className={`rounded-[12px] overflow-hidden bg-[rgba(255,255,255,0.015)] border cursor-pointer transition-shadow duration-300 relative
                    ${isActive
                      ? 'border-[rgba(0,178,169,0.35)] shadow-[0_8px_32px_rgba(0,0,0,0.3),0_0_24px_rgba(0,178,169,0.12)]'
                      : 'border-[rgba(255,255,255,0.04)] hover:border-[rgba(255,255,255,0.08)] hover:shadow-[0_16px_40px_rgba(0,0,0,0.35)]'}`}
                >
                  <div
                    className="w-full max-h-[180px] relative overflow-hidden"
                    style={{ aspectRatio: activeSize.ratio }}
                  >
                    {renderPreviewContent(tpl, tpl.headline, tpl.subtext, true)}
                  </div>
                  <div className="py-[8px] px-[10px] flex items-center justify-between bg-[rgba(255,255,255,0.02)]">
                    <div className={`text-[10px] font-semibold ${isActive ? 'text-[rgba(0,178,169,0.8)]' : 'text-[#7B8BA5]'}`}>{tpl.name}</div>
                    <div className="text-[9px] text-[#475569] bg-[rgba(255,255,255,0.03)] px-[6px] py-[2px] rounded-[4px]">{tpl.tag}</div>
                  </div>
                </motion.div>
              );
            })}
          </AnimatePresence>
        </div>

        {activeTemplate && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="flex flex-col gap-[10px] mt-[16px] pt-[16px] border-t border-[rgba(255,255,255,0.04)]"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-[6px]">
                <Bot className="w-[12px] h-[12px] text-[#00B2A9]" />
                <span className="text-[12.5px] font-semibold tracking-[-0.1px] text-[#B4BFD0]">Highly Mascot</span>
              </div>
              {selectedHighly && (
                <motion.button
                  onClick={() => setSelectedHighly(null)}
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  className="text-[9px] text-[#5A6B80] hover:text-[#FF6B6B] cursor-pointer transition-colors flex items-center gap-[3px]"
                >
                  <X className="w-[9px] h-[9px]" />
                  Remove
                </motion.button>
              )}
            </div>
            <div className="grid grid-cols-5 gap-[6px]">
              {HIGHLY_POSES.map((pose) => (
                <motion.button
                  key={pose.id}
                  onClick={() => setSelectedHighly(selectedHighly === pose.id ? null : pose.id)}
                  whileHover={{ scale: 1.08, y: -2 }}
                  whileTap={{ scale: 0.95 }}
                  className={`relative aspect-square rounded-[10px] border overflow-hidden cursor-pointer transition-all duration-200 group
                    ${selectedHighly === pose.id
                      ? 'border-[#00B2A9] bg-[rgba(0,178,169,0.1)] ring-[2px] ring-[#00B2A9] ring-offset-[2px] ring-offset-[#0A1628]'
                      : 'border-[rgba(255,255,255,0.06)] bg-[rgba(255,255,255,0.02)] hover:border-[rgba(0,178,169,0.2)] hover:bg-[rgba(0,178,169,0.04)]'
                    }`}
                  title={pose.name}
                >
                  <img src={pose.image} alt={pose.name} className="w-full h-full object-contain p-[3px]" />
                  {selectedHighly === pose.id && (
                    <div className="absolute top-[1px] right-[1px] w-[12px] h-[12px] rounded-full bg-[#00B2A9] flex items-center justify-center">
                      <Check className="w-[7px] h-[7px] text-white" />
                    </div>
                  )}
                  <div className="absolute inset-x-0 bottom-0 bg-[rgba(0,0,0,0.75)] py-[1px] opacity-0 group-hover:opacity-100 transition-opacity">
                    <div className="text-[6px] text-white text-center truncate px-[2px]">{pose.name}</div>
                  </div>
                </motion.button>
              ))}
            </div>

            {selectedHighly && (
              <div className="flex flex-col gap-[4px] mt-[4px]">
                <div className="flex items-center gap-[4px]">
                  <Move className="w-[10px] h-[10px] text-[#64748B]" />
                  <span className="text-[9px] text-[#64748B]">Drag on preview to move</span>
                </div>
                <div className="flex items-center gap-[8px]">
                  <span className="text-[9px] text-[#64748B] w-[28px]">Size</span>
                  <input
                    type="range"
                    min={20}
                    max={100}
                    value={mascotScale}
                    onChange={(e) => setMascotScale(Number(e.target.value))}
                    className="flex-1 h-[3px] appearance-none bg-[rgba(255,255,255,0.08)] rounded-full outline-none [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-[12px] [&::-webkit-slider-thumb]:h-[12px] [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[#00B2A9] [&::-webkit-slider-thumb]:cursor-pointer"
                  />
                  <span className="text-[9px] text-[#64748B] w-[24px] text-right">{mascotScale}%</span>
                </div>
              </div>
            )}
          </motion.div>
        )}

        {activeTemplate && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            className="flex flex-col gap-[10px] mt-[16px] pt-[16px] border-t border-[rgba(255,255,255,0.04)]"
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-[6px]">
                <ImageIcon className="w-[12px] h-[12px] text-[#2896FB]" />
                <span className="text-[12.5px] font-semibold tracking-[-0.1px] text-[#B4BFD0]">Your Photo</span>
              </div>
              {uploadedPhoto && (
                <motion.button
                  onClick={() => { setUploadedPhoto(null); setBgRemoved(false); if (fileInputRef.current) fileInputRef.current.value = ""; }}
                  whileHover={{ scale: 1.1 }}
                  whileTap={{ scale: 0.9 }}
                  className="text-[9px] text-[#5A6B80] hover:text-[#FF6B6B] cursor-pointer transition-colors flex items-center gap-[3px]"
                >
                  <X className="w-[9px] h-[9px]" />
                  Remove
                </motion.button>
              )}
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              onChange={handlePhotoUpload}
              className="hidden"
            />

            {uploadedPhoto ? (
              <div className="flex flex-col gap-[6px]">
                <div className="relative w-full h-[60px] rounded-[8px] overflow-hidden border border-[rgba(255,255,255,0.06)] bg-[rgba(255,255,255,0.02)]">
                  <img src={uploadedPhoto} alt="Uploaded" className="w-full h-full object-contain" />
                </div>
                <div className="flex items-center gap-[4px]">
                  <Move className="w-[10px] h-[10px] text-[#64748B]" />
                  <span className="text-[9px] text-[#64748B]">Drag on preview to move</span>
                </div>
                <div className="flex items-center gap-[8px]">
                  <span className="text-[9px] text-[#64748B] w-[28px]">Size</span>
                  <input
                    type="range"
                    min={10}
                    max={100}
                    value={photoScale}
                    onChange={(e) => setPhotoScale(Number(e.target.value))}
                    className="flex-1 h-[3px] appearance-none bg-[rgba(255,255,255,0.08)] rounded-full outline-none [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-[12px] [&::-webkit-slider-thumb]:h-[12px] [&::-webkit-slider-thumb]:rounded-full [&::-webkit-slider-thumb]:bg-[#2896FB] [&::-webkit-slider-thumb]:cursor-pointer"
                  />
                  <span className="text-[9px] text-[#64748B] w-[24px] text-right">{photoScale}%</span>
                </div>
                <div className="flex gap-[6px]">
                  <motion.button
                    onClick={() => fileInputRef.current?.click()}
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="flex-1 py-[7px] bg-[rgba(255,255,255,0.03)] border border-[rgba(255,255,255,0.06)] rounded-[8px] text-[10px] font-medium text-[#64748B] cursor-pointer hover:border-[rgba(40,150,251,0.2)] hover:text-[#2896FB] transition-all"
                  >
                    Change Photo
                  </motion.button>
                  <motion.button
                    onClick={handleRemoveBackground}
                    disabled={isRemovingBg || bgRemoved}
                    whileHover={{ scale: isRemovingBg || bgRemoved ? 1 : 1.02 }}
                    whileTap={{ scale: isRemovingBg || bgRemoved ? 1 : 0.98 }}
                    className={`flex-1 py-[7px] flex items-center justify-center gap-[5px] rounded-[8px] text-[10px] font-medium cursor-pointer transition-all border
                      ${bgRemoved
                        ? 'bg-[rgba(0,178,169,0.08)] border-[rgba(0,178,169,0.2)] text-[#00B2A9] cursor-default'
                        : isRemovingBg
                          ? 'bg-[rgba(255,255,255,0.03)] border-[rgba(255,255,255,0.06)] text-[#64748B] cursor-wait'
                          : 'bg-[rgba(255,255,255,0.03)] border-[rgba(255,255,255,0.06)] text-[#64748B] hover:border-[rgba(0,178,169,0.25)] hover:text-[#00B2A9] hover:bg-[rgba(0,178,169,0.04)]'
                      }`}
                  >
                    {isRemovingBg ? (
                      <>
                        <Loader2 className="w-[10px] h-[10px] animate-spin" />
                        Removing...
                      </>
                    ) : bgRemoved ? (
                      <>
                        <Check className="w-[10px] h-[10px]" />
                        BG Removed
                      </>
                    ) : (
                      <>
                        <Eraser className="w-[10px] h-[10px]" />
                        Remove BG
                      </>
                    )}
                  </motion.button>
                </div>
                <PhotoroomLink />
              </div>
            ) : (
              <motion.button
                onClick={() => fileInputRef.current?.click()}
                whileHover={{ scale: 1.02, y: -1 }}
                whileTap={{ scale: 0.98 }}
                className="w-full py-[14px] flex flex-col items-center gap-[6px] bg-[rgba(255,255,255,0.02)] border border-dashed border-[rgba(255,255,255,0.08)] rounded-[10px] cursor-pointer hover:border-[rgba(40,150,251,0.25)] hover:bg-[rgba(40,150,251,0.03)] transition-all"
              >
                <Upload className="w-[16px] h-[16px] text-[#475569]" />
                <span className="text-[10px] text-[#475569]">Upload a photo or logo</span>
              </motion.button>
            )}
          </motion.div>
        )}

        {activeTemplate && (
          <div className="mt-auto pt-[16px]">
            <DownloadButton onExport={handleExport} isExporting={isExporting} label="Download Current" />
          </div>
        )}
        </>
        )}
      </div>

      <LivePreview>
        <div className="flex-1 flex items-center justify-center relative overflow-hidden w-full">
          {aiMode ? (
            aiLoading ? (
              <div
                className="relative w-full max-w-[600px] mx-auto overflow-hidden rounded-[12px]"
                style={{
                  aspectRatio: aiAspectRatio,
                  boxShadow: "0 8px 50px rgba(0,0,0,0.4)",
                  background: "radial-gradient(120% 80% at 30% 20%, #142244 0%, #0B1426 60%, #060B18 100%)",
                  border: "1px solid rgba(23,217,75,0.18)",
                }}
              >
                {/* Breathing mesh background — same shape on every aspect */}
                <motion.div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background:
                      "radial-gradient(50% 50% at 30% 30%, rgba(40,150,251,0.32), transparent 70%), radial-gradient(50% 50% at 70% 70%, rgba(23,217,75,0.28), transparent 70%), radial-gradient(40% 40% at 50% 50%, rgba(255,195,40,0.18), transparent 70%)",
                    filter: "blur(8px)",
                  }}
                  animate={{ scale: [1, 1.08, 1], opacity: [0.85, 1, 0.85] }}
                  transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
                />
                {/* Slow diagonal sheen */}
                <motion.div
                  className="absolute inset-0 pointer-events-none"
                  style={{
                    background: "linear-gradient(120deg, transparent 35%, rgba(255,255,255,0.07) 50%, transparent 65%)",
                    backgroundSize: "220% 100%",
                  }}
                  animate={{ backgroundPosition: ["220% 0%", "-220% 0%"] }}
                  transition={{ duration: 5, repeat: Infinity, ease: "linear" }}
                />
                {/* Subtle dotted texture */}
                <div
                  className="absolute inset-0 pointer-events-none opacity-[0.18]"
                  style={{
                    backgroundImage: "radial-gradient(rgba(255,255,255,0.35) 1px, transparent 1px)",
                    backgroundSize: "22px 22px",
                  }}
                />

                <div className="absolute inset-0 flex flex-col items-center justify-center gap-[14px] z-[3] px-[20px]">
                  {/* Single conic-gradient halo — uses a fixed pixel size that fits every aspect */}
                  <div className="relative shrink-0" style={{ width: "clamp(56px, 18%, 96px)", aspectRatio: "1" }}>
                    <motion.div
                      className="absolute inset-0 rounded-full"
                      style={{
                        background:
                          "conic-gradient(from 0deg, #17D94B, #2896FB, #FFC328, #17D94B)",
                        WebkitMask: "radial-gradient(circle, transparent 58%, #000 60%)",
                        mask: "radial-gradient(circle, transparent 58%, #000 60%)",
                        filter: "drop-shadow(0 0 18px rgba(40,150,251,0.55))",
                      }}
                      animate={{ rotate: 360 }}
                      transition={{ duration: 2.4, repeat: Infinity, ease: "linear" }}
                    />
                    <motion.div
                      className="absolute inset-0 m-auto rounded-full flex items-center justify-center"
                      style={{
                        width: "55%",
                        height: "55%",
                        background: "radial-gradient(closest-side, rgba(255,255,255,0.14), rgba(11,20,38,0.95))",
                        border: "1px solid rgba(23,217,75,0.35)",
                        boxShadow: "inset 0 0 18px rgba(23,217,75,0.18)",
                      }}
                      animate={{ scale: [1, 1.08, 1] }}
                      transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
                    >
                      <Sparkles className="w-[55%] h-[55%] text-[#17D94B]" />
                    </motion.div>
                  </div>
                  <div className="flex flex-col items-center gap-[8px] pointer-events-none">
                    <span className="text-[9px] font-bold tracking-[0.32em] text-[#FFC328]/80 uppercase">Joke break</span>
                    <AnimatePresence mode="wait">
                      <motion.div
                        key={aiLoadingFact}
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -8 }}
                        transition={{ duration: 0.55, ease: "easeOut" }}
                        className="text-[clamp(12px,1.6vw,15px)] leading-[1.5] text-[#E2E8F0] font-medium text-center px-[8px]"
                        style={{ maxWidth: "min(85%, 480px)" }}
                      >
                        {AI_LOADING_FACTS[aiLoadingFact]}
                      </motion.div>
                    </AnimatePresence>
                  </div>
                </div>

                <div className="absolute top-[14px] right-[14px] flex items-center gap-[8px] py-[7px] px-[12px] rounded-[999px] bg-[rgba(0,0,0,0.55)] backdrop-blur-[10px] border border-[rgba(23,217,75,0.4)] z-[10]">
                  <span className="relative flex w-[8px] h-[8px]">
                    <span className="absolute inline-flex h-full w-full rounded-full bg-[#17D94B] opacity-70 animate-ping" />
                    <span className="relative inline-flex rounded-full w-[8px] h-[8px] bg-[#17D94B]" />
                  </span>
                  <span className="text-[11px] font-bold tracking-[0.14em] text-[#17D94B]">GENERATING</span>
                  <span className="w-px h-[10px] bg-[rgba(23,217,75,0.4)]" />
                  <span className="text-[11px] font-bold tracking-[0.04em] text-[#FFC328] tabular-nums">
                    {Math.floor(aiLoadingElapsed / 60).toString().padStart(2, "0")}:{(aiLoadingElapsed % 60).toString().padStart(2, "0")}
                  </span>
                </div>

                <div className="absolute bottom-[14px] left-[14px] right-[14px] z-[10]">
                  <div className="relative h-[3px] w-full rounded-full overflow-hidden bg-[rgba(255,255,255,0.06)]">
                    <motion.div
                      className="absolute inset-y-0 left-0 rounded-full"
                      style={{ background: "linear-gradient(90deg, #2896FB, #17D94B, #FFC328)", boxShadow: "0 0 10px rgba(23,217,75,0.6)" }}
                      animate={{ width: `${Math.round(aiLoadingProgress * 100)}%` }}
                      transition={{ duration: 0.3, ease: "easeOut" }}
                    />
                    <motion.div
                      className="absolute inset-y-0 w-[40%] pointer-events-none"
                      style={{ background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.35), transparent)" }}
                      animate={{ left: ["-40%", "100%"] }}
                      transition={{ duration: 1.6, repeat: Infinity, ease: "linear" }}
                    />
                  </div>
                </div>
              </div>
            ) : aiHtml ? (
              aiGridView && aiSlides.length > 1 ? (
                <div className="w-full max-w-[920px] mx-auto flex flex-col gap-[12px]">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-bold tracking-[0.14em] text-[#17D94B]">ALL SLIDES ・ {aiSlides.length}</span>
                    <button
                      onClick={() => setAiGridView(false)}
                      className="flex items-center gap-[6px] py-[6px] px-[12px] rounded-[999px] bg-[rgba(0,0,0,0.65)] backdrop-blur-[10px] border border-[rgba(23,217,75,0.35)] text-[11px] font-bold tracking-[0.1em] text-[#17D94B] hover:bg-[rgba(23,217,75,0.15)] cursor-pointer"
                    >
                      SINGLE VIEW
                    </button>
                  </div>
                  <div
                    className="grid gap-[12px]"
                    style={{ gridTemplateColumns: `repeat(${aiSlides.length <= 2 ? aiSlides.length : 2}, minmax(0, 1fr))` }}
                  >
                    {aiSlides.map((html, i) => (
                      <button
                        key={i}
                        onClick={() => { setAiSlideIndex(i); setAiGridView(false); }}
                        className={`relative w-full overflow-hidden rounded-[10px] cursor-pointer transition-all hover:scale-[1.01] ${i === aiSlideIndex ? "ring-2 ring-[#17D94B]" : "ring-1 ring-[rgba(255,255,255,0.08)]"}`}
                        style={{ aspectRatio: aiAspectRatio, boxShadow: "0 6px 30px rgba(0,0,0,0.35)" }}
                        title={`Open slide ${i + 1}`}
                      >
                        <iframe
                          title={`Slide ${i + 1}`}
                          srcDoc={wrapWithFit(html, aiCanvasDims.w, aiCanvasDims.h)}
                          sandbox="allow-same-origin allow-scripts"
                          className="w-full h-full block border-0 pointer-events-none"
                          style={{ background: "#0B1426" }}
                        />
                        <div className="absolute top-[8px] left-[8px] py-[3px] px-[8px] rounded-[999px] bg-[rgba(0,0,0,0.7)] backdrop-blur-[8px] border border-[rgba(23,217,75,0.25)] text-[9px] font-bold tracking-[0.12em] text-[#17D94B]">
                          {i + 1} / {aiSlides.length}
                        </div>
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
              <div className="w-full max-w-[600px] mx-auto flex flex-col gap-[10px]">
                <div className="flex items-center justify-between gap-[8px] flex-wrap">
                  <div className="flex items-center gap-[8px]">
                    {!aiEditMode ? (
                      <>
                        <button
                          onClick={() => setAiEditMode(true)}
                          className="flex items-center gap-[6px] py-[6px] px-[12px] rounded-[999px] bg-[rgba(0,0,0,0.65)] backdrop-blur-[10px] border border-[rgba(23,217,75,0.35)] text-[11px] font-bold tracking-[0.1em] text-[#17D94B] hover:bg-[rgba(23,217,75,0.15)] cursor-pointer"
                          title="Click any text in the preview to edit it"
                        >
                          <Edit3 className="w-[12px] h-[12px]" /> EDIT
                        </button>
                        {aiHtml && /data-ai-human\s*=\s*["']true["']/i.test(aiHtml) && (
                          <button
                            onClick={handleRemoveHumanBg}
                            disabled={aiRemovingBg}
                            className="flex items-center gap-[6px] py-[6px] px-[12px] rounded-[999px] bg-[rgba(0,0,0,0.65)] backdrop-blur-[10px] border border-[rgba(40,150,251,0.35)] text-[11px] font-bold tracking-[0.1em] text-[#7CC8FF] hover:bg-[rgba(40,150,251,0.18)] cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                            title="Re-run background removal on the human photo"
                          >
                            {aiRemovingBg
                              ? <><Loader2 className="w-[12px] h-[12px] animate-spin" /> REMOVING…</>
                              : <><Wand2 className="w-[12px] h-[12px]" /> REMOVE BG</>}
                          </button>
                        )}
                        {aiRemoveBgError && (
                          <span className="py-[5px] px-[10px] rounded-[999px] bg-[rgba(255,195,40,0.15)] border border-[rgba(255,195,40,0.4)] text-[10px] text-[#FFC328]">
                            {aiRemoveBgError}
                          </span>
                        )}
                      </>
                    ) : (
                      <>
                        <button
                          onClick={handleSaveInlineEdits}
                          disabled={aiSavingEdits}
                          className="flex items-center gap-[6px] py-[6px] px-[12px] rounded-[999px] bg-[#FFC328] border border-[#FFC328] text-[11px] font-bold tracking-[0.1em] text-[#0B1426] hover:brightness-110 cursor-pointer disabled:opacity-60"
                        >
                          <Save className="w-[12px] h-[12px]" /> {aiSavingEdits ? "SAVING…" : "SAVE EDITS"}
                        </button>
                        <button
                          onClick={() => setAiEditMode(false)}
                          disabled={aiSavingEdits}
                          className="flex items-center gap-[6px] py-[6px] px-[12px] rounded-[999px] bg-[rgba(0,0,0,0.65)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.18)] text-[11px] font-bold tracking-[0.1em] text-[#94A3B8] hover:text-white cursor-pointer disabled:opacity-60"
                        >
                          CANCEL
                        </button>
                        <span className="py-[5px] px-[10px] rounded-[999px] bg-[rgba(0,0,0,0.55)] backdrop-blur-[10px] border border-[rgba(255,255,255,0.08)] text-[10px] tracking-[0.08em] text-[#94A3B8]">Click any text to edit</span>
                      </>
                    )}
                  </div>
                  {aiSlides.length > 1 && (
                    <div className="flex items-center gap-[6px]">
                      <button
                        onClick={() => { setAiEditMode(false); setAiGridView(true); }}
                        className="flex items-center gap-[5px] py-[5px] px-[10px] rounded-[999px] bg-[rgba(0,0,0,0.6)] backdrop-blur-[10px] border border-[rgba(23,217,75,0.3)] text-[10px] font-bold tracking-[0.12em] text-[#17D94B] hover:bg-[rgba(23,217,75,0.15)] cursor-pointer"
                        title="See all slides at once"
                      >
                        <LayoutGrid className="w-[11px] h-[11px]" /> ALL {aiSlides.length}
                      </button>
                      <div className="py-[5px] px-[10px] rounded-[999px] bg-[rgba(0,0,0,0.6)] backdrop-blur-[10px] border border-[rgba(23,217,75,0.3)]">
                        <span className="text-[10px] font-bold tracking-[0.12em] text-[#17D94B]">SLIDE {aiSlideIndex + 1} / {aiSlides.length}</span>
                      </div>
                    </div>
                  )}
                </div>
                <div
                  className="relative w-full overflow-hidden rounded-[12px]"
                  style={{ aspectRatio: aiAspectRatio, boxShadow: "0 8px 50px rgba(0,0,0,0.4)" }}
                >
                  <iframe
                    ref={aiPreviewIframeRef}
                    title="Claude Design preview"
                    srcDoc={aiEditMode && aiHtml ? wrapWithEditor(aiHtml, aiCanvasDims.w, aiCanvasDims.h) : (aiHtmlScaled ?? aiHtml)}
                    sandbox="allow-same-origin allow-scripts"
                    className="w-full h-full block border-0"
                    style={{ background: "#0B1426" }}
                  />
                  {aiRefining && (
                    <div className="absolute inset-0 flex items-center justify-center bg-[rgba(11,20,38,0.7)] backdrop-blur-[6px] pointer-events-none">
                      <div className="flex items-center gap-[10px] py-[10px] px-[18px] rounded-[999px] bg-[rgba(0,0,0,0.7)] border border-[rgba(23,217,75,0.4)]">
                        <Loader2 className="w-[14px] h-[14px] text-[#17D94B] animate-spin" />
                        <span className="text-[11px] font-bold tracking-[0.12em] text-[#17D94B]">REFINING…</span>
                      </div>
                    </div>
                  )}
                </div>

                {!aiEditMode && (
                  <div className="mt-[4px] p-[14px] rounded-[14px] bg-[rgba(0,0,0,0.4)] border border-[rgba(23,217,75,0.18)]">
                    <div className="flex items-center justify-between mb-[8px]">
                      <div className="flex items-center gap-[8px]">
                        <Sparkles className="w-[12px] h-[12px] text-[#17D94B]" />
                        <span className="text-[10.5px] font-bold uppercase tracking-[1.4px] text-[#17D94B]">Refine with AI</span>
                      </div>
                      <span className="text-[9.5px] text-[#64748B]">Tell Claude what to change</span>
                    </div>
                    <div className="flex gap-[8px]">
                      <input
                        type="text"
                        value={aiRefineInstruction}
                        onChange={(e) => setAiRefineInstruction(e.target.value)}
                        onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleRefineDesign(); } }}
                        placeholder="e.g. add a green checkmark next to the headline · make the CTA blue · remove the subhead"
                        disabled={aiRefining}
                        className="flex-1 py-[10px] px-[14px] bg-[rgba(0,0,0,0.4)] border border-[rgba(255,255,255,0.08)] rounded-[10px] text-[12px] text-[#E2E8F0] outline-none focus:border-[rgba(23,217,75,0.4)] placeholder:text-[#475569] disabled:opacity-60"
                      />
                      <button
                        onClick={handleRefineDesign}
                        disabled={!aiRefineInstruction.trim() || aiRefining}
                        className="flex items-center gap-[6px] py-[10px] px-[16px] rounded-[10px] bg-[#17D94B] text-[#0B1426] text-[11.5px] font-bold tracking-[0.06em] hover:brightness-110 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed transition-all whitespace-nowrap"
                      >
                        {aiRefining ? <Loader2 className="w-[12px] h-[12px] animate-spin" /> : <Wand2 className="w-[12px] h-[12px]" />}
                        {aiRefining ? "REFINING…" : "REFINE"}
                      </button>
                    </div>
                    {aiRefineError && (
                      <div className="mt-[8px] py-[6px] px-[10px] rounded-[8px] bg-[rgba(255,195,40,0.12)] border border-[rgba(255,195,40,0.3)] text-[10.5px] text-[#FFC328]">
                        {aiRefineError}
                      </div>
                    )}
                    {aiRefineHistory.length > 0 && (
                      <div className="mt-[10px] flex flex-wrap items-center gap-[6px]">
                        <span className="text-[9.5px] uppercase tracking-[1.2px] text-[#475569] mr-[2px]">Recent:</span>
                        {aiRefineHistory.map((h, i) => (
                          <button
                            key={i}
                            onClick={() => setAiRefineInstruction(h)}
                            className="py-[3px] px-[8px] rounded-full bg-[rgba(255,255,255,0.04)] border border-[rgba(255,255,255,0.08)] text-[9.5px] text-[#94A3B8] hover:bg-[rgba(23,217,75,0.1)] hover:text-[#17D94B] cursor-pointer max-w-[220px] truncate"
                            title={h}
                          >
                            {h}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
              )
            ) : (
              <div className="flex flex-col items-center justify-center gap-[10px] text-center max-w-[420px] px-[20px]">
                <div className="w-[56px] h-[56px] rounded-[16px] flex items-center justify-center"
                  style={{ background: "linear-gradient(135deg, rgba(0,178,169,0.18), rgba(40,150,251,0.14))", border: "1px solid rgba(0,178,169,0.3)" }}>
                  <Sparkles className="w-[24px] h-[24px] text-[#17D94B]" />
                </div>
                <div className="text-[16px] font-bold text-white">Claude Design</div>
                <div className="text-[12.5px] text-[#64748B] leading-[1.5]">
                  Describe the design you need in the sidebar and click <span className="text-[#94A3B8] font-semibold">Generate Design</span>. Claude is briefed on the HighLevel brand — colors, typography, voice, and layout.
                </div>
              </div>
            )
          ) : (
          <AnimatePresence mode="wait">
            {activeTemplate ? (
              <motion.div
                ref={previewRef} data-output=""
                key={activeTemplate.id}
                data-export-preview
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.97 }}
                transition={{ duration: 0.4, ease: "easeOut" }}
                className={`relative w-full max-w-[680px] mx-auto overflow-hidden z-[2] ${dragging ? 'cursor-grabbing' : ''}`}
                style={{
                  aspectRatio: activeSize.ratio,
                  boxShadow: '0 8px 50px rgba(0,0,0,0.3)',
                }}
              >
                {renderPreviewContent(
                  activeTemplate,
                  headline || activeTemplate.headline,
                  subtext || activeTemplate.subtext,
                  false
                )}

                <div className="absolute bottom-[12px] left-1/2 -translate-x-1/2 z-[20] flex items-center gap-[3px] py-[6px] px-[8px] bg-[rgba(0,0,0,0.7)] backdrop-blur-[16px] border border-[rgba(255,255,255,0.1)] rounded-[12px] shadow-[0_8px_32px_rgba(0,0,0,0.5)]">
                  {([
                    { id: "text" as const, Icon: Type, label: "Text" },
                    { id: "position" as const, Icon: Move, label: "Position" },
                    { id: "style" as const, Icon: Bold, label: "Style" },
                    { id: "color" as const, Icon: Palette, label: "Color" },
                  ]).map(({ id, Icon, label }) => (
                    <motion.button
                      key={id}
                      onClick={() => setActiveToolbar(activeToolbar === id ? null : id)}
                      whileHover={{ scale: 1.1 }}
                      whileTap={{ scale: 0.95 }}
                      className={`flex items-center gap-[5px] py-[6px] px-[10px] rounded-[8px] cursor-pointer transition-all text-[10px] font-medium
                        ${activeToolbar === id
                          ? 'bg-[rgba(0,178,169,0.2)] text-[#00B2A9]'
                          : 'text-[rgba(255,255,255,0.6)] hover:text-white hover:bg-[rgba(255,255,255,0.08)]'
                        }`}
                    >
                      <Icon className="w-[13px] h-[13px]" />
                      {label}
                    </motion.button>
                  ))}
                  <div className="w-[1px] h-[20px] bg-[rgba(255,255,255,0.1)] mx-[2px]" />
                  <motion.button
                    onClick={() => setShowLogoOverlay(!showLogoOverlay)}
                    whileHover={{ scale: 1.1 }}
                    whileTap={{ scale: 0.95 }}
                    title={showLogoOverlay ? "Hide HL Logo" : "Add HL Logo"}
                    className={`flex items-center gap-[5px] py-[6px] px-[10px] rounded-[8px] cursor-pointer transition-all text-[10px] font-medium
                      ${showLogoOverlay
                        ? 'bg-[rgba(0,178,169,0.2)] text-[#00B2A9]'
                        : 'text-[rgba(255,255,255,0.6)] hover:text-white hover:bg-[rgba(255,255,255,0.08)]'
                      }`}
                  >
                    <Stamp className="w-[13px] h-[13px]" />
                    Logo
                  </motion.button>
                  {showLogoOverlay && (
                    <div className="flex items-center gap-[4px] ml-[4px] pl-[8px] border-l border-[rgba(255,255,255,0.1)]">
                      {([
                        { id: "top-left" as const, label: "TL", title: "Top Left" },
                        { id: "bottom-left" as const, label: "BL", title: "Bottom Left" },
                      ]).map(p => (
                        <button
                          key={p.id}
                          onClick={() => setLogoPlacement(p.id)}
                          title={p.title}
                          className={`px-[6px] py-[3px] rounded-[5px] text-[9px] font-semibold cursor-pointer transition-all
                            ${logoPlacement === p.id
                              ? "bg-[rgba(0,178,169,0.25)] text-[#00B2A9]"
                              : "text-[rgba(255,255,255,0.45)] hover:text-white hover:bg-[rgba(255,255,255,0.08)]"
                            }`}
                        >
                          {p.label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <AnimatePresence>
                  {activeToolbar === "text" && (
                    <motion.div
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 12 }}
                      className="absolute bottom-[60px] left-1/2 -translate-x-1/2 z-[20] w-[90%] max-w-[400px] p-[12px] bg-[rgba(0,0,0,0.8)] backdrop-blur-[20px] border border-[rgba(255,255,255,0.1)] rounded-[14px] shadow-[0_12px_40px_rgba(0,0,0,0.6)] flex flex-col gap-[8px]"
                    >
                      <input
                        type="text"
                        value={headline}
                        onChange={e => setHeadline(e.target.value)}
                        placeholder="Headline..."
                        maxLength={60}
                        className="w-full py-[10px] px-[12px] bg-[rgba(255,255,255,0.06)] border border-[rgba(255,255,255,0.08)] rounded-[8px] text-white font-['Poppins'] text-[14px] font-bold outline-none focus:border-[rgba(0,178,169,0.4)] placeholder:text-[rgba(255,255,255,0.25)]"
                      />
                      <input
                        type="text"
                        value={subtext}
                        onChange={e => setSubtext(e.target.value)}
                        placeholder="Subtext..."
                        maxLength={40}
                        className="w-full py-[8px] px-[12px] bg-[rgba(255,255,255,0.06)] border border-[rgba(255,255,255,0.08)] rounded-[8px] text-white font-['Poppins'] text-[12px] font-medium outline-none focus:border-[rgba(0,178,169,0.4)] placeholder:text-[rgba(255,255,255,0.25)]"
                      />
                    </motion.div>
                  )}

                  {activeToolbar === "position" && (
                    <motion.div
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 12 }}
                      className="absolute bottom-[60px] left-1/2 -translate-x-1/2 z-[20] p-[10px] bg-[rgba(0,0,0,0.8)] backdrop-blur-[20px] border border-[rgba(255,255,255,0.1)] rounded-[14px] shadow-[0_12px_40px_rgba(0,0,0,0.6)] flex flex-col gap-[8px]"
                    >
                      <div className="flex items-center gap-[4px]">
                        <span className="text-[9px] font-medium text-[rgba(255,255,255,0.35)] w-[50px]">Mode</span>
                        <div className="flex gap-[3px]">
                          <motion.button
                            onClick={() => { setTextFreeMode(false); }}
                            whileHover={{ scale: 1.08 }}
                            whileTap={{ scale: 0.93 }}
                            title="Grid Snap"
                            className={`flex items-center justify-center gap-[4px] h-[32px] px-[10px] rounded-[8px] cursor-pointer transition-all text-[10px] font-medium
                              ${!textFreeMode
                                ? 'bg-[rgba(0,178,169,0.2)] text-[#00B2A9]'
                                : 'text-[rgba(255,255,255,0.5)] hover:text-white hover:bg-[rgba(255,255,255,0.08)]'
                              }`}
                          >
                            <Move className="w-[13px] h-[13px]" />Grid
                          </motion.button>
                          <motion.button
                            onClick={() => { setTextFreeMode(true); setTextPos({ x: 50, y: 50 }); }}
                            whileHover={{ scale: 1.08 }}
                            whileTap={{ scale: 0.93 }}
                            title="Free Drag"
                            className={`flex items-center justify-center gap-[4px] h-[32px] px-[10px] rounded-[8px] cursor-pointer transition-all text-[10px] font-medium
                              ${textFreeMode
                                ? 'bg-[rgba(0,178,169,0.2)] text-[#00B2A9]'
                                : 'text-[rgba(255,255,255,0.5)] hover:text-white hover:bg-[rgba(255,255,255,0.08)]'
                              }`}
                          >
                            <Hand className="w-[13px] h-[13px]" />Free
                          </motion.button>
                          {textFreeMode && (
                            <motion.button
                              onClick={() => { setTextPos({ x: 50, y: 50 }); }}
                              whileHover={{ scale: 1.08 }}
                              whileTap={{ scale: 0.93 }}
                              title="Reset to center"
                              className="flex items-center justify-center w-[32px] h-[32px] rounded-[8px] cursor-pointer transition-all text-[rgba(255,255,255,0.5)] hover:text-white hover:bg-[rgba(255,255,255,0.08)]"
                            >
                              <RotateCcw className="w-[13px] h-[13px]" />
                            </motion.button>
                          )}
                        </div>
                      </div>
                      {textFreeMode && (
                        <>
                          <div className="w-full h-[1px] bg-[rgba(255,255,255,0.06)]" />
                          <div className="flex items-center gap-[6px]">
                            <span className="text-[9px] font-medium text-[rgba(255,255,255,0.35)] w-[50px]">Position</span>
                            <span className="text-[10px] font-mono text-[rgba(255,255,255,0.5)]">
                              X: {Math.round(textPos.x)}% &nbsp; Y: {Math.round(textPos.y)}%
                            </span>
                          </div>
                          <div className="flex items-center gap-[6px]">
                            <span className="text-[9px] font-medium text-[rgba(255,255,255,0.35)] w-[50px]">Tip</span>
                            <span className="text-[9px] text-[rgba(255,255,255,0.3)] italic">Drag text on preview · pink guides show alignment</span>
                          </div>
                        </>
                      )}
                      {!textFreeMode && (
                        <>
                          <div className="w-full h-[1px] bg-[rgba(255,255,255,0.06)]" />
                          <div className="flex items-center gap-[4px]">
                            <span className="text-[9px] font-medium text-[rgba(255,255,255,0.35)] w-[50px]">Align</span>
                            <div className="flex gap-[3px]">
                              {ALIGN_OPTIONS.map(({ id, label, Icon }) => {
                                const isActive = effectiveAlign === id;
                                return (
                                  <motion.button
                                    key={id}
                                    onClick={() => setTextAlign(id === defaultAlign ? null : id)}
                                    whileHover={{ scale: 1.08 }}
                                    whileTap={{ scale: 0.93 }}
                                    title={label}
                                    className={`flex items-center justify-center w-[36px] h-[32px] rounded-[8px] cursor-pointer transition-all
                                      ${isActive
                                        ? 'bg-[rgba(0,178,169,0.2)] text-[#00B2A9]'
                                        : 'text-[rgba(255,255,255,0.5)] hover:text-white hover:bg-[rgba(255,255,255,0.08)]'
                                      }`}
                                  >
                                    <Icon className="w-[15px] h-[15px]" />
                                  </motion.button>
                                );
                              })}
                            </div>
                          </div>
                          <div className="w-full h-[1px] bg-[rgba(255,255,255,0.06)]" />
                          <div className="flex items-center gap-[4px]">
                            <span className="text-[9px] font-medium text-[rgba(255,255,255,0.35)] w-[50px]">Vertical</span>
                            <div className="flex gap-[3px]">
                              {VPOS_OPTIONS.map(({ id, label, Icon }) => {
                                const isActive = effectiveVpos === id;
                                return (
                                  <motion.button
                                    key={id}
                                    onClick={() => setTextVpos(id === defaultVpos ? null : id)}
                                    whileHover={{ scale: 1.08 }}
                                    whileTap={{ scale: 0.93 }}
                                    title={label}
                                    className={`flex items-center justify-center w-[36px] h-[32px] rounded-[8px] cursor-pointer transition-all
                                      ${isActive
                                        ? 'bg-[rgba(0,178,169,0.2)] text-[#00B2A9]'
                                        : 'text-[rgba(255,255,255,0.5)] hover:text-white hover:bg-[rgba(255,255,255,0.08)]'
                                      }`}
                                  >
                                    <Icon className="w-[15px] h-[15px]" />
                                  </motion.button>
                                );
                              })}
                            </div>
                          </div>
                        </>
                      )}
                    </motion.div>
                  )}

                  {activeToolbar === "style" && (
                    <motion.div
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 12 }}
                      className="absolute bottom-[60px] left-1/2 -translate-x-1/2 z-[20] p-[8px] bg-[rgba(0,0,0,0.8)] backdrop-blur-[20px] border border-[rgba(255,255,255,0.1)] rounded-[14px] shadow-[0_12px_40px_rgba(0,0,0,0.6)] flex gap-[4px]"
                    >
                      {STYLE_OPTIONS.map(({ id, label }) => {
                        const isActive = effectiveStyle === id;
                        return (
                          <motion.button
                            key={id}
                            onClick={() => setTextStyle(id === activeTemplate?.textStyle ? null : id)}
                            whileHover={{ scale: 1.08 }}
                            whileTap={{ scale: 0.93 }}
                            className={`py-[8px] px-[14px] rounded-[10px] cursor-pointer transition-all text-[11px] font-semibold
                              ${isActive
                                ? 'bg-[rgba(0,178,169,0.2)] text-[#00B2A9]'
                                : 'text-[rgba(255,255,255,0.5)] hover:text-white hover:bg-[rgba(255,255,255,0.08)]'
                              }`}
                          >
                            {label}
                          </motion.button>
                        );
                      })}
                    </motion.div>
                  )}

                  {activeToolbar === "color" && (
                    <motion.div
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 12 }}
                      className="absolute bottom-[60px] left-1/2 -translate-x-1/2 z-[20] p-[10px] bg-[rgba(0,0,0,0.8)] backdrop-blur-[20px] border border-[rgba(255,255,255,0.1)] rounded-[14px] shadow-[0_12px_40px_rgba(0,0,0,0.6)] flex gap-[6px]"
                    >
                      {COLOR_OPTIONS.map(({ id, label, color }) => {
                        const isActive = headlineColor === id;
                        return (
                          <motion.button
                            key={label}
                            onClick={() => setHeadlineColor(id)}
                            whileHover={{ scale: 1.2 }}
                            whileTap={{ scale: 0.9 }}
                            title={label}
                            className={`w-[28px] h-[28px] rounded-full border-[2px] cursor-pointer transition-all
                              ${isActive
                                ? 'border-[#00B2A9] ring-[2px] ring-[#00B2A9] ring-offset-[2px] ring-offset-[rgba(0,0,0,0.8)]'
                                : 'border-[rgba(255,255,255,0.15)] hover:border-[rgba(255,255,255,0.4)]'
                              }`}
                          >
                            <div className={`w-full h-full rounded-full ${color}`} />
                          </motion.button>
                        );
                      })}
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            ) : (
              <motion.div
                key="empty"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="relative w-full max-w-[680px] mx-auto rounded-[14px] overflow-hidden bg-[rgba(255,255,255,0.01)] z-[2]"
                style={{ aspectRatio: activeSize.ratio }}
              >
                <div className="absolute inset-0 flex flex-col items-center justify-center z-[2]">
                  <div className="w-[64px] h-[64px] rounded-[20px] bg-gradient-to-br from-[rgba(0,178,169,0.08)] to-[rgba(9,93,195,0.08)] border border-[rgba(0,178,169,0.1)] flex items-center justify-center mb-[20px]">
                    <LayoutTemplate className="w-[28px] h-[28px] text-[rgba(0,178,169,0.5)]" />
                  </div>
                  <div className="text-[16px] font-bold text-white mb-[6px]">Start creating</div>
                  <div className="text-[12.5px] text-[#64748B] mb-[24px] text-center leading-[1.5]">
                    Select a format and template to build<br/>beautiful HighLevel assets in seconds
                  </div>
                  <button
                    onClick={() => handleTemplateSelect(filtered[0])}
                    className="py-[10px] px-[24px] bg-gradient-to-br from-[rgba(0,178,169,0.12)] to-[rgba(0,178,169,0.06)] border border-[rgba(0,178,169,0.2)] rounded-[10px] font-inherit text-[12px] font-semibold text-[#00B2A9] cursor-pointer mb-[40px] hover:bg-[rgba(0,178,169,0.1)] transition-all duration-200"
                  >
                    Choose a Template
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
          )}
        </div>
      </LivePreview>
    </div>
  );
}
