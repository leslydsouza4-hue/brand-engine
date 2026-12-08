import {
  Sparkles, User, MonitorPlay, Lightbulb, Mic2, Radar, Video, Gift, GraduationCap, RefreshCw,
  Trophy, Users, Mail, Map, Scissors, Award, FolderOpen, MessageSquarePlus, Folder, Share2,
  Megaphone, Home, Wind, type LucideIcon,
} from "lucide-react";
import type { BrandMode } from "./brandModeStore";

export interface NavTool {
  id: string;
  label: string;
  description: string;
  icon: LucideIcon;
  badge?: "New";
}
export interface NavGroup { label: string; tools: NavTool[] }

/** HighLevel tools. One source for the sidebar, the top bar title and the Home grid. */
export const HL_GROUPS: NavGroup[] = [
  { label: "Create", tools: [
    { id: "templates", label: "Craft Magic", icon: Sparkles, description: "Describe a design and get social posts, ads and slides on brand." },
  ]},
  { label: "Thumbnails", tools: [
    { id: "shaun-thumbnails", label: "Shaun Comin Atcha", icon: User, description: "Feature-update thumbnails." },
    { id: "content-army", label: "Content Army", icon: MonitorPlay, description: "YouTube thumbnails for Content Army videos." },
    { id: "did-you-know", label: "Did You Know", icon: Lightbulb, description: "Tip-style thumbnails with a product screenshot." },
    { id: "spotlight-sessions", label: "Spotlight Sessions", icon: Mic2, description: "Speaker thumbnails for Spotlight Sessions." },
    { id: "release-radar", label: "Release Radar", icon: Radar, description: "Weekly Release Radar YouTube thumbnail.", badge: "New" },
  ]},
  { label: "Promo kits", tools: [
    { id: "bizdev-templates", label: "Virtual Workshop", icon: Video, description: "Workshop promos. Fill in details, preview live, then generate all." },
    { id: "super-promo", label: "Super Promo", icon: Gift, description: "Guest campaign templates. Fill in details, preview live, then generate all." },
    { id: "master-class", label: "Master Class", icon: GraduationCap, description: "Promo banners for HighLevel masterclass sessions.", badge: "New" },
    { id: "growth-flywheel", label: "Growth Flywheel", icon: RefreshCw, description: "Flywheel campaign graphics." },
  ]},
  { label: "Affiliate", tools: [
    { id: "affiliate-leaderboard", label: "Leader Board", icon: Trophy, description: "Affiliate ranking cards, ready to post." },
    { id: "affiliate-partner-hero", label: "Partner Hero", icon: Users, description: "Composite a partner photo into the transparent hero card." },
  ]},
  { label: "Email & backgrounds", tools: [
    { id: "email-templates", label: "Marketing Email", icon: Mail, description: "Paste a Google Doc, get a designed branded email." },
    { id: "zoom-backgrounds", label: "Zoom Backgrounds", icon: MonitorPlay, description: "Personal Zoom backgrounds on brand." },
    { id: "swoosh-backgrounds", label: "Swoosh", icon: Wind, description: "Transparent swoosh + speaker overlay. Drop onto any background." },
  ]},
  { label: "Events", tools: [
    { id: "events", label: "Customer Journey", icon: Map, description: "Customer journey maps for events." },
    { id: "highly-cutout", label: "Highly Cutout", icon: Scissors, description: "Highly mascot cut-outs and poses." },
    { id: "certified-admin-graphics", label: "Certified Admin", icon: Award, description: "Certified Admin badges and graphics." },
  ]},
];

export const LU_GROUPS: NavGroup[] = [
  { label: "Create", tools: [
    { id: "lu26-speakers", label: "Speaker Graphics", icon: Mic2, description: "LevelUp 26 speaker cards." },
    { id: "social-composer", label: "Social Posts", icon: Share2, description: "LevelUp 26 social posts." },
    { id: "lu26-community", label: "Community Posts", icon: Users, description: "Community announcements." },
  ]},
  { label: "Email & backgrounds", tools: [
    { id: "lu26-emails", label: "Marketing Emails", icon: Mail, description: "LevelUp 26 marketing emails." },
    { id: "lu26-covers", label: "Social Covers", icon: MonitorPlay, description: "Covers and banners." },
  ]},
  { label: "Library", tools: [
    { id: "image-library", label: "Image Library", icon: Folder, description: "LevelUp 26 photos and assets." },
  ]},
];

export const HOME_TOOL: NavTool = { id: "home", label: "Home", icon: Home, description: "Pick up where you left off." };

export const UTILITY_TOOLS: NavTool[] = [
  { id: "brand-directory", label: "Brand Directory", icon: FolderOpen, description: "Every logo, colour and font in one place." },
  { id: "saved-sessions", label: "Saved Sessions", icon: Folder, description: "Your team's saved work." },
  { id: "feature-requests", label: "Feature Requests", icon: MessageSquarePlus, description: "Ask for a tool or report a problem." },
];

const SUMMER_TOOLS: NavTool[] = [
  { id: "summer-sun-drunk", label: "Summer of AI · Sun Drunk", icon: Megaphone, description: "Summer of AI campaign assets." },
  { id: "summer-electric", label: "Summer of AI · Electric", icon: Megaphone, description: "Summer of AI campaign assets." },
  { id: "summer-feral", label: "Summer of AI · Feral", icon: Megaphone, description: "Summer of AI campaign assets." },
];

const EXTRA_TOOLS: NavTool[] = [
  { id: "brand-brain", label: "Brand Brain", icon: Sparkles, description: "Ask for on-brand design ideas." },
  { id: "landing-page", label: "Page Lab", icon: Sparkles, description: "Landing page drafts." },
  { id: "settings", label: "Settings", icon: Sparkles, description: "" },
];

export function groupsFor(mode: BrandMode): NavGroup[] {
  return mode === "levelup26" ? LU_GROUPS : mode === "summer-of-ai" ? [] : HL_GROUPS;
}

const ALL = [HOME_TOOL, ...HL_GROUPS.flatMap((g) => g.tools), ...LU_GROUPS.flatMap((g) => g.tools), ...UTILITY_TOOLS, ...SUMMER_TOOLS, ...EXTRA_TOOLS];
export function findTool(id: string): NavTool | undefined {
  return ALL.find((t) => t.id === id);
}

// Recently opened tools, per browser. Only a convenience for the Home page.
const RECENT_KEY = "brandEngine.recentTools.v1";
export function readRecentTools(): string[] {
  try { return JSON.parse(localStorage.getItem(RECENT_KEY) || "[]").filter((x: unknown) => typeof x === "string"); } catch { return []; }
}
export function pushRecentTool(id: string) {
  if (id === "home" || UTILITY_TOOLS.some((t) => t.id === id)) return;
  try { localStorage.setItem(RECENT_KEY, JSON.stringify([id, ...readRecentTools().filter((x) => x !== id)].slice(0, 6))); } catch { /* storage blocked */ }
}

/** The sidebar group a tool sits in (for the page header eyebrow). */
export function groupOf(id: string, mode: BrandMode = "highlevel"): string | undefined {
  for (const g of groupsFor(mode)) if (g.tools.some((t) => t.id === id)) return g.label === "Create" ? undefined : g.label;
  if (UTILITY_TOOLS.some((t) => t.id === id)) return "Brand Engine";
  return undefined;
}
