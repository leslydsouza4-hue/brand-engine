import { ChevronDown, Search, Settings, LogOut, Mail, Megaphone, Share2, Users } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useUser, useClerk } from "@clerk/react";
import { useBrandMode, BRAND_THEMES, type BrandMode } from "./brandModeStore";
import { SUMMER_THEMES, SUMMER_THEME_ORDER, SUMMER_SECTIONS, type SummerSection } from "./summerThemes";
import { groupsFor, UTILITY_TOOLS, type NavTool } from "./navConfig";
import { useSessions } from "./sessions/SessionProvider";

const SUMMER_SECTION_ICON = { emailers: Mail, ads: Megaphone, social: Share2, community: Users } as const;
const MODE_LABEL: Record<string, string> = { highlevel: "HighLevel", levelup26: "LevelUp 26", "summer-of-ai": "Summer" };
const SHUT_KEY = "brandEngine.navShut.v1";

interface SidebarProps {
  currentMode: string;
  setMode: (mode: string) => void;
  summerSection?: SummerSection;
  setSummerSection?: (s: SummerSection) => void;
  mobileOpen?: boolean;
  onClose?: () => void;
}

function NavItem({ tool, active, onClick }: { tool: NavTool; active: boolean; onClick: () => void }) {
  const Icon = tool.icon;
  return (
    <button data-testid={`button-sidebar-${tool.id}`} aria-current={active ? "page" : undefined} onClick={onClick} className={`ni${active ? " on" : ""}`}>
      <Icon />
      <span className="l">{tool.label}</span>
      {tool.badge && <span className="n">{tool.badge}</span>}
    </button>
  );
}

function readShut(): string[] {
  try { return JSON.parse(localStorage.getItem(SHUT_KEY) || "[]"); } catch { return []; }
}

export function Sidebar({ currentMode, setMode, summerSection = "emailers", setSummerSection, mobileOpen, onClose }: SidebarProps) {
  const [brandMode, setBrandMode] = useBrandMode();
  const { user } = useUser();
  const { signOut } = useClerk();
  const { confirmNavigation } = useSessions();
  const isSummer = brandMode === "summer-of-ai";
  const go = (id: string) => { setMode(id); setQuery(""); onClose?.(); };

  const [query, setQuery] = useState("");
  const findRef = useRef<HTMLInputElement | null>(null);
  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const all = groupsFor(brandMode);
    if (!q) return all;
    return all
      .map((g) => ({ ...g, tools: g.tools.filter((t) => `${t.label} ${t.description} ${g.label}`.toLowerCase().includes(q)) }))
      .filter((g) => g.tools.length);
  }, [brandMode, query]);

  const [shut, setShut] = useState<string[]>(readShut);
  const toggle = (label: string) => {
    const next = shut.includes(label) ? shut.filter((x) => x !== label) : [...shut, label];
    setShut(next);
    try { localStorage.setItem(SHUT_KEY, JSON.stringify(next)); } catch { /* storage blocked */ }
  };

  // ⌘K focuses tool search; Escape closes the mobile drawer.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); findRef.current?.focus(); }
      if (e.key === "Escape" && mobileOpen) onClose?.();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen, onClose]);

  const name = user?.fullName || user?.firstName || "You";
  const initials = name.split(/\s+/).map((p) => p[0]).join("").slice(0, 2).toUpperCase();

  return (
    <>
      {mobileOpen && <button aria-label="Close navigation" data-testid="button-sidebar-backdrop" className="fixed inset-0 bg-[rgba(11,18,32,.25)] z-40 md:hidden" onClick={onClose} />}
      <aside className={`ui-side${mobileOpen ? " open" : ""}`} aria-label="Tools">
        <div className="brand">
          <img src={BRAND_THEMES.highlevel.logoIconUrl} alt="" />
          <h2>Brand Engine</h2>
        </div>

        <div className="mode" role="tablist" aria-label="Brand">
          {(Object.keys(BRAND_THEMES) as BrandMode[]).map((m) => (
            <button key={m} role="tab" aria-selected={brandMode === m} className={brandMode === m ? "on" : ""} onClick={() => setBrandMode(m)}>
              {MODE_LABEL[m] ?? BRAND_THEMES[m].name}
            </button>
          ))}
        </div>

        <div className="nav">
          {!isSummer && !query && groups[0]?.label === "Create" && groups[0].tools.length === 1 && (
            <NavItem tool={groups[0].tools[0]} active={currentMode === groups[0].tools[0].id} onClick={() => go(groups[0].tools[0].id)} />
          )}
          {!isSummer && (
            <label className="find">
              <Search />
              <input
                ref={findRef}
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && groups[0]?.tools[0]) go(groups[0].tools[0].id); if (e.key === "Escape") { setQuery(""); e.currentTarget.blur(); } }}
                placeholder="Search"
                aria-label="Find a tool"
              />
              <kbd>⌘K</kbd>
            </label>
          )}
          {!isSummer && groups.map((g) => {
            const isShut = !query && shut.includes(g.label) && !g.tools.some((t) => t.id === currentMode);
            // A one-tool group (Craft Magic) sits at the top without a header.
            if (g.tools.length === 1 && g.label === "Create" && !query) {
              return null;
            }
            return (
              <div key={g.label}>
                <button className={`gh${isShut ? " shut" : ""}`} onClick={() => toggle(g.label)} aria-expanded={!isShut}>
                  {g.label}
                  {isShut && <span className="ct">{g.tools.length}</span>}
                  <ChevronDown />
                </button>
                {!isShut && g.tools.map((t) => <NavItem key={t.id} tool={t} active={currentMode === t.id} onClick={() => go(t.id)} />)}
              </div>
            );
          })}

          {!isSummer && !groups.length && <div className="gh" style={{ cursor: "default" }}>No tool matches "{query}"</div>}

          {isSummer && SUMMER_THEME_ORDER.map((id) => {
            const st = SUMMER_THEMES[id];
            const mode = `summer-${id}`;
            return (
              <div key={id}>
                <div className="gh" style={{ cursor: "default" }}>{st.name}</div>
                {SUMMER_SECTIONS.map((s) => {
                  const Icon = SUMMER_SECTION_ICON[s.id];
                  const active = currentMode === mode && summerSection === s.id;
                  return (
                    <button key={s.id} className={`ni${active ? " on" : ""}`} onClick={() => { go(mode); setSummerSection?.(s.id); }}>
                      <Icon /><span className="l">{s.label}</span>
                    </button>
                  );
                })}
              </div>
            );
          })}
        </div>

        <div className="foot">
          {UTILITY_TOOLS.map((t) => <NavItem key={t.id} tool={t} active={currentMode === t.id} onClick={() => go(t.id)} />)}
          <div className="me">
            {user?.imageUrl ? <img src={user.imageUrl} alt="" /> : <span className="av">{initials}</span>}
            <div style={{ minWidth: 0 }}>
              <b className="truncate">{name}</b>
              <small className="truncate">{user?.primaryEmailAddress?.emailAddress ?? ""}</small>
            </div>
            <button aria-label="Settings" title="Settings" onClick={() => go("settings")}><Settings size={16} /></button>
            <button aria-label="Sign out" title="Sign out" style={{ marginLeft: 0 }} onClick={() => { if (confirmNavigation()) signOut({ redirectUrl: "/" }); }}><LogOut size={16} /></button>
          </div>
        </div>
      </aside>
    </>
  );
}
