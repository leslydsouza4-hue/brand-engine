import { X, ChevronDown, Check, Search, Mail, Megaphone, Share2, Users } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { useBrandMode, BRAND_THEMES, type BrandMode } from "./brandModeStore";
import { SUMMER_THEMES, SUMMER_THEME_ORDER, SUMMER_SECTIONS, type SummerSection } from "./summerThemes";
import { groupsFor, HOME_TOOL, UTILITY_TOOLS, type NavTool } from "./navConfig";

const SUMMER_SECTION_ICON = { emailers: Mail, ads: Megaphone, social: Share2, community: Users } as const;

const BASE = import.meta.env.BASE_URL;

// Text-first nav: readable 13.5px labels, quiet icons, one clear active state.
const activeClass = 'text-white bg-white/[0.07] shadow-[inset_0_0_0_1px_rgba(255,255,255,0.06)] before:content-[""] before:absolute before:-left-[10px] before:top-1/2 before:-translate-y-1/2 before:w-[3px] before:h-[18px] before:bg-[var(--brand-primary,#2896FB)] before:rounded-r-[3px]';
const inactiveClass = 'text-[#A8B3C7] hover:text-white hover:bg-white/[0.04]';
const btnBase = 'w-full flex items-center gap-[10px] h-[36px] px-[10px] rounded-[10px] transition-colors duration-150 relative text-[13.5px] font-medium text-left';

function iconCls(active: boolean) {
  return `w-[16px] h-[16px] shrink-0 ${active ? 'opacity-100' : 'opacity-55'}`;
}

interface SidebarProps {
  currentMode: string;
  setMode: (mode: string) => void;
  summerSection?: SummerSection;
  setSummerSection?: (s: SummerSection) => void;
  mobileOpen?: boolean;
  onClose?: () => void;
}

function NavButton({ tool, active, onClick }: { tool: NavTool; active: boolean; onClick: () => void }) {
  const Icon = tool.icon;
  return (
    <button
      data-testid={`button-sidebar-${tool.id}`}
      aria-current={active ? "page" : undefined}
      onClick={onClick}
      className={`${btnBase} cursor-pointer ${active ? activeClass : inactiveClass}`}
    >
      <Icon className={iconCls(active)} />
      <span className="flex-1 truncate">{tool.label}</span>
      {tool.badge && (
        <span className="text-[10.5px] font-semibold text-[#FFD000] bg-[rgba(255,208,0,0.1)] px-[6px] py-[1px] rounded-full">{tool.badge}</span>
      )}
    </button>
  );
}

export function Sidebar({ currentMode, setMode, summerSection = "emailers", setSummerSection, mobileOpen, onClose }: SidebarProps) {
  const [brandMode, setBrandMode] = useBrandMode();
  const theme = BRAND_THEMES[brandMode];
  const handleSetMode = (mode: string) => {
    setMode(mode);
    onClose?.();
  };
  const isLU = brandMode === "levelup26";
  const isSummer = brandMode === "summer-of-ai";
  const [query, setQuery] = useState("");
  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    const all = groupsFor(brandMode);
    if (!q) return all;
    return all
      .map((g) => ({ ...g, tools: g.tools.filter((t) => `${t.label} ${t.description} ${g.label}`.toLowerCase().includes(q)) }))
      .filter((g) => g.tools.length);
  }, [brandMode, query]);

  const [brandMenuOpen, setBrandMenuOpen] = useState(false);
  const brandMenuRef = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!mobileOpen) return;
    const onEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose?.();
    };
    window.addEventListener("keydown", onEscape);
    return () => window.removeEventListener("keydown", onEscape);
  }, [mobileOpen, onClose]);
  useEffect(() => {
    if (!brandMenuOpen) return;
    const onDoc = (e: MouseEvent) => {
      if (!brandMenuRef.current?.contains(e.target as Node)) setBrandMenuOpen(false);
    };
    const onEsc = (e: KeyboardEvent) => { if (e.key === "Escape") setBrandMenuOpen(false); };
    document.addEventListener("mousedown", onDoc);
    document.addEventListener("keydown", onEsc);
    return () => {
      document.removeEventListener("mousedown", onDoc);
      document.removeEventListener("keydown", onEsc);
    };
  }, [brandMenuOpen]);

  return (
    <>
      {mobileOpen && (
        <button aria-label="Close navigation" data-testid="button-sidebar-backdrop" className="fixed inset-0 bg-black/60 z-40 md:hidden" onClick={onClose} />
      )}
      <nav className={`
        bg-[#060d1a] flex-col shrink-0 z-50 border-r border-white/[0.06]
        fixed inset-y-0 left-0 w-[260px] transition-transform duration-300 ease-out
        ${mobileOpen ? 'flex translate-x-0' : 'hidden -translate-x-full'}
        md:flex md:relative md:translate-x-0 md:w-[240px] md:h-screen
      `}>
        <div className="h-[60px] px-[18px] flex items-center gap-[10px] relative shrink-0">
          <img src={BRAND_THEMES.highlevel.logoIconUrl} alt="HighLevel" className="w-[22px] h-[22px] object-contain" />
          <div className="text-[16px] font-bold text-white tracking-[-0.3px] flex-1">Brand Engine</div>
          <button aria-label="Close navigation" data-testid="button-sidebar-close" onClick={onClose} className="md:hidden w-[28px] h-[28px] flex items-center justify-center rounded-[8px] text-[#94A3B8] hover:text-white hover:bg-white/10 transition-all cursor-pointer">
            <X className="w-[18px] h-[18px]" />
          </button>
        </div>

        <div className="px-[14px] pb-[14px] shrink-0">
          <div ref={brandMenuRef} className="relative">
            {/* Trigger — stylish rounded pill */}
            <button
              onClick={() => setBrandMenuOpen((v) => !v)}
              className="w-full flex items-center gap-[10px] pl-[8px] pr-[12px] py-[7px] rounded-full border cursor-pointer transition-all duration-200 hover:brightness-[1.08]"
              style={{
                background: "linear-gradient(180deg, rgba(255,255,255,0.05), rgba(255,255,255,0.015))",
                borderColor: brandMenuOpen ? "rgba(255,255,255,0.16)" : "rgba(255,255,255,0.08)",
                boxShadow:
                  "inset 0 1px 0 rgba(255,255,255,0.05), inset 0 -1px 0 rgba(0,0,0,0.25), 0 6px 18px rgba(0,0,0,0.3)",
              }}
            >
              {/* Brand icon */}
              {isLU ? (
                <img
                  src={`${BASE}levelup26/logo-light-navy.png`}
                  alt="LevelUp 26"
                  className="w-[58px] h-[28px] rounded-[7px] shrink-0 object-contain bg-[#09233e]"
                  style={{ boxShadow: "0 4px 14px rgba(0,0,0,0.45), inset 0 0 0 1px rgba(255,255,255,0.08)" }}
                />
              ) : (
                <span
                  className="relative w-[26px] h-[26px] rounded-full shrink-0 overflow-hidden flex items-center justify-center"
                  style={{
                    background: "linear-gradient(135deg, #0B1530 0%, #0A1024 100%)",
                    boxShadow: "0 4px 14px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.08), inset 0 0 0 1px rgba(255,255,255,0.06)",
                  }}
                >
                  <img src={theme.logoIconUrl} alt="" className="relative z-10 w-[16px] h-[16px] object-contain" />
                  <span
                    aria-hidden
                    className="absolute inset-0 opacity-70 pointer-events-none"
                    style={{ background: "linear-gradient(180deg, rgba(255,255,255,0.4) 0%, rgba(255,255,255,0) 55%)" }}
                  />
                </span>
              )}
              <span className="flex-1 text-left text-[13px] font-bold text-white tracking-[-0.1px]" style={{ textShadow: "0 1px 2px rgba(0,0,0,0.25)" }}>
                {theme.name}
              </span>
              <ChevronDown
                className="w-[14px] h-[14px] text-[#94A3B8] transition-transform duration-200 shrink-0"
                style={{ transform: brandMenuOpen ? "rotate(180deg)" : "rotate(0deg)" }}
              />
            </button>

            {/* Menu */}
            {brandMenuOpen && (
              <div
                className="absolute left-0 right-0 top-[calc(100%+6px)] z-[60] p-[5px] rounded-[14px] border backdrop-blur-[20px]"
                style={{
                  background: "rgba(8,12,22,0.96)",
                  borderColor: "rgba(255,255,255,0.09)",
                  boxShadow: "0 16px 40px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.04)",
                }}
              >
                {(Object.keys(BRAND_THEMES) as BrandMode[]).map((m) => {
                  const t = BRAND_THEMES[m];
                  const active = brandMode === m;
                  return (
                    <button
                      key={m}
                      onClick={() => { setBrandMode(m); setBrandMenuOpen(false); }}
                      className="w-full flex items-center gap-[10px] pl-[7px] pr-[10px] py-[7px] rounded-[10px] cursor-pointer transition-colors duration-150 hover:bg-white/[0.06]"
                      style={{ background: active ? "rgba(255,255,255,0.04)" : "transparent" }}
                    >
                      {m === "levelup26" ? (
                        <img
                          src={`${BASE}levelup26/logo-light-navy.png`}
                          alt="LevelUp 26"
                          className="w-[44px] h-[24px] rounded-[6px] shrink-0 object-contain bg-[#09233e]"
                          style={{ boxShadow: "0 3px 10px rgba(0,0,0,0.4), inset 0 0 0 1px rgba(255,255,255,0.08)" }}
                        />
                      ) : (
                        <span
                          className="relative w-[22px] h-[22px] rounded-full shrink-0 overflow-hidden flex items-center justify-center"
                          style={{
                            background: "linear-gradient(135deg, #0B1530 0%, #0A1024 100%)",
                            boxShadow: "0 3px 10px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.07), inset 0 0 0 1px rgba(255,255,255,0.06)",
                          }}
                        >
                          <img src={t.logoIconUrl} alt="" className="relative z-10 w-[14px] h-[14px] object-contain" />
                          <span
                            aria-hidden
                            className="absolute inset-0 opacity-70 pointer-events-none"
                            style={{ background: "linear-gradient(180deg, rgba(255,255,255,0.35) 0%, rgba(255,255,255,0) 55%)" }}
                          />
                        </span>
                      )}
                      <span
                        className="flex-1 text-left text-[12px] font-bold tracking-[-0.1px] whitespace-nowrap"
                        style={{ color: active ? "#FFFFFF" : "#CBD5E1" }}
                      >
                        {t.name}
                      </span>
                      {active && <Check className="w-[13px] h-[13px] shrink-0" style={{ color: "#FFFFFF" }} />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>
        
        <div className="px-[14px] pb-[10px] shrink-0 flex flex-col gap-[2px]">
          <NavButton tool={HOME_TOOL} active={currentMode === "home"} onClick={() => handleSetMode("home")} />
          {!isSummer && (
            <label className="mt-[6px] flex items-center gap-[8px] h-[34px] px-[10px] rounded-[10px] bg-white/[0.03] border border-white/[0.06] focus-within:border-white/[0.16] transition-colors">
              <Search className="w-[14px] h-[14px] text-[#64748B] shrink-0" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && groups[0]?.tools[0]) { handleSetMode(groups[0].tools[0].id); setQuery(""); } if (e.key === "Escape") setQuery(""); }}
                placeholder="Find a tool"
                aria-label="Find a tool"
                className="flex-1 min-w-0 bg-transparent border-none outline-none text-[13px] text-white placeholder:text-[#64748B]"
              />
            </label>
          )}
        </div>

        <div className="flex-1 overflow-y-auto overflow-x-hidden sidebar-scroll pb-[8px]">
        {!isSummer && groups.map((g) => (
          <div key={g.label} className="px-[14px] mb-[6px]">
            <div className="text-[12px] font-medium text-[#64748B] px-[10px] pt-[10px] pb-[6px]">{g.label}</div>
            <div className="flex flex-col gap-[2px]">
              {g.tools.map((t) => <NavButton key={t.id} tool={t} active={currentMode === t.id} onClick={() => { handleSetMode(t.id); setQuery(""); }} />)}
            </div>
          </div>
        ))}
        {!isSummer && !groups.length && <div className="px-[24px] py-[12px] text-[13px] text-[#64748B]">No tool matches "{query}"</div>}
        {isSummer && (
          <>
          {SUMMER_THEME_ORDER.map((id) => {
            const st = SUMMER_THEMES[id];
            const mode = `summer-${id}`;
            const themeActive = currentMode === mode;
            const ac = st.palette.accent;
            return (
              <div key={id} className="px-[12px] mb-[10px] relative">
                <div className="flex items-center gap-[8px] pt-[8px] px-[12px] pb-[10px]">
                  <span
                    aria-hidden
                    className="w-[8px] h-[8px] rounded-full shrink-0"
                    style={{ background: ac, boxShadow: themeActive ? `0 0 0 3px ${ac}33` : 'none' }}
                  />
                  <span
                    className="text-[10px] font-semibold uppercase tracking-[1.4px]"
                    style={{ color: themeActive ? ac : '#94a3b880' }}
                  >
                    {st.name}
                  </span>
                </div>
                {SUMMER_SECTIONS.map((s) => {
                  const Icon = SUMMER_SECTION_ICON[s.id];
                  const active = themeActive && summerSection === s.id;
                  return (
                    <button
                      key={s.id}
                      onClick={() => { handleSetMode(mode); setSummerSection?.(s.id); }}
                      className={`${btnBase} cursor-pointer ${active ? activeClass : inactiveClass}`}
                    >
                      <Icon className={iconCls(active)} />
                      {s.label}
                    </button>
                  );
                })}
              </div>
            );
          })}
          </>
        )}
        </div>

        <div className="mt-auto shrink-0 px-[14px] pt-[10px] pb-[16px] border-t border-white/[0.06] flex flex-col gap-[2px]">
          {UTILITY_TOOLS.map((t) => <NavButton key={t.id} tool={t} active={currentMode === t.id} onClick={() => handleSetMode(t.id)} />)}
        </div>
      </nav>
    </>
  );
}
