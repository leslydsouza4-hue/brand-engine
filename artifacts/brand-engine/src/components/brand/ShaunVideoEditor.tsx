import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ScanSearch, UploadCloud, Link2, Loader2, Play, Pause, Scissors, Monitor, User, Trash2, Captions, Download, ImagePlus, RotateCcw, X, AlertTriangle, Video } from "lucide-react";
import { LivePreview } from "./LivePreview";
import { useSessionState } from "./sessions/useSessionState";
import {
  fetchAsDataUrl, fetchJobMp4, saveBlob, getCapabilities, getVideo, isAbort, pollJob, preparePreview, probeInfo, requestLayout, requestPrivacyAuto, ShaunVideoError, startFrame, startImport, startRender, startTranscribe, uploadVideo,
  type Capabilities, type OutputResult, type TranscriptResult, type VideoMeta,
} from "./shaunVideo/api";
import {
  defaultEdits, editsKey, fmtTime, layoutAt, MAX_BLURS, renderEdits, round3, validateEdits,
  type BlurBox, type Scene, type SplitLayout, type TimedText, type TranscriptState, type VideoEdits,
} from "./shaunVideo/edits";
import { clearPrepared, preparedBlob, prepareRender } from "./shaunVideo/preparedDownload";
import { VideoStage } from "./shaunVideo/VideoStage";
import { videoDownloadName } from "./shaunVideo/downloadName";
import { SplitPanels } from "./shaunVideo/SplitPanels";
import { Timeline } from "./shaunVideo/Timeline";
import { CaptionEditor } from "./shaunVideo/CaptionEditor";
import { PrivacyEditor } from "./shaunVideo/PrivacyEditor";
import { ScenesPanel } from "./shaunVideo/ScenesPanel";
import { Section, Segmented, TimeInput, ProgressBar, ErrorNote, StepProgress, ghostBtn, primaryBtn, inputCls } from "./shaunVideo/ui";

interface SourceRef { videoId: string; name: string; duration: number; width: number; height: number; origin: "upload" | "descript" }
interface RenderRef { jobId: string; assetUrl: string; key: string; format: string; quality?: "fast" | "standard"; renderedAt: string }
interface PendingRender { jobId: string; key: string; videoId: string }
type BusyKind = "upload" | "import" | "transcribe" | "render" | "frame";
interface Busy { kind: BusyKind; progress: number; label: string; phase?: string }

const DESCRIPT_RE = /^https:\/\/share\.descript\.com\/view\/[\w-]+/;

interface Props { modeSwitch: ReactNode; onUseFrame: (dataUrl: string) => void }

export function ShaunVideoEditor({ modeSwitch, onUseFrame }: Props) {
  const [source, setSource] = useSessionState<SourceRef | null>("shaun.video.source", null);
  const [edits, setEdits] = useSessionState<VideoEdits | null>("shaun.video.edits", null);
  const [transcript, setTranscript] = useSessionState<TranscriptState | null>("shaun.video.transcript", null);
  const [render, setRender] = useSessionState<RenderRef | null>("shaun.video.render", null);
  const [pendingRender, setPendingRender] = useSessionState<PendingRender | null>("shaun.video.pendingRender", null);

  // Mark layouts initialized without overwriting saved manual position/scale.
  useEffect(() => {
    const needs = (s: SplitLayout | undefined) => !!s && !s.speakerAutoFramed;
    if (!edits || (!needs(edits.split) && !edits.scenes?.some(s => needs(s.split)))) return;
    const upgrade = (s: SplitLayout): SplitLayout => s.speakerAutoFramed ? s : {
      ...s, speakerAutoFramed: true,
    };
    setEdits(e => e && ({ ...e, split: e.split ? upgrade(e.split) : undefined,
      scenes: e.scenes?.map(s => ({ ...s, split: upgrade(s.split) })) }));
  }, [edits, setEdits]);

  const [busy, setBusy] = useState<Busy | null>(null);
  const [errors, setErrors] = useState<Partial<Record<BusyKind | "video" | "playback", string>>>({});
  const [importUrl, setImportUrl] = useState("");
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [preview, setPreview] = useState<{ videoId: string; url: string } | null>(null);
  const [previewRetry, setPreviewRetry] = useState(0);
  useEffect(() => {
    setPreview(null);
    setErrors(prev => ({ ...prev, playback: undefined }));
    if (!source) return;
    const ac = new AbortController();
    const videoId = source.videoId;
    preparePreview(videoId, ac.signal).then(url => {
      if (!ac.signal.aborted) setPreview({ videoId, url });
    }).catch(error => {
      if (!isAbort(error)) setErrors(prev => ({ ...prev, playback: `Could not prepare the video preview. ${(error as Error).message}` }));
    });
    return () => ac.abort();
  }, [source?.videoId, previewRetry]);
  const [privacyTarget, setPrivacyTarget] = useState<"screen" | "speaker" | null>(null);
  const [layout, setLayout] = useState<{ videoId: string; status: "analyzing" | "error" | "done"; note?: string; phase?: string } | null>(null);
  const [layoutRetry, setLayoutRetry] = useState(0);
  const [privacyAuto, setPrivacyAuto] = useState<{ videoId: string; status: "scanning" | "done" | "error"; progress?: number; phase?: string; count?: number; note?: string } | null>(null);
  const privacyAcRef = useRef<AbortController | null>(null);
  useEffect(() => () => privacyAcRef.current?.abort(), []);
  const layoutTriedRef = useRef<Set<string>>(new Set());
  const currentVideoRef = useRef<string | undefined>(undefined);
  currentVideoRef.current = source?.videoId;
  const wantsLayout = !!source && edits?.format === "vertical" && !edits.split;
  // Auto-detect once per source when vertical is chosen without saved bounds. Retry button bumps layoutRetry.
  useEffect(() => {
    if (!source || !wantsLayout) return;
    const videoId = source.videoId;
    const tag = `${videoId}#${layoutRetry}`;
    if (layoutTriedRef.current.has(tag)) return;
    layoutTriedRef.current.add(tag);
    const ac = new AbortController();
    privacyAcRef.current?.abort();
    const privacyAc = new AbortController();
    privacyAcRef.current = privacyAc;
    setLayout({ videoId, status: "analyzing" });
    (async () => {
      for (let attempt = 0; ; attempt++) {
        try {
          const r = await requestLayout(videoId, ac.signal, (_p, phase) => { if (!ac.signal.aborted) setLayout(l => l && l.videoId === videoId ? { ...l, phase } : l); });
          if (ac.signal.aborted || currentVideoRef.current !== videoId) return;
          // Shaun must always be on screen: apply the detected trim unless the user already trimmed.
          setEdits(e => e && !e.split ? { ...e, split: r.split, scenes: r.scenes,
            ...(r.trim && e.trimStart < 0.05 && e.trimEnd >= r.trim.end - 0.05 ? { trimStart: round3(r.trim.start), trimEnd: round3(r.trim.end) } : {}) } : e);
          if (r.trim && videoRef.current && videoRef.current.currentTime < r.trim.start) videoRef.current.currentTime = r.trim.start;
          setLayout({ videoId, status: "done", note: r.note });
          // Fresh layout → scan the screen for personal details once and blur them automatically.
          setPrivacyAuto({ videoId, status: "scanning" });
          requestPrivacyAuto(videoId, { split: r.split, scenes: r.scenes }, privacyAc.signal, (p, phase) => {
            if (currentVideoRef.current === videoId) setPrivacyAuto({ videoId, status: "scanning", progress: p, phase });
          }).then(found => {
            if (currentVideoRef.current !== videoId) return;
            const blurs = found.blurs.map(b => ({ x: round3(b.x), y: round3(b.y), width: round3(Math.min(1 - round3(b.x), b.width)), height: round3(Math.min(1 - round3(b.y), b.height)), start: round3(b.start), end: round3(b.end) }))
              .filter(b => b.width >= 0.01 && b.height >= 0.01 && b.end > b.start);
            setEdits(e => {
              if (!e) return e;
              const key = (b: BlurBox) => [b.x, b.y, b.width, b.height, b.start, b.end].join();
              const have = new Set(e.blurs.map(key));
              return { ...e, blurs: [...e.blurs, ...blurs.filter(b => !have.has(key(b)))].slice(0, MAX_BLURS) };
            });
            setPrivacyAuto({ videoId, status: "done", count: blurs.length, note: found.note });
          }).catch(err => {
            if (!isAbort(err) && currentVideoRef.current === videoId) setPrivacyAuto({ videoId, status: "error", note: (err as Error).message });
          });
          return;
        } catch (err) {
          if (isAbort(err) || ac.signal.aborted || currentVideoRef.current !== videoId) return;
          if (err instanceof ShaunVideoError && err.status === 429 && attempt < 8) {
            const ok = await new Promise<boolean>(res => {
              if (ac.signal.aborted) return res(false);
              const t = setTimeout(() => res(true), 2500);
              ac.signal.addEventListener("abort", () => { clearTimeout(t); res(false); }, { once: true });
            });
            if (!ok || ac.signal.aborted) return;
            continue;
          }
          setLayout({ videoId, status: "error", note: (err as Error).message || "Could not locate the speaker and screen panels." });
          return;
        }
      }
    })();
    return () => { ac.abort(); layoutTriedRef.current.delete(tag); };
  }, [source?.videoId, wantsLayout, layoutRetry]);
  // Horizontal shows the WHOLE source frame (not just the vertical screen crop, and also
  // speaker-only stretches), so scan the full frame once per video when 16:9 is chosen.
  const fullScanRef = useRef<Set<string>>(new Set());
  const wantsFullScan = !!source && edits?.format === "horizontal";
  useEffect(() => {
    if (!source || !wantsFullScan || fullScanRef.current.has(source.videoId)) return;
    const videoId = source.videoId;
    fullScanRef.current.add(videoId);
    privacyAcRef.current?.abort();
    const ac = new AbortController();
    privacyAcRef.current = ac;
    const full = { x: 0, y: 0, width: 1, height: 1 };
    setPrivacyAuto({ videoId, status: "scanning", phase: "Scanning the full frame for personal details" });
    // A vertical scan of the same video may still hold the server lock (429): wait and retry.
    const scan = async () => {
      for (let attempt = 0; ; attempt++) {
        try {
          return await requestPrivacyAuto(videoId, { split: { screen: { ...full }, speaker: { ...full } } }, ac.signal, (p, phase) => {
            if (currentVideoRef.current === videoId) setPrivacyAuto({ videoId, status: "scanning", progress: p, phase });
          });
        } catch (err) {
          if (!(err instanceof ShaunVideoError && err.status === 429) || attempt >= 20 || ac.signal.aborted) throw err;
          await new Promise(r => setTimeout(r, 3000));
        }
      }
    };
    scan().then(found => {
      if (currentVideoRef.current !== videoId) return;
      const blurs = found.blurs.map(b => ({ x: round3(b.x), y: round3(b.y), width: round3(Math.min(1 - round3(b.x), b.width)), height: round3(Math.min(1 - round3(b.y), b.height)), start: round3(b.start), end: round3(b.end) }))
        .filter(b => b.width >= 0.01 && b.height >= 0.01 && b.end > b.start);
      // Skip boxes already covered by an existing blur (e.g. from the vertical scan).
      const covered = (b: BlurBox, o: BlurBox) => {
        const ix = Math.max(0, Math.min(b.x + b.width, o.x + o.width) - Math.max(b.x, o.x));
        const iy = Math.max(0, Math.min(b.y + b.height, o.y + o.height) - Math.max(b.y, o.y));
        return ix * iy >= 0.6 * b.width * b.height && o.start <= b.start + 0.5 && o.end >= b.end - 0.5;
      };
      setEdits(e => {
        if (!e) return e;
        const fresh = blurs.filter(b => !e.blurs.some(o => covered(b, o)));
        return { ...e, blurs: [...e.blurs, ...fresh].slice(0, MAX_BLURS) };
      });
      setPrivacyAuto({ videoId, status: "done", count: blurs.length, note: found.note });
    }).catch(err => {
      if (isAbort(err)) { fullScanRef.current.delete(videoId); return; }
      if (currentVideoRef.current === videoId) setPrivacyAuto({ videoId, status: "error", note: (err as Error).message });
    });
  }, [source?.videoId, wantsFullScan]);
  const layoutHere = layout && layout.videoId === source?.videoId ? layout : null;
  const manualSplit = () => {
    const full = { x: 0, y: 0, width: 1, height: 1 };
    patch({ split: { screen: { ...full }, speaker: { ...full } } });
  };
  const setSplit = (split: SplitLayout) => patch({ split });
  const setScenes = (scenes: Scene[]) => patch({ scenes });
  const setActiveSplit = (split: SplitLayout, sceneIndex: number | null) =>
    setEdits(e => e && (sceneIndex === null ? { ...e, split } : { ...e, scenes: (e.scenes ?? []).map((sc, i) => i === sceneIndex ? { ...sc, split } : sc) }));
  const addBlurs = (boxes: BlurBox[]) => {
    if (!edits || !boxes.length) return;
    const next = [...edits.blurs, ...boxes].slice(0, MAX_BLURS);
    patch({ blurs: next });
    setSelectedBlur(next.length - 1);
  };
  const [selectedBlur, setSelectedBlur] = useState<number | null>(null);
  const [markIn, setMarkIn] = useState<number | null>(null);
  const [dragOver, setDragOver] = useState(false);
  const loadedForRef = useRef<string | null>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const abortRef = useRef<AbortController | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const [caps, setCaps] = useState<Capabilities | null>(null);
  useEffect(() => {
    const ac = new AbortController();
    getCapabilities(ac.signal).then(setCaps).catch(() => setCaps(null));
    return () => ac.abort();
  }, []);

  const setError = (k: BusyKind | "video" | "playback", msg?: string) => setErrors(prev => ({ ...prev, [k]: msg }));

  // Leaving mid-upload or mid-job loses local tracking; warn the browser.
  useEffect(() => {
    if (!busy) return;
    const h = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = ""; };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [busy]);
  useEffect(() => () => abortRef.current?.abort(), []);

  // Verify a restored session's source is still accessible to this user.
  useEffect(() => {
    if (!source) return;
    const ac = new AbortController();
    getVideo(source.videoId, ac.signal)
      .then(meta => { if (meta.status !== "ready") setError("video", "This video upload never finished. Upload it again."); else setError("video", undefined); })
      .catch(err => { if (!isAbort(err)) setError("video", (err as Error).message); });
    return () => ac.abort();
  }, [source?.videoId]);

  const run = useCallback(async <T,>(kind: BusyKind, label: string, fn: (signal: AbortSignal, progress: (p: number, phase?: string) => void) => Promise<T>): Promise<T | undefined> => {
    const ac = new AbortController();
    abortRef.current = ac;
    setError(kind, undefined);
    setBusy({ kind, progress: 0, label });
    try {
      return await fn(ac.signal, (p, phase) => setBusy(b => b && b.kind === kind ? { ...b, progress: p, phase } : b));
    } catch (err) {
      if (!isAbort(err)) setError(kind, (err as Error).message || "Something went wrong.");
      return undefined;
    } finally {
      if (abortRef.current === ac) abortRef.current = null;
      setBusy(null);
    }
  }, []);

  const adoptVideo = (meta: VideoMeta, origin: SourceRef["origin"]) => {
    const info = probeInfo(meta.probe);
    const duration = info.duration ?? 0;
    setSource({ videoId: meta.videoId, name: meta.name, duration, width: info.width ?? 0, height: info.height ?? 0, origin });
    setEdits(defaultEdits(duration));
    setTranscript(null);
    setRender(null);
    setTime(0); setSelectedBlur(null); setMarkIn(null); setPrivacyTarget(null); setLayout(null);
    setErrors({});
  };

  const confirmReplace = () => !source || window.confirm("Replace the current video? Its edits, captions and render reference will be cleared. The original file stays in the shared library.");

  const handleFile = async (file: File | undefined) => {
    if (!file || !confirmReplace()) return;
    const meta = await run("upload", "Uploading", async (signal, progress) => {
      const m = await uploadVideo(file, p => progress(p * 0.9), signal);
      progress(1);
      return m;
    });
    if (meta) adoptVideo(meta, "upload");
    if (fileRef.current) fileRef.current.value = "";
  };

  const handleImport = async () => {
    const url = importUrl.trim();
    if (!DESCRIPT_RE.test(url)) { setError("import", "Paste a public https://share.descript.com/view/... link."); return; }
    if (!confirmReplace()) return;
    const meta = await run("import", "Importing from Descript", async (signal, progress) => {
      const { jobId } = await startImport(url);
      return pollJob<VideoMeta>(jobId, (p, _s, phase) => progress(p, phase), signal);
    });
    if (meta) { adoptVideo(meta, "descript"); setImportUrl(""); }
  };

  const captionUnits: TimedText[] = transcript?.timing === "segment" ? transcript.segments : edits?.words ?? [];
  const setCaptionUnits = (units: TimedText[]) => {
    if (transcript?.timing === "segment") setTranscript({ ...transcript, segments: units });
    else setEdits(e => e && { ...e, words: units });
  };

  const [autoCaptions, setAutoCaptionsState] = useState<boolean>(() => { try { return localStorage.getItem("shaun.video.autoCaptions") !== "off"; } catch { return true; } });
  const setAutoCaptions = (on: boolean) => {
    setAutoCaptionsState(on);
    try { localStorage.setItem("shaun.video.autoCaptions", on ? "on" : "off"); } catch { /* storage unavailable */ }
    if (!on && busy?.kind === "transcribe") {
      // Cancels only the transcription watch; allow it to start again when switched back on.
      abortRef.current?.abort();
      if (source) autoTriedRef.current.delete(source.videoId);
    }
  };
  const autoTriedRef = useRef<Set<string>>(new Set());
  const hasCaptionsRef = useRef(false);
  hasCaptionsRef.current = !!transcript || captionUnits.length > 0;

  const handleTranscribe = async (auto = false) => {
    if (!source) return;
    if (!auto && captionUnits.length && !window.confirm("Transcribing again replaces your caption edits. Continue?")) return;
    const videoId = source.videoId;
    const result = await run("transcribe", "Transcribing", async (signal, progress) => {
      const { jobId } = await startTranscribe(source.videoId);
      return pollJob<TranscriptResult>(jobId, (p, _s, phase) => progress(p, phase), signal);
    });
    if (!result || currentVideoRef.current !== videoId) return;
    // Auto runs never overwrite words or captions that appeared meanwhile.
    if (auto && hasCaptionsRef.current) return;
    setTranscript({ timing: result.timing, text: result.text, segments: result.segments ?? [], model: result.model, timestampMethod: result.timestampMethod, language: result.language, omittedUncertainWords: result.omittedUncertainWords ?? 0, groupedUncertainWords: result.groupedUncertainWords ?? 0 });
    setEdits(e => e && { ...e, words: result.timing === "word" ? result.words : [] });
  };

  // Auto-transcribe once per source per mount, once the preview (audio) is ready and nothing else is busy.
  const previewReady = !!source && preview?.videoId === source.videoId;
  const hasCaptions = !!transcript || captionUnits.length > 0;
  useEffect(() => {
    // No longer waits for the browser preview: the server started captions at upload/import.
    if (!autoCaptions || !source || hasCaptions || busy || errors.video || errors.transcribe) return;
    if (autoTriedRef.current.has(source.videoId)) return;
    autoTriedRef.current.add(source.videoId);
    void handleTranscribe(true);
  }, [autoCaptions, source?.videoId, previewReady, hasCaptions, busy, errors.video, errors.transcribe]);

  const duration = source?.duration || edits?.trimEnd || 0;
  const validation = useMemo(() => edits ? validateEdits(edits, duration) : [], [edits, duration]);
  const currentKey = edits ? editsKey(edits, transcript?.timing ?? "word", transcript?.segments ?? []) + "#caption-win-metrics-v9" + (autoCaptions ? "" : "#nocaptions") : "";
  const renderStale = !!render && render.key !== currentKey;

  // Background export: once captions are in and edits have been idle for a few
  // seconds, render on the server and prefetch the MP4 so Download saves instantly.
  // One job at a time; a later edit simply starts the next one when this finishes.
  const prerenderKey = useRef<string | null>(null);
  const prerenderAbort = useRef<AbortController | null>(null);
  const [prerenderTick, setPrerenderTick] = useState(0);
  const [readyJob, setReadyJob] = useState<string | null>(null);
  useEffect(() => () => { prerenderAbort.current?.abort(); clearPrepared(); }, []);
  useEffect(() => {
    if (!source || !edits || validation.length || busy || !previewReady || errors.render) return;
    if (autoCaptions && !hasCaptions) return;
    if (edits.format === "vertical" && !edits.split) return;
    if (render && !renderStale) { const id = render.jobId; prepareRender(id).then(() => setReadyJob(id), () => {}); return; }
    if (prerenderKey.current) return;
    const timer = setTimeout(() => {
      const key = currentKey, videoId = source.videoId, format = edits.format;
      const full = renderEdits(edits, transcript);
      const payload = autoCaptions ? full : { ...full, words: [] };
      const ac = new AbortController();
      prerenderKey.current = key; prerenderAbort.current = ac;
      void (async () => {
        try {
          let jobId = pendingRender?.key === key && pendingRender.videoId === videoId ? pendingRender.jobId : undefined;
          if (!jobId) { ({ jobId } = await startRender(videoId, payload)); setPendingRender({ jobId, key, videoId }); }
          const r = await pollJob<OutputResult>(jobId, () => {}, ac.signal);
          if (ac.signal.aborted) return;
          setRender({ jobId, assetUrl: r.assetUrl, key, format, quality: payload.exportQuality, renderedAt: new Date().toISOString() });
          setPendingRender(p => p?.jobId === jobId ? null : p);
          prepareRender(jobId).catch(() => {});
        } catch { /* silent: Download falls back to the normal path and shows any error */ }
        finally { if (prerenderKey.current === key) { prerenderKey.current = null; prerenderAbort.current = null; setPrerenderTick(n => n + 1); } }
      })();
    }, 4000);
    return () => clearTimeout(timer);
  }, [currentKey, source?.videoId, validation.length, busy, previewReady, autoCaptions, hasCaptions, render?.jobId, renderStale, errors.render, prerenderTick]);

  const handleRender = async () => {
    if (!source || !edits || validation.length) return;
    const full = renderEdits(edits, transcript);
    const payload = autoCaptions ? full : { ...full, words: [] };
    const key = currentKey;
    await run("render", "Preparing download", async (signal, progress) => {
      let jobId = render && !renderStale ? render.jobId : undefined;
      if (!jobId) {
        jobId = pendingRender?.key === key && pendingRender.videoId === source.videoId ? pendingRender.jobId : undefined;
        if (!jobId) {
          ({ jobId } = await startRender(source.videoId, payload));
          setPendingRender({ jobId, key, videoId: source.videoId });
        }
        let r: OutputResult;
        try {
          r = await pollJob<OutputResult>(jobId, (p, _status, phase) => progress(p * 0.9, phase || "Creating MP4"), signal);
        } catch (error) {
          if (error instanceof ShaunVideoError && (error.code === "JOB_FAILED" || error.code === "JOB_INTERRUPTED" || error.status === 404))
            setPendingRender(p => p?.jobId === jobId ? null : p);
          throw error;
        }
        if (signal.aborted) return;
        setRender({ jobId, assetUrl: r.assetUrl, key, format: edits.format, quality: payload.exportQuality, renderedAt: new Date().toISOString() });
        setPendingRender(p => p?.jobId === jobId ? null : p);
      }
      const ready = preparedBlob(jobId);
      if (ready) { saveBlob(ready, videoDownloadName(source.name)); return; }
      progress(0.9, "Downloading MP4");
      const blob = await fetchJobMp4(jobId, signal, undefined, (loaded, total) =>
        progress(total ? 0.9 + 0.1 * loaded / total : 0.9,
          `Downloading MP4 · ${(loaded / 1048576).toFixed(1)}${total ? ` / ${(total / 1048576).toFixed(1)}` : ""} MB`));
      if (!signal.aborted) saveBlob(blob, videoDownloadName(source.name));
    });
  };

  const handleFrame = async () => {
    if (!source) return;
    videoRef.current?.pause();
    const at = round3(time);
    const dataUrl = await run("frame", "Extracting frame", async (signal, progress) => {
      const { jobId } = await startFrame(source.videoId, at);
      const r = await pollJob<OutputResult>(jobId, p => progress(p * 0.9), signal);
      return fetchAsDataUrl(r.assetUrl);
    });
    if (dataUrl) onUseFrame(dataUrl);
  };

  const seek = (t: number) => { const v = videoRef.current; if (v && Math.abs(v.currentTime - t) > 0.001) v.currentTime = t; setTime(t); };
  const togglePlay = () => {
    const v = videoRef.current;
    if (!v || !edits) return;
    if (!v.paused) { v.pause(); return; }
    // Only rewind when the playhead is outside the kept range; otherwise resume exactly where it is.
    if (v.currentTime >= edits.trimEnd - 0.05 || v.currentTime < edits.trimStart) v.currentTime = edits.trimStart;
    const p = v.play();
    if (p) p.catch(err => {
      if ((err as Error)?.name === "AbortError") return;
      setError("playback", "Playback was blocked by the browser. Press play again.");
    });
  };
  const patch = (p: Partial<VideoEdits>) => setEdits(e => e && { ...e, ...p });

  const addCut = () => {
    if (!edits) return;
    if (markIn === null) { setMarkIn(round3(time)); return; }
    const start = Math.min(markIn, time), end = Math.max(markIn, time);
    setMarkIn(null);
    if (end - start < 0.05) return;
    patch({ cuts: [...edits.cuts, { start: round3(start), end: round3(end) }].sort((a, b) => a.start - b.start) });
  };

  const removeVideo = () => {
    if (!window.confirm("Remove this video from the workspace? The original stays in the shared library for signed-in teammates.")) return;
    abortRef.current?.abort();
    setSource(null); setEdits(null); setTranscript(null); setRender(null); setErrors({});
  };

  const resetEdits = () => {
    if (!edits || !window.confirm("Reset trim, cuts, blurs and format? Captions are kept.")) return;
    setEdits({ ...defaultEdits(duration), words: edits.words, exportQuality: edits.exportQuality ?? "standard" });
    setSelectedBlur(null); setMarkIn(null);
  };

  const busyFor = (k: BusyKind) => busy?.kind === k;
  const cancelBtn = (
    <button type="button" onClick={() => abortRef.current?.abort()} className={`${ghostBtn} mt-[6px] w-full`}>
      <X className="w-[11px] h-[11px]" />{busy?.kind === "upload" ? "Cancel upload" : "Stop waiting (job keeps running on server)"}
    </button>
  );

  const blur = selectedBlur !== null ? edits?.blurs[selectedBlur] : undefined;

  const pct = (k: BusyKind) => (busy?.kind === k ? busy.progress : undefined);
  const steps = [
    { label: "Import", state: (busy?.kind === "upload" || busy?.kind === "import") ? "active" : source ? "done" : "todo", progress: pct("upload") ?? pct("import"), detail: busy?.phase || busy?.label },
    { label: "Detect", state: !source ? "todo" : layout?.videoId !== source.videoId ? "todo" : layout.status === "analyzing" ? "active" : layout.status === "error" ? "error" : "done", detail: layout?.status === "error" ? layout.note : layout?.phase || "Finding Shaun and the screen" },
    { label: "Captions", state: busy?.kind === "transcribe" ? "active" : errors.transcribe ? "error" : hasCaptions ? "done" : "todo", progress: pct("transcribe"), detail: busy?.kind === "transcribe" ? (busy.phase || busy.label) : errors.transcribe },
    { label: "Export", state: busy?.kind === "render" ? "active" : errors.render ? "error" : render && !renderStale ? "done" : "todo", progress: pct("render"), detail: busy?.kind === "render" ? (busy.phase || busy.label) : errors.render },
  ] as const;

  return (
    <>
      <div className="ui-form w-full md:w-[380px] md:min-w-[380px] overflow-y-auto pt-[20px] px-[16px] md:px-[28px] pb-[28px] border-b md:border-b-0 md:border-r border-[rgba(255,255,255,0.06)] flex flex-col max-h-[50vh] md:max-h-none">
        <div className="pt-[20px]">{modeSwitch}</div>
        {source && <div className="pt-[18px]"><StepProgress steps={steps.map(st => ({ ...st }))} /></div>}

        <Section title="Source video" right={source && <button type="button" onClick={removeVideo} disabled={!!busy} className={ghostBtn}><Trash2 className="w-[10px] h-[10px]" />Remove</button>}>
          {source && (
            <div className="flex items-center gap-[10px] p-[10px] rounded-[12px] bg-[rgba(255,255,255,0.02)] border border-[rgba(255,255,255,0.06)] mb-[10px]">
              <div className="w-[34px] h-[34px] rounded-[10px] bg-[rgba(0,178,169,0.12)] flex items-center justify-center shrink-0"><Video className="w-[15px] h-[15px] text-[#00B2A9]" /></div>
              <div className="min-w-0">
                <div className="text-[12px] font-semibold text-[#E2E8F0] truncate">{source.name}</div>
                <div className="text-[10px] text-[#64748B] tabular-nums">{fmtTime(duration)}{source.width ? ` · ${source.width}x${source.height}` : ""} · {source.origin === "descript" ? "Descript import" : "Upload"} · original untouched</div>
              </div>
            </div>
          )}
          {errors.video && <ErrorNote message={errors.video} />}
          {errors.playback && !errors.video && <ErrorNote message={errors.playback} onRetry={() => setPreviewRetry(n => n + 1)} />}
          <div
            onDragOver={e => { e.preventDefault(); setDragOver(true); }}
            onDragLeave={() => setDragOver(false)}
            onDrop={e => { e.preventDefault(); setDragOver(false); if (!busy) void handleFile(e.dataTransfer.files[0]); }}
            className={`rounded-[12px] border border-dashed p-[14px] text-center transition-all ${dragOver ? "border-[#00B2A9] bg-[rgba(0,178,169,0.06)]" : "border-[rgba(255,255,255,0.1)]"}`}
          >
            <input ref={fileRef} type="file" accept="video/mp4,video/quicktime,.mp4,.mov" className="hidden" onChange={e => void handleFile(e.target.files?.[0])} />
            <button type="button" disabled={!!busy} onClick={() => fileRef.current?.click()} className={`${ghostBtn} mx-auto`}>
              {busyFor("upload") ? <Loader2 className="w-[12px] h-[12px] animate-spin" /> : <UploadCloud className="w-[12px] h-[12px]" />}
              {source ? "Upload a different video" : "Upload MP4 or MOV"}
            </button>
            <div className="text-[10px] text-[#475569] mt-[6px]">{`Up to ${caps ? Math.round(caps.maxUploadBytes / 1048576) : 250} MB, ${caps ? Math.round(caps.maxDuration / 60) : 10} minutes, 4096 px per edge. Drop a file here.`}</div>
          </div>
          {busyFor("upload") && busy && <><ProgressBar value={busy.progress} label={busy.progress >= 0.9 ? "Checking video" : busy.label} />{cancelBtn}</>}
          {errors.upload && <ErrorNote message={errors.upload} />}

          <div className="mt-[10px]">
            <div className="flex gap-[6px]">
              <div className="relative flex-1">
                <Link2 className="w-[12px] h-[12px] text-[#475569] absolute left-[10px] top-1/2 -translate-y-1/2" />
                <input value={importUrl} onChange={e => setImportUrl(e.target.value)} onKeyDown={e => { if (e.key === "Enter" && !busy) void handleImport(); }} placeholder="share.descript.com/view/..." className={`${inputCls} pl-[28px]`} aria-label="Descript share link" />
              </div>
              <button type="button" disabled={!!busy || !importUrl.trim()} onClick={() => void handleImport()} className={ghostBtn}>
                {busyFor("import") ? <Loader2 className="w-[12px] h-[12px] animate-spin" /> : "Import"}
              </button>
            </div>
            <div className="text-[10px] text-[#475569] mt-[5px] leading-[1.45]">Imports the MP4 from a public Descript share. If the share has no downloadable MP4, export it from Descript and upload the file above.</div>
            {busyFor("import") && busy && <><ProgressBar value={busy.progress} label={busy.phase || busy.label} />{cancelBtn}</>}
            {errors.import && <ErrorNote message={errors.import} />}
          </div>
        </Section>

        {source && edits && (
          <>
            <Section title="Format">
              <div className="flex flex-col gap-[6px]">
                <Segmented value={edits.format} onChange={format => patch({ format })} options={[{ value: "vertical", label: "Vertical 9:16" }, { value: "horizontal", label: "Horizontal 16:9" }]} />
                {edits.format === "horizontal" ? <>
                  <Segmented value={edits.framing} onChange={framing => patch({ framing })} options={[{ value: "blur-fill", label: "Blur fill" }, { value: "fit", label: "Fit" }]} />
                  <div className="text-[10px] text-[#475569] leading-[1.45]">Full footage is always kept in frame. Blur fill backs it with a blurred copy in the render; Fit uses solid bars.</div>
                </> : <>
                  <div className="text-[10px] text-[#475569] leading-[1.45]">Main product UI on top 30%, Shaun fills the bottom 70% with headroom. Greetings and outros fill the whole frame. Use Detect again to update an older video's camera and screen bounds.</div>
                  {!edits.split && layoutHere?.status !== "error" && (
                    <div data-testid="status-layout" className="flex items-center gap-[6px] p-[8px] rounded-[10px] bg-[rgba(40,150,251,0.05)] border border-[rgba(40,150,251,0.15)] text-[10px] text-[#94A3B8]">
                      <Loader2 className="w-[11px] h-[11px] animate-spin text-[#2896FB] shrink-0" />{layoutHere?.phase || "Locating panels in the background. You can keep editing."}
                    </div>
                  )}
                  {!edits.split && layoutHere?.status === "error" && (
                      <ErrorNote message={layoutHere.note || "Could not locate the panels."} onRetry={() => setLayoutRetry(n => n + 1)} />
                  )}
                  {!edits.split && <button type="button" data-testid="button-manual-split" onClick={manualSplit} className={`${ghostBtn} w-full mt-[6px]`}>Set panel bounds manually</button>}
                  {edits.split && (
                    <>
                      {(() => {
                        const act = layoutAt(edits, time);
                        if (!act) return null;
                        const n = edits.scenes?.length ?? 0;
                        return <>
                          <div data-testid="status-active-scene" className="flex items-center justify-between gap-[6px] text-[10px] font-semibold text-[#CBD5E1]">
                            <span className="flex items-center gap-[6px]"><span className="w-[6px] h-[6px] rounded-full bg-[#00B2A9]" />Editing {act.sceneIndex === null ? "base layout" : `scene ${act.sceneIndex + 1} of ${n}`}</span>
                            <span className="font-normal text-[#64748B]">{act.mode === "speaker" ? "Speaker only" : "Split"} · at {fmtTime(time)}</span>
                          </div>
                          <SplitPanels split={act.split} onChange={s => setActiveSplit(s, act.sceneIndex)} />
                        </>;
                      })()}
                      <details data-testid="disclosure-scene-timing" className="group rounded-[10px] border border-[rgba(255,255,255,0.06)] bg-[rgba(255,255,255,0.015)]">
                        <summary className="cursor-pointer select-none list-none px-[10px] py-[8px] text-[10px] font-semibold text-[#94A3B8] hover:text-[#CBD5E1] flex justify-between">
                          <span>Scene timing (advanced)</span><span className="font-normal text-[#475569]">{edits.scenes?.length ?? 0} scenes</span>
                        </summary>
                        <div className="px-[10px] pb-[10px] flex flex-col gap-[8px]">
                          <ScenesPanel scenes={edits.scenes ?? []} base={edits.split} time={time} duration={duration} activeIndex={layoutAt(edits, time)?.sceneIndex ?? null} onChange={setScenes} onSeek={seek} />
                          <div className="text-[10px] font-semibold text-[#CBD5E1]">Base layout (outside scenes)</div>
                          <SplitPanels split={edits.split} onChange={setSplit} />
                        </div>
                      </details>
                      {layoutHere?.status === "done" && layoutHere.note && <div className="text-[10px] text-[#64748B] leading-[1.45]">{layoutHere.note}</div>}
                      <div className="flex gap-[6px]">
                        <button type="button" data-testid="button-redetect" onClick={() => { if (window.confirm("Detect panels again? Your manual bounds and scenes will be replaced.")) { patch({ split: undefined, scenes: undefined }); setLayoutRetry(n => n + 1); } }} className={`${ghostBtn} flex-1`}><ScanSearch className="w-[11px] h-[11px]" />Detect again</button>
                      </div>
                    </>
                  )}
                </>}
              </div>
            </Section>

            <Section title="Captions" right={transcript && <span className={`text-[9px] font-semibold uppercase tracking-[0.8px] px-[6px] py-[2px] rounded-[4px] ${transcript.timing === "word" ? "text-[#00B2A9] bg-[rgba(0,178,169,0.1)]" : "text-[#FBBF24] bg-[rgba(251,191,36,0.1)]"}`}>{transcript.timing === "word" ? "Word timing" : "Segment timing"}</span>}>
              <div className="flex items-center justify-between gap-[10px] p-[10px] mb-[8px] rounded-[10px] bg-[rgba(255,255,255,0.02)] border border-[rgba(255,255,255,0.06)]">
                <div className="min-w-0">
                  <div className="flex items-center gap-[6px] text-[12px] font-semibold text-[#E2E8F0]"><Captions className="w-[12px] h-[12px] text-[#00B2A9]" />Auto captions</div>
                  <div className="text-[10px] text-[#64748B] leading-[1.45]">{autoCaptions ? (edits.format === "horizontal" ? "Vertical only. Horizontal exports skip captions since YouTube adds its own." : "Transcribes new videos automatically.") : "Off. Captions hidden in preview and export; edits are kept."}</div>
                </div>
                <button type="button" role="switch" aria-checked={autoCaptions} aria-label="Auto captions" data-testid="switch-auto-captions" onClick={() => setAutoCaptions(!autoCaptions)}
                  className={`relative w-[34px] h-[20px] rounded-full border-none cursor-pointer shrink-0 transition-colors ${autoCaptions ? "bg-[#00B2A9]" : "bg-[rgba(255,255,255,0.12)]"}`}>
                  <span className={`absolute top-[3px] left-[3px] w-[14px] h-[14px] rounded-full bg-[#F1F5F9] transition-transform ${autoCaptions ? "translate-x-[14px]" : ""}`} />
                </button>
              </div>
              {busyFor("transcribe") && busy && <><ProgressBar value={busy.progress} label={busy.phase || busy.label} />{cancelBtn}</>}
              {errors.transcribe && <ErrorNote message={errors.transcribe} onRetry={() => void handleTranscribe(!hasCaptions)} />}
              {autoCaptions && edits.format === "vertical" && (
                <label className="block text-[11px] text-[#94A3B8] mb-[10px]">
                  Caption distance from bottom · {Math.round((edits.captionBottom ?? 0.04) * 100)}%
                  <input aria-label="Caption distance from bottom" type="range" min="2" max="22" step="1" value={Math.round((edits.captionBottom ?? 0.04) * 100)} onChange={e => patch({ captionBottom: Number(e.target.value) / 100 })} className="block w-full mt-[6px] accent-[#00B2A9]" />
                  <span className="block text-[10px] mt-[4px]">Keep captions clear of the speaker’s face. Use an uncaptioned Descript source.</span>
                </label>
              )}
              {autoCaptions && transcript?.timing === "segment" && (
                <div className="flex gap-[6px] p-[8px] mb-[8px] rounded-[10px] bg-[rgba(251,191,36,0.06)] border border-[rgba(251,191,36,0.18)] text-[10px] text-[#FCD34D] leading-[1.45]">
                  <AlertTriangle className="w-[12px] h-[12px] shrink-0 mt-[1px]" />
                  Captions will show as whole phrases. Give them a quick read before downloading.
                </div>
              )}
              {autoCaptions && transcript?.timing === "word" && (
                <div className="p-[8px] mb-[8px] rounded-[10px] bg-[rgba(0,178,169,0.05)] border border-[rgba(0,178,169,0.14)] text-[10px] text-[#94A3B8] leading-[1.45]">
                  {transcript.groupedUncertainWords ? "Some words are grouped together for timing. Review captions before exporting." : "Captions are automatic. Give them a quick read before downloading."}
                  {!!transcript.omittedUncertainWords && <span className="block mt-[4px] text-[#FCD34D]">Some words were missed in this older transcript. Transcribe again to recover them.</span>}
                </div>
              )}
              {autoCaptions && !transcript && caps?.transcriptionNote && !busyFor("transcribe") && <div className="text-[10px] text-[#475569] mb-[6px] leading-[1.45]">{caps.transcriptionNote}</div>}
              {autoCaptions && (transcript || captionUnits.length > 0) && <details className="mt-[8px]"><summary className="text-[11px] text-[#94A3B8] cursor-pointer">Review captions</summary><CaptionEditor units={captionUnits} timing={transcript?.timing ?? "word"} time={time} onChange={setCaptionUnits} onSeek={seek} /></details>}
              {autoCaptions && !transcript && !captionUnits.length && !busyFor("transcribe") && !errors.transcribe && <div className="text-[10px] text-[#475569]">Starts once the video is ready. Burned in white bold, spoken word highlighted.</div>}
            </Section>

            <Section title="Trim and cuts" collapsible right={<button type="button" onClick={resetEdits} className={ghostBtn}><RotateCcw className="w-[10px] h-[10px]" />Reset</button>}>
              <div className="flex gap-[8px] mb-[6px]">
                <TimeInput label="Start (s)" value={edits.trimStart} max={duration} onChange={v => patch({ trimStart: v })} />
                <TimeInput label="End (s)" value={edits.trimEnd} max={duration} onChange={v => patch({ trimEnd: v })} />
              </div>
              <div className="flex gap-[6px] mb-[10px]">
                <button type="button" className={`${ghostBtn} flex-1`} onClick={() => patch({ trimStart: round3(time) })}>Start at playhead</button>
                <button type="button" className={`${ghostBtn} flex-1`} onClick={() => patch({ trimEnd: round3(time) })}>End at playhead</button>
              </div>
              <button type="button" onClick={addCut} className={`${ghostBtn} w-full ${markIn !== null ? "!text-[#F87171] !border-[rgba(248,113,113,0.35)]" : ""}`}>
                <Scissors className="w-[11px] h-[11px]" />{markIn === null ? "Mark cut start at playhead" : `Mark cut end (started ${fmtTime(markIn)})`}
              </button>
              {markIn !== null && <button type="button" onClick={() => setMarkIn(null)} className={`${ghostBtn} w-full mt-[4px]`}>Cancel cut</button>}
              {edits.cuts.map((c, i) => (
                <div key={`${i}-${c.start}`} className="flex items-end gap-[6px] mt-[8px]">
                  <TimeInput label={`Cut ${i + 1} from`} value={c.start} max={duration} onChange={v => patch({ cuts: edits.cuts.map((x, j) => j === i ? { ...x, start: v } : x) })} />
                  <TimeInput label="to" value={c.end} max={duration} onChange={v => patch({ cuts: edits.cuts.map((x, j) => j === i ? { ...x, end: v } : x) })} />
                  <button type="button" aria-label={`Remove cut ${i + 1}`} onClick={() => patch({ cuts: edits.cuts.filter((_, j) => j !== i) })} className={`${ghostBtn} h-[32px]`}><Trash2 className="w-[11px] h-[11px]" /></button>
                </div>
              ))}
            </Section>

            <Section title="Blur regions">
              <div className="flex gap-[6px]">
                <button type="button" data-testid="button-blur-screen" disabled={edits.blurs.length >= MAX_BLURS} onClick={() => { videoRef.current?.pause(); setPrivacyTarget("screen"); }} className={`${ghostBtn} flex-1`}><Monitor className="w-[11px] h-[11px]" />Screen</button>
                <button type="button" data-testid="button-blur-speaker" disabled={edits.blurs.length >= MAX_BLURS} onClick={() => { videoRef.current?.pause(); setPrivacyTarget("speaker"); }} className={`${ghostBtn} flex-1`}><User className="w-[11px] h-[11px]" />Speaker</button>
              </div>
              <div className="text-[10px] text-[#475569] mt-[5px] leading-[1.45]">Opens a paused frame of that panel to draw boxes or auto blur personal details. Blurs are applied in the export only; the live preview stays clean.</div>
              {privacyAuto && privacyAuto.videoId === source?.videoId && (
                <div data-testid="privacy-auto-status" className="text-[10px] mt-[5px] leading-[1.45]">
                  {privacyAuto.status === "scanning" && <span className="flex items-center gap-[6px] text-[#94A3B8]"><Loader2 className="w-[11px] h-[11px] animate-spin text-[#2896FB] shrink-0" />{privacyAuto.phase || "Scanning the screen for personal details"}{privacyAuto.progress ? ` ${Math.round(privacyAuto.progress * 100)}%` : ""}</span>}
                  {privacyAuto.status === "done" && <span className={privacyAuto.count ? "text-[#FBBF24]" : "text-[#64748B]"}>{privacyAuto.count ? `Auto-blurred ${privacyAuto.count} personal detail${privacyAuto.count > 1 ? "s" : ""} on the screen. Check them below and delete any you want visible.` : "Auto scan found no personal details on the screen."} Sampling can miss things, so scrub through before exporting.</span>}
                  {privacyAuto.status === "error" && <span className="text-[#F87171]">Automatic personal-details scan failed: {privacyAuto.note} Use Screen above to scan manually.</span>}
                </div>
              )}
              <div className="text-[10px] text-[#64748B] mt-[3px] tabular-nums">{edits.blurs.length} of {MAX_BLURS} regions used</div>
              {edits.blurs.length > 0 && (
                <div className="flex flex-wrap gap-[4px] mt-[8px]">
                  {edits.blurs.map((_, i) => (
                    <button key={i} type="button" onClick={() => setSelectedBlur(i)} className={`${ghostBtn} ${i === selectedBlur ? "!text-[#2896FB] !border-[rgba(40,150,251,0.4)]" : ""}`}>Blur {i + 1}</button>
                  ))}
                </div>
              )}
              {blur && selectedBlur !== null && (
                <div className="mt-[8px] p-[10px] rounded-[10px] bg-[rgba(40,150,251,0.05)] border border-[rgba(40,150,251,0.15)] flex flex-col gap-[8px]">
                  <div className="flex gap-[8px]">
                    <TimeInput label="Visible from (s)" value={blur.start} max={duration} onChange={v => patch({ blurs: edits.blurs.map((b, j) => j === selectedBlur ? { ...b, start: v } : b) })} />
                    <TimeInput label="until (s)" value={blur.end} max={duration} onChange={v => patch({ blurs: edits.blurs.map((b, j) => j === selectedBlur ? { ...b, end: v } : b) })} />
                  </div>
                  <div className="flex gap-[6px]">
                    <button type="button" className={`${ghostBtn} flex-1`} onClick={() => patch({ blurs: edits.blurs.map((b, j) => j === selectedBlur ? { ...b, start: round3(time) } : b) })}>From playhead</button>
                    <button type="button" className={`${ghostBtn} flex-1`} onClick={() => patch({ blurs: edits.blurs.map((b, j) => j === selectedBlur ? { ...b, end: round3(time) } : b) })}>Until playhead</button>
                  </div>
                  <button type="button" className={`${ghostBtn} hover:!text-[#F87171]`} onClick={() => { patch({ blurs: edits.blurs.filter((_, j) => j !== selectedBlur) }); setSelectedBlur(null); }}><Trash2 className="w-[11px] h-[11px]" />Delete blur {selectedBlur + 1}</button>
                </div>
              )}
            </Section>

            <Section title="Export settings" collapsible>
              <label className="block text-[11px] text-[#94A3B8] mb-[10px]">Video name
                <input aria-label="Video download name" value={source.name.replace(/\.(mp4|mov|webm)$/i, "")} onChange={e => setSource(s => s && ({ ...s, name: e.target.value }))} className={`${inputCls} mt-[5px]`} />
              </label>
              <div className="mb-[8px]">
                <Segmented value={edits.exportQuality ?? "standard"} onChange={exportQuality => patch({ exportQuality })} options={[{ value: "fast", label: "Fast 720p" }, { value: "standard", label: "Full HD 1080p" }]} />
                <div data-testid="text-export-quality" className="text-[10px] text-[#475569] mt-[5px] leading-[1.45]">{(edits.exportQuality ?? "standard") === "fast" ? `Lower resolution: ${edits.format === "vertical" ? "720x1280" : "1280x720"}. Quicker for drafts and review. Choose Full HD for the final post.` : `Full resolution: ${edits.format === "vertical" ? "1080x1920" : "1920x1080"}. Takes longer to render.`} The preview is the same either way.</div>
              </div>
            </Section>
            <Section title="Download">
              {validation.length > 0 && <ErrorNote message={validation.join(" ")} />}
              <button type="button" data-testid="button-download" disabled={!!busy || validation.length > 0} onClick={() => void handleRender()} className={`${primaryBtn} mt-[4px]`}>
                {busyFor("render") ? <Loader2 className="w-[14px] h-[14px] animate-spin" /> : <Download className="w-[14px] h-[14px]" />}
                {busyFor("render") ? "Preparing download…" : "Download MP4"}
              </button>
              {!busyFor("render") && render && !renderStale && readyJob === render.jobId && <div data-testid="text-download-ready" className="mt-[5px] text-[10px] text-[#00B2A9]">Ready · downloads instantly</div>}
              {busyFor("render") && busy && <><ProgressBar value={busy.progress} label={busy.phase || busy.label} />{cancelBtn}</>}
              {errors.render && <ErrorNote message={errors.render} onRetry={() => void handleRender()} />}
              <div className="mt-[6px] text-[10px] text-[#64748B] break-all">{videoDownloadName(source.name)}</div>
              <button type="button" disabled={!!busy} onClick={() => void handleFrame()} className={`${ghostBtn} w-full mt-[10px]`}>
                {busyFor("frame") ? <Loader2 className="w-[12px] h-[12px] animate-spin" /> : <ImagePlus className="w-[12px] h-[12px]" />}
                Use frame at {fmtTime(time)} in thumbnail
              </button>
              {busyFor("frame") && busy && <><ProgressBar value={busy.progress} label={busy.phase || busy.label} />{cancelBtn}</>}
              {errors.frame && <ErrorNote message={errors.frame} onRetry={() => void handleFrame()} />}
            </Section>
          </>
        )}
      </div>

      <LivePreview>
        {source && edits ? (
          <div className="w-full h-full flex flex-col gap-[14px] min-h-0">
            <div className="flex-1 min-h-0 flex items-center justify-center">
              {preview?.videoId !== source.videoId ? (
                <div className="flex flex-col items-center gap-3 text-sm text-slate-400 p-8 text-center">
                  {!errors.playback && <Loader2 className="w-6 h-6 animate-spin text-teal-400" />}
                  <span>{errors.playback ? "Preview unavailable — retry from the source panel." : "Preparing a browser-friendly video preview…"}</span>
                  <span className="text-xs">Your original stays untouched. Captions and exports use the full-quality source.</span>
                </div>
              ) : <VideoStage
                src={preview.url} videoRef={videoRef} edits={edits} captions={autoCaptions && edits.format === "vertical" ? captionUnits : []} timing={transcript?.timing ?? "word"}
                time={time} sourceSize={source.width ? { width: source.width, height: source.height } : null}
                layoutStatus={layoutHere?.status === "error" ? "Panels not found. Retry detection or set bounds manually in the Format panel." : "Locating speaker and screen panels. Export unlocks once they are set."}
                onTime={setTime} onPlaying={setPlaying}
                onError={msg => setError("playback", msg ?? undefined)}
                onSplitChange={setActiveSplit}
                onLoaded={info => {
                  if (!source.duration || !source.width) setSource(s => s && { ...s, duration: s.duration || round3(info.duration), width: s.width || info.width, height: s.height || info.height });
                  if (!edits.trimEnd && info.duration) patch({ trimEnd: round3(info.duration) });
                  // Initial positioning once per preview source; reloads/retries must not move the playhead.
                  const v = videoRef.current;
                  if (loadedForRef.current === preview.url) return;
                  loadedForRef.current = preview.url;
                  if (v && edits.trimStart && v.currentTime < edits.trimStart) v.currentTime = edits.trimStart;
                }}
              />}
            </div>
            <div className="shrink-0 flex items-center gap-[12px]">
              <button type="button" onClick={togglePlay} aria-label={playing ? "Pause" : "Play edited preview"} className="w-[38px] h-[38px] rounded-full bg-[#00B2A9] border-none flex items-center justify-center cursor-pointer hover:brightness-110 shrink-0">
                {playing ? <Pause className="w-[15px] h-[15px] text-white" /> : <Play className="w-[15px] h-[15px] text-white ml-[2px]" />}
              </button>
              <div className="flex-1 min-w-0">
                <Timeline duration={duration} time={time} edits={edits} selectedBlur={selectedBlur} onSeek={seek} onSelectBlur={setSelectedBlur}
                  onTrim={(start, end) => { patch({ trimStart: round3(start), trimEnd: round3(end) }); seek(start !== edits.trimStart ? start : end); }} />
              </div>
            </div>
          </div>
        ) : (
          <div data-session-preview className="w-full max-w-[720px] aspect-video relative overflow-hidden rounded-[6px] bg-[#030B17] border border-dashed border-[rgba(255,255,255,0.08)] flex flex-col items-center justify-center text-center gap-[8px] p-[24px]">
            {busy ? (
              <>
                <Loader2 className="w-[28px] h-[28px] text-[#00B2A9] animate-spin" />
                <p className="text-[14px] text-[rgba(255,255,255,0.55)] font-medium m-0">{busy.label}</p>
                <span className="text-[11px] text-[rgba(255,255,255,0.3)] tabular-nums">{Math.round(busy.progress * 100)}%</span>
              </>
            ) : (
              <>
                <Video className="w-[32px] h-[32px] text-[rgba(255,255,255,0.25)] mb-[4px]" />
                <p className="text-[14px] text-[rgba(255,255,255,0.35)] font-medium m-0">Upload a video or import a Descript share</p>
                <span className="text-[11px] text-[rgba(255,255,255,0.2)]">Trim, caption, blur, then render a 9:16 or 16:9 MP4</span>
              </>
            )}
          </div>
        )}
      </LivePreview>
      {privacyTarget && source && edits && preview?.videoId === source.videoId && (
        <PrivacyEditor target={privacyTarget} src={preview.url} videoId={source.videoId} edits={edits} duration={duration} startTime={time}
          onClose={() => setPrivacyTarget(null)} onAddBlurs={addBlurs} />
      )}
    </>
  );
}
