import { useEffect, useRef } from "react";

// Page-wide silk aurora in HighLevel colours. Full strength on the Craft Magic start, a quiet drift behind the tools.
// Perf: blur is drawn inside the 1/4-res canvas (no CSS filter over the viewport), it only animates on the
// Craft Magic start (strong) and freezes behind the tools / when the tab is hidden, so glass panels stop re-blurring every frame.
export default function AuroraBg({ strong }: { strong: boolean }) {
  const cv = useRef<HTMLCanvasElement | null>(null);
  const live = useRef(strong);
  const kick = useRef<() => void>(() => {});
  useEffect(() => { live.current = strong; kick.current(); }, [strong]);
  useEffect(() => {
    const c = cv.current; if (!c) return;
    const x = c.getContext("2d"); if (!x) return;
    const reduce = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    let W = 0, H = 0, raf = 0, last = 0;
    const fit = () => { W = c.width = Math.max(1, Math.round(window.innerWidth / 4)); H = c.height = Math.max(1, Math.round(window.innerHeight / 4)); if (!raf) draw(performance.now(), true); };
    const B: [string, number, number, number, number][] = [["#2896FB", .55, .22, 1.0, 0], ["#7CC4FF", .65, .38, 1.3, 2], ["#9EF0B8", .45, .55, .8, 4], ["#FFE47A", .40, .66, 1.1, 1], ["#B9C8FF", .55, .46, .9, 3]];
    const draw = (ms: number, once = false) => {
      const go = !once && !reduce && live.current && !document.hidden;
      raf = go ? requestAnimationFrame((m) => draw(m)) : 0;
      if (!once && ms - last < 40 && last) return; last = ms;
      const t = ms / 1000; x.clearRect(0, 0, W, H);
      x.filter = "blur(9px)"; // = old CSS blur(34px) at 1/4 res
      const dark = document.documentElement.classList.contains("ui-dark");
      for (const [col0, a, y0, sp, ph] of B) {
        // dark mode: green/yellow ribbons go muddy olive over navy, so use blues only
        const col = dark ? (col0 === "#9EF0B8" ? "#3E7BFA" : col0 === "#FFE47A" ? "#5AB0FF" : col0) : col0;
        x.beginPath(); const amp = H * .1;
        for (let i = 0; i <= 40; i++) { const px = i / 40 * W, py = H * y0 + Math.sin(i / 40 * Math.PI * 1.8 + t * .35 * sp + ph) * amp + Math.sin(i / 40 * Math.PI * 5 + t * .22 * sp + ph * 2) * amp * .35; i ? x.lineTo(px, py) : x.moveTo(px, py); }
        for (let i = 40; i >= 0; i--) { const px = i / 40 * W, py = H * (y0 + .14) + Math.sin(i / 40 * Math.PI * 1.4 + t * .28 * sp + ph + 1) * amp * 1.1; x.lineTo(px, py); }
        x.closePath(); x.globalAlpha = a; x.fillStyle = col; x.fill();
      }
      x.globalAlpha = 1; x.filter = "none";
    };
    kick.current = () => { if (!raf) draw(performance.now(), !live.current); };
    const vis = () => kick.current();
    fit(); window.addEventListener("resize", fit); document.addEventListener("visibilitychange", vis);
    kick.current();
    return () => { cancelAnimationFrame(raf); raf = 0; kick.current = () => {}; window.removeEventListener("resize", fit); document.removeEventListener("visibilitychange", vis); };
  }, []);
  return <canvas ref={cv} className={`ui-aurora${strong ? " on" : ""}`} aria-hidden />;
}
