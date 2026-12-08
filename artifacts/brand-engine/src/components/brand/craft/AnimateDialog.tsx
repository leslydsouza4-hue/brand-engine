import { memo, useEffect, useMemo, useRef, useState } from "react";
import { createPortal, flushSync } from "react-dom";
import { createContext as shotContext, destroyContext, domToCanvas } from "modern-screenshot";
import { Download, Film, Loader2, Pause, Play, X } from "lucide-react";
import { ANIM_SETTLE, CraftDesign, SIZES, type SizeKey } from "./CraftDesign";
import type { CraftDoc, CraftImages } from "./craftTypes";
import { getFontEmbedCSS } from "../fontEmbed";
import { ArrayBufferTarget, Muxer } from "./vendor/mp4-muxer.mjs";

const FPS = 30;
const Recorder = memo(CraftDesign);
const DURS = [5, 8, 12];

/** "Animate this": the same on-brand design, brought to life and saved as an MP4 right in the browser. */
export function AnimateDialog({ doc, images, size, onClose }: { doc: CraftDoc; images: CraftImages; size: SizeKey; onClose: () => void }) {
  const S = SIZES[size];
  const [dur, setDur] = useState(8);
  const [t, setT] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [busy, setBusy] = useState<null | { done: number; total: number; stage: string }>(null);
  const [err, setErr] = useState<string | null>(null);
  const [frameT, setFrameT] = useState(0);
  const host = useRef<HTMLDivElement | null>(null);
  const recAnim = useMemo(() => ({ t: frameT, dur }), [frameT, dur]);
  const supported = typeof window !== "undefined" && "VideoEncoder" in window;

  // looping preview
  useEffect(() => {
    if (!playing || busy) return;
    let raf = 0; const start = performance.now() - t * 1000;
    const tick = (now: number) => { setT(((now - start) / 1000) % (dur + 0.8)); raf = requestAnimationFrame(tick); };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, dur, busy]);

  const exportMp4 = async () => {
    const node = host.current?.querySelector<HTMLElement>("[data-craft-design]");
    if (!node || !supported) return;
    setErr(null);
    const total = Math.round(dur * FPS);
    setBusy({ done: 0, total, stage: "Preparing" });
    let ctx: Awaited<ReturnType<typeof shotContext>> | null = null;
    try {
      await document.fonts?.ready;
      const fontCss = await getFontEmbedCSS();
      flushSync(() => setFrameT(0));
      ctx = await shotContext(node, { width: S.w, height: S.h, scale: 1, font: { cssText: fontCss }, workerUrl: null, autoDestruct: false } as never);
      const muxer = new Muxer({ target: new ArrayBufferTarget(), video: { codec: "avc", width: S.w, height: S.h }, fastStart: "in-memory" });
      let encErr: unknown = null;
      const enc = new VideoEncoder({ output: (chunk, meta) => muxer.addVideoChunk(chunk, meta), error: (e) => { encErr = e; } });
      enc.configure({ codec: "avc1.640028", width: S.w, height: S.h, bitrate: 8_000_000, framerate: FPS });
      let still: HTMLCanvasElement | null = null;
      for (let i = 0; i < total; i++) {
        const ft = i / FPS;
        let canvas: HTMLCanvasElement;
        if (ft > ANIM_SETTLE + 0.1 && still) canvas = still; // the design has settled: reuse the last frame
        else {
          flushSync(() => setFrameT(ft));
          canvas = await domToCanvas(ctx);
          if (ft > ANIM_SETTLE) still = canvas;
        }
        const frame = new VideoFrame(canvas, { timestamp: Math.round((i * 1e6) / FPS), duration: Math.round(1e6 / FPS) });
        enc.encode(frame, { keyFrame: i % (FPS * 2) === 0 });
        frame.close();
        if (encErr) throw encErr;
        if (i % 3 === 0) setBusy({ done: i + 1, total, stage: "Recording" });
        if (enc.encodeQueueSize > 8) await new Promise((r) => setTimeout(r, 0));
      }
      setBusy({ done: total, total, stage: "Saving" });
      await enc.flush();
      muxer.finalize();
      const blob = new Blob([(muxer.target as ArrayBufferTarget).buffer], { type: "video/mp4" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `${(doc.fields.headline || "craft").replace(/[^a-z0-9]+/gi, "_").slice(0, 40)}_${size.replace(":", "x")}_${dur}s.mp4`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 20000);
    } catch (e) {
      console.error("[animate] export failed", e);
      setErr("Could not make the video in this browser. Try Chrome, or a shorter length.");
    } finally {
      if (ctx) destroyContext(ctx);
      setBusy(null);
    }
  };

  const scale = Math.min(520 / S.h, 640 / S.w);
  return createPortal(
    <div className="an-back" onPointerDown={(e) => { if (e.target === e.currentTarget && !busy) onClose(); }}>
      <div className="an">
        <div className="an-h"><span className="an-ic"><Film size={16} /></span><b>Animate this design</b><button onClick={onClose} disabled={!!busy} aria-label="Close"><X size={16} /></button></div>
        <div className="an-body">
          <div className="an-stage" style={{ width: S.w * scale, height: S.h * scale }}>
            <div style={{ transform: `scale(${scale})`, transformOrigin: "0 0", width: S.w, height: S.h, pointerEvents: "none" }}>
              <CraftDesign doc={doc} images={images} size={size} anim={{ t: busy ? frameT : t, dur }} />
            </div>
          </div>
          <div className="an-side">
            <label className="an-l">Length</label>
            <div className="an-seg">{DURS.map((d) => <button key={d} className={dur === d ? "on" : ""} onClick={() => { setDur(d); setT(0); }} disabled={!!busy}>{d}s</button>)}</div>
            <p className="an-p">Every part arrives in order, top to bottom, then holds so people can read it. {size} at 30 fps.</p>
            <button className="an-play" onClick={() => setPlaying((p) => !p)} disabled={!!busy}>{playing ? <Pause size={15} /> : <Play size={15} />}{playing ? "Pause preview" : "Play preview"}</button>
            {busy ? (
              <div className="an-prog"><div><span>{busy.stage}…</span><b>{Math.round((busy.done / busy.total) * 100)}%</b></div><i style={{ width: `${(busy.done / busy.total) * 100}%` }} /></div>
            ) : (
              <button className="an-go" onClick={() => void exportMp4()} disabled={!supported}>{supported ? <Download size={16} /> : <Loader2 size={16} />}Download MP4</button>
            )}
            {!supported && <p className="an-err">Video export needs Chrome or Edge.</p>}
            {err && <p className="an-err">{err}</p>}
          </div>
        </div>
      </div>
      {/* full-size copy that gets recorded frame by frame */}
      <div ref={host} style={{ position: "fixed", left: -40000, top: 0, pointerEvents: "none" }} aria-hidden>
        <Recorder doc={doc} images={images} size={size} anim={recAnim} />
      </div>
    </div>,
    document.body,
  );
}
