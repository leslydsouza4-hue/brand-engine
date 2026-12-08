import type { ReactNode } from "react";
import { CalendarDays, CalendarOff, MousePointerClick, PlayCircle, type LucideIcon } from "lucide-react";

export type SizeOpt = { key: string; label: string; dims?: string; ar: string };

const fit = (ar: string) => {
  const [a, b] = ar.split("/").map(Number); const r = a / (b || 1), W = 46, H = 34;
  return r > W / H ? { width: W, height: Math.round(W / r) } : { height: H, width: Math.round(H * r) };
};

// Format picker: a true-ratio frame per size, so the shape reads at a glance.
export function SizePicker({ options, value, onPick }: { options: SizeOpt[]; value: string; onPick: (key: string) => void }) {
  return (
    <div className="pp-size" style={{ gridTemplateColumns: `repeat(${options.length}, 1fr)` }}>
      {options.map(o => (
        <button key={o.key} className={value === o.key ? "on" : ""} aria-pressed={value === o.key} onClick={() => onPick(o.key)}>
          <span className="pp-fr"><i style={fit(o.ar)} /></span>
          <b>{o.label}</b>
          {o.dims && <small>{o.dims.replace(/\s/g, "")}</small>}
        </button>
      ))}
    </div>
  );
}

function iconFor(label: string): ReactNode {
  const l = label.toLowerCase();
  const d = l.match(/day\s*(\d)/);
  if (d) return <span className="pp-day">{d[1]}</span>;
  const I: LucideIcon = l.startsWith("no date") ? CalendarOff : l === "cta" ? MousePointerClick : l.startsWith("replay") ? PlayCircle : CalendarDays;
  return <I size={16} />;
}

// Variant picker: icon chips instead of a grey text strip.
export function VariantPicker({ options, value, onPick }: { options: { id: string; label: string }[]; value: string; onPick: (id: string) => void }) {
  return (
    <div className="pp-var">
      {options.map(o => {
        return (
          <button key={o.id} className={value === o.id ? "on" : ""} aria-pressed={value === o.id} onClick={() => onPick(o.id)}>
            {iconFor(o.label)}<span>{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}
