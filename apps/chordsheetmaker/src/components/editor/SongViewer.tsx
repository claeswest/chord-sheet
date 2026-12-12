"use client";

import { useRef, useState, useEffect, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import type { SongLine } from "@/types/song";
import { extractInlineChords } from "@/lib/parseChordSheet";
import { transposeSong, songKey as keyOf } from "@/lib/transpose";
import { DEFAULT_STYLE, MONO_STACK, backgroundStyle, hexToRgba, textHalo } from "@/lib/songStyle";
import WorkingNotes from "@/components/ui/WorkingNotes";
import type { SongStyle } from "@/lib/songStyle";
import { downloadPdf } from "@clavos/core/pdf";
import { trackStageModeStarted, activityBeacon } from "@/lib/analytics";
import Kbd from "@/components/ui/Kbd";
import CtaLink from "@/components/ui/CtaLink";
import PrintView from "./PrintView";
import ShortcutsDialog, { KeyboardIcon } from "./ShortcutsDialog";
import type { QueuePosition } from "@/lib/playQueue";
import ChordLabel from "./ChordLabel";
import { Wordmark } from "@/components/landing/kit";
import { LANDING_FONTS } from "@/components/landing/fonts";

// Reuse a single canvas context across all measurements
let _ctx: CanvasRenderingContext2D | null = null;
function getCtx(): CanvasRenderingContext2D | null {
  if (typeof document === "undefined") return null;
  if (!_ctx) _ctx = document.createElement("canvas").getContext("2d")!;
  return _ctx;
}
function measureWidth(text: string, size: number, family: string, weight = "400", italic = false): number {
  const ctx = getCtx();
  if (!ctx) return 0;
  ctx.font = `${italic ? "italic " : ""}${weight} ${size}px ${family}`;
  return ctx.measureText(text).width;
}

interface Props {
  title: string;
  artist: string;
  lines: SongLine[];
  onEdit?: () => void;
  songStyle?: SongStyle;
  songId?: string;
  loading?: boolean; // parent can keep overlay up while fetching data
  isShared?: boolean; // hides the share button on public share pages
  promoCta?: boolean; // share pages: viewer has no account → show "create your own" CTA
  /** Where this song sits in the list it was opened from, for next and previous. */
  queue?: QueuePosition | null;
  /** Go to another song in that list. */
  onQueueGo?: (url: string) => void;
  /** Leave the PDF button out. */
  noPdf?: boolean;
}

/** What /api/me/entitlements says about PDF export and share links for this song. */
interface Entitlements {
  signedIn: boolean;
  pdfExport: boolean;
  sharing: boolean;
  /** Songs the free plan still covers. null = no limit. */
  pdfLeft: number | null;
  sharesLeft: number | null;
  pdfLimit: number | null;
  shareLimit: number | null;
  /** A free account's PDF says where it was made. */
  branded: boolean;
}
const NO_ENTITLEMENTS: Entitlements = {
  signedIn: false, pdfExport: false, sharing: false, pdfLeft: 0, sharesLeft: 0, pdfLimit: 0, shareLimit: 0, branded: true,
};

// Pixels per millisecond at each speed step (display-rate independent).
// Tuned for performance reading: 1 is glacial (~0.8 px/s), the default 3 is
// a touch slower than the old speed 1, and the old comfortable range (1-3)
// spreads across ~3-7 for finer control. Top speeds halved — nobody used them.
const SPEED_PX_PER_MS: Record<number, number> = {
  1: 0.0008, 2: 0.0018, 3: 0.003, 4: 0.0042, 5: 0.0055,
  6: 0.007, 7: 0.0088, 8: 0.011, 9: 0.0135, 10: 0.0165,
  11: 0.02, 12: 0.024, 13: 0.029, 14: 0.035, 15: 0.042,
  16: 0.05, 17: 0.06, 18: 0.072, 19: 0.086, 20: 0.103,
};
const MAX_SPEED = 20;
/** The highest fret a capo is offered on. Past the ninth there is little neck left to play. */
const MAX_CAPO = 9;

// The three controls beside Play — speed, text size, key — share these.
/** A song's length as "m:ss": minutes, a colon, two digits of seconds. */
const DURATION = /^(\d{1,3}):([0-5]\d)$/;

/**
 * That length in milliseconds, or 0 when it is not one a song can have. 0:00
 * is written like a time and is not one: it must count as unusable everywhere,
 * or it is refused on screen and remembered all the same.
 */
function durationMsOf(value: string): number {
  const match = DURATION.exec(value);
  return match ? (Number(match[1]) * 60 + Number(match[2])) * 1000 : 0;
}
const CONTROL_NAME = "hidden sm:inline text-[11px] font-medium uppercase tracking-[0.12em] text-white/50 select-none";
const STEPPER = "flex items-center rounded-lg border border-white/20 overflow-hidden";
const STEP = "w-8 h-7 flex items-center justify-center text-white/70 hover:text-white hover:bg-white/10 transition-colors text-sm";



export default function SongViewer({ title, artist, lines, onEdit, songStyle, songId, loading = false, isShared = false, promoCta = false, queue = null, onQueueGo, noPdf = false }: Props) {
  const router = useRouter();
  const scrollRef = useRef<HTMLDivElement>(null);
  const rafRef = useRef<number | null>(null);
  const lastTimeRef = useRef<number | null>(null);
  const scrollPosRef = useRef(0); // float position we own — never read back from DOM
  const wakeLockRef = useRef<WakeLockSentinel | null>(null);

  const speedKey = songId ? `scrollSpeed:${songId}` : null;
  const savedSpeed = speedKey && typeof window !== "undefined" ? Number(localStorage.getItem(speedKey) ?? 3) : 3;

  const [phase, setPhase] = useState<"idle" | "counting" | "playing" | "ended">("idle");
  const playing = phase === "playing";
  const active = playing || phase === "counting";
  const [count, setCount] = useState(3);
  // How long the song should take. Remembered per song, as the speed it stands
  // in for is: it used to be forgotten on every reload.
  const durationKey = songId ? `scrollDuration:${songId}` : null;
  const durationInput = useRef<HTMLInputElement>(null);
  const [duration, setDuration] = useState("");
  const [durationFocused, setDurationFocused] = useState(false);
  const durationMs = durationMsOf(duration);
  // Read after mount rather than while rendering: the server has no storage,
  // and what it renders must match the first render here.
  useEffect(() => {
    if (!durationKey) return;
    try {
      const kept = localStorage.getItem(durationKey) ?? "";
      setDuration(durationMsOf(kept) ? kept : "");
    } catch { /* remembering is optional */ }
  }, [durationKey]);
  const changeDuration = useCallback((value: string) => {
    setDuration(value);
    if (!durationKey) return;
    try {
      // Only a time the scroll can use is kept. A half-typed one, or 0:00,
      // must not take the place of the good one that was there.
      if (!value) localStorage.removeItem(durationKey);
      else if (durationMsOf(value)) localStorage.setItem(durationKey, value);
    } catch { /* remembering is optional */ }
  }, [durationKey]);
  const togglePlay = useCallback(() => {
    if (active) { setPhase("idle"); return; }
    const el = scrollRef.current;
    if (!el) return;
    if (el.scrollHeight <= el.clientHeight) { setPhase("ended"); return; }
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 1) el.scrollTop = 0;
    setCount(3);
    setPhase(el.scrollTop < 1 ? "counting" : "playing");
  }, [active]);
  useEffect(() => {
    if (phase !== "counting") return;
    const timer = setTimeout(() => {
      if (count === 1) setPhase("playing");
      else setCount(count - 1);
    }, 1000);
    return () => clearTimeout(timer);
  }, [phase, count]);
  const [speed, setSpeed] = useState(isNaN(savedSpeed) ? 3 : savedSpeed);
  const [sizeAdjust, setSizeAdjust] = useState(() =>
    typeof window !== "undefined" && window.innerWidth < 640 ? -3 : 0
  );
  const [perfMode, setPerfMode] = useState(false);
  // Lyrics-only mode for vocalists — remembered per song, like scroll speed.
  const hideChordsKey = songId ? `hideChords:${songId}` : null;
  const [hideChords, setHideChords] = useState(
    () => !!hideChordsKey && typeof window !== "undefined" && localStorage.getItem(hideChordsKey) === "1"
  );
  const [showControls, setShowControls] = useState(true);
  const [scrolled, setScrolled] = useState(false);
  const [shareFlash, setShareFlash] = useState(false);
  const [shareLoading, setShareLoading] = useState(false);

  // What this viewer may do with PDF export and share links, for this song:
  // a free account gets both for a few songs (plans.ts). Fetched once, and
  // again before each use, so the answer is never a stale one.
  const [entitlements, setEntitlements] = useState<Entitlements | null>(null);
  const [upgradeFeature, setUpgradeFeature] = useState<"pdf" | "share" | null>(null);
  // Keyboard cheatsheet ("?" or the keyboard button in the top bar)
  const [showShortcuts, setShowShortcuts] = useState(false);
  const closeShortcuts = useCallback(() => setShowShortcuts(false), []);
  // The allowance is per song; a song not saved yet goes by its title.
  const songKey = songId ?? title;
  const fetchEntitlements = useCallback(async (): Promise<Entitlements> => {
    try {
      const res = await fetch(`/api/me/entitlements?song=${encodeURIComponent(songKey ?? "")}`);
      const data = await res.json();
      const ent: Entitlements = {
        signedIn: !!data.signedIn,
        pdfExport: !!data.pdfExport,
        sharing: !!data.sharing,
        pdfLeft: data.pdfLeft ?? null,
        sharesLeft: data.sharesLeft ?? null,
        pdfLimit: data.pdfLimit ?? null,
        shareLimit: data.shareLimit ?? null,
        branded: data.branded !== false,
      };
      setEntitlements(ent);
      return ent;
    } catch {
      setEntitlements(NO_ENTITLEMENTS);
      return NO_ENTITLEMENTS;
    }
  }, [songKey]);
  useEffect(() => { fetchEntitlements(); }, [fetchEntitlements]);
  const pdfLocked = entitlements != null && !entitlements.pdfExport;
  const shareLocked = entitlements != null && !entitlements.sharing;
  /** "2 of 2 free songs left", for the buttons' tooltips. Empty on a paid plan. */
  const leftNote = (left: number | null, limit: number | null) =>
    left === null || !limit ? "" : ` — free for ${limit} song${limit === 1 ? "" : "s"}, ${left} left`;
  const [pdfLoading, setPdfLoading] = useState(false);
  const hideTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const playingRef = useRef(false);
  const [fontSeq, setFontSeq] = useState(0); // increments when fonts finish loading → re-measures chords
  const [imgLoaded, setImgLoaded] = useState(false); // true once bg <img> is painted
  const bgImgRef = useRef<HTMLImageElement>(null);

  const s = songStyle ?? DEFAULT_STYLE;
  // Legibility over a picture: a soft halo behind all sheet text, only when
  // the wash over the picture is thin. The rule is textHalo's, shared with the
  // editor and the PDF.
  const textGlow = textHalo(s);
  const perfBoost = perfMode ? 8 : 0;
  const lyricSize = (s.lyrics.fontSize ?? 14) + sizeAdjust + perfBoost;
  const chordSize = (s.chords.fontSize ?? 12) + sizeAdjust + perfBoost;
  const titleSize = (s.title.fontSize ?? 20) + sizeAdjust + perfBoost;

  // A key change for this play-through only: the singer needs it a tone down
  // tonight. It is not saved — the song's own key is set in the editor — but
  // it does carry into a PDF made from here, which should match the screen.
  const [keyShift, setKeyShift] = useState(0);

  // A capo, for a guitarist: the chords on screen become the shapes to play
  // with it on, and the song sounds as it did. It belongs to the player and
  // not to the song. The pianist and the singer reading the same chart have no
  // use for one, so it is kept in this browser, song by song, and is no part
  // of what is saved or shared. Until somebody asks for it, it is one quiet
  // word among the controls and nothing on the sheet.
  const capoKey = songId ? `capo:${songId}` : null;
  const [capo, setCapo] = useState(0);
  useEffect(() => {
    if (!capoKey) return;
    try {
      const kept = Number(localStorage.getItem(capoKey));
      setCapo(Number.isInteger(kept) && kept > 0 && kept <= MAX_CAPO ? kept : 0);
    } catch { /* remembering is optional */ }
  }, [capoKey]);
  const changeCapo = useCallback((fret: number) => {
    const next = Math.min(MAX_CAPO, Math.max(0, fret));
    setCapo(next);
    if (!capoKey) return;
    try {
      if (next) localStorage.setItem(capoKey, String(next));
      else localStorage.removeItem(capoKey);
    } catch { /* remembering is optional */ }
  }, [capoKey]);

  // #3 Convert leftover inline [Em7] tokens into real positioned chords
  const writtenLines = useMemo(() => extractInlineChords(lines), [lines]);
  // What is shown: the key for tonight, and under a capo the shapes that make it.
  const cleanLines = useMemo(() => transposeSong(writtenLines, keyShift - capo), [writtenLines, keyShift, capo]);
  // The key on the Key control: "Fm", and "Gm" once it has been moved up two.
  const playedKey = useMemo(() => keyOf(writtenLines, keyShift), [writtenLines, keyShift]);

  // Lyrics-only mode: drop chord-only lines (intros/outros mean nothing to a
  // singer) and collapse the blank stacks they leave behind.
  const visibleLines = useMemo(() => {
    if (!hideChords) return cleanLines;
    const out: typeof cleanLines = [];
    for (const l of cleanLines) {
      if (l.type === "lyric" && !l.text.trim() && l.chords.length > 0) continue;
      const isBlank = l.type === "lyric" && !l.text.trim();
      const prev = out[out.length - 1];
      const prevBreaks = !prev || prev.type === "section" || (prev.type === "lyric" && !prev.text.trim());
      if (isBlank && prevBreaks) continue;
      out.push(l);
    }
    return out;
  }, [cleanLines, hideChords]);

  // #1 Long lines must not clip: shrink type until the longest line fits.
  const [viewportW, setViewportW] = useState(
    typeof window !== "undefined" ? window.innerWidth : 1024
  );
  useEffect(() => {
    const on = () => setViewportW(window.innerWidth);
    window.addEventListener("resize", on);
    return () => window.removeEventListener("resize", on);
  }, []);
  const fitScale = useMemo(() => {
    void fontSeq; // re-measure once fonts load
    const fam = s.lyrics.fontFamily ?? MONO_STACK;
    const w = s.lyrics.bold ? "700" : "400";
    const avail = Math.min(viewportW, 672) - (viewportW < 640 ? 40 : 80);
    let maxW = 0;
    for (const l of cleanLines) {
      if (l.type === "lyric" && l.text) {
        maxW = Math.max(maxW, measureWidth(l.text, lyricSize, fam, w, !!s.lyrics.italic));
      }
    }
    if (maxW === 0 || maxW <= avail) return 1;
    return Math.max(0.62, avail / maxW);
  }, [cleanLines, lyricSize, s.lyrics.fontFamily, s.lyrics.bold, s.lyrics.italic, viewportW, fontSeq]);
  const lyricPx = lyricSize * fitScale;
  const chordPx = chordSize * fitScale;

  // Persist speed to localStorage whenever it changes
  useEffect(() => {
    if (speedKey) localStorage.setItem(speedKey, String(speed));
  }, [speed, speedKey]);

  // Persist lyrics-only preference (per song)
  useEffect(() => {
    if (hideChordsKey) localStorage.setItem(hideChordsKey, hideChords ? "1" : "0");
  }, [hideChords, hideChordsKey]);

  // Re-measure chord positions once all fonts have finished loading.
  // Without this, chords are positioned using fallback-font metrics and then
  // jump ~1 second later when the real Google Font renders.
  useEffect(() => {
    const handler = () => setFontSeq(n => n + 1);
    document.fonts.addEventListener("loadingdone", handler);
    // Also trigger immediately in case fonts are already loaded
    document.fonts.ready.then(handler);
    return () => document.fonts.removeEventListener("loadingdone", handler);
  }, []);

  // Load any Google Fonts on mount/change
  // [E] = back to edit, [P] = stay / already in play (no-op here)
  useEffect(() => {
    if (!onEdit) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = (e.target as HTMLElement).tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.key === "e" || e.key === "E") onEdit();
      if (e.key === "s" || e.key === "S") router.push("/songs");
      if (e.key === "t" || e.key === "T") scrollToTop();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onEdit]);

  useEffect(() => {
    [s.title.fontFamily, s.lyrics.fontFamily, s.chords.fontFamily].forEach(fam => {
      if (fam && !fam.startsWith("ui-monospace")) {
        import("@/lib/songStyle").then(({ ALL_FONTS, loadGoogleFont }) => {
          const font = ALL_FONTS.find(f => f.stack === fam);
          if (font) loadGoogleFont(font.url);
        });
      }
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.title.fontFamily, s.lyrics.fontFamily, s.chords.fontFamily]);

  // A hidden document loses its screen lock. Ignore late responses after pause.
  useEffect(() => {
    if (!active || !navigator.wakeLock) return;
    let disposed = false;
    let requesting = false;
    const acquire = async () => {
      if (document.hidden || requesting || (wakeLockRef.current && !wakeLockRef.current.released)) return;
      requesting = true;
      try {
        const lock = await navigator.wakeLock.request("screen");
        if (disposed || document.hidden) await lock.release();
        else wakeLockRef.current = lock;
      } catch { /* Screen lock is optional. */ }
      finally { requesting = false; }
    };
    void acquire();
    document.addEventListener("visibilitychange", acquire);
    return () => {
      disposed = true;
      document.removeEventListener("visibilitychange", acquire);
      void wakeLockRef.current?.release().catch(() => {});
      wakeLockRef.current = null;
    };
  }, [active]);

  // Keep playingRef in sync so revealControls closure is always fresh
  useEffect(() => { playingRef.current = playing; }, [playing]);

  // Show controls and (re)start the hide timer.
  // While playing: hide after 800 ms of inactivity.
  // While paused:  hide after 3 s so the sheet stays readable.
  const revealControls = useCallback(() => {
    setShowControls(true);
    if (hideTimerRef.current) clearTimeout(hideTimerRef.current);
    if (document.activeElement === durationInput.current) return;
    const delay = playingRef.current ? 800 : 3000;
    hideTimerRef.current = setTimeout(() => setShowControls(false), delay);
  }, []);

  // Kick off the timer whenever play state changes
  useEffect(() => {
    revealControls();
  }, [playing, revealControls]);

  // Scroll loop — rAF-driven for consistent timing at the display's refresh rate.
  // scrollPosRef accumulates fractional pixels; we only call scrollBy once a
  // whole pixel is ready — this works reliably across all browsers/devices.
  useEffect(() => {
    if (!playing) {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      lastTimeRef.current = null;
      return;
    }
    scrollPosRef.current = 0;
    lastTimeRef.current = null;

    const step = (timestamp: number) => {
      const el = scrollRef.current;
      if (!el) return;
      const distance = el.scrollHeight - el.clientHeight;
      if (el.scrollTop >= distance - 0.5) {
        setPhase("ended");
        return;
      }
      if (lastTimeRef.current !== null) {
        const elapsed = Math.min(timestamp - lastTimeRef.current, 100); // cap for tab-switch gaps
        scrollPosRef.current += (durationMs ? distance / durationMs : SPEED_PX_PER_MS[speed]) * elapsed;
        const whole = Math.floor(scrollPosRef.current);
        if (whole >= 1) {
          scrollRef.current?.scrollBy({ top: whole });
          scrollPosRef.current -= whole;
        }
      }
      lastTimeRef.current = timestamp;
      rafRef.current = requestAnimationFrame(step);
    };
    rafRef.current = requestAnimationFrame(step);
    return () => {
      if (rafRef.current) cancelAnimationFrame(rafRef.current);
      lastTimeRef.current = null;
    };
  }, [playing, speed, durationMs]);

  // Keyboard shortcuts: Space = play/pause, +/=/ArrowRight = faster, -/ArrowLeft = slower
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement).tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.code === "Space") {
        e.preventDefault();
        if (e.repeat) return;
        togglePlay();
        revealControls();
      } else if (e.code === "ArrowRight") {
        e.preventDefault();
        changeDuration(""); setSpeed((s) => Math.min(MAX_SPEED, s + 1));
        revealControls();
      } else if (e.code === "ArrowLeft") {
        e.preventDefault();
        changeDuration(""); setSpeed((s) => Math.max(1, s - 1));
        revealControls();
      } else if (e.key === "+" || e.key === "=") {
        e.preventDefault();
        setSizeAdjust((s) => Math.min(14, s + 1));
        revealControls();
      } else if (e.key === "-") {
        e.preventDefault();
        setSizeAdjust((s) => Math.max(-6, s - 1));
        revealControls();
      } else if ((e.key === "c" || e.key === "C") && !e.ctrlKey && !e.metaKey && !e.altKey) {
        setHideChords((h) => !h);
        revealControls();
      } else if ((e.key === "n" || e.key === "N") && !e.ctrlKey && !e.metaKey && !e.altKey) {
        // Next and Back through the setlist
        if (queue?.next && onQueueGo) onQueueGo(queue.next.url);
      } else if ((e.key === "b" || e.key === "B") && !e.ctrlKey && !e.metaKey && !e.altKey) {
        if (queue?.prev && onQueueGo) onQueueGo(queue.prev.url);
      } else if (e.key === "?" && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        setShowShortcuts((v) => !v);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [revealControls, queue, onQueueGo, togglePlay, changeDuration]);

  // Reset and re-check whenever background image changes.
  // Base64 data URLs load synchronously — onLoad fires before React attaches
  // the handler. So we also check img.complete after mount.
  useEffect(() => {
    setImgLoaded(false);
    if (!s.backgroundImage) { setImgLoaded(true); return; }
    // If the <img> element is already decoded (data URL), mark ready immediately
    if (bgImgRef.current?.complete) {
      setImgLoaded(true);
    }
  }, [s.backgroundImage]);

  // Funnel: fire once the first time hands-free auto-scroll actually starts.
  const stageTracked = useRef(false);
  useEffect(() => {
    if (playing && !stageTracked.current) {
      stageTracked.current = true;
      trackStageModeStarted();
    }
  }, [playing]);

  const handleShare = useCallback(async () => {
    // If already on a share page, just copy the current URL (no Pro gate — the
    // recipient is only copying the link they're already viewing).
    if (window.location.pathname.startsWith("/share/")) {
      await navigator.clipboard.writeText(window.location.href);
      setShareFlash(true);
      setTimeout(() => setShareFlash(false), 2000);
      return;
    }
    // Needs an account, and on the free plan covers a few songs. Asked fresh:
    // the last link made may have used the allowance up.
    const ent = await fetchEntitlements();
    if (!ent.sharing) { setUpgradeFeature("share"); return; }
    setShareLoading(true);
    try {
      const res = await fetch("/api/share", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, artist, lines, style: songStyle, songId: songKey }),
      });
      // The server has the last word on the allowance.
      if (!res.ok) { await fetchEntitlements(); setUpgradeFeature("share"); return; }
      const { token } = await res.json();
      const link = `${window.location.origin}/share/${token}`;
      fetchEntitlements();
      // The link exists now, whatever the clipboard says. A browser may refuse
      // to copy (no permission, page not in focus); the link was then made and
      // lost, with nothing on screen. Show it to be copied by hand instead.
      try {
        await navigator.clipboard.writeText(link);
        setShareFlash(true);
        setTimeout(() => setShareFlash(false), 2000);
      } catch {
        window.prompt("Copy this link to share the chart:", link);
      }
    } finally {
      setShareLoading(false);
    }
  }, [title, artist, lines, songStyle, songKey, fetchEntitlements]);

  const scrollToTop = useCallback(() => {
    scrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
    setPhase("idle");
  }, []);

  // Track whether user has scrolled down enough to show the button
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const onScroll = () => setScrolled(el.scrollTop > 120);
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <div
      className={`${LANDING_FONTS} relative isolate flex flex-col flex-1 min-h-0`}
      style={backgroundStyle(s)}
      onMouseMove={revealControls}
    >
      {/* ── Background image — fades IN on load, crossfading with the overlay ── */}
      {s.backgroundImage && (
        <>
          <img
            ref={bgImgRef}
            key={s.backgroundImage}
            src={s.backgroundImage}
            alt=""
            aria-hidden
            onLoad={() => setImgLoaded(true)}
            onError={() => setImgLoaded(true)}
            className="absolute inset-0 w-full h-full object-cover pointer-events-none"
            style={{
              opacity: imgLoaded ? 1 : 0,
              transition: "opacity 600ms ease",
            }}
          />
          <div
            className="absolute inset-0 pointer-events-none"
            style={{
              backgroundColor: hexToRgba(s.background ?? "#ffffff", s.overlayOpacity ?? 0.5),
              opacity: imgLoaded ? 1 : 0,
              transition: "opacity 600ms ease",
            }}
          />
        </>
      )}

      {/* ── Loading overlay — crossfades OUT as image fades IN ── */}
      {(s.backgroundImage || loading) && (
        <div
          className="absolute inset-0 z-30 flex flex-col items-center justify-center pointer-events-none"
          style={{
            background: "rgba(28, 25, 23, 0.85)",
            opacity: (loading || !imgLoaded) ? 1 : 0,
            transition: "opacity 600ms ease",
          }}
        >
          <WorkingNotes onDark title="Loading…" />
        </div>
      )}

      {/* Scrollable content */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto overflow-x-hidden relative z-20"
        onClick={perfMode ? togglePlay : undefined}
      >
        <div className="max-w-2xl mx-auto px-5 sm:px-10 pt-16 pb-64" style={{ textShadow: textGlow }}>
          {/* Song header */}
          <div className="mb-6" style={{ textAlign: s.titleAlign ?? "center" }}>
            <h1
              className="leading-tight"
              style={{
                fontSize: titleSize,
                fontFamily: s.title.fontFamily ?? MONO_STACK,
                fontWeight: s.title.bold !== false ? "bold" : "normal",
                fontStyle: s.title.italic ? "italic" : "normal",
                color: s.title.color ?? "#18181b",
              }}
            >
              {title || "Untitled Song"}
            </h1>
            {artist && (
              <p
                className="mt-1"
                style={{
                  fontSize: (s.artist?.fontSize ?? 13) + sizeAdjust,
                  fontFamily: s.artist?.fontFamily ?? MONO_STACK,
                  fontWeight: s.artist?.bold ? "bold" : "normal",
                  fontStyle: s.artist?.italic ? "italic" : "normal",
                  color: s.artist?.color ?? "#71717a",
                }}
              >
                {artist}
              </p>
            )}
            {/* Said on the sheet, in the chords' own ink: the chords under it
                are shapes, and are wrong without the capo on. */}
            {capo > 0 && !hideChords && (
              <p
                className="mt-2"
                style={{
                  fontSize: (s.artist?.fontSize ?? 13) + sizeAdjust,
                  fontFamily: s.chords.fontFamily ?? MONO_STACK,
                  fontWeight: "bold",
                  color: s.chords.color ?? "#4f46e5",
                }}
              >
                Capo {capo}
              </p>
            )}
          </div>

          {/* Lines */}
          <div className="space-y-0">
            {visibleLines.map((line, i) => {
              if (line.type === "section") {
                const sectionColor = s.section?.color ?? s.chords.color ?? "#4f46e5";
                const sectionSize = (s.section?.fontSize ?? (s.lyrics.fontSize ?? 14) - 3) + sizeAdjust;
                const sectionBold = s.section?.bold ?? true;
                const sectionItalic = s.section?.italic ?? false;
                const align = s.sectionAlign ?? "left";
                const showDivider = s.sectionDivider ?? true;
                return (
                  <div
                    key={line.id}
                    className="pt-8 pb-1"
                    style={{ textAlign: align }}
                  >
                    <span
                      className="uppercase tracking-widest"
                      style={{ fontSize: sectionSize, color: sectionColor, fontWeight: sectionBold ? "bold" : "normal", fontStyle: sectionItalic ? "italic" : "normal" }}
                    >
                      {line.label}
                    </span>
                    {showDivider && (
                      <div style={{ borderBottom: `1px solid ${sectionColor}`, opacity: 0.3, marginTop: 3 }} />
                    )}
                  </div>
                );
              }

              const hasChords = !hideChords && line.chords.length > 0;
              // Less chord headroom after a section header (it should hold its
              // first line) and after another chord-only line (intro blocks).
              const prev = i > 0 ? visibleLines[i - 1] : null;
              const chordOnly = (l: SongLine | null | undefined) =>
                !!l && l.type === "lyric" && !l.text && l.chords.length > 0;
              // After a header: keep it close, but clear the divider line when
              // one is drawn. After a chord-only line: tight. Otherwise: full.
              const chordPad =
                prev?.type === "section"
                  ? (s.sectionDivider ?? true) ? "1.5em" : "1.15em"
                  : chordOnly(prev) ? "1.15em" : "2em";
              // An empty spacer line BETWEEN two chord-only lines (common in
              // imports) shrinks, so intro progressions stack as one block.
              const squeezedSpacer =
                !hasChords && !line.text && chordOnly(prev) && chordOnly(visibleLines[i + 1]);
              return (
                <div key={line.id} className="relative" style={{ paddingTop: hasChords ? chordPad : 0 }}>
                  {/* Chord row */}
                  {hasChords && (() => {
                    // Compute overlap-free display positions
                    // fontSeq is read here so chord positions are recalculated after fonts load
                    void fontSeq;
                    // Chord-only lines (intros/outros) get musical spacing —
                    // each gap reads as a bar instead of a crammed run.
                    const CHORD_GAP = line.text.trim() ? 6 : chordPx * 1.5;
                    const lyricFam = s.lyrics.fontFamily ?? MONO_STACK;
                    const chordFam = s.chords.fontFamily ?? MONO_STACK;
                    const raw = line.chords.map((c) => ({
                      id: c.id,
                      chord: c.chord,
                      px: (() => {
                        const charW = measureWidth("M", lyricPx, lyricFam, s.lyrics.bold ? "700" : "400", !!s.lyrics.italic);
                        if (!line.text) return c.position * charW;
                        if (c.position >= line.text.length) {
                          return measureWidth(line.text, lyricPx, lyricFam, s.lyrics.bold ? "700" : "400", !!s.lyrics.italic) + (c.position - line.text.length) * charW;
                        }
                        return measureWidth(line.text.slice(0, c.position), lyricPx, lyricFam, s.lyrics.bold ? "700" : "400", !!s.lyrics.italic);
                      })(),
                    }));
                    raw.sort((a, b) => a.px - b.px);
                    let prevRight = -Infinity;
                    const positions = new Map<string, number>();
                    for (const item of raw) {
                      const x = Math.max(item.px, prevRight + CHORD_GAP);
                      positions.set(item.id, x);
                      prevRight = x + measureWidth(item.chord, chordPx, chordFam, s.chords.bold !== false ? "700" : "400", !!s.chords.italic);
                    }
                    return (
                      <div className="absolute top-0 left-0 w-full" style={{ height: chordPad }}>
                        {line.chords.map((chord) => (
                          <span
                            key={chord.id}
                            className="absolute whitespace-nowrap"
                            style={{
                              left: positions.get(chord.id) ?? 0,
                              fontSize: chordPx,
                              fontFamily: chordFam,
                              fontWeight: s.chords.bold !== false ? "bold" : "normal",
                              fontStyle: s.chords.italic ? "italic" : "normal",
                              color: s.chords.color ?? "#4f46e5",
                              // Hug the lyric below (proximity), air above. Just under the
                              // row's edge: the lyric's own leading is already most of
                              // the space between. Matches the editor and the PDF.
                              bottom: "-0.04em",
                            }}
                          >
                            <ChordLabel chord={chord.chord} jazz={s.jazzChords} />
                          </span>
                        ))}
                      </div>
                    );
                  })()}
                  {/* Lyric \u2014 skipped entirely on chord-only lines so intros/outros
                      don't carry a phantom empty text row (empty lines WITHOUT
                      chords still render as deliberate spacers) */}
                  {(line.text !== "" || !hasChords) && (
                    <div
                      className="whitespace-pre"
                      style={{
                        fontFamily: s.lyrics.fontFamily ?? MONO_STACK,
                        fontSize: squeezedSpacer ? lyricPx * 0.35 : lyricPx,
                        fontWeight: s.lyrics.bold ? "bold" : "normal",
                        fontStyle: s.lyrics.italic ? "italic" : "normal",
                        color: s.lyrics.color ?? "#27272a",
                        // Lyrics-only: chord rows no longer separate the lines,
                        // so open up the leading for comfortable reading
                        lineHeight: hideChords ? 1.7 : 1.35,
                      }}
                    >
                      {/* Leading indent encodes "chord lands before the first
                          syllable" \u2014 meaningless with chords hidden, so trim */}
                      {(hideChords ? line.text.replace(/^\s+/, "") : line.text) || "\u00A0"}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* The end of the song is where you need the next one: a button
              big enough to hit without looking for it. Its own dark plate,
              so it reads on any background. */}
          {queue && onQueueGo && (
            <div className="mt-16 flex justify-center" style={{ textShadow: "none" }} onClick={(e) => e.stopPropagation()}>
              {queue.next ? (
                <button
                  onClick={() => onQueueGo(queue.next!.url)}
                  className="group w-full max-w-md rounded-xl ring-2 ring-white/80 bg-black/85 hover:bg-black backdrop-blur-sm text-white px-6 py-4 text-left transition-colors"
                >
                  <span className="block text-[11px] uppercase tracking-[0.16em] text-white/60">
                    Next in {queue.label} · {queue.index + 2} of {queue.total}
                  </span>
                  <span className="mt-1 flex items-center gap-3 text-lg font-semibold">
                    <span className="truncate">{queue.next.title}</span>
                    <span aria-hidden className="transition-transform group-hover:translate-x-1">→</span>
                  </span>
                </button>
              ) : (
                <button
                  onClick={() => onQueueGo(queue.first.url)}
                  className="rounded-xl bg-black/60 hover:bg-black/75 backdrop-blur-sm text-white px-6 py-4 text-left transition-colors"
                >
                  <span className="block text-[11px] uppercase tracking-[0.16em] text-white/60">End of {queue.label}</span>
                  <span className="mt-1 block text-base font-semibold">Back to the first song</span>
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Top bar — fades with controls */}
      <div
        className={`fixed top-0 left-0 right-0 z-30 ${showControls ? "opacity-100" : "opacity-0 pointer-events-none"}`}
        style={{ transition: showControls ? "opacity 200ms ease-in" : "opacity 1200ms ease-out" }}
      >
        <div className="flex items-center px-5 py-3 bg-gradient-to-b from-black/60 to-transparent">
          {/* Logo — account-less share viewers land on the marketing page */}
          <Link href={promoCta ? "/" : "/songs"} className="hover:opacity-75 transition-opacity px-3 py-1.5 rounded-lg bg-black/45 backdrop-blur-sm"><Wordmark onInk className="text-lg" /></Link>
          {/* Where this song sits in the setlist it was opened from */}
          <div className="flex-1 flex justify-center px-2 min-w-0">
            {queue && onQueueGo && (
              <div className="flex items-center gap-0.5 rounded-lg bg-black/45 backdrop-blur-sm text-white text-sm px-1 py-1 min-w-0">
                <button
                  onClick={() => queue.prev && onQueueGo(queue.prev.url)}
                  disabled={!queue.prev}
                  className="min-w-8 h-7 px-1.5 flex items-center justify-center rounded hover:bg-white/15 disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
                  title={queue.prev ? `Previous: ${queue.prev.title} (B)` : "This is the first song"}
                  aria-label={queue.prev ? `Previous song: ${queue.prev.title}` : "No previous song"}
                >
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7"/></svg>
                  <span className="hidden lg:inline ml-1"><Kbd>B</Kbd></span>
                </button>
                <span className="px-1.5 whitespace-nowrap tabular-nums truncate">
                  {queue.index + 1} / {queue.total}
                  <span className="hidden md:inline text-white/60"> · {queue.label}</span>
                </span>
                <button
                  onClick={() => queue.next && onQueueGo(queue.next.url)}
                  disabled={!queue.next}
                  className="min-w-8 h-7 px-1.5 flex items-center justify-center rounded hover:bg-white/15 disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
                  title={queue.next ? `Next: ${queue.next.title} (N)` : "This is the last song"}
                  aria-label={queue.next ? `Next song: ${queue.next.title}` : "No next song"}
                >
                  <span className="hidden lg:inline mr-1"><Kbd>N</Kbd></span>
                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7"/></svg>
                </button>
              </div>
            )}
          </div>
          {/* Keyboard shortcuts — where there is likely to be a keyboard */}
          <button
            onClick={() => setShowShortcuts(true)}
            className="hidden lg:flex items-center gap-1.5 mr-2 text-sm text-white hover:opacity-75 transition-opacity px-3 py-1.5 rounded-lg bg-black/45 backdrop-blur-sm"
            title="Keyboard shortcuts (?)"
            aria-label="Keyboard shortcuts"
          >
            <KeyboardIcon className="w-[18px] h-[18px]" />
            <span className="hidden xl:inline">Shortcuts</span>
            <Kbd>?</Kbd>
          </button>
          {promoCta ? (
            /* Growth loop: this viewer got the link from a bandmate — the
               warmest possible lead. One tasteful CTA, fades with the UI. */
            <CtaLink
              from="share-page"
              href="/editor/new?start=demo"
              className="text-sm font-semibold bg-paper text-ink hover:bg-white transition-colors px-4 py-2 rounded-lg flex items-center gap-1.5 shadow-lg shadow-black/30"
            >
              Make your own — free
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5-5 5M6 12h12" />
              </svg>
            </CtaLink>
          ) : (
            <Link
              href="/songs"
              className="text-sm font-bold text-white hover:opacity-75 transition-opacity px-3 py-1.5 rounded-lg bg-black/45 backdrop-blur-sm flex items-center gap-1.5"
            >
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7"/>
              </svg>
              Songs
              {onEdit && <span className="hidden lg:inline font-normal"><Kbd>S</Kbd></span>}
            </Link>
          )}
        </div>
      </div>

      {/* Controls overlay */}
      <div
        className={`fixed bottom-0 left-0 right-0 z-30 ${showControls ? "opacity-100" : "opacity-0 pointer-events-none"}`}
        style={{ transition: showControls ? "opacity 200ms ease-in" : "opacity 1200ms ease-out" }}
      >
        {/* Gentle gradient fade — covers just enough above the buttons */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/75 to-transparent pointer-events-none" style={{ top: "-64px" }} />
        <div className="relative flex flex-wrap items-center justify-center gap-x-4 gap-y-2 px-4 py-4 sm:px-6 sm:py-5">

          {/* ── Row 1: action buttons + play ── */}
          <div className="flex items-center gap-2">
            {/* Edit button — hidden on public share pages */}
            {onEdit && (
              <button
                onClick={onEdit}
                className="text-white/70 hover:text-white text-sm px-2.5 py-1.5 rounded-lg border border-white/20 hover:border-white/50 transition-colors backdrop-blur-sm flex items-center gap-1.5"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15.232 5.232l3.536 3.536M9 13l6.586-6.586a2 2 0 0 1 2.828 0l.172.172a2 2 0 0 1 0 2.828L12 16H9v-3z"/>
                </svg>
                <span className="hidden sm:inline">Edit</span>
                <span className="hidden sm:inline"><Kbd>E</Kbd></span>
              </button>
            )}

            {/* Share / copy link — hidden on public share pages */}
            {!isShared && (
              <button
                onClick={handleShare}
                disabled={shareLoading}
                className={`text-sm px-2.5 py-1.5 rounded-lg border transition-colors backdrop-blur-sm flex items-center gap-1.5 disabled:opacity-50 ${
                  shareFlash
                    ? "text-green-300 border-green-400/40"
                    : "text-white/70 hover:text-white border-white/20 hover:border-white/50"
                }`}
                title={shareLocked ? (entitlements?.signedIn ? "Share link — your free ones are used" : "Share link — needs a free account") : `Copy a share link${leftNote(entitlements?.sharesLeft ?? null, entitlements?.shareLimit ?? null)}`}
              >
                {shareFlash ? (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                ) : shareLoading ? (
                  <svg className="w-4 h-4 animate-spin" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                    <path strokeLinecap="round" d="M21 12a9 9 0 1 1-6.219-8.56" />
                  </svg>
                ) : (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                    <circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/>
                    <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>
                  </svg>
                )}
                <span className="hidden sm:inline">{shareFlash ? "Copied!" : "Share"}</span>
                {shareLocked && !shareFlash && !shareLoading && (
                  <svg className="w-3 h-3 text-amber-300/90" fill="currentColor" viewBox="0 0 24 24" aria-label="Pro feature">
                    <path d="M12 1a5 5 0 0 0-5 5v3H6a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-9a2 2 0 0 0-2-2h-1V6a5 5 0 0 0-5-5Zm3 8H9V6a3 3 0 0 1 6 0v3Z"/>
                  </svg>
                )}
              </button>
            )}

            {/* Lyrics-only toggle — for vocalists who don't need the chords */}
            <button
              onClick={() => { setHideChords(h => !h); revealControls(); }}
              className={`text-sm px-2.5 py-1.5 rounded-lg border transition-colors backdrop-blur-sm flex items-center gap-1.5 ${
                hideChords
                  ? "text-cyan-300 border-cyan-400/40 bg-cyan-500/10"
                  : "text-white/70 hover:text-white border-white/20 hover:border-white/50"
              }`}
              title={hideChords ? "Show chords (C)" : "Hide chords — lyrics only (C)"}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z" />
                <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
                <line x1="12" y1="19" x2="12" y2="22" />
              </svg>
              <span className="hidden sm:inline">{hideChords ? "Show chords" : "Hide chords"}</span>
              <span className="hidden xl:inline"><Kbd>C</Kbd></span>
            </button>

            {/* Performance mode toggle — mobile only */}
            <button
              onClick={() => { setPerfMode(p => !p); revealControls(); }}
              className={`sm:hidden text-sm px-2.5 py-1.5 rounded-lg border transition-colors backdrop-blur-sm flex items-center gap-1.5 ${
                perfMode
                  ? "text-amber-300 border-amber-400/40 bg-amber-500/10"
                  : "text-white/70 hover:text-white border-white/20 hover:border-white/50"
              }`}
              title="Performance mode — larger text, tap to play"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24">
                <path d="M9 19c-5 1.5-5-2.5-7-3m14 6v-3.87a3.37 3.37 0 0 0-.94-2.61c3.14-.35 6.44-1.54 6.44-7A5.44 5.44 0 0 0 20 4.77 5.07 5.07 0 0 0 19.91 1S18.73.65 16 2.48a13.38 13.38 0 0 0-7 0C6.27.65 5.09 1 5.09 1A5.07 5.07 0 0 0 5 4.77a5.44 5.44 0 0 0-1.5 3.78c0 5.42 3.3 6.61 6.44 7A3.37 3.37 0 0 0 9 18.13V22"/>
              </svg>
              <span className="hidden sm:inline">{perfMode ? "Stage" : "Stage"}</span>
            </button>

            {/* Not on the site's own example songs: they are there to be played, and a
                visitor's one free export should go on a song of their own. */}
            {!noPdf && (<>
            {/* PDF download — any song on a paid plan, a few on the free one */}
            <button
              onClick={async () => {
                const ent = await fetchEntitlements();
                if (!ent.pdfExport) { setUpgradeFeature("pdf"); return; }
                setPdfLoading(true);
                try {
                  await downloadPdf(`${title || "chord-sheet"}.pdf`);
                  // The log row is also what counts this song against the free allowance.
                  activityBeacon("pdf_exported", { songId: songKey, title });
                  setTimeout(fetchEntitlements, 1500);
                } finally { setPdfLoading(false); }
              }}
              disabled={pdfLoading}
              className="text-white/70 hover:text-white text-sm px-2.5 py-1.5 rounded-lg border border-white/20 hover:border-white/50 transition-colors backdrop-blur-sm flex items-center gap-1.5 disabled:opacity-50"
              title={pdfLocked ? (entitlements?.signedIn ? "Download PDF — your free one is used" : "Download PDF — needs a free account") : `Download PDF${leftNote(entitlements?.pdfLeft ?? null, entitlements?.pdfLimit ?? null)}`}
            >
              {pdfLoading ? (
                <svg className="w-4 h-4 animate-spin" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" d="M21 12a9 9 0 1 1-6.219-8.56" /></svg>
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 2h10l4 4v16a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V3a1 1 0 0 1 1-1z"/>
                  <polyline points="15 2 15 7 20 7"/>
                  <text x="4.5" y="19.5" fontSize="6.5" fontWeight="700" fontFamily="Arial,sans-serif" fill="currentColor" stroke="none">PDF</text>
                  <line x1="12" y1="11" x2="12" y2="17"/>
                  <polyline points="9 14 12 17 15 14"/>
                </svg>
              )}
              <span className="hidden sm:inline">PDF</span>
              {pdfLocked && (
                <svg className="w-3 h-3 text-amber-300/90" fill="currentColor" viewBox="0 0 24 24" aria-label="Pro feature">
                  <path d="M12 1a5 5 0 0 0-5 5v3H6a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-9a2 2 0 0 0-2-2h-1V6a5 5 0 0 0-5-5Zm3 8H9V6a3 3 0 0 1 6 0v3Z"/>
                </svg>
              )}
            </button>
            </>)}

            {/* Play / Pause */}
            <button
              onClick={(e) => { togglePlay(); (e.currentTarget as HTMLButtonElement).blur(); }}
              className="w-11 h-11 flex items-center justify-center bg-paper hover:bg-white text-ink rounded-full shadow-lg transition-colors"
              title={active ? "Pause (Space)" : "Play (Space)"}
              aria-label={active ? "Pause" : "Play"}
            >
              {active ? (
                <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                  <rect x="5" y="4" width="3" height="12" rx="1" />
                  <rect x="12" y="4" width="3" height="12" rx="1" />
                </svg>
              ) : (
                <svg className="w-5 h-5 ml-0.5" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M6.3 4.2a1 1 0 0 0-1.3.95v9.7a1 1 0 0 0 1.3.95l9-4.85a1 1 0 0 0 0-1.9L6.3 4.2z" />
                </svg>
              )}
            </button>
            <span className="hidden xl:inline" title="Space plays and pauses"><Kbd>Space</Kbd></span>
          </div>

          {/* ── Row 2 (wraps on mobile): speed, text size, key ──
              Each is a name and its control. The names are left out on a
              phone, where the row would otherwise wrap again. */}
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 xl:pl-4 xl:border-l border-white/20">
            {/* Duration — the song's length, so the scroll ends when the song does.
                Left out on a phone, where the row has no room for it: Speed is
                there, and moving it also lets go of a duration set earlier. */}
            <label className="hidden sm:flex items-center gap-2">
              <span className={CONTROL_NAME}>Duration</span>
              <input ref={durationInput} aria-label="Song duration in minutes and seconds" placeholder="m:ss"
                title="How long the song is, like 3:45. The scroll then ends when the song does."
                onFocus={() => { if (hideTimerRef.current) clearTimeout(hideTimerRef.current); setShowControls(true); setDurationFocused(true); }}
                onBlur={() => { setDurationFocused(false); revealControls(); }}
                value={duration} maxLength={6} onChange={(e) => changeDuration(e.target.value)}
                aria-invalid={!!duration && !durationMs}
                className="w-14 h-7 rounded-lg border border-white/20 bg-white/5 px-1 text-xs text-white text-center tabular-nums outline-none placeholder:text-white/40 focus:border-white/60 aria-invalid:border-red-400" />
              {/* Not while it is being typed: "3:4" is on its way to "3:45". */}
              {duration && !durationMs && !durationFocused && <span role="status" className="text-xs text-red-300">Use 3:45</span>}
            </label>
            {/* Speed */}
            <label className="flex items-center gap-2">
              <span className={CONTROL_NAME}>Speed</span>
              <input
                type="range"
                min={1}
                max={MAX_SPEED}
                value={speed}
                onChange={(e) => { changeDuration(""); setSpeed(Number(e.target.value)); revealControls(); }}
                className="w-24 sm:w-28 accent-white"
                title="Slower and faster: ← →"
                aria-label="Scroll speed"
              />
              <span className="text-white/80 text-xs tabular-nums w-7">{durationMs ? "Auto" : speed}</span>
            </label>

            {/* Text size */}
            <div className="flex items-center gap-2">
              <span className={CONTROL_NAME}>Text</span>
              <div className={STEPPER}>
                <button
                  onClick={() => { setSizeAdjust(s => Math.max(-6, s - 1)); revealControls(); }}
                  className={STEP}
                  title="Smaller text: −"
                  aria-label="Smaller text"
                >
                  A−
                </button>
                <span className="w-px self-stretch bg-white/20" aria-hidden />
                <button
                  onClick={() => { setSizeAdjust(s => Math.min(14, s + 1)); revealControls(); }}
                  className={STEP}
                  title="Larger text: +"
                  aria-label="Larger text"
                >
                  A+
                </button>
              </div>
            </div>

            {/* Key — hidden with the chords, since there is nothing to move */}
            {!hideChords && (
              <div className="flex items-center gap-2">
                <span className={CONTROL_NAME}>Key</span>
                <div className={STEPPER}>
                  <button
                    onClick={() => { setKeyShift((k) => Math.max(-11, k - 1)); revealControls(); }}
                    className={STEP}
                    title="Down a semitone"
                    aria-label="Transpose down a semitone"
                  >
                    −
                  </button>
                  <button
                    onClick={() => { setKeyShift(0); revealControls(); }}
                    disabled={keyShift === 0}
                    className={`h-7 min-w-[3rem] px-1.5 flex items-center justify-center gap-1 border-x border-white/20 text-xs tabular-nums transition-colors ${keyShift === 0 ? "text-white/80" : "text-white font-semibold hover:bg-white/10"}`}
                    title={keyShift === 0 ? "The song's own key" : "Back to the song's own key"}
                    aria-label={keyShift === 0
                      ? (playedKey ? `Key of ${playedKey}, as written` : "Key: as written")
                      : `${playedKey ? `Key of ${playedKey}, ` : ""}${Math.abs(keyShift)} ${Math.abs(keyShift) === 1 ? "semitone" : "semitones"} ${keyShift > 0 ? "up" : "down"}. Back to the song's own key`}
                  >
                    {playedKey ?? (keyShift === 0 ? "–" : "")}
                    {keyShift !== 0 && (
                      <span className={playedKey ? "font-normal text-white/60" : ""}>{keyShift > 0 ? "+" : "−"}{Math.abs(keyShift)}</span>
                    )}
                  </button>
                  <button
                    onClick={() => { setKeyShift((k) => Math.min(11, k + 1)); revealControls(); }}
                    className={STEP}
                    title="Up a semitone"
                    aria-label="Transpose up a semitone"
                  >
                    +
                  </button>
                </div>
              </div>
            )}

            {/* Capo — one quiet word until a guitarist wants it. Hidden with
                the chords, like Key. */}
            {!hideChords && (capo === 0 ? (
              <button
                onClick={() => { changeCapo(1); revealControls(); }}
                className="h-7 px-2.5 rounded-lg border border-white/20 text-[11px] font-medium uppercase tracking-[0.12em] text-white/50 hover:text-white hover:bg-white/10 transition-colors"
                title="For guitar: show the chord shapes to play with a capo on"
                aria-label="Add a capo"
              >
                Capo
              </button>
            ) : (
              <div className={STEPPER}>
                <button
                  onClick={() => { changeCapo(capo - 1); revealControls(); }}
                  className={STEP}
                  title="Down a fret"
                  aria-label="Capo down a fret"
                >
                  −
                </button>
                <button
                  onClick={() => { changeCapo(0); revealControls(); }}
                  className="h-7 min-w-[4.25rem] px-2 flex items-center justify-center border-x border-white/20 text-xs font-semibold tabular-nums text-white hover:bg-white/10 transition-colors"
                  title="Take the capo off"
                  aria-label={`Capo on fret ${capo}. Take it off`}
                >
                  Capo {capo}
                </button>
                <button
                  onClick={() => { changeCapo(capo + 1); revealControls(); }}
                  disabled={capo === MAX_CAPO}
                  className={`${STEP} disabled:opacity-30 disabled:hover:bg-transparent`}
                  title="Up a fret"
                  aria-label="Capo up a fret"
                >
                  +
                </button>
              </div>
            ))}
          </div>

        </div>
      </div>

      {/* Performance mode hint — tap to play */}
      {phase === "counting" && (
        <div role="status" className="absolute inset-0 z-30 grid place-items-center pointer-events-none">
          <span className="rounded-full bg-black/80 text-white text-6xl font-bold grid place-items-center size-28">{count}</span>
        </div>
      )}
      {perfMode && phase === "idle" && (
        <div className="fixed inset-0 z-25 flex items-center justify-center pointer-events-none">
          <div className="bg-black/40 backdrop-blur-sm text-white/60 text-sm px-4 py-2 rounded-full border border-white/10 animate-pulse">
            Tap anywhere to play
          </div>
        </div>
      )}

      {/* Hidden print view — required for PDF export */}
      <PrintView title={title} artist={artist} lines={cleanLines} capo={capo} songStyle={songStyle} watermark branded={entitlements?.branded ?? true} />

      {/* Scroll to top button — appears once scrolled down, sits above the control bar */}
      <button
        onClick={scrollToTop}
        aria-label="Scroll to top"
        title="Scroll to top [T]"
        className={`fixed bottom-36 right-5 z-50 w-11 h-11 flex flex-col items-center justify-center gap-0.5 rounded-lg backdrop-blur-md transition-all duration-300 group ${
          scrolled ? "opacity-100 translate-y-0" : "opacity-0 translate-y-2 pointer-events-none"
        }`}
        style={{ background: "rgba(28, 25, 23, 0.9)", boxShadow: "0 0 0 1px rgba(255,255,255,0.15), 0 10px 24px -10px rgba(0,0,0,0.6)" }}
      >
        <svg className="w-4 h-4 text-white" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" />
        </svg>
        <span className="text-[9px] font-semibold tracking-wider text-white/70 uppercase leading-none">Top</span>
      </button>

      {showShortcuts && (
        <ShortcutsDialog mode="play" canEdit={!!onEdit} inSetlist={!!(queue && onQueueGo)} onClose={closeShortcuts} />
      )}

      {/* Pro-feature upgrade prompt — shown when a free user taps PDF or Share */}
      {upgradeFeature && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 backdrop-blur-sm px-4" onClick={() => setUpgradeFeature(null)}>
          <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-sm text-center" onClick={(e) => e.stopPropagation()}>
            <div className="w-12 h-12 rounded-xl bg-[#f2ecdf] flex items-center justify-center mx-auto mb-4">
              <svg className="w-6 h-6 text-[#1c1917]" fill="currentColor" viewBox="0 0 24 24"><path d="M12 1a5 5 0 0 0-5 5v3H6a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-9a2 2 0 0 0-2-2h-1V6a5 5 0 0 0-5-5Zm3 8H9V6a3 3 0 0 1 6 0v3Z"/></svg>
            </div>
            {(() => {
              const pdf = upgradeFeature === "pdf";
              const limit = (pdf ? entitlements?.pdfLimit : entitlements?.shareLimit) ?? 0;
              const songs = `${limit} song${limit === 1 ? "" : "s"}`;
              // No account yet: the free one already covers this.
              if (!entitlements?.signedIn && limit > 0) {
                return (
                  <>
                    <h2 className="text-lg font-bold text-zinc-900 mb-1.5">
                      {pdf ? "Export this chart as a PDF" : "Share this chart with your band"}
                    </h2>
                    <p className="text-sm text-zinc-500 leading-relaxed mb-5">
                      A free account {pdf ? `exports ${songs} as a PDF` : `shares ${songs} by link`}, and
                      keeps your songs safe on every device. It takes a few seconds.
                    </p>
                    <Link
                      href="/login"
                      className="block w-full bg-ink text-paper hover:bg-stone-700 text-sm font-semibold py-3 rounded-lg transition-colors"
                    >
                      Create a free account →
                    </Link>
                  </>
                );
              }
              return (
                <>
                  <h2 className="text-lg font-bold text-zinc-900 mb-1.5">
                    {limit > 0
                      ? pdf ? "You've used your free PDF export" : "You've used your free share links"
                      : pdf ? "PDF export is a Pro feature" : "Sharing is a Pro feature"}
                  </h2>
                  <p className="text-sm text-zinc-500 leading-relaxed mb-5">
                    {limit > 0 && <>The free plan covers {songs}. </>}
                    Go Pro to export and share any song, and add unlimited songs. Try it free for 7 days — you won&apos;t be charged today.
                  </p>
                  <Link
                    href="/pricing"
                    className="block w-full bg-ink text-paper hover:bg-stone-700 text-sm font-semibold py-3 rounded-lg transition-colors"
                  >
                    Start 7-day free trial →
                  </Link>
                </>
              );
            })()}
            <button onClick={() => setUpgradeFeature(null)} className="mt-3 text-sm text-zinc-400 hover:text-zinc-600 transition-colors">
              Maybe later
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
