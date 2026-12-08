import type { CSSProperties } from "react";
import { ChevronDown, Search, Settings, LogOut, Mail, Megaphone, Share2, Users, PanelLeftClose, PanelLeftOpen, Moon, Image as ImageIcon, Layers, Trophy, Map, Folder, Sparkles, LayoutGrid, Clapperboard } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type ComponentType } from "react";
import { createPortal } from "react-dom";
import { useUser, useClerk } from "@clerk/react";
import { useBrandMode, BRAND_THEMES, type BrandMode } from "./brandModeStore";
import { SUMMER_THEMES, SUMMER_THEME_ORDER, SUMMER_SECTIONS, type SummerSection } from "./summerThemes";
import { groupsFor, UTILITY_TOOLS, type NavTool } from "./navConfig";
import { useSessions } from "./sessions/SessionProvider";
import { useUiTheme, readUiTheme } from "./uiTheme";

const SUMMER_SECTION_ICON = { emailers: Mail, ads: Megaphone, social: Share2, community: Users } as const;
const SHOW_BRAND_MODES = false;
const MODE_LABEL: Record<string, string> = { highlevel: "HighLevel", levelup26: "LevelUp 26", "summer-of-ai": "Summer" };
const OPEN_KEY = "brandEngine.navOpen.v2";
const COL_KEY = "brandEngine.navCollapsed.v1";
const GROUP_ICON: Record<string, ComponentType<{ size?: number }>> = {
  Thumbnails: ImageIcon, "Promo kits": Layers, Affiliate: Trophy, "Email & backgrounds": Mail, Events: Map, Library: Folder, Create: LayoutGrid,
};

interface SidebarProps {
  currentMode: string;
  setMode: (mode: string) => void;
  summerSection?: SummerSection;
  setSummerSection?: (s: SummerSection) => void;
  mobileOpen?: boolean;
  onClose?: () => void;
}

function readJSON<T>(k: string, d: T): T {
  try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch { return d; }
}
function writeJSON(k: string, v: unknown) {
  try { localStorage.setItem(k, JSON.stringify(v)); } catch { /* storage blocked */ }
}

function NavItem({ tool, active, onClick }: { tool: NavTool; active: boolean; onClick: () => void }) {
  const Icon = tool.icon;
  return (
    <button data-testid={`button-sidebar-${tool.id}`} aria-current={active ? "page" : undefined} onClick={onClick} className={`ni${active ? " on" : ""}`} title={tool.label}>
      <Icon />
      <span className="l">{tool.label}</span>
      {tool.badge && <span className="n">{tool.badge}</span>}
    </button>
  );
}

/** Brand Engine / Motion Engine switch: a blue sweep grows from the tab, then Motion Engine opens in this tab and finishes the move. */
const MOTION_URL = "https://highlevel-motionengi.vibepreview.app/";
function EngineSwitch() {
  const [at, setAt] = useState<{ x: number; y: number } | null>(null);
  // Back from Motion restores this page from bfcache with the sweep still up: clear it so Brand is usable again
  useEffect(() => {
    const back = (e: PageTransitionEvent) => { if (e.persisted) setAt(null); };
    window.addEventListener("pageshow", back);
    return () => window.removeEventListener("pageshow", back);
  }, []);
  useEffect(() => {
    if (!at) return;
    const t = setTimeout(() => { window.location.href = `${MOTION_URL}?theme=${readUiTheme()}&from=brand`; }, 900);
    return () => clearTimeout(t);
  }, [at]);
  return (
    <>
      <div className="eng" role="tablist" aria-label="Engine">
        <button role="tab" aria-selected={!at} className={!at ? "on" : ""}>
          <Sparkles size={13} /><span className="l">Brand</span>
        </button>
        <button role="tab" aria-selected={!!at} className={at ? "on" : ""} onClick={(e) => setAt({ x: e.clientX, y: e.clientY })}>
          <Clapperboard size={13} /><span className="l">Motion</span>
        </button>
      </div>
      {at && createPortal(
        <div className="eng-go" role="dialog" aria-label="Opening Motion Engine" style={{ ["--x" as string]: `${at.x}px`, ["--y" as string]: `${at.y}px` } as CSSProperties}>
          <div className="eng-in-card"><i /><b>Motion Engine</b></div>
        </div>, document.body
      )}
    </>
  );
}

export function Sidebar({ currentMode, setMode, summerSection = "emailers", setSummerSection, mobileOpen, onClose }: SidebarProps) {
  const [brandMode, setBrandMode] = useBrandMode();
  const { user } = useUser();
  const { signOut } = useClerk();
  const { confirmNavigation } = useSessions();
  const [theme, setTheme] = useUiTheme();
  useEffect(() => { if (!SHOW_BRAND_MODES && brandMode !== "highlevel") setBrandMode("highlevel"); }, [brandMode, setBrandMode]);
  const isSummer = brandMode === "summer-of-ai";
  const go = (id: string) => { setMode(id); setQuery(""); onClose?.(); };

  const [collapsed, setCollapsed] = useState<boolean>(() => readJSON(COL_KEY, false));
  const setCol = (v: boolean) => { setCollapsed(v); writeJSON(COL_KEY, v); };
  useEffect(() => { document.documentElement.classList.toggle("ui-nav-col", collapsed); }, [collapsed]);

  const [query, setQuery] = useState("");
  const findRef = useRef<HTMLInputElement | null>(null);
  const allGroups = useMemo(() => groupsFor(brandMode), [brandMode]);
  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allGroups;
    return allGroups
      .map((g) => ({ ...g, tools: g.tools.filter((t) => `${t.label} ${t.description} ${g.label}`.toLowerCase().includes(q)) }))
      .filter((g) => g.tools.length);
  }, [allGroups, query]);

  // Craft Magic (the one-tool "Create" group) is pinned on top as the special entry.
  const craft = allGroups[0]?.label === "Create" && allGroups[0].tools.length === 1 ? allGroups[0].tools[0] : undefined;

  const [open, setOpen] = useState<string[]>(() => readJSON(OPEN_KEY, [] as string[]));
  const toggle = (label: string) => {
    const next = open.includes(label) ? open.filter((x) => x !== label) : [...open, label];
    setOpen(next); writeJSON(OPEN_KEY, next);
  };

  // ⌘K focuses tool search, [ collapses the sidebar, Escape closes the mobile drawer.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const typing = /INPUT|TEXTAREA|SELECT/.test((document.activeElement?.tagName || "")) || (document.activeElement as HTMLElement | null)?.isContentEditable;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setCol(false); setTimeout(() => findRef.current?.focus(), 50); }
      if (e.key === "[" && !typing && !e.metaKey && !e.ctrlKey) setCol(!collapsed);
      if (e.key === "Escape" && mobileOpen) onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen, onClose, collapsed]);

  const name = user?.fullName || user?.firstName || "You";
  const initials = name.split(/\s+/).map((p) => p[0]).join("").slice(0, 2).toUpperCase();
  const settingsTool: NavTool = { id: "settings", label: "Settings", icon: Settings, description: "" };

  return (
    <>
      {mobileOpen && <button aria-label="Close navigation" data-testid="button-sidebar-backdrop" className="fixed inset-0 bg-[rgba(11,18,32,.25)] z-40 md:hidden" onClick={onClose} />}
      <aside className={`ui-side v20${mobileOpen ? " open" : ""}${collapsed ? " col" : ""}`} aria-label="Tools">
        <div className="brand">
          <button className="lgi" onClick={() => collapsed ? setCol(false) : go(craft?.id ?? "templates")} title={collapsed ? "Expand sidebar  [" : "Brand Engine"}>
            <img src={BRAND_THEMES.highlevel.logoIconUrl} alt="" />
            <span className="l"><b>Brand Engine</b><small>{MODE_LABEL[brandMode] ?? "HighLevel"}</small></span>
          </button>
          <button className="tg" onClick={() => setCol(true)} aria-label="Collapse sidebar" title="Collapse  [">
            <PanelLeftClose size={17} />
          </button>
        </div>
        <button className="tg2" onClick={() => setCol(false)} aria-label="Expand sidebar" title="Expand  [">
          <PanelLeftOpen size={17} />
        </button>

        <EngineSwitch />

        <div className="nav">
          {!isSummer && craft && !query && (
            <button data-testid={`button-sidebar-${craft.id}`} aria-current={currentMode === craft.id ? "page" : undefined}
              onClick={() => go(craft.id)} className={`ni magic${currentMode === craft.id ? " on" : ""}`} title={craft.label}>
              <i className="mg"><Sparkles size={14} /></i>
              <span className="l">{craft.label}</span>
            </button>
          )}

          {!isSummer && (
            <label className="find">
              <Search />
              <input
                ref={findRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && groups[0]?.tools[0]) go(groups[0].tools[0].id); if (e.key === "Escape") { setQuery(""); e.currentTarget.blur(); } }}
                placeholder="Search tools"
                aria-label="Find a tool"
              />
              <kbd>⌘K</kbd>
            </label>
          )}

          {!isSummer && groups.map((g) => {
            if (craft && g.label === "Create" && g.tools.length === 1) return null;
            const Icon = GROUP_ICON[g.label] ?? LayoutGrid;
            const hasActive = g.tools.some((t) => t.id === currentMode);
            const isOpen = !!query || open.includes(g.label) || hasActive;
            return (
              <div key={g.label} className={`grp${isOpen ? " open" : ""}${hasActive ? " has" : ""}`}>
                <button className="gh" onClick={() => toggle(g.label)} aria-expanded={isOpen} title={g.label}>
                  <Icon size={17} />
                  <span className="l">{g.label}</span>
                  <ChevronDown className="cv" />
                </button>
                <div className="sub">
                  <b className="fh">{g.label}</b>
                  {g.tools.map((t) => (
                    <button key={t.id} data-testid={`button-sidebar-${t.id}`} aria-current={currentMode === t.id ? "page" : undefined}
                      className={`si${currentMode === t.id ? " on" : ""}`} onClick={() => go(t.id)}>
                      {t.label}{t.badge && <span className="n">{t.badge}</span>}
                    </button>
                  ))}
                </div>
              </div>
            );
          })}

          {!isSummer && !groups.length && <div className="empty">No tool matches "{query}"</div>}

          {isSummer && SUMMER_THEME_ORDER.map((id) => {
            const st = SUMMER_THEMES[id];
            const mode = `summer-${id}`;
            return (
              <div key={id}>
                <div className="gh" style={{ cursor: "default" }}><span className="l">{st.name}</span></div>
                {SUMMER_SECTIONS.map((s) => {
                  const Icon = SUMMER_SECTION_ICON[s.id];
                  const active = currentMode === mode && summerSection === s.id;
                  return (
                    <button key={s.id} className={`ni${active ? " on" : ""}`} onClick={() => { go(mode); setSummerSection?.(s.id); }} title={s.label}>
                      <Icon /><span className="l">{s.label}</span>
                    </button>
                  );
                })}
              </div>
            );
          })}
          {!query && (
            <div className="others">
              <span className="oh l">Others</span>
              {UTILITY_TOOLS.map((t) => <NavItem key={t.id} tool={t} active={currentMode === t.id} onClick={() => go(t.id)} />)}
              <NavItem tool={settingsTool} active={currentMode === "settings"} onClick={() => go("settings")} />
            </div>
          )}
        </div>

        <div className="foot">
          <button className="ni thm" onClick={(e) => setTheme(theme === "dark" ? "light" : "dark", { x: e.clientX, y: e.clientY })} title="Dark mode" aria-pressed={theme === "dark"}>
            <Moon /><span className="l">Dark mode</span><i className="sw" />
          </button>
          {/* LevelUp 26 / Summer switch hidden for now (Lesly, 8 Dec); they come back later as plug-ins. */}
          {SHOW_BRAND_MODES && (
          <div className="mode" role="tablist" aria-label="Brand">
            {(Object.keys(BRAND_THEMES) as BrandMode[]).map((m) => (
              <button key={m} role="tab" aria-selected={brandMode === m} className={brandMode === m ? "on" : ""} onClick={() => setBrandMode(m)}>
                {MODE_LABEL[m] ?? BRAND_THEMES[m].name}
              </button>
            ))}
          </div>
          )}
          <div className="me">
            {user?.imageUrl ? <img src={user.imageUrl} alt="" /> : <span className="av">{initials}</span>}
            <div className="l" style={{ minWidth: 0 }}>
              <b className="truncate">{name}</b>
              <small className="truncate">{user?.primaryEmailAddress?.emailAddress ?? ""}</small>
            </div>
            <button className="so" aria-label="Sign out" title="Sign out" onClick={() => { if (confirmNavigation()) signOut({ redirectUrl: "/" }); }}><LogOut size={16} /></button>
          </div>
        </div>
      </aside>
    </>
  );
}
