import { useState, useMemo, useRef, useCallback, useEffect, useLayoutEffect } from "react";
import { Check, Image as ImageIcon, UploadCloud, Move, RotateCcw, Loader2, Sparkles, Crop, Type, Trash2, User as UserIcon, Layers, WandSparkles, Link2 } from "lucide-react";
import { useDragOffset } from "./useDragOffset";
import { CropModal } from "./CropModal";
import { DownloadButton } from "./DownloadButton";
import { BatchExportQueue } from "./BatchExportQueue";
import { useExport, type QueuedThumbnail } from "./useExport";
import { ShaunVideoEditor } from "./ShaunVideoEditor";

const VIDEO_ENABLED = false;
import { useSessionState } from "./sessions/useSessionState";
import { Segmented } from "./shaunVideo/ui";

const SHAUN_IMAGES = [
  "ShaunClark_03057_StudioSura-Photoroom.png",
  "ShaunClark_03096_StudioSura-Photoroom.png",
  "ShaunClark_03141_StudioSura-Photoroom.png",
  "ShaunClark_03182_StudioSura-Photoroom.png",
  "ShaunClark_03235_StudioSura-Photoroom.png",
  "ShaunClark_03269_StudioSura-Photoroom.png"
];

const BASE_URL = `${import.meta.env.BASE_URL}assets/shaun/`;
const BG_URL = `${import.meta.env.BASE_URL}assets/backgrounds-dark/Type=Core Gradient.png`;


export function ShaunWorkspace() {
  const { isExporting, handleExport, captureToQueue } = useExport();
  const [batchQueue, setBatchQueue] = useState<QueuedThumbnail[]>([]);
  const [activeImage, setActiveImage] = useState<string | null>(null);
  const [headline, setHeadline] = useState("");
  const [headlineMaxLines, setHeadlineMaxLines] = useState<"auto" | 1 | 2 | 3>("auto");
  const [headlineFontPx, setHeadlineFontPx] = useState<number | null>(null);
  const headlineRef = useRef<HTMLDivElement>(null);
  const [subtext, setSubtext] = useState("");
  const [stripText, setStripText] = useState("FEATURE UPDATES");

  const [shaunX, setShaunX] = useState(75);
  const [shaunY, setShaunY] = useState(50);
  const [shaunScale, setShaunScale] = useState(95);
  const [isDragging, setIsDragging] = useState(false);

  const [screenshotImage, setScreenshotImage] = useState<string | null>(null);
  const [screenshotOpacity, setScreenshotOpacity] = useState(40);
  const [screenshotScale, setScreenshotScale] = useState(85);
  const [screenshotRadius, setScreenshotRadius] = useState(16);
  const [screenshotOffsetX, setScreenshotOffsetX] = useState(0);
  const [screenshotOffsetY, setScreenshotOffsetY] = useState(0);
  const dragShot = useDragOffset({ x: screenshotOffsetX, y: screenshotOffsetY, onChange: (x, y) => { setScreenshotOffsetX(x); setScreenshotOffsetY(y); }, rangeX: [-40, 40], rangeY: [-30, 30] });
  const [screenshotStyle, setScreenshotStyle] = useState<"glow" | "float" | "neon" | "minimal">("glow");

  const [descriptUrl, setDescriptUrl] = useState("");
  const [descriptLoading, setDescriptLoading] = useState(false);
  const [descriptError, setDescriptError] = useState<string | null>(null);
  const [descriptLoaded, setDescriptLoaded] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewRef = useRef<HTMLDivElement>(null);
  const dragStartRef = useRef<{ startX: number; startY: number; origX: number; origY: number } | null>(null);

  const handleDragStart = useCallback((clientX: number, clientY: number) => {
    if (!activeImage || !previewRef.current) return;
    setIsDragging(true);
    dragStartRef.current = { startX: clientX, startY: clientY, origX: shaunX, origY: shaunY };
  }, [activeImage, shaunX, shaunY]);

  const handleDragMove = useCallback((clientX: number, clientY: number) => {
    if (!isDragging || !dragStartRef.current || !previewRef.current) return;
    const rect = previewRef.current.getBoundingClientRect();
    const dx = ((clientX - dragStartRef.current.startX) / rect.width) * 100;
    const dy = ((clientY - dragStartRef.current.startY) / rect.height) * 100;
    setShaunX(Math.max(0, Math.min(100, dragStartRef.current.origX + dx)));
    setShaunY(Math.max(0, Math.min(100, dragStartRef.current.origY + dy)));
  }, [isDragging]);

  const handleDragEnd = useCallback(() => {
    setIsDragging(false);
    dragStartRef.current = null;
  }, []);

  useEffect(() => {
    if (!isDragging) return;
    const onMove = (e: MouseEvent) => handleDragMove(e.clientX, e.clientY);
    const onTouchMove = (e: TouchEvent) => { if (e.touches[0]) handleDragMove(e.touches[0].clientX, e.touches[0].clientY); };
    const onUp = () => handleDragEnd();
    window.addEventListener("mousemove", onMove);
    window.addEventListener("mouseup", onUp);
    window.addEventListener("touchmove", onTouchMove, { passive: false });
    window.addEventListener("touchend", onUp);
    return () => {
      window.removeEventListener("mousemove", onMove);
      window.removeEventListener("mouseup", onUp);
      window.removeEventListener("touchmove", onTouchMove);
      window.removeEventListener("touchend", onUp);
    };
  }, [isDragging, handleDragMove, handleDragEnd]);

  const resetShaunPosition = () => { setShaunX(75); setShaunY(50); setShaunScale(95); };

  // Force headline into 1/2/3 lines by binary-searching the largest font size
  // that still fits within the chosen line count. "auto" lets CSS clamp do its thing.
  useLayoutEffect(() => {
    const el = headlineRef.current;
    if (!el || !headline) { setHeadlineFontPx(null); return; }
    if (headlineMaxLines === "auto") { setHeadlineFontPx(null); el.style.fontSize = ""; return; }

    const target = headlineMaxLines;
    const MAX = 38, MIN = 8;
    let lo = MIN, hi = MAX, best = MIN;
    const lineHeightFactor = 0.95;
    const measureLines = (size: number): number => {
      el.style.fontSize = `${size}px`;
      el.style.whiteSpace = target === 1 ? "nowrap" : "normal";
      // For nowrap we just need to make sure it doesn't overflow horizontally.
      if (target === 1) {
        const fits = el.scrollWidth <= el.clientWidth + 1;
        return fits ? 1 : 2;
      }
      const lh = size * lineHeightFactor;
      return Math.max(1, Math.round(el.scrollHeight / lh));
    };
    while (lo <= hi) {
      const mid = Math.floor((lo + hi) / 2);
      const lines = measureLines(mid);
      if (lines <= target) { best = mid; lo = mid + 1; }
      else { hi = mid - 1; }
    }
    el.style.fontSize = "";
    el.style.whiteSpace = target === 1 ? "nowrap" : "";
    setHeadlineFontPx(best);
  }, [headline, headlineMaxLines]);

  const wordCount = useMemo(() => {
    const words = headline.trim().split(/\s+/).filter(w => w.length > 0);
    return words.length;
  }, [headline]);

  const handleScreenshotUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        setScreenshotImage(event.target?.result as string);
      };
      reader.readAsDataURL(file);
    }
  };

  const clearScreenshot = () => {
    setScreenshotImage(null);
    setScreenshotOpacity(40);
    setScreenshotScale(85);
    setScreenshotRadius(16);
    setScreenshotOffsetX(0);
    setScreenshotOffsetY(0);
    setScreenshotStyle("glow");
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const [cropModalImage, setCropModalImage] = useState<string | null>(null);

  const handleDescriptFetch = async () => {
    const url = descriptUrl.trim();
    if (!url) return;
    if (!/^https?:\/\/share\.descript\.com\/view\/[\w-]+/.test(url)) {
      setDescriptError("Please enter a valid Descript share link");
      return;
    }
    setDescriptLoading(true);
    setDescriptError(null);
    try {
      const apiBase = import.meta.env.BASE_URL;
      const res = await fetch(`${apiBase}api/descript/fetch-meta`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url }),
      });
      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: "Failed to fetch" }));
        throw new Error(err.error || "Failed to fetch");
      }
      const data = await res.json();
      if (data.title) setHeadline(data.title);

      if (data.image) {
        setScreenshotImage(data.image);
        setScreenshotOpacity(40);
        setScreenshotScale(85);
        setScreenshotRadius(16);
        setScreenshotOffsetX(0);
        setScreenshotOffsetY(0);
        setCropModalImage(data.image);
      }
      setDescriptLoaded(true);
    } catch (err: any) {
      setDescriptError(err.message || "Something went wrong");
    } finally {
      setDescriptLoading(false);
    }
  };

  const handleCropApply = (croppedDataUrl: string) => {
    setScreenshotImage(croppedDataUrl);
    setCropModalImage(null);
  };

  const handleCropCancel = () => {
    setCropModalImage(null);
  };

  const clearDescript = () => {
    setDescriptUrl("");
    setDescriptLoaded(false);
    setDescriptError(null);
  };

  const [mode, setMode] = useSessionState<"thumbnail" | "video">("shaun.mode", "thumbnail");
  const modeSwitch = (
    <Segmented value={mode} onChange={(v: "thumbnail" | "video") => setMode(v)} options={[{ value: "thumbnail", label: "Thumbnail" }, { value: "video", label: "Video" }]} />
  );

  // Guarded hand-off: never silently overwrite an existing thumbnail screenshot.
  const handleUseFrame = (dataUrl: string) => {
    if (screenshotImage && !window.confirm("Replace the current thumbnail screenshot with this video frame?")) return;
    setScreenshotImage(dataUrl);
    setScreenshotOpacity(40);
    setScreenshotScale(85);
    setScreenshotRadius(16);
    setScreenshotOffsetX(0);
    setScreenshotOffsetY(0);
    setMode("thumbnail");
    setCropModalImage(dataUrl);
  };

  // Video is retired from Brand Engine (Lesly, 7 Dec 2026): thumbnails only.
  if (VIDEO_ENABLED && mode === "video") {
    return (
      <div className="flex flex-col md:flex-row flex-1 overflow-hidden p-0 gap-0">
        <ShaunVideoEditor modeSwitch={modeSwitch} onUseFrame={handleUseFrame} />
      </div>
    );
  }

  const LINE_OPTS = [
    { v: "auto" as const, g: "A", l: "Auto" },
    { v: 1 as const, g: "—", l: "1 line" },
    { v: 2 as const, g: "=", l: "2 lines" },
    { v: 3 as const, g: "≡", l: "3 lines" },
  ];
  const STYLE_OPTS = ["glow", "float", "neon", "minimal"] as const;

  return (
    <div className="tl-wrap">
      {/* ---------- left: all styling, always visible ---------- */}
      <div className="tl-side">
        <div className="tl-card tl-desc">
          <h6><i className="tl-ic tl-mi"><Sparkles size={14} /></i>Start from Descript<em>Auto-fill</em></h6>
          <p className="tl-dp">Paste the Descript link. Title and screenshot fill in for you.</p>
          <div className="tl-magic">
            <Link2 size={16} className="tl-li" />
            <input
              value={descriptUrl}
              onChange={e => { setDescriptUrl(e.target.value); setDescriptLoaded(false); setDescriptError(null); }}
              onKeyDown={e => { if (e.key === "Enter") handleDescriptFetch(); }}
              placeholder="https://share.descript.com/…"
              disabled={descriptLoading}
            />
          </div>
          {descriptLoaded ? (
            <button className="tl-mb ok" onClick={clearDescript}><Check size={15} />Filled from Descript · clear</button>
          ) : (
            <button className="tl-mb" onClick={handleDescriptFetch} disabled={descriptLoading || !descriptUrl.trim()}>
              {descriptLoading ? <Loader2 size={15} className="animate-spin" /> : <WandSparkles size={15} />}Auto-fill thumbnail
            </button>
          )}
          {descriptError && <div className="tl-msg err">{descriptError}</div>}
        </div>
        <div className="tl-card">
          <h6><i className="tl-ic"><Type size={14} /></i>Text</h6>
          <label className="tl-f"><span>Strip</span>
            <input value={stripText} onChange={e => setStripText(e.target.value)} placeholder="e.g. FEATURE UPDATES" maxLength={30} style={{ textTransform: "uppercase" }} />
          </label>
          <label className="tl-f tl-big"><span>Headline<em>{wordCount} words</em></span>
            <textarea rows={2} value={headline} onChange={e => setHeadline(e.target.value.replace(/\n/g, " "))} placeholder="Enter bold headline..." maxLength={60} />
          </label>
          <div className="tl-lines">
            {LINE_OPTS.map(o => (
              <button key={String(o.v)} className={headlineMaxLines === o.v ? "on" : ""} onClick={() => setHeadlineMaxLines(o.v)}><b>{o.g}</b>{o.l}</button>
            ))}
          </div>
          <label className="tl-f"><span>Supporting text</span>
            <input value={subtext} onChange={e => setSubtext(e.target.value)} placeholder="Supporting text..." maxLength={40} />
          </label>
        </div>

        <div className="tl-card">
          <h6><i className="tl-ic"><ImageIcon size={14} /></i>Screenshot style
            {screenshotImage && (
              <span className="tl-hb">
                <button title="Crop" aria-label="Crop" onClick={() => setCropModalImage(screenshotImage)}><Crop size={15} /></button>
                <button title="Replace" aria-label="Replace" onClick={() => fileInputRef.current?.click()}><UploadCloud size={15} /></button>
                <button title="Remove" aria-label="Remove" onClick={clearScreenshot}><Trash2 size={15} /></button>
              </span>
            )}
          </h6>
          <input type="file" ref={fileInputRef} onChange={handleScreenshotUpload} accept="image/*" className="hidden" />
          {!screenshotImage && (
            <button className="tl-drop" onClick={() => fileInputRef.current?.click()}>
              <UploadCloud size={18} /><span>Upload screenshot or image<small>PNG, JPG. Renders behind Shaun</small></span>
            </button>
          )}
          <div className="tl-styles">
            {STYLE_OPTS.map(st => (
              <button key={st} className={screenshotStyle === st ? "on" : ""} onClick={() => setScreenshotStyle(st)}>
                <i className={`tl-mini ${st}`}><b /></i>{st[0].toUpperCase() + st.slice(1)}
              </button>
            ))}
          </div>
          <div className="tl-range"><div><span>Opacity</span><b>{screenshotOpacity}%</b></div>
            <input type="range" min="10" max="100" value={screenshotOpacity} onChange={e => setScreenshotOpacity(Number(e.target.value))} /></div>
          <div className="tl-range"><div><span>Size</span><b>{screenshotScale}%</b></div>
            <input type="range" min="30" max="120" value={screenshotScale} onChange={e => setScreenshotScale(Number(e.target.value))} /></div>
          <div className="tl-range"><div><span>Corners</span><b>{screenshotRadius}</b></div>
            <input type="range" min="0" max="40" value={screenshotRadius} onChange={e => setScreenshotRadius(Number(e.target.value))} /></div>
          {(screenshotOffsetX !== 0 || screenshotOffsetY !== 0) && (
            <button className="tl-link" onClick={() => { setScreenshotOffsetX(0); setScreenshotOffsetY(0); }}>Reset screenshot position</button>
          )}
        </div>

        <div className="tl-card">
          <h6><i className="tl-ic"><UserIcon size={14} /></i>Shaun
            <span className="tl-hb"><button title="Reset position" aria-label="Reset position" onClick={resetShaunPosition}><RotateCcw size={15} /></button></span>
          </h6>
          <div className="tl-seg3">
            {[{ label: "Left", x: 22, y: 50 }, { label: "Center", x: 50, y: 50 }, { label: "Right", x: 75, y: 50 }].map(p => (
              <button key={p.label} className={Math.abs(shaunX - p.x) < 5 && Math.abs(shaunY - p.y) < 5 ? "on" : ""} onClick={() => { setShaunX(p.x); setShaunY(p.y); }}>{p.label}</button>
            ))}
          </div>
          <div className="tl-range"><div><span>Size</span><b>{shaunScale}%</b></div>
            <input type="range" min="40" max="150" value={shaunScale} onChange={e => setShaunScale(Number(e.target.value))} /></div>
        </div>

        <div className="tl-card">
          <h6><i className="tl-ic"><Layers size={14} /></i>Queue</h6>
          <BatchExportQueue
            queue={batchQueue}
            onAdd={async () => {
              const item = await captureToQueue();
              if (item) setBatchQueue(prev => [...prev, item]);
            }}
            onRemove={(id) => setBatchQueue(prev => prev.filter(q => q.id !== id))}
            onClear={() => setBatchQueue([])}
            isCapturing={isExporting}
          />
        </div>
      </div>

      {/* ---------- center: canvas first ---------- */}
      <div className="tl-center">
        <div className="tl-top">
          <div className="tl-dl"><DownloadButton onExport={handleExport} isExporting={isExporting} label="Download" /></div>
        </div>

        <div className="tl-stage">

          <div className="tl-canvas" data-output="">
            <div ref={previewRef} data-output="" data-export-preview data-export-name={(() => { const d = new Date(); const datePart = `${d.getMonth()+1}/${d.getDate()}/${String(d.getFullYear()).slice(-2)}`; return headline.trim() ? `${headline.trim()} ${datePart}` : `Shaun Thumbnail ${datePart}`; })()} className={`w-full max-w-[720px] aspect-video relative overflow-hidden shadow-[0_16px_60px_rgba(0,0,0,0.4)] font-['Poppins'] ${activeImage ? 'cursor-grab' : ''} ${isDragging ? '!cursor-grabbing' : ''}`}>
              
              <img 
                src={BG_URL} 
                alt="Background" 
                className="absolute inset-0 w-full h-full object-cover z-0"
              />

              {stripText && (
                <div className="absolute top-[16%] left-0 z-[6] whitespace-nowrap rounded-r-[6px] overflow-hidden shadow-[2px_2px_12px_rgba(0,0,0,0.3)]"
                  style={{ background: 'linear-gradient(135deg, #095DC3 0%, #2896FB 40%, #00B2A9 100%)' }}
                >
                  <div className="absolute inset-0 bg-[rgba(255,255,255,0.06)]" />
                  <div className="relative py-[5px] pl-[24px] pr-[16px] font-['Poppins'] font-bold text-white text-[8px] uppercase tracking-[2.5px] drop-shadow-[0_1px_2px_rgba(0,0,0,0.3)]"
                  >
                    {stripText}
                  </div>
                </div>
              )}

              {screenshotImage && (() => {
                const baseTransform = `translate(-50%, -50%) scale(${screenshotScale / 100})`;
                const styleMap: Record<typeof screenshotStyle, { transform: string; border: string; boxShadow: string; outline?: string; outlineOffset?: string }> = {
                  glow: {
                    transform: `${baseTransform} rotate(-3deg)`,
                    border: "2px solid rgba(40,150,251,0.6)",
                    boxShadow: "0 0 30px rgba(40,150,251,0.4), 0 0 60px rgba(40,150,251,0.2), 0 8px 40px rgba(0,0,0,0.5)",
                  },
                  float: {
                    transform: `${baseTransform} rotate(2deg) perspective(800px) rotateY(-4deg)`,
                    border: "1px solid rgba(255,255,255,0.1)",
                    boxShadow: "0 20px 60px rgba(0,0,0,0.6), 0 0 0 1px rgba(255,255,255,0.05)",
                  },
                  neon: {
                    transform: baseTransform,
                    border: "2px solid rgba(0,178,169,0.4)",
                    boxShadow: "0 0 15px rgba(0,178,169,0.5), 0 0 40px rgba(40,150,251,0.3), inset 0 0 15px rgba(0,178,169,0.1), 0 8px 40px rgba(0,0,0,0.5)",
                    outline: "2px solid rgba(0,178,169,0.5)",
                    outlineOffset: "2px",
                  },
                  minimal: {
                    transform: baseTransform,
                    border: "none",
                    boxShadow: "0 8px 40px rgba(0,0,0,0.5)",
                  },
                };
                const s = styleMap[screenshotStyle];
                return (
                  <div 
                    className="absolute z-[1] transition-[opacity,transform] duration-300"
                    {...dragShot}
                    style={{
                      top: `${50 + screenshotOffsetY}%`,
                      left: `${50 + screenshotOffsetX}%`,
                      transform: s.transform,
                      opacity: screenshotOpacity / 100,
                      width: '80%',
                    }}
                  >
                    <img 
                      src={screenshotImage} 
                      alt="Screenshot" 
                      className="w-full h-auto object-contain"
                      style={{
                        borderRadius: `${screenshotRadius}px`,
                        border: s.border,
                        boxShadow: s.boxShadow,
                        outline: s.outline || "none",
                        outlineOffset: s.outlineOffset || "0",
                      }}
                    />
                  </div>
                );
              })()}
              
              {activeImage ? (
                <img 
                  src={`${BASE_URL}${activeImage}`} 
                  alt="Shaun Cutout" 
                  onMouseDown={(e) => { e.preventDefault(); handleDragStart(e.clientX, e.clientY); }}
                  onTouchStart={(e) => { if (e.touches[0]) handleDragStart(e.touches[0].clientX, e.touches[0].clientY); }}
                  draggable={false}
                  className={`absolute z-[2] object-contain drop-shadow-[0_0_30px_rgba(0,178,169,0.3)] drop-shadow-[0_4px_20px_rgba(0,0,0,0.5)] select-none
                    ${isDragging ? '' : 'transition-all duration-300 ease-out'}`}
                  style={{
                    left: `${shaunX}%`,
                    top: `${shaunY}%`,
                    transform: `translate(-50%, -50%) scale(${shaunScale / 100})`,
                    height: '95%',
                  }}
                />
              ) : null}

              {(headline || subtext) ? (
                <>
                  <div className="absolute bottom-0 left-0 right-0 h-[45%] z-[3] pointer-events-none"
                    style={{ background: "linear-gradient(to top, rgba(0,0,0,0.7) 0%, rgba(0,0,0,0.35) 50%, transparent 100%)" }}
                  />
                  <div className="absolute z-[4] text-center w-[80%] left-1/2 bottom-[6%] -translate-x-1/2">
                    <div
                      ref={headlineRef}
                      className={`font-black ${headlineFontPx ? "" : "text-[clamp(16px,2.5vw,31px)]"} leading-[0.95] uppercase text-white`}
                      style={{
                        filter: "drop-shadow(0 2px 4px rgba(0,0,0,0.9)) drop-shadow(0 4px 12px rgba(0,0,0,0.7)) drop-shadow(0 0 20px rgba(0,0,0,0.5))",
                        ...(headlineFontPx ? { fontSize: `${headlineFontPx}px` } : {}),
                        ...(headlineMaxLines === 1 ? { whiteSpace: "nowrap" as const } : {}),
                      }}
                    >
                      {headline}
                    </div>
                    <div className="font-bold text-[clamp(7px,0.8vw,10px)] uppercase text-white mt-[6px] tracking-[2px] drop-shadow-[0_1px_8px_rgba(0,0,0,0.5)]">
                      {subtext}
                    </div>
                  </div>
                </>
              ) : null}

              {!activeImage && !headline && !subtext && !screenshotImage && (
                <div className="absolute inset-0 flex flex-col items-center justify-center z-[10] text-center gap-[8px]">
                  <ImageIcon className="w-[32px] h-[32px] text-[rgba(255,255,255,0.25)] mb-[4px]" />
                  <p className="text-[14px] text-[rgba(255,255,255,0.35)] font-medium m-0">Select a Shaun photo and type a headline</p>
                  <span className="text-[11px] text-[rgba(255,255,255,0.2)]">Your thumbnail will preview here</span>
                </div>
              )}
            </div>
          </div>
          <div className="tl-hint"><Move size={13} />Drag Shaun or the screenshot on the thumbnail to move them</div>

          <div className="tl-dock">
            <span>Shaun</span>
            <div>
              {SHAUN_IMAGES.map((img, i) => (
                <button key={img} className={activeImage === img ? "on" : ""} onClick={() => setActiveImage(img)} aria-label={`Pose ${i + 1}`}>
                  <img src={`${BASE_URL}${img}`} alt="" />
                  {activeImage === img && <i><Check size={10} strokeWidth={3} /></i>}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {cropModalImage && (
        <CropModal
          imageSrc={cropModalImage}
          onCrop={handleCropApply}
          onCancel={handleCropCancel}
        />
      )}
    </div>
  );
}
