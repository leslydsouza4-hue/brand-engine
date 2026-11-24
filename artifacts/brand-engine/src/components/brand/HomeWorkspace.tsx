import { useEffect, useState } from "react";
import { ArrowRight, Sparkles, Clock } from "lucide-react";
import { useUser } from "@clerk/react";
import { useSessions } from "@/components/brand/sessions/SessionProvider";
import type { SessionSummary } from "@/components/brand/sessions/sessionClient";
import { useBrandMode } from "./brandModeStore";
import { findTool, groupsFor, readRecentTools, type NavTool } from "./navConfig";

function timeAgo(iso: string) {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  const d = Math.floor(s / 86400);
  return d === 1 ? "yesterday" : `${d} days ago`;
}

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

function ToolCard({ tool, onOpen }: { tool: NavTool; onOpen: (id: string) => void }) {
  const Icon = tool.icon;
  return (
    <button
      data-testid={`home-tool-${tool.id}`}
      onClick={() => onOpen(tool.id)}
      className="group text-left flex items-start gap-[12px] p-[16px] rounded-[14px] bg-white/[0.025] border border-white/[0.06] hover:bg-white/[0.05] hover:border-white/[0.12] transition-colors cursor-pointer"
    >
      <span className="w-[34px] h-[34px] rounded-[10px] bg-white/[0.05] flex items-center justify-center shrink-0">
        <Icon className="w-[17px] h-[17px] text-[var(--brand-primary,#2896FB)]" />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-center gap-[8px] text-[14.5px] font-semibold text-white">
          {tool.label}
          {tool.badge && <span className="text-[11px] font-semibold text-[#FFD000] bg-[rgba(255,208,0,0.1)] px-[6px] rounded-full">{tool.badge}</span>}
        </span>
        <span className="block text-[13px] leading-[1.45] text-[#8A97AD] mt-[3px]">{tool.description}</span>
      </span>
      <ArrowRight className="w-[15px] h-[15px] text-[#64748B] opacity-0 group-hover:opacity-100 transition-opacity mt-[2px]" />
    </button>
  );
}

export function HomeWorkspace({ onOpen, onPrompt }: { onOpen: (mode: string) => void; onPrompt: (prompt: string) => void }) {
  const { user } = useUser();
  const [brandMode] = useBrandMode();
  const { activeTeamId, list, open } = useSessions();
  const [sessions, setSessions] = useState<SessionSummary[]>([]);
  const [prompt, setPrompt] = useState("");
  const recentTools = readRecentTools().map(findTool).filter((t): t is NavTool => !!t);
  const isHL = brandMode === "highlevel";
  // On HighLevel the prompt bar is Craft Magic, so its single-card group is skipped.
  const groups = groupsFor(brandMode).filter((g) => !(isHL && g.label === "Create"));

  useEffect(() => {
    if (!activeTeamId) return;
    let live = true;
    list(false).then((s) => { if (live) setSessions([...s].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)).slice(0, 4)); }).catch(() => {});
    return () => { live = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTeamId]);

  const firstName = user?.fullName?.split(" ")[0];
  const submit = () => { const p = prompt.trim(); if (p) onPrompt(p); };

  return (
    <div className="flex-1 overflow-y-auto">
      <div className="max-w-[1080px] mx-auto px-[24px] md:px-[40px] py-[40px] flex flex-col gap-[40px]">
        <section>
          <h1 className="text-[30px] md:text-[34px] font-bold text-white tracking-[-0.8px] leading-[1.15] m-0">
            {greeting()}{firstName ? `, ${firstName}` : ""}.
          </h1>
          <p className="text-[16px] text-[#8A97AD] mt-[8px] mb-0">What are we making today?</p>

          {isHL && (
            <form
              onSubmit={(e) => { e.preventDefault(); submit(); }}
              className="mt-[22px] flex items-center gap-[10px] p-[8px] pl-[18px] rounded-[16px] bg-white/[0.04] border border-white/[0.1] focus-within:border-[var(--brand-primary,#2896FB)] transition-colors"
            >
              <Sparkles className="w-[18px] h-[18px] text-[var(--brand-primary,#2896FB)] shrink-0" />
              <input
                data-testid="home-prompt"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="Describe a design, e.g. launch post for the new AI Voice Agent"
                className="flex-1 min-w-0 bg-transparent border-none outline-none text-[15px] text-white placeholder:text-[#5B6880] h-[40px]"
              />
              <button
                type="submit"
                disabled={!prompt.trim()}
                className="h-[40px] px-[18px] rounded-[12px] bg-[var(--brand-primary,#2896FB)] text-white text-[14px] font-semibold disabled:opacity-40 cursor-pointer disabled:cursor-default flex items-center gap-[6px]"
              >
                Create <ArrowRight className="w-[15px] h-[15px]" />
              </button>
            </form>
          )}
          {isHL && (
            <button onClick={() => onOpen("templates")} className="mt-[10px] text-[13px] text-[#7C8BA5] hover:text-white bg-transparent border-none p-0 cursor-pointer">
              Or open Craft Magic with all options →
            </button>
          )}
        </section>

        {(sessions.length > 0 || recentTools.length > 0) && (
          <section>
            <h2 className="text-[18px] font-semibold text-white tracking-[-0.2px] m-0 mb-[14px]">Continue where you left off</h2>
            {sessions.length > 0 && (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-[14px]">
                {sessions.map((s) => (
                  <button
                    key={s.id}
                    data-testid={`home-session-${s.id}`}
                    onClick={() => open(s.id)}
                    className="text-left rounded-[14px] overflow-hidden bg-white/[0.025] border border-white/[0.06] hover:border-white/[0.14] transition-colors cursor-pointer"
                  >
                    <div className="aspect-[16/10] bg-white/[0.03] overflow-hidden">
                      {s.thumbnailAssetId && (
                        <img
                          src={`/api/session-teams/${encodeURIComponent(s.teamId)}/assets/${encodeURIComponent(s.thumbnailAssetId)}`}
                          alt=""
                          className="w-full h-full object-cover"
                        />
                      )}
                    </div>
                    <div className="p-[12px]">
                      <div className="text-[14px] font-semibold text-white truncate">{s.name}</div>
                      <div className="text-[12.5px] text-[#7C8BA5] mt-[2px] truncate">
                        {findTool(s.workspaceType)?.label ?? s.workspaceType} · {timeAgo(s.updatedAt)}
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            )}
            {recentTools.length > 0 && (
              <div className={`flex flex-wrap gap-[8px] ${sessions.length ? "mt-[14px]" : ""}`}>
                {recentTools.map((t) => {
                  const Icon = t.icon;
                  return (
                    <button
                      key={t.id}
                      onClick={() => onOpen(t.id)}
                      className="flex items-center gap-[8px] h-[36px] px-[14px] rounded-full bg-white/[0.04] border border-white/[0.08] hover:bg-white/[0.08] text-[13.5px] font-medium text-[#D5DCE8] cursor-pointer transition-colors"
                    >
                      <Clock className="w-[13px] h-[13px] text-[#64748B]" />
                      <Icon className="w-[14px] h-[14px] opacity-70" />
                      {t.label}
                    </button>
                  );
                })}
              </div>
            )}
          </section>
        )}

        {groups.map((g) => (
          <section key={g.label}>
            <h2 className="text-[18px] font-semibold text-white tracking-[-0.2px] m-0 mb-[14px]">{g.label}</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-[12px]">
              {g.tools.map((t) => <ToolCard key={t.id} tool={t} onOpen={onOpen} />)}
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
