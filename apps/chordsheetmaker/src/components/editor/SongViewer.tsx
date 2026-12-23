"use client";

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { SongLine } from "@/types/song";
import { extractInlineChords } from "@/lib/parseChordSheet";
import { transposeSong, songKey as keyOf } from "@/lib/transpose";
import { DEFAULT_STYLE, MONO_STACK, hexToRgba, loadStyleFonts, textHalo } from "@/lib/songStyle";
import type { SongStyle } from "@/lib/songStyle";
import { clock, lineWidth, sheetScale, type Ruler } from "@/lib/fitSheet";
import { downloadPdf } from "@clavos/core/pdf";
import { trackStageModeStarted, activityBeacon } from "@/lib/analytics";
import type { QueuePosition } from "@/lib/playQueue";
import CtaLink from "@/components/ui/CtaLink";
import PlaySheet from "@/components/viewer/PlaySheet";
import PlayDock from "@/components/viewer/PlayDock";
import PlayTopBar from "@/components/viewer/PlayTopBar";
import UpgradePrompt, { NO_ENTITLEMENTS, type Entitlements } from "@/components/viewer/UpgradePrompt";
import { readableOn } from "@/components/library/songLook";
import { LANDING_FONTS } from "@/components/landing/fonts";
import PrintView from "./PrintView";
import ShortcutsDialog from "./ShortcutsDialog";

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

/** What measures this song's lines when it is shown at `scale` times its written size. */
function rulerFor(s: SongStyle, scale: number): Ruler {
  const lyric = (s.lyrics.fontSize ?? 14) * scale;
  const chord = (s.chords.fontSize ?? 12) * scale;
  return {
    lyric: (t) => measureWidth(t, lyric, s.lyrics.fontFamily ?? MONO_STACK, s.lyrics.bold ? "700" : "400", !!s.lyrics.italic),
    chord: (t) => measureWidth(t, chord, s.chords.fontFamily ?? MONO_STACK, s.chords.bold !== false ? "700" : "400", !!s.chords.italic),
    gap: 6 * scale,
    wideGap: chord * 1.5,
  };
}

interface Props {
  title: string;
  artist: string;
  lines: SongLine[];
  onEdit?: () => void;
  songStyle?: SongStyle;
  songId?: string;
  isShared?: boolean; // hides the share button on public share pages
  promoCta?: boolean; // share pages: viewer has no account → show "create your own" CTA
  /** Where this song sits in the list it was opened from, for next and previous. */
  queue?: QueuePosition | null;
  /** Go to another song in that list. */
  onQueueGo?: (url: string) => void;
  /** Leave the PDF button out. */
  noPdf?: boolean;
}

// Pixels per millisecond at each speed step (display-rate independent), for a
// song at its written size. Shown larger it scrolls that much faster, so a
// step is as many lines a minute on every screen.
const SPEED_PX_PER_MS: Record<number, number> = {
  1: 0.0008, 2: 0.0018, 3: 0.003, 4: 0.0042, 5: 0.0055,
  6: 0.007, 7: 0.0088, 8: 0.011, 9: 0.0135, 10: 0.0165,
  11: 0.02, 12: 0.024, 13: 0.029, 14: 0.035, 15: 0.042,
  16: 0.05, 17: 0.06, 18: 0.072, 19: 0.086, 20: 0.103,
};
const MAX_SPEED = 20;
/** Until somebody sets the speed, the scroll takes about as long as a song does. */
const USUAL_SONG_MS = 210_000;
/** The highest fret a capo is offered on. Past the ninth there is little neck left to play. */
const MAX_CAPO = 9;
/** How long the controls stay after the last movement, while a song plays. */
const CONTROLS_MS = 2200;
/** The bars' own dark, for choosing a colour that can be seen on it. */
const BAR = "#161412";
const SIZE_KEY = "playTextSize";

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

/** Remembering is optional: a browser may refuse storage altogether. */
const recall = (key: string | null) => {
  try { return key ? localStorage.getItem(key) : null; } catch { return null; }
};
const remember = (key: string | null, value: string | null) => {
  try {
    if (!key) return;
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch { /* see above */ }
};

export default function SongViewer({ title, artist, lines, onEdit, songStyle, songId, isShared = false, promoCta = false, queue = null, onQueueGo, noPdf = false }: Props) {
  const router = useRouter();
  const s = songStyle ?? DEFAULT_STYLE;
  const scrollRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);

  // ── What the player has set. Kept in this browser, song by song; the size of
  // the text goes with the screen and is the same for every song. Read after
  // mount: the server has no storage, and the first render must match its own.
  const key = (name: string) => (songId ? `${name}:${songId}` : null);
  const paceKey = key("scrollPace"), durationKey = key("scrollDuration"), capoKey = key("capo"), hideKey = key("hideChords");
  const [chosenSpeed, setChosenSpeed] = useState<number | null>(null);
  const [duration, setDuration] = useState("");
  const [durationFocused, setDurationFocused] = useState(false);
  const [sizeSteps, setSizeSteps] = useState(0);
  const [hideChords, setHideChords] = useState(false);
  // A capo, for a guitarist: the chords on screen become the shapes to play
  // with it on, and the song sounds as it did. It belongs to the player and
  // not to the song. The pianist and the singer reading the same chart have no
  // use for one, so it is no part of what is saved or shared.
  const [capo, setCapo] = useState(0);
  // A key change for this play-through only: the singer needs it a tone down
  // tonight. It is not saved — the song's own key is set in the editor — but
  // it does carry into a PDF made from here, which should match the screen.
  const [keyShift, setKeyShift] = useState(0);
  useLayoutEffect(() => {
    // "scrollSpeed" was written for every song that was ever opened, whether or
    // not its speed was touched, so its 3 says nothing.
    const old = recall(songId ? `scrollSpeed:${songId}` : null);
    const pace = Number(recall(paceKey) ?? (old === "3" ? null : old));
    setChosenSpeed(Number.isInteger(pace) && pace >= 1 && pace <= MAX_SPEED ? pace : null);
    const time = recall(durationKey) ?? "";
    setDuration(durationMsOf(time) ? time : "");
    const fret = Number(recall(capoKey));
    setCapo(Number.isInteger(fret) && fret > 0 && fret <= MAX_CAPO ? fret : 0);
    setHideChords(recall(hideKey) === "1");
    const steps = Number(recall(SIZE_KEY));
    setSizeSteps(Number.isInteger(steps) ? Math.max(-5, Math.min(12, steps)) : 0);
  }, [songId, paceKey, durationKey, capoKey, hideKey]);

  const durationMs = durationMsOf(duration);
  const changeDuration = useCallback((value: string) => {
    setDuration(value);
    // Only a time the scroll can use is kept. A half-typed one, or 0:00,
    // must not take the place of the good one that was there.
    if (!value || durationMsOf(value)) remember(durationKey, value || null);
  }, [durationKey]);
  const changeCapo = (fret: number) => {
    const next = Math.min(MAX_CAPO, Math.max(0, fret));
    setCapo(next);
    remember(capoKey, next ? String(next) : null);
  };
  const changeSize = useCallback((step: 1 | -1) => {
    const next = Math.max(-5, Math.min(12, sizeSteps + step));
    setSizeSteps(next);
    remember(SIZE_KEY, next ? String(next) : null);
  }, [sizeSteps]);
  const toggleChords = useCallback(() => {
    setHideChords(!hideChords);
    remember(hideKey, hideChords ? null : "1");
  }, [hideChords, hideKey]);

  // ── The song as it is shown ──
  // Leftover inline [Em7] tokens become real, positioned chords.
  const writtenLines = useMemo(() => extractInlineChords(lines), [lines]);
  // The key for tonight, and under a capo the shapes that make it.
  const cleanLines = useMemo(() => transposeSong(writtenLines, keyShift - capo), [writtenLines, keyShift, capo]);
  // The key on the Key control: "Fm", and "Gm" once it has been moved up two.
  const playedKey = useMemo(() => keyOf(writtenLines, keyShift), [writtenLines, keyShift]);
  // Words only: drop lines of chords only (intros mean nothing to a singer)
  // and collapse the blank stacks they leave behind.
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

  // ── Its size ──
  const [screen, setScreen] = useState({ width: 0, height: 0 });
  // Counts up as fonts finish loading, since every width was measured in the
  // font that stood in for them.
  const [fontSeq, setFontSeq] = useState(0);
  useEffect(() => { loadStyleFonts(s); }, [s]);
  useEffect(() => {
    const handler = () => setFontSeq((n) => n + 1);
    document.fonts.addEventListener("loadingdone", handler);
    document.fonts.ready.then(handler);
    return () => document.fonts.removeEventListener("loadingdone", handler);
  }, []);
  const room = Math.max(0, screen.width - (screen.width < 640 ? 40 : 128));
  // Measured on the song as written: were it the transposed one, the whole
  // sheet would change size as the key is stepped through.
  const widest = useMemo(() => {
    void fontSeq;
    const ruler = rulerFor(s, 1);
    return Math.max(0, ...writtenLines.map((l) => lineWidth(hideChords && l.type === "lyric" ? { ...l, chords: [] } : l, ruler)));
  }, [writtenLines, hideChords, s, fontSeq]);
  const scale = screen.width
    ? sheetScale({ widest, lyricPx: s.lyrics.fontSize ?? 14, width: room, height: screen.height, steps: sizeSteps })
    : 1;
  // A new ruler when the fonts land, so that the chords are placed again.
  const ruler = useMemo(() => { void fontSeq; return rulerFor(s, scale); }, [s, scale, fontSeq]);
  const titleWidth = measureWidth(title, (s.title.fontSize ?? 20) * scale, s.title.fontFamily ?? MONO_STACK, s.title.bold !== false ? "700" : "400", !!s.title.italic);
  const sheetWidth = Math.ceil(Math.min(room, Math.max(widest * scale, titleWidth, 260 * scale)) + 2);

  // ── The scroll ──
  const [phase, setPhase] = useState<"idle" | "counting" | "playing" | "ended">("idle");
  const playing = phase === "playing";
  const active = playing || phase === "counting";
  const [count, setCount] = useState(3);
  /** How far there is to scroll, in pixels. */
  const [distance, setDistance] = useState(0);
  /** How far through the song the reader is, 0 to 1. */
  const through = useRef(0);
  /** Pixels still to go of a page turned while the song plays. */
  const turning = useRef(0);
  /** The next scroll event is our own doing and says nothing about the reader. */
  const placing = useRef(false);

  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el || !contentRef.current) return;
    const look = () => {
      setScreen((was) => (was.width === el.clientWidth && was.height === el.clientHeight ? was : { width: el.clientWidth, height: el.clientHeight }));
      setDistance(Math.max(0, el.scrollHeight - el.clientHeight));
    };
    look();
    const seen = new ResizeObserver(look);
    seen.observe(el);
    seen.observe(contentRef.current);
    return () => seen.disconnect();
  }, []);

  // Larger text, or a turned tablet: stay at the same place in the song.
  useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el || !through.current) return;
    placing.current = true;
    el.scrollTop = through.current * (el.scrollHeight - el.clientHeight);
  }, [scale, room, hideChords]);

  const pace = (step: number) => SPEED_PX_PER_MS[step] * scale;
  /** The step that comes closest to getting through the song in this time. */
  const stepFor = (ms: number) => {
    if (!distance) return 5;
    let best = 1;
    for (let step = 2; step <= MAX_SPEED; step++) {
      const off = (n: number) => Math.abs(Math.log(distance / pace(n) / ms));
      if (off(step) < off(best)) best = step;
    }
    return best;
  };
  const speed = durationMs ? stepFor(durationMs) : chosenSpeed ?? stepFor(USUAL_SONG_MS);
  const rate = durationMs ? distance / durationMs : pace(speed);
  const takes = distance ? clock(distance / rate) : "";
  const changeSpeed = useCallback((next: number) => {
    const step = Math.max(1, Math.min(MAX_SPEED, next));
    changeDuration("");
    setChosenSpeed(step);
    remember(paceKey, String(step));
  }, [changeDuration, paceKey]);

  const togglePlay = useCallback(() => {
    if (active) { setPhase("idle"); return; }
    const el = scrollRef.current;
    if (!el) return;
    if (el.scrollHeight <= el.clientHeight) { setPhase("ended"); return; }
    if (el.scrollTop + el.clientHeight >= el.scrollHeight - 1) { placing.current = true; el.scrollTop = 0; }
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

  // Driven by the display's own frames. The browser scrolls whole pixels only,
  // so what is left over is carried to the next frame.
  useEffect(() => {
    if (!playing) return;
    let raf = 0;
    let last = 0;
    let owed = 0;
    turning.current = 0;
    const step = (now: number) => {
      const el = scrollRef.current;
      if (!el) return;
      if (el.scrollTop >= el.scrollHeight - el.clientHeight - 0.5) { setPhase("ended"); return; }
      const elapsed = last ? Math.min(now - last, 100) : 0; // a hidden tab stands still
      last = now;
      const turn = Math.abs(turning.current) < 1 ? turning.current : turning.current * Math.min(1, elapsed / 110);
      turning.current -= turn;
      owed += rate * elapsed + turn;
      const whole = Math.trunc(owed);
      if (whole) { el.scrollBy({ top: whole }); owed -= whole; }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [playing, rate]);

  const scrollToTop = useCallback(() => {
    setPhase("idle");
    scrollRef.current?.scrollTo({ top: 0, behavior: "smooth" });
  }, []);
  /** Most of a screen on or back, by key or by a page turner's pedal. At the end of a song, on to the next. */
  const turnPage = useCallback((way: 1 | -1) => {
    const el = scrollRef.current;
    if (!el) return;
    if (way === 1 && el.scrollTop >= el.scrollHeight - el.clientHeight - 2) {
      if (queue?.next && onQueueGo) onQueueGo(queue.next.url);
      return;
    }
    const far = way * el.clientHeight * 0.7;
    if (playing) turning.current += far;
    else el.scrollBy({ top: far, behavior: "smooth" });
  }, [playing, queue, onQueueGo]);

  // ── The controls: there when they are wanted ──
  // While a song plays they go shortly after the last movement. Otherwise they
  // stay, until somebody reads on by hand.
  const [bars, setBars] = useState(true);
  const [panel, setPanel] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const over = useRef(false);
  const held = useRef(false);
  held.current = panel || durationFocused;
  const showBars = useCallback(() => {
    setBars(true);
    if (hideTimer.current) clearTimeout(hideTimer.current);
    if (!playing) return;
    const hide = () => {
      if (over.current || held.current) hideTimer.current = setTimeout(hide, CONTROLS_MS);
      else setBars(false);
    };
    hideTimer.current = setTimeout(hide, CONTROLS_MS);
  }, [playing]);
  useEffect(() => {
    showBars();
    return () => { if (hideTimer.current) clearTimeout(hideTimer.current); };
  }, [phase, showBars]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    let last = el.scrollTop;
    const onScroll = () => {
      const end = el.scrollHeight - el.clientHeight;
      const top = el.scrollTop;
      const moved = top - last;
      last = top;
      through.current = end > 0 ? top / end : 0;
      if (progressRef.current) progressRef.current.style.transform = `scaleX(${through.current})`;
      setScrolled(top > 1);
      if (placing.current) { placing.current = false; return; }
      if (active) return;
      if (moved > 3 && top < end - 4 && !over.current && !held.current) setBars(false);
      else if (moved < -3) setBars(true);
    };
    el.addEventListener("scroll", onScroll, { passive: true });
    return () => el.removeEventListener("scroll", onScroll);
  }, [active]);

  /** A press on the sheet itself is play and pause, as on a video. */
  const pressSheet = () => {
    if (window.getSelection()?.toString()) return; // words were being marked
    if (panel) { setPanel(false); return; }
    if (!active && !bars) { setBars(true); return; }
    togglePlay();
  };

  // ── What may be done with the song ──
  // Read once, and again before each use, so the answer is never a stale one.
  const [entitlements, setEntitlements] = useState<Entitlements | null>(null);
  const [upgradeFeature, setUpgradeFeature] = useState<"pdf" | "share" | null>(null);
  const closeUpgrade = useCallback(() => setUpgradeFeature(null), []);
  const [shareFlash, setShareFlash] = useState(false);
  const [shareLoading, setShareLoading] = useState(false);
  const [pdfLoading, setPdfLoading] = useState(false);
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
  /** "free for 2 songs, 1 left", for the buttons' tooltips. Empty on a paid plan. */
  const leftNote = (left: number | null | undefined, limit: number | null | undefined) =>
    left == null || !limit ? "" : ` — free for ${limit} song${limit === 1 ? "" : "s"}, ${left} left`;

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

  const handlePdf = async () => {
    const ent = await fetchEntitlements();
    if (!ent.pdfExport) { setUpgradeFeature("pdf"); return; }
    setPdfLoading(true);
    try {
      await downloadPdf(`${title || "chord-sheet"}.pdf`);
      // The log row is also what counts this song against the free allowance.
      activityBeacon("pdf_exported", { songId: songKey, title });
      setTimeout(fetchEntitlements, 1500);
    } finally { setPdfLoading(false); }
  };

  // ── The whole screen ──
  const [canFill, setCanFill] = useState(false);
  const [filled, setFilled] = useState(false);
  useEffect(() => {
    setCanFill(!!document.fullscreenEnabled);
    const look = () => setFilled(!!document.fullscreenElement);
    look();
    document.addEventListener("fullscreenchange", look);
    return () => document.removeEventListener("fullscreenchange", look);
  }, []);
  const toggleFull = useCallback(() => {
    const done = document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.();
    done?.catch(() => { /* the browser said no */ });
  }, []);

  // The screen stays awake for as long as play mode is open. Somebody who
  // scrolls by hand has both hands busy too.
  useEffect(() => {
    if (!navigator.wakeLock) return;
    let lock: WakeLockSentinel | null = null;
    let gone = false;
    let asking = false;
    const acquire = async () => {
      if (document.hidden || asking || (lock && !lock.released)) return;
      asking = true;
      try {
        const got = await navigator.wakeLock.request("screen");
        if (gone || document.hidden) await got.release();
        else lock = got;
      } catch { /* Screen lock is optional. */ }
      finally { asking = false; }
    };
    void acquire();
    // A hidden document loses its lock.
    document.addEventListener("visibilitychange", acquire);
    return () => {
      gone = true;
      document.removeEventListener("visibilitychange", acquire);
      void lock?.release().catch(() => {});
    };
  }, []);

  // ── The keyboard ──
  const [showShortcuts, setShowShortcuts] = useState(false);
  const closeShortcuts = useCallback(() => setShowShortcuts(false), []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const at = e.target as HTMLElement;
      const slider = at instanceof HTMLInputElement && at.type === "range";
      if (at.tagName === "TEXTAREA" || (at.tagName === "INPUT" && !slider)) return;
      if (e.key === "?") { e.preventDefault(); setShowShortcuts((v) => !v); return; }
      if (showShortcuts || upgradeFeature) return;
      // The slider has its own use for the arrows.
      if (slider && e.key.startsWith("Arrow")) return;
      const run = (action: () => void) => { e.preventDefault(); action(); showBars(); };
      switch (e.key) {
        case " ": e.preventDefault(); if (!e.repeat) run(togglePlay); return;
        case "ArrowRight": return run(() => changeSpeed(speed + 1));
        case "ArrowLeft": return run(() => changeSpeed(speed - 1));
        case "+": case "=": return run(() => changeSize(1));
        case "-": return run(() => changeSize(-1));
        // What a page turner's pedal sends.
        case "PageDown": case "ArrowDown": e.preventDefault(); if (!e.repeat) turnPage(1); return;
        case "PageUp": case "ArrowUp": e.preventDefault(); if (!e.repeat) turnPage(-1); return;
        case "Escape": setPanel(false); return;
      }
      switch (e.key.toLowerCase()) {
        case "c": return run(toggleChords);
        case "t": return run(scrollToTop);
        case "f": if (canFill) toggleFull(); return;
        case "n": if (queue?.next && onQueueGo) onQueueGo(queue.next.url); return;
        case "b": if (queue?.prev && onQueueGo) onQueueGo(queue.prev.url); return;
        case "e": onEdit?.(); return;
        case "s": if (onEdit) router.push("/songs"); return;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [showShortcuts, upgradeFeature, showBars, togglePlay, changeSpeed, speed, changeSize, turnPage, toggleChords, scrollToTop, canFill, toggleFull, queue, onQueueGo, onEdit, router]);

  // ── The picture behind it ──
  const [imgLoaded, setImgLoaded] = useState(false);
  const bgImgRef = useRef<HTMLImageElement>(null);
  useEffect(() => {
    // A picture held in the page itself is ready before its onLoad is listened for.
    setImgLoaded(!s.backgroundImage || !!bgImgRef.current?.complete);
  }, [s.backgroundImage]);

  // Funnel: fire once the first time hands-free auto-scroll actually starts.
  const stageTracked = useRef(false);
  useEffect(() => {
    if (playing && !stageTracked.current) {
      stageTracked.current = true;
      trackStageModeStarted();
    }
  }, [playing]);

  // The song's own accent runs through the controls, where it can be seen.
  const accent = s.chords.color ?? "#4f46e5";
  const tint = readableOn(BAR, accent, 4);
  const fade = { transition: bars ? "opacity 150ms ease-out" : "opacity 600ms ease-out" };
  const bar = (at: string) => `pointer-events-none fixed inset-x-0 z-30 ${at} ${bars ? "opacity-100" : "opacity-0 [&_*]:pointer-events-none!"}`;
  const hold = {
    onPointerEnter: (e: React.PointerEvent) => { over.current = e.pointerType === "mouse"; },
    onPointerLeave: () => { over.current = false; },
    // Reached with the Tab key, they must be seen.
    onFocus: showBars,
  };

  return (
    <div
      className={`${LANDING_FONTS} relative isolate flex flex-col flex-1 min-h-0 ${playing && !bars ? "cursor-none" : ""}`}
      // The page's own colour until the picture is there, so the words can be read at once.
      style={{ background: s.background ?? "#ffffff" }}
      // The browser also reports movement when the page scrolls under a mouse at rest.
      onMouseMove={(e) => { if (e.movementX || e.movementY) showBars(); }}
    >
      {/* ── Background image — fades in over the page's colour ── */}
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
            style={{ opacity: imgLoaded ? 1 : 0, transition: "opacity 600ms ease" }}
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

      <div ref={scrollRef} className="relative z-20 flex-1 overflow-y-auto overflow-x-hidden [scrollbar-width:none]" onClick={pressSheet}>
        <div
          ref={contentRef}
          className="px-5 pb-[42vh] pt-20 sm:px-16"
          // Unseen until the screen has been measured, so it does not change size in front of the reader.
          style={{ textShadow: textHalo(s), visibility: screen.width ? "visible" : "hidden" }}
        >
          <PlaySheet
            title={title}
            artist={artist}
            lines={visibleLines}
            style={s}
            scale={scale}
            ruler={ruler}
            room={room}
            width={sheetWidth}
            capo={capo}
            hideChords={hideChords}
          />

          {/* The end of the song is where you need the next one: a button
              big enough to hit without looking for it. Its own dark plate,
              so it reads on any background. */}
          {((queue && onQueueGo) || promoCta) && (
            <div className="mt-20 flex justify-center font-sans" style={{ textShadow: "none" }} onClick={(e) => e.stopPropagation()}>
              {queue && onQueueGo ? (
                <button
                  onClick={() => onQueueGo((queue.next ?? queue.first).url)}
                  className="group w-full max-w-md cursor-pointer rounded-2xl bg-[#161412]/92 px-6 py-5 text-left text-white ring-1 ring-white/20 transition-colors hover:bg-[#161412]"
                >
                  <span className="block text-sm text-white/70">
                    {queue.next ? `Next in ${queue.label}, ${queue.index + 2} of ${queue.total}` : `End of ${queue.label}`}
                  </span>
                  <span className="mt-1 flex items-center justify-between gap-3 text-xl font-semibold">
                    <span className="truncate">{queue.next ? queue.next.title : "Back to the first song"}</span>
                    <span aria-hidden className="transition-transform group-hover:translate-x-1" style={{ color: tint }}>→</span>
                  </span>
                </button>
              ) : (
                <CtaLink
                  from="share-end"
                  href="/editor/new"
                  className="group w-full max-w-md rounded-2xl bg-[#161412]/92 px-6 py-5 text-left text-white ring-1 ring-white/20 transition-colors hover:bg-[#161412]"
                >
                  <span className="block text-sm text-white/70">Which song do you want on a sheet like this?</span>
                  <span className="mt-1 flex items-center justify-between gap-3 text-xl font-semibold">
                    Type its title, it&apos;s free
                    <span aria-hidden className="transition-transform group-hover:translate-x-1" style={{ color: tint }}>→</span>
                  </span>
                </CtaLink>
              )}
            </div>
          )}
        </div>
      </div>

      <div className={bar("top-0")} style={fade} {...hold}>
        <PlayTopBar
          promoCta={promoCta}
          queue={queue}
          onQueueGo={onQueueGo}
          onEdit={onEdit}
          copied={shareFlash}
          share={isShared ? undefined : {
            run: handleShare, busy: shareLoading, locked: shareLocked,
            title: shareLocked
              ? (entitlements?.signedIn ? "Share link — your free ones are used" : "Share link — needs a free account")
              : `Copy a share link${leftNote(entitlements?.sharesLeft, entitlements?.shareLimit)}`,
          }}
          // Not on the site's own example songs: they are there to be played, and a
          // visitor's one free export should go on a song of their own.
          pdf={noPdf ? undefined : {
            run: handlePdf, busy: pdfLoading, locked: pdfLocked,
            title: pdfLocked
              ? (entitlements?.signedIn ? "Download PDF — your free one is used" : "Download PDF — needs a free account")
              : `Download PDF${leftNote(entitlements?.pdfLeft, entitlements?.pdfLimit)}`,
          }}
          fullscreen={canFill ? { on: filled, toggle: toggleFull } : undefined}
          onShortcuts={() => setShowShortcuts(true)}
        />
      </div>

      <div className={`${bar("bottom-0")} flex justify-center px-3 pb-[max(1rem,env(safe-area-inset-bottom))]`} style={fade} {...hold}>
        <PlayDock
          tint={tint}
          tintInk={readableOn(tint, "#1c1917", 4.5)}
          active={active}
          onPlay={togglePlay}
          atTop={!scrolled}
          onTop={scrollToTop}
          speed={speed}
          maxSpeed={MAX_SPEED}
          onSpeed={changeSpeed}
          takes={takes}
          duration={duration}
          durationBad={!!duration && !durationMs}
          durationFocused={durationFocused}
          onDuration={changeDuration}
          onDurationFocus={() => setDurationFocused(true)}
          onDurationBlur={() => setDurationFocused(false)}
          onSize={changeSize}
          hideChords={hideChords}
          onHideChords={toggleChords}
          playedKey={playedKey}
          keyShift={keyShift}
          onKeyShift={setKeyShift}
          capo={capo}
          maxCapo={MAX_CAPO}
          onCapo={changeCapo}
          open={panel}
          onOpen={setPanel}
        />
      </div>

      {/* How far through the song you are. Stays when the controls go. */}
      <div aria-hidden className="pointer-events-none fixed inset-x-0 bottom-0 z-30 h-1 bg-black/20">
        <div ref={progressRef} className="h-full origin-left" style={{ background: accent, transform: "scaleX(0)" }} />
      </div>

      {phase === "counting" && (
        <div role="status" className="pointer-events-none absolute inset-0 z-30 grid place-items-center font-sans">
          <span key={count} className="play-count grid size-32 place-items-center rounded-full text-7xl font-semibold tabular-nums shadow-2xl shadow-black/40" style={{ background: tint, color: readableOn(tint, "#1c1917", 4.5) }}>{count}</span>
        </div>
      )}

      {/* Hidden print view — required for PDF export */}
      <PrintView title={title} artist={artist} lines={cleanLines} capo={capo} songStyle={songStyle} watermark branded={entitlements?.branded ?? true} />

      {showShortcuts && (
        <ShortcutsDialog mode="play" canEdit={!!onEdit} inSetlist={!!(queue && onQueueGo)} onClose={closeShortcuts} />
      )}
      {upgradeFeature && <UpgradePrompt feature={upgradeFeature} allowed={entitlements} onClose={closeUpgrade} />}
    </div>
  );
}
