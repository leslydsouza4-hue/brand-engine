import { useRef, type PointerEvent as ReactPointerEvent } from "react";

const clamp = (v: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, v));

/**
 * Drag an element on the live preview instead of typing X/Y numbers.
 * Offsets are percentages: of the positioned parent (`left/top: N%`) or of the
 * element's own box (`translate(N%, N%)`). Screen-pixel deltas are converted
 * with the rendered (already scaled) rect, so it works on zoomed-out previews too.
 */
export function useDragOffset(opts: {
  x: number;
  y: number;
  onChange: (x: number, y: number) => void;
  relativeTo?: "parent" | "self";
  rangeX?: [number, number];
  rangeY?: [number, number];
  /** Rounds to whole numbers by default, matching the existing sliders. */
  step?: number;
}) {
  const ref = useRef(opts);
  ref.current = opts;

  const onPointerDown = (e: ReactPointerEvent<HTMLElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    e.stopPropagation();
    const el = e.currentTarget;
    const box = (ref.current.relativeTo === "self" ? el : ((el.offsetParent as HTMLElement | null) ?? el.parentElement ?? el)).getBoundingClientRect();
    if (!box.width || !box.height) return;
    const start = { px: e.clientX, py: e.clientY, x: ref.current.x, y: ref.current.y };
    const step = ref.current.step ?? 1;
    const snap = (v: number) => Math.round(v / step) * step;
    const prevCursor = document.body.style.cursor;
    document.body.style.cursor = "grabbing";
    el.style.cursor = "grabbing";

    const move = (ev: PointerEvent) => {
      const o = ref.current;
      const [x0, x1] = o.rangeX ?? [-100, 100];
      const [y0, y1] = o.rangeY ?? [-100, 100];
      const nx = clamp(snap(start.x + ((ev.clientX - start.px) / box.width) * 100), x0, x1);
      const ny = clamp(snap(start.y + ((ev.clientY - start.py) / box.height) * 100), y0, y1);
      o.onChange(nx, ny);
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      document.body.style.cursor = prevCursor;
      el.style.cursor = "";
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };

  return {
    onPointerDown,
    onDragStart: (e: { preventDefault(): void }) => e.preventDefault(),
    title: "Drag to move",
    "data-draggable-offset": "true",
  } as const;
}

/**
 * Same idea for templates rendered as plain functions: put the handler on the
 * preview wrapper and mark the movable photo with `data-drag-photo`. A press
 * that lands on the photo (even under an overlay) drags it; anything else
 * passes through untouched.
 */
export function useDragSurface(opts: {
  x: number;
  y: number;
  onChange: (x: number, y: number) => void;
  rangeX?: [number, number];
  rangeY?: [number, number];
  step?: number;
}) {
  const ref = useRef(opts);
  ref.current = opts;
  const onPointerDownCapture = (e: ReactPointerEvent<HTMLElement>) => {
    if (e.button !== 0) return;
    const root = e.currentTarget;
    const hit = document.elementsFromPoint(e.clientX, e.clientY)
      .find((n) => root.contains(n) && (n as HTMLElement).closest?.("[data-drag-photo]")) as HTMLElement | undefined;
    const photo = hit?.closest("[data-drag-photo]") as HTMLElement | null | undefined;
    if (!photo) return;
    // Something interactive on top (a draggable pill, a button) keeps its own behaviour.
    if ((e.target as HTMLElement).closest("button, input, [data-draggable-offset], [data-no-photo-drag]")) return;
    e.preventDefault();
    e.stopPropagation();
    const box = photo.getBoundingClientRect();
    if (!box.width || !box.height) return;
    const start = { px: e.clientX, py: e.clientY, x: ref.current.x, y: ref.current.y };
    const step = ref.current.step ?? 1;
    const snap = (v: number) => Math.round(v / step) * step;
    const prevCursor = document.body.style.cursor;
    document.body.style.cursor = "grabbing";
    const move = (ev: PointerEvent) => {
      const o = ref.current;
      const [x0, x1] = o.rangeX ?? [-100, 100];
      const [y0, y1] = o.rangeY ?? [-100, 100];
      o.onChange(
        clamp(snap(start.x + ((ev.clientX - start.px) / box.width) * 100), x0, x1),
        clamp(snap(start.y + ((ev.clientY - start.py) / box.height) * 100), y0, y1),
      );
    };
    const up = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
      window.removeEventListener("pointercancel", up);
      document.body.style.cursor = prevCursor;
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", up);
  };
  return { onPointerDownCapture };
}
