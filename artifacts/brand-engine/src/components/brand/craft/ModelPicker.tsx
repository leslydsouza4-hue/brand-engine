import { useEffect, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";
import { MODELS, readModel, saveModel, type CraftModelId } from "./craftTypes";


export function useCraftModel(): [CraftModelId, (m: CraftModelId) => void] {
  const [m, setM] = useState<CraftModelId>(readModel);
  useEffect(() => {
    const on = () => setM(readModel());
    window.addEventListener("brand-engine:craft-model", on);
    return () => window.removeEventListener("brand-engine:craft-model", on);
  }, []);
  return [m, (v) => { saveModel(v); setM(v); window.dispatchEvent(new Event("brand-engine:craft-model")); }];
}

/** "Highly Max ▾" — pick which generator writes the copy. */
export function ModelPicker({ up }: { up?: boolean }) {
  const [model, setModel] = useCraftModel();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);
  useEffect(() => {
    if (!open) return;
    const off = (e: MouseEvent) => { if (!ref.current?.contains(e.target as Node)) setOpen(false); };
    document.addEventListener("mousedown", off);
    return () => document.removeEventListener("mousedown", off);
  }, [open]);
  const cur = MODELS.find((x) => x.id === model)!;
  return (
    <div className="mp" ref={ref}>
      <button className="mp-btn" onClick={() => setOpen((o) => !o)} aria-haspopup="listbox" aria-expanded={open} title="Choose the generator">
        {cur.name}<ChevronDown size={14} />
      </button>
      {open && (
        <div className={`mp-menu ${up ? "up" : ""}`} role="listbox">
          {MODELS.map((x) => (
            <button key={x.id} role="option" aria-selected={x.id === model} onClick={() => { setModel(x.id); setOpen(false); }}>
              <span><b>{x.name}<em>{x.tag}</em></b><small>{x.desc}</small></span>
              {x.id === model && <Check size={16} />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
