import { ArrowUp, History } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useUser } from "@clerk/react";
import { BRAND_THEMES } from "./brandModeStore";

const EXAMPLES = [
  "Instagram post for the AI Studio launch",
  "LinkedIn carousel: 3 ways agencies save time with Workflows",
  "Black Friday ad, bold headline, yellow offer badge",
  "Webinar promo for next Thursday's masterclass",
];

/** Empty, Gemini-style first screen of Craft Magic. Sending hands the prompt to the editor and runs it. */
export function CraftStart({ onSend, onSkip }: { onSend: (prompt: string) => void; onSkip: () => void }) {
  const { user } = useUser();
  const first = user?.firstName || user?.fullName?.split(" ")[0] || "";
  const [value, setValue] = useState("");
  const [ph, setPh] = useState("");
  const ta = useRef<HTMLTextAreaElement | null>(null);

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

  const send = () => { const v = value.trim(); if (v) onSend(v); };

  return (
    <div className="cm-start">
      <div className="cm-fx" aria-hidden><i className="b1" /><i className="b2" /><i className="b3" /><i className="b4" /><div className="dots" /></div>
      <button onClick={onSkip} title="Open the full editor" aria-label="Open the full editor"
        className="absolute top-[14px] right-[16px] z-[2] h-[34px] px-[12px] rounded-[10px] flex items-center gap-[7px] text-[12.5px] font-semibold text-[var(--mu)] hover:bg-white/70 hover:text-[var(--tx)] cursor-pointer">
        <History size={16} /> Full editor
      </button>
      <div className="cm-hero">
        <div className="cm-hlx"><img src={BRAND_THEMES.highlevel.logoIconUrl} alt="" /></div>
        <h1>Hi{first ? ` ${first}` : ""}, <span>what should we craft?</span></h1>
        <div className="cm-box">
          <textarea
            ref={ta}
            rows={2}
            value={value}
            placeholder={ph}
            aria-label="Describe what to craft"
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
          />
          <div className="r">
            <button className="send" disabled={!value.trim()} onClick={send} aria-label="Craft it"><ArrowUp size={18} /></button>
          </div>
        </div>
      </div>
    </div>
  );
}
