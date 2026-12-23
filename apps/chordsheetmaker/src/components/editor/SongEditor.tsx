"use client";

import { useState, useCallback, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  DndContext,
  closestCenter,
  PointerSensor,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  verticalListSortingStrategy,
  arrayMove,
} from "@dnd-kit/sortable";
import type { SongLine, LyricLine, SectionHeader } from "@/types/song";
import LyricLineEditor, { SECTION_LABELS } from "./LyricLineEditor";
import SectionHeaderBlock from "./SectionHeaderBlock";
import SortableLine from "./SortableLine";
import ChordPalette from "./ChordPalette";
import Kbd from "@/components/ui/Kbd";
import { LANDING_FONTS } from "@/components/landing/fonts";
import { Wordmark } from "@/components/landing/kit";
import SongViewer from "./SongViewer";
import ShortcutsDialog, { KeyboardIcon } from "./ShortcutsDialog";
import ImportModal from "./ImportModal";
import FindReplaceModal from "./FindReplaceModal";
import StylePanel, { type Picture } from "./StylePanel";
import { transposeSong, transposeChord, semitoneLabel } from "@/lib/transpose";
import PrintView from "./PrintView";
import StartModal, { pickScene } from "./StartModal";
import type { SongTemplate } from "@/data/templates";
import { getSong, saveSongWithPicture, listSongs, type StoredSong } from "@/lib/storage";
import { encodeSong, type SharedSong } from "@/lib/songUrl";
import { upsertSong, fetchSongStyle, SongLimitError } from "@/lib/songDb";
import { getSongLimit } from "@/lib/plans";
import { dropStartQuery, readStartQuery } from "@/lib/startQuery";
import { DEFAULT_STYLE, DEFAULT_BG_STYLE, SHEET_HALO, backgroundStyle, haloVariable, loadStyleFonts } from "@/lib/songStyle";
import type { SongStyle } from "@/lib/songStyle";
import { generateBackground } from "@/lib/generateBackground";
import { generateTextStyle } from "@/lib/generateTextStyle";
import {
  trackEditorOpened, trackStartChoice, trackFirstChord, trackSongSaved,
  trackDemoStarted, trackFirstEdit, trackSignupNudge, trackKeepModal, trackStunningTip, trackStyleIt, trackPaywallSeen, activityBeacon,
} from "@/lib/analytics";

const genId = () => Math.random().toString(36).slice(2, 10);

/** localStorage: ids of songs whose "Style it" offer has been closed. */
const LOOK_OFFER_CLOSED_KEY = "lookOfferClosed";
function readClosedLookOffers(): string[] {
  try {
    const v = JSON.parse(localStorage.getItem(LOOK_OFFER_CLOSED_KEY) ?? "[]");
    return Array.isArray(v) ? v.filter((x): x is string => typeof x === "string") : [];
  } catch {
    return [];
  }
}
/** Lyric lines before the look is offered — enough to style from. */
const BG_TIP_MIN_LINES = 4;

/**
 * How the demo song looks: what the AI made of its lyrics, kept.
 *
 * Everyone who presses "Try it free" lands on this song, straight from a page
 * that promises a stunning chart — and it used to be black type on white. The
 * fonts and colours are the style endpoint's answer for these lyrics and the
 * picture is the background endpoint's (photo-real, "a country road at dawn"),
 * generated once and bundled as a file, so showing it costs no AI call.
 *
 * The colours are chosen to read on the dark page colour alone, which is what
 * is left if the picture fails to load.
 */
const DEMO_STYLE: SongStyle = {
  title:   { fontFamily: "'Lora', serif",          fontSize: 28, color: "#F0E6D2", bold: true,  italic: true  },
  artist:  { fontFamily: "'Inter', sans-serif",    fontSize: 12, color: "#94A3B8", bold: false, italic: false },
  lyrics:  { fontFamily: "'Merriweather', serif",  fontSize: 15, color: "#E2E8F0", bold: false, italic: false },
  chords:  { fontFamily: "'Fira Code', monospace", fontSize: 13, color: "#F59E0B", bold: true,  italic: false },
  section: { fontFamily: "'Inter', sans-serif",    fontSize: 11, color: "#FCD34D", bold: true,  italic: false },
  background: "#141923",
  titleAlign: "left",
  sectionAlign: "left",
  sectionDivider: true,
  backgroundImage: "/demo-background.jpg",
  backgroundSource: "ai",
  overlayOpacity: 0.55,
  aiStyled: true,
};

const DEMO_SONG = {
  title: "Demo Song",
  artist: "ChordSheetMaker",
  lines: [
    { id: "ds1", type: "section" as const, label: "Verse 1" },
    { id: "ds2", type: "lyric" as const, text: "Walking down the road at night", chords: [
      { id: "dc1", chord: "Am", position: 0 },
      { id: "dc2", chord: "G",  position: 13 },
      { id: "dc3", chord: "C",  position: 22 },
    ]},
    { id: "ds3", type: "lyric" as const, text: "Looking for a guiding light", chords: [
      { id: "dc4", chord: "Am", position: 0 },
      { id: "dc5", chord: "F",  position: 12 },
      { id: "dc6", chord: "G",  position: 22 },
    ]},
    { id: "ds4", type: "lyric" as const, text: "Every shadow tells a tale", chords: [
      { id: "dc7", chord: "C",  position: 0 },
      { id: "dc8", chord: "G",  position: 13 },
      { id: "dc9", chord: "Am", position: 19 },
    ]},
    { id: "ds5", type: "lyric" as const, text: "Of the ones who never fail", chords: [
      { id: "dc10", chord: "F", position: 0 },
      { id: "dc11", chord: "C", position: 7 },
      { id: "dc12", chord: "G", position: 16 },
    ]},

    { id: "ds6", type: "section" as const, label: "Chorus" },
    { id: "ds7", type: "lyric" as const, text: "Every step is leading somewhere", chords: [
      { id: "dc13", chord: "F",  position: 0 },
      { id: "dc14", chord: "G",  position: 11 },
      { id: "dc15", chord: "Am", position: 22 },
    ]},
    { id: "ds8", type: "lyric" as const, text: "Carry on, there's magic in the air", chords: [
      { id: "dc16", chord: "F", position: 0 },
      { id: "dc17", chord: "C", position: 10 },
      { id: "dc18", chord: "G", position: 27 },
    ]},
    { id: "ds9", type: "lyric" as const, text: "Hold the line and don't look back", chords: [
      { id: "dc19", chord: "C",  position: 0 },
      { id: "dc20", chord: "G",  position: 13 },
      { id: "dc21", chord: "Am", position: 22 },
    ]},
    { id: "ds10", type: "lyric" as const, text: "Find your way and don't look back", chords: [
      { id: "dc22", chord: "F", position: 0 },
      { id: "dc23", chord: "C", position: 10 },
      { id: "dc24", chord: "G", position: 24 },
    ]},

    { id: "ds11", type: "section" as const, label: "Verse 2" },
    { id: "ds12", type: "lyric" as const, text: "Morning breaks the falling dark", chords: [
      { id: "dc25", chord: "Am", position: 0 },
      { id: "dc26", chord: "G",  position: 14 },
      { id: "dc27", chord: "C",  position: 24 },
    ]},
    { id: "ds13", type: "lyric" as const, text: "Lighting up a brand new spark", chords: [
      { id: "dc28", chord: "Am", position: 0 },
      { id: "dc29", chord: "F",  position: 12 },
      { id: "dc30", chord: "G",  position: 22 },
    ]},
    { id: "ds14", type: "lyric" as const, text: "Voices rising, soft and clear", chords: [
      { id: "dc31", chord: "C",  position: 0 },
      { id: "dc32", chord: "G",  position: 13 },
      { id: "dc33", chord: "Am", position: 21 },
    ]},
    { id: "ds15", type: "lyric" as const, text: "Calling all the world to hear", chords: [
      { id: "dc34", chord: "F", position: 0 },
      { id: "dc35", chord: "C", position: 11 },
      { id: "dc36", chord: "G", position: 21 },
    ]},

    { id: "ds16", type: "section" as const, label: "Bridge" },
    { id: "ds17", type: "lyric" as const, text: "Hold on tight, don't let go", chords: [
      { id: "dc37", chord: "Em", position: 0 },
      { id: "dc38", chord: "Am", position: 15 },
    ]},
    { id: "ds18", type: "lyric" as const, text: "Feel the rhythm, let it flow", chords: [
      { id: "dc39", chord: "Em", position: 0 },
      { id: "dc40", chord: "G",  position: 15 },
    ]},
    { id: "ds19", type: "lyric" as const, text: "Through the night until the dawn", chords: [
      { id: "dc41", chord: "Dm", position: 0 },
      { id: "dc42", chord: "F",  position: 12 },
      { id: "dc43", chord: "C",  position: 22 },
    ]},

    { id: "ds20", type: "section" as const, label: "Chorus" },
    { id: "ds21", type: "lyric" as const, text: "Every step is leading somewhere", chords: [
      { id: "dc44", chord: "F",  position: 0 },
      { id: "dc45", chord: "G",  position: 11 },
      { id: "dc46", chord: "Am", position: 22 },
    ]},
    { id: "ds22", type: "lyric" as const, text: "Carry on, there's magic in the air", chords: [
      { id: "dc47", chord: "F", position: 0 },
      { id: "dc48", chord: "C", position: 10 },
      { id: "dc49", chord: "G", position: 27 },
    ]},
  ] as SongLine[],
};

interface SongEditorProps {
  initialSong?: SharedSong | null;
  isLoggedIn?: boolean;
  hasSongs?: boolean;
  initialMode?: "search" | "import" | "photo" | "write" | "demo" | null;
}

export default function SongEditor({ initialSong, isLoggedIn = false, hasSongs = false, initialMode }: SongEditorProps = {}) {
  const router = useRouter();
  // Demo-first entry: land straight on a populated, playable chart (no start modal).
  const isDemo = initialMode === "demo";
  const [showDemoBanner, setShowDemoBanner] = useState(isDemo);
  // "Don't lose your work" reminder — stays visible the whole time a guest is
  // editing a song with content, so the path to a free account is always there.
  const [guestEdited, setGuestEdited] = useState(false);
  const guestNudgeFired = useRef(false);
  // A new song past the plan's limit is not saved, and this dialog says so and
  // what to do about it: an account for a guest, the plans for someone signed in.
  const [showLimitModal, setShowLimitModal] = useState(false);
  // One-time "keep your song" modal for guests — fired at a moment of pride
  // (leaving play mode) or at an idle pause, never twice per device.
  const [showKeepModal, setShowKeepModal] = useState(false);
  // The "Style it" offer is made once per song, not once per browser: closing
  // it, or using it, settles it for that song only. It used to be a single
  // flag, so whoever had seen it once was never offered it again — on any song.
  const [closedLookOffers, setClosedLookOffers] = useState<string[]>(() =>
    typeof window === "undefined" ? [] : readClosedLookOffers()
  );
  // idle → working → done (kept on screen with Try another / Adjust / Undo) or error.
  const [bgTip, setBgTip] = useState<"idle" | "working" | "done" | "error">("idle");
  const [bgTipError, setBgTipError] = useState("");
  // While working: still waiting for everything, or type is in and the picture is coming.
  const [lookStage, setLookStage] = useState<"both" | "picture">("both");
  // How a run went when it only half worked.
  const [lookPartial, setLookPartial] = useState<"" | "no-picture" | "no-type">("");
  // The style to go back to. Kept across "Try another", so Undo always
  // returns to how the song looked before any of it.
  const styleBeforeLook = useRef<SongStyle | null>(null);
  const limitNotified = useRef(false);
  // Counted once, under the same name as the library's upgrade prompt, which
  // is where someone signed in met the limit before.
  const paywallTracked = useRef(false);
  useEffect(() => {
    if (!showLimitModal || !isLoggedIn || paywallTracked.current) return;
    paywallTracked.current = true;
    trackPaywallSeen("song_limit");
  }, [showLimitModal, isLoggedIn]);
  const [title, setTitle] = useState(isDemo ? DEMO_SONG.title : (initialSong?.title ?? ""));
  const [artist, setArtist] = useState(isDemo ? DEMO_SONG.artist : (initialSong?.artist ?? ""));
  const [activeChord, setActiveChord] = useState<string | null>(null);
  const [viewMode, setViewMode] = useState(false);
  // Play mode on an empty song renders a blank white screen — nudge instead.
  const [showEmptyPlayHint, setShowEmptyPlayHint] = useState(false);
  const emptyPlayTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Keyboard-shortcut cheatsheet ("?" or the toolbar keyboard icon)
  const [showShortcuts, setShowShortcuts] = useState(false);
  // "+ Section" picker at the end of the sheet
  const [showEndSectionPicker, setShowEndSectionPicker] = useState(false);
  const [showImport, setShowImport] = useState<"search" | "text" | "image" | false>(
    initialMode === "search" ? "search" : initialMode === "import" ? "text" : initialMode === "photo" ? "image" : false
  );
  // A title typed on the start screen, handed to the search dialog to look up at once.
  // The start page has a field for it too, and leaves what was typed there for us.
  const [startQuery, setStartQuery] = useState(() => (initialMode === "search" ? readStartQuery() : ""));
  useEffect(() => dropStartQuery(), []);
  // The same for a song pasted on the start screen, or a photo dropped there.
  const [startWith, setStartWith] = useState<{ song?: string; picture?: File }>({});
  const [startScene] = useState(pickScene);
  // Start modal: only show on a genuinely blank new song
  const isBlankNew = !initialSong || (
    (initialSong.lines?.length ?? 0) <= 1 &&
    (initialSong.lines?.[0] as any)?.text === "" &&
    ((initialSong.lines?.[0] as any)?.chords?.length ?? 0) === 0
  );
  const [startModalDismissed, setStartModalDismissed] = useState(!isBlankNew || !!initialMode);
  // Activity provenance: how this song came to be — sent with the first save
  // (the server only records it on create, so later saves are harmless).
  const creationOrigin = useRef<string>(initialMode === "demo" ? "demo" : "scratch");
  const [showFindReplace, setShowFindReplace] = useState(false);
  const [semitones, setSemitones] = useState(initialSong?.semitones ?? 0);
  const [mounted, setMounted] = useState(false);
  const [songId, setSongId] = useState(() => initialSong?.id ?? genId());
  const [saveState, setSaveState] = useState<"idle" | "saving" | "saved" | "failed" | "partial" | "limit">("idle");
  const revision = useRef(0);
  const dirty = useRef(false);
  const saveMounted = useRef(true);
  const leaveEditor = useRef<(url: string) => void>(() => {});
  const writes = useRef(Promise.resolve());
  const immediate = useRef(false);

  const [showOverflow, setShowOverflow] = useState(false);
  const overflowRef = useRef<HTMLDivElement>(null);
  // ── History (undo / redo) ────────────────────────────────────────────────────
  const MAX_HISTORY = 100;
  const historyStack = useRef<SongLine[][]>([]);
  const [historyPos, setHistoryPos] = useState(0);
  const textSnapTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Latest not-yet-committed (debounced) edit, so undo/redo can flush it first.
  const pendingSnap = useRef<SongLine[] | null>(null);

  // Lines state — initializer also seeds the history stack
  const [lines, setLines] = useState<SongLine[]>(() => {
    const initial = isDemo
      ? DEMO_SONG.lines
      : (initialSong?.lines ?? [{ id: genId(), type: "lyric", text: "", chords: [] }]);
    historyStack.current = [initial];
    return initial;
  });
  const [songStyle, setSongStyle] = useState<SongStyle>(() => {
    // Seed backgroundImage from sessionStorage cache so it appears immediately
    const base = isDemo ? DEMO_STYLE : (initialSong?.style ?? DEFAULT_STYLE);
    if (initialSong?.id && typeof sessionStorage !== "undefined") {
      const cached = sessionStorage.getItem(`bgImg:${initialSong.id}`);
      if (cached) return { ...base, backgroundImage: cached };
    }
    return base;
  });

  // ── Earlier pictures ─────────────────────────────────────────────────────────
  // A new picture replaces the one in use, and Undo covers the lines, not the
  // look. So every picture the song stops showing — replaced, removed, or
  // swept away by "Style it" — is kept here, where the Background tab offers it
  // back. In memory only: a few pictures would not fit in a guest's browser
  // storage, so they last until the page is left.
  const MAX_EARLIER_PICTURES = 4;
  const [earlierPictures, setEarlierPictures] = useState<Picture[]>([]);
  const shownPicture = useRef<Picture | null>(null);
  useEffect(() => {
    const now = songStyle.backgroundImage
      ? { image: songStyle.backgroundImage, source: songStyle.backgroundSource }
      : null;
    const before = shownPicture.current;
    shownPicture.current = now;
    if (before?.image === now?.image) return;
    setEarlierPictures((list) => {
      // The one now showing is no longer "earlier"; the one it replaced is the newest.
      const others = list.filter((p) => p.image !== now?.image && p.image !== before?.image);
      return (before ? [before, ...others] : others).slice(0, MAX_EARLIER_PICTURES);
    });
  }, [songStyle.backgroundImage, songStyle.backgroundSource]);

  const [rightPanel, setRightPanel] = useState<"chords" | "background" | "text">("chords");
  // Tools panel: on mobile it's a full-screen overlay, so start closed there —
  // visitors should land on the sheet, not the chord palette. On md+ the panel
  // is always visible via CSS regardless of this state.
  const [showRightPanel, setShowRightPanel] = useState(
    () => typeof window === "undefined" || window.innerWidth >= 768
  );
  const [showSmallScreenBanner, setShowSmallScreenBanner] = useState(true);
  // Always-current snapshot of song data — updated every render so effects can read
  // latest values without adding them as deps (avoids stale closures).
  const latestSongRef = useRef({ title, artist, lines, songId, songStyle });
  latestSongRef.current = { title, artist, lines, songId, songStyle };

  const autoSaveTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isFirstRender = useRef(true);
  // Set to true before programmatic style updates (e.g. fetchSongStyle on load) so
  // the auto-save effect skips that render — it's not a user edit.
  const suppressAutoSave = useRef(false);
  // Funnel analytics: only fire each milestone once per editing session.
  const firstChordTracked = useRef(false);
  const songSavedTracked = useRef(false);
  const firstEditTracked = useRef(false);
  // True once the user has actually changed something (lines, title or artist).
  // Guards the demo against being saved untouched (e.g. spurious effect re-runs).
  const userEditedRef = useRef(false);
  const markFirstEdit = () => {
    userEditedRef.current = true;
    setGuestEdited(true);
    if (!firstEditTracked.current) { firstEditTracked.current = true; trackFirstEdit(); }
  };
  // Track the last-saved backgroundImage so we only trigger an immediate save on actual changes
  const lastSavedBgImage = useRef<string | undefined>(
    // Initialise to whatever we seeded from sessionStorage/initialSong — no need to save that
    (() => {
      const base = initialSong?.style?.backgroundImage;
      if (initialSong?.id && typeof sessionStorage !== "undefined") {
        return sessionStorage.getItem(`bgImg:${initialSong.id}`) ?? base;
      }
      return base;
    })()
  );
  useEffect(() => setMounted(true), []);

  // Funnel: a blank new-song editor opened (the start modal will show),
  // or a demo-first visitor landed straight on the playable demo chart.
  useEffect(() => {
    if (isDemo) trackDemoStarted();
    else if (isBlankNew && !initialMode) trackEditorOpened(isLoggedIn);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const titleInputRef = useRef<HTMLInputElement>(null);
  // Auto-focus the title when a blank new song opens (after start modal is dismissed)
  useEffect(() => {
    if (isBlankNew && startModalDismissed && !isDemo) {
      titleInputRef.current?.focus();
      titleInputRef.current?.select();
    }
  }, [isBlankNew, startModalDismissed, isDemo]);

  // ── Snapshot helpers ─────────────────────────────────────────────────────────

  // Commit a snapshot at the current position, dropping any redo branch.
  // historyPos is read from the closure (stable across a StrictMode double-
  // invocation), so pushing from inside a setLines updater stays idempotent —
  // both runs re-truncate to the same base and push the same content.
  const commitSnap = useCallback((next: SongLine[]) => {
    const truncated = historyStack.current.slice(0, historyPos + 1);
    truncated.push(next);
    if (truncated.length > MAX_HISTORY) truncated.shift();
    historyStack.current = truncated;
    setHistoryPos(truncated.length - 1);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [historyPos]);

  // Commit any pending (debounced) edit right now — called before undo/redo so an
  // in-progress edit is undoable instead of being silently skipped.
  const flushSnap = useCallback(() => {
    if (textSnapTimer.current) { clearTimeout(textSnapTimer.current); textSnapTimer.current = null; }
    if (pendingSnap.current) { commitSnap(pendingSnap.current); pendingSnap.current = null; }
  }, [commitSnap]);

  // Push a snapshot immediately (structural changes: add/delete line/chord/section)
  const pushSnap = useCallback((next: SongLine[]) => {
    markFirstEdit();
    if (textSnapTimer.current) { clearTimeout(textSnapTimer.current); textSnapTimer.current = null; }
    pendingSnap.current = null;
    commitSnap(next);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [commitSnap]);

  // Push a snapshot after 600ms of inactivity (text typing / chord renaming)
  const pushSnapDebounced = useCallback((next: SongLine[]) => {
    markFirstEdit();
    pendingSnap.current = next;
    if (textSnapTimer.current) clearTimeout(textSnapTimer.current);
    textSnapTimer.current = setTimeout(() => {
      textSnapTimer.current = null;
      if (pendingSnap.current) { commitSnap(pendingSnap.current); pendingSnap.current = null; }
    }, 600);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [commitSnap]);

  const undo = useCallback(() => {
    flushSnap();                       // make sure an in-progress edit is recorded
    setHistoryPos(pos => {
      if (pos <= 0) return pos;
      const next = pos - 1;
      setLines(historyStack.current[next]);
      return next;
    });
  }, [flushSnap]);

  const redo = useCallback(() => {
    flushSnap();
    setHistoryPos(pos => {
      if (pos >= historyStack.current.length - 1) return pos;
      const next = pos + 1;
      setLines(historyStack.current[next]);
      return next;
    });
  }, [flushSnap]);

  // Keyboard shortcuts: Ctrl+Z / Cmd+Z = undo, Ctrl+Y / Ctrl+Shift+Z = redo
  useEffect(() => {
    const handler = (e: MouseEvent) => {
      if (overflowRef.current && !overflowRef.current.contains(e.target as Node))
        setShowOverflow(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // Enter play mode — but not on an empty sheet, where the viewer is just a
  // blank white screen that looks broken. Nudge to add content instead.
  const enterPlayMode = () => {
    const playable = lines.some((l) =>
      l.type === "section" ? !!l.label : (!!l.text.trim() || l.chords.length > 0)
    );
    if (!playable) {
      setShowEmptyPlayHint(true);
      if (emptyPlayTimer.current) clearTimeout(emptyPlayTimer.current);
      emptyPlayTimer.current = setTimeout(() => setShowEmptyPlayHint(false), 3500);
      return;
    }
    setShowShortcuts(false);
    setViewMode(true);
  };
  // Keep a ref so the stable keyboard listener always calls the fresh closure.
  const enterPlayModeRef = useRef(enterPlayMode);
  useEffect(() => { enterPlayModeRef.current = enterPlayMode; });

  // Play mode has a cheatsheet of its own, opened by the same key. This
  // listener stays up while it shows, so it has to know to keep out of it.
  const viewModeRef = useRef(viewMode);
  useEffect(() => { viewModeRef.current = viewMode; });

  // P = Play mode, E = Edit mode (only when not typing in an input/textarea)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = (e.target as HTMLElement).tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.key === "p" || e.key === "P") enterPlayModeRef.current();
      if (e.key === "e" || e.key === "E") setViewMode(false);
      if (e.key === "s" || e.key === "S") leaveEditor.current("/songs");
      if (e.key === "?" && !viewModeRef.current) { e.preventDefault(); setShowShortcuts((v) => !v); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Escape = cancel chord placement / close overlays (works even while typing)
  useEffect(() => {
    const onEsc = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (activeChord) setActiveChord(null);
      setShowShortcuts(false);
      setShowEndSectionPicker(false);
    };
    window.addEventListener("keydown", onEsc);
    return () => window.removeEventListener("keydown", onEsc);
  }, [activeChord]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const mod = e.ctrlKey || e.metaKey;
      if (!mod) return;
      if (e.key === "z" && !e.shiftKey) { e.preventDefault(); undo(); }
      if (e.key === "z" &&  e.shiftKey) { e.preventDefault(); redo(); }
      if (e.key === "y")                { e.preventDefault(); redo(); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo]);

  // Restore backgroundImage from DB on mount — it's stripped from URL encoding.
  // Also cache it in sessionStorage so the next load is instant.
  useEffect(() => {
    const id = initialSong?.id;
    if (!id) return;
    if (!isLoggedIn) {
      // A guest's song: the link that opened the editor cannot carry the
      // picture, but this browser has it if there was room to keep it.
      const local = getSong(id)?.style;
      if (local?.backgroundImage) {
        suppressAutoSave.current = true;
        setSongStyle((prev) => ({
          ...prev,
          backgroundImage: local.backgroundImage,
          backgroundSource: local.backgroundSource,
          overlayOpacity: local.overlayOpacity ?? prev.overlayOpacity,
        }));
      }
      return;
    }
    fetchSongStyle(id).then(fullStyle => {
      if (fullStyle?.backgroundImage) {
        sessionStorage.setItem(`bgImg:${id}`, fullStyle.backgroundImage);
        // Mark as already-saved BEFORE calling setSongStyle so the backgroundImage
        // change effect doesn't trigger an unnecessary re-save for a DB-restored image.
        lastSavedBgImage.current = fullStyle.backgroundImage;
        // Suppress auto-save for this programmatic style restore — it's not a user edit.
        suppressAutoSave.current = true;
        setSongStyle(prev => ({
          ...prev,
          backgroundImage: fullStyle.backgroundImage,
          overlayOpacity: fullStyle.overlayOpacity ?? prev.overlayOpacity,
        }));
      } else {
        sessionStorage.removeItem(`bgImg:${id}`);
      }
    }).catch(() => {});
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // When backgroundImage changes (user generates or removes it), save immediately —
  // don't wait for the 1s auto-save debounce so navigating away can't lose it.
  // Image is compressed to ~150 KB before reaching here, so body size is fine.
  useEffect(() => {
    if (!isLoggedIn) return;
    const newBg = songStyle.backgroundImage;
    if (newBg === lastSavedBgImage.current) return;
    lastSavedBgImage.current = newBg;
    immediate.current = true;
    try {
      const key = "bgImg:" + latestSongRef.current.songId;
      if (newBg) sessionStorage.setItem(key, newBg);
      else sessionStorage.removeItem(key);
    } catch { /* Optional cache. Persist the complete song below. */ }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [songStyle.backgroundImage, isLoggedIn]);

  // Require 8px movement before starting a row drag — prevents conflicts with chord dragging
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 8 } })
  );

  const handleDragEnd = useCallback((event: DragEndEvent) => {
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    setLines((prev) => {
      const oldIdx = prev.findIndex((l) => l.id === active.id);
      const newIdx = prev.findIndex((l) => l.id === over.id);
      const next = arrayMove(prev, oldIdx, newIdx);
      pushSnap(next);
      return next;
    });
  }, [pushSnap]);

  // ── Line operations ──────────────────────────────────────────────────────────

  const addLineAfter = useCallback((id: string) => {
    setLines((prev) => {
      const idx = prev.findIndex((l) => l.id === id);
      const newLine: LyricLine = { id: genId(), type: "lyric", text: "", chords: [] };
      const next = [...prev.slice(0, idx + 1), newLine, ...prev.slice(idx + 1)];
      pushSnap(next);
      return next;
    });
  }, [pushSnap]);

  const duplicateLine = useCallback((id: string) => {
    setLines((prev) => {
      const idx = prev.findIndex((l) => l.id === id);
      if (idx === -1) return prev;
      const original = prev[idx];
      const copy: SongLine = original.type === "lyric"
        ? { ...original, id: genId(), chords: (original as LyricLine).chords.map((c) => ({ ...c, id: genId() })) }
        : { ...original, id: genId() };
      const next = [...prev];
      next.splice(idx + 1, 0, copy);
      pushSnap(next);
      return next;
    });
  }, [pushSnap]);

  const deleteLine = useCallback((id: string) => {
    setLines((prev) => {
      if (prev.length === 1) return prev;
      const next = prev.filter((l) => l.id !== id);
      pushSnap(next);
      return next;
    });
  }, [pushSnap]);

  const updateLineText = useCallback((id: string, text: string) => {
    setLines((prev) => {
      const next = prev.map((l) => (l.id === id && l.type === "lyric" ? { ...l, text } : l));
      pushSnapDebounced(next);
      return next;
    });
  }, [pushSnapDebounced]);

  const addSectionAfter = useCallback((id: string, label: string) => {
    setLines((prev) => {
      const idx = prev.findIndex((l) => l.id === id);
      const header: SectionHeader = { id: genId(), type: "section", label };
      const next = [...prev.slice(0, idx + 1), header, ...prev.slice(idx + 1)];
      pushSnap(next);
      return next;
    });
  }, [pushSnap]);

  const updateSection = useCallback((id: string, label: string) => {
    setLines((prev) => {
      const next = prev.map((l) => (l.id === id && l.type === "section" ? { ...l, label } : l));
      pushSnapDebounced(next);
      return next;
    });
  }, [pushSnapDebounced]);

  // ── Chord operations ─────────────────────────────────────────────────────────

  const addChord = useCallback((lineId: string, position: number, chord: string) => {
    // If the song is transposed, the user typed the chord in the transposed key.
    // Un-transpose it before storing so the display round-trip shows what they typed.
    const preferFlats = chord.includes("b") && !chord.startsWith("B");
    const storedChord = semitones !== 0 ? transposeChord(chord, -semitones, preferFlats) : chord;
    if (!firstChordTracked.current) {
      firstChordTracked.current = true;
      trackFirstChord();
    }
    setLines((prev) => {
      const next = prev.map((l) => {
        if (l.id !== lineId || l.type !== "lyric") return l;
        return { ...l, chords: [...l.chords, { id: genId(), chord: storedChord, position }] };
      });
      pushSnap(next);
      return next;
    });
    // Activity log — server throttles to one row per song per 30 min.
    activityBeacon("chord_added", { songId, title });
  }, [pushSnap, semitones]);

  const updateChord = useCallback((lineId: string, chordId: string, chord: string) => {
    const preferFlats = chord.includes("b") && !chord.startsWith("B");
    const storedChord = semitones !== 0 ? transposeChord(chord, -semitones, preferFlats) : chord;
    setLines((prev) => {
      const next = prev.map((l) => {
        if (l.id !== lineId || l.type !== "lyric") return l;
        return { ...l, chords: l.chords.map((c) => (c.id === chordId ? { ...c, chord: storedChord } : c)) };
      });
      pushSnapDebounced(next);
      return next;
    });
  }, [pushSnapDebounced, semitones]);

  const moveChord = useCallback((lineId: string, chordId: string, position: number) => {
    setLines((prev) => {
      const next = prev.map((l) => {
        if (l.id !== lineId || l.type !== "lyric") return l;
        return { ...l, chords: l.chords.map((c) => (c.id === chordId ? { ...c, position } : c)) };
      });
      pushSnap(next);
      return next;
    });
  }, [pushSnap]);

  const deleteChord = useCallback((lineId: string, chordId: string) => {
    setLines((prev) => {
      const next = prev.map((l) => {
        if (l.id !== lineId || l.type !== "lyric") return l;
        return { ...l, chords: l.chords.filter((c) => c.id !== chordId) };
      });
      pushSnap(next);
      return next;
    });
  }, [pushSnap]);

  // ── Save / Load ──────────────────────────────────────────────────────────────


  const persistSong = useCallback(async (version: number) => {
    let complete = true;
    if (isLoggedIn) {
      try {
        await upsertSong({ id: songId, title, artist, lines, tags: [], style: songStyle, semitones, origin: creationOrigin.current });
      } catch (err) {
        if (err instanceof SongLimitError) {
          return "limit" as const;
        }
        throw err;
      }
    } else {
      // Guest cap: block saving a brand-new song once they've hit the free limit.
      const existing = listSongs();
      const isNewSong = !existing.some((s) => s.id === songId);
      const freeLimit = getSongLimit("free");
      if (isNewSong && freeLimit != null && existing.length >= freeLimit) {
        return "limit" as const;
      }
      // The picture is saved too when the browser has room for it (see
      // saveSongWithPicture); a bundled one is only a short path either way.
      complete = saveSongWithPicture({ id: songId, title, artist, lines, updatedAt: new Date().toISOString(), style: songStyle, semitones });
      // Written, and said so at once. flush() also records it, but only after
      // an await, which is too late for the page that is closing right now.
      if (complete && version === revision.current) dirty.current = false;
      if (saveMounted.current && version === revision.current) setGuestEdited(true); // ensure the "saved on this device" reminder shows
      // Guest songs never hit /api/songs, so log create/edit from here
      // (server records them anonymously; edits throttled per song).
      if (isNewSong) {
        activityBeacon("song_created", { songId, title, origin: creationOrigin.current });
      } else {
        activityBeacon("song_edited", { songId, title });
      }
    }
    if (!songSavedTracked.current) {
      songSavedTracked.current = true;
      trackSongSaved(isLoggedIn ? "user" : "guest");
    }
    if (saveMounted.current && version === revision.current) {
      const encoded = encodeSong({ id: songId, title, artist, lines, style: songStyle, semitones: semitones || undefined });
      router.replace(`/editor/new?song=${encoded}`, { scroll: false });
    }
    return complete ? "saved" as const : "partial" as const;
  }, [isLoggedIn, songId, title, artist, lines, songStyle, semitones, router]);

  // The strongest signup moment: the guest has built something worth losing.
  // Shown once per device, ever — respect beats repetition.
  //
  // "Worth losing" is stricter than "not empty". Auto-save fires a second
  // after the first keystroke, so a single typed character used to qualify —
  // and because this is a one-shot, spending it there spends it forever, on
  // someone who has nothing invested yet.
  const maybeShowKeepModal = useCallback(() => {
    if (isLoggedIn || typeof window === "undefined") return;
    if (localStorage.getItem("guestKeepModalShown") === "1") return;
    if (isDemo && !guestEdited) return; // the untouched demo isn't "their" chart yet

    const contentLines = lines.filter((l) =>
      l.type === "section" ? !!l.label : (!!l.text || l.chords.length > 0),
    ).length;
    // A named song with a line, or two lines without a name. Either is a chart
    // someone would be annoyed to lose; one stray character is not.
    const worthKeeping = contentLines >= 2 || (title.trim() !== "" && contentLines >= 1);
    if (!worthKeeping) return;

    localStorage.setItem("guestKeepModalShown", "1");
    setShowKeepModal(true);
    trackKeepModal("shown");
  }, [isLoggedIn, isDemo, guestEdited, title, lines]);

  // Serialize full snapshots so a slow request can't overwrite a newer edit.
  const flush = useCallback((manual = false) => {
    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    autoSaveTimer.current = null;
    const version = ++revision.current;
    dirty.current = true;
    if (saveMounted.current) setSaveState("saving");
    const write = async () => {
      const result = await persistSong(version).catch(() => "failed" as const);
      if (version !== revision.current) return;
      dirty.current = result !== "saved";
      if (!saveMounted.current) return;
      setSaveState(result);
      // Signed in or not. Someone signed in used to be sent to the library,
      // where the way to upgrade is; a red button alone left them nowhere.
      if (result === "limit" && (manual || !limitNotified.current)) {
        limitNotified.current = true;
        setShowLimitModal(true);
      }
      if (manual && result === "saved") maybeShowKeepModal();
    };
    // Guest storage writes happen synchronously, including on pagehide.
    if (isLoggedIn) writes.current = writes.current.then(write, write);
    else writes.current = write();
  }, [persistSong, maybeShowKeepModal, isLoggedIn]);
  useEffect(() => {
    leaveEditor.current = async (url) => {
      if (autoSaveTimer.current) flush();
      await writes.current;
      if (!saveMounted.current) return;
      if (!dirty.current || window.confirm("Some changes are unsaved. Leave anyway?")) router.push(url);
    };
  }, [flush, router]);
  const dirtyLabel = saveState === "failed" ? "Save failed · Retry" :
    saveState === "partial" ? "Picture unsaved · Retry" :
    saveState === "limit" ? "Limit reached · Retry" : "";
  const handleSave = () => flush(true);
  const pending = useRef(flush);
  useEffect(() => {
    saveMounted.current = true;
    const drain = () => { if (autoSaveTimer.current) pending.current(); };
    const hide = () => { if (document.hidden) drain(); };
    const warn = (event: BeforeUnloadEvent) => {
      if (!dirty.current) return;
      drain();
      // A guest's song is in the browser's storage by now, so there is nothing
      // left to warn about. Someone signed in still has a request on its way.
      if (!dirty.current) return;
      event.preventDefault();
      event.returnValue = true;
    };
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("pagehide", drain);
    window.addEventListener("beforeunload", warn);
    return () => {
      saveMounted.current = false;
      drain();
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("pagehide", drain);
      window.removeEventListener("beforeunload", warn);
    };
  }, []);

  // Track start modal state via ref so auto-save can read it without being a dep
  const startModalDismissedRef = useRef(startModalDismissed);
  startModalDismissedRef.current = startModalDismissed;

  // Auto-save: debounce 1s after any content change, skip initial render
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    // Don't auto-save before the user has made any choice on the start modal
    if (!startModalDismissedRef.current) return;
    // Don't save the demo song until the user has actually changed something
    if (isDemo && !userEditedRef.current) return;
    // Don't auto-save a completely empty song (e.g. user came via ?start= param
    // but hasn't imported or typed anything yet)
    const hasContent = title || artist ||
      lines.some((l: any) => l.text || l.chords?.length || l.label);
    if (!hasContent && !dirty.current) return;
    if (suppressAutoSave.current) {
      suppressAutoSave.current = false;
      return;
    }
    if (autoSaveTimer.current) clearTimeout(autoSaveTimer.current);
    revision.current++;
    dirty.current = true;
    setSaveState("saving");
    pending.current = flush;
    if (immediate.current) flush();
    else autoSaveTimer.current = setTimeout(() => flush(), 1000);
    immediate.current = false;
    // Schedule on content changes only, never on a prompt state change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [title, artist, lines, songId, songStyle, semitones]);

  const handleLoad = useCallback((song: StoredSong) => {
    setSongId(song.id);
    setTitle(song.title);
    setArtist(song.artist);
    setLines(song.lines);
    setSemitones(song.semitones ?? 0);
  }, []);

  const handleNew = useCallback(() => {
    setSongId(genId());
    setTitle("");
    setArtist("");
    setLines([{ id: genId(), type: "lyric", text: "", chords: [] }]);
    setSemitones(0);
  }, []);

  // ── Find & Replace ───────────────────────────────────────────────────────────

  const handleFindReplace = (find: string, replace: string) => {
    const next = lines.map((line) => {
      if (line.type !== "lyric") return line;
      return {
        ...line,
        chords: line.chords.map((c) =>
          c.chord === find ? { ...c, chord: replace } : c
        ),
      };
    });
    pushSnap(next);
    setLines(next);
  };


  // Fallback trigger: 3 minutes after the last guest edit (a natural pause).
  // Restarting on every edit is deliberate — but it does mean this only fires
  // for someone who sits on the page doing nothing for three unbroken minutes,
  // which is why it reached a tenth of the guests who built something. It
  // stays as a backstop; the save and leave triggers are the real ones.
  useEffect(() => {
    if (!guestEdited || isLoggedIn) return;
    const t = setTimeout(maybeShowKeepModal, 3 * 60_000);
    return () => clearTimeout(t);
  }, [guestEdited, isLoggedIn, maybeShowKeepModal]);

  // Leaving with work that exists only in this browser is the other moment
  // worth interrupting — and the one where the loss actually happens.
  //
  // Opened on the way out, seen on the way back: a modal painted into a hidden
  // tab is not a prompt. beforeunload can't do this (no custom UI), and exit
  // intent by mouse position doesn't exist on a phone, where much of this
  // traffic is. visibilitychange covers both, including switching apps.
  useEffect(() => {
    if (isLoggedIn) return;
    const onHide = () => {
      if (document.visibilityState === "hidden") maybeShowKeepModal();
    };
    document.addEventListener("visibilitychange", onHide);
    return () => document.removeEventListener("visibilitychange", onHide);
  }, [isLoggedIn, maybeShowKeepModal]);

  // Persistent "saved only on this device" reminder for guests editing a song
  // with content (one banner at a time: the demo banner takes priority).
  const guestHasContent =
    title.trim() !== "" ||
    artist.trim() !== "" ||
    lines.some((l) => (l.type === "section" ? !!l.label : (!!l.text || l.chords.length > 0)));
  // Show for any guest song with content; the unedited demo waits for a first edit.
  const guestReminderDue =
    !isLoggedIn && !showDemoBanner && guestHasContent && (!isDemo || guestEdited);

  // The fonts the song is set in. The style panel loaded a font when you chose
  // it and play mode loaded them on entry, but nothing did on opening a styled
  // song straight into the editor — it showed in fallback faces until then.
  useEffect(() => {
    loadStyleFonts(songStyle);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [songStyle.title.fontFamily, songStyle.artist?.fontFamily, songStyle.lyrics.fontFamily, songStyle.chords.fontFamily, songStyle.section?.fontFamily]);

  // The "Style it" offer — most users never discover that the AI styles a
  // song from its lyrics. In the 30 days before this was written, signed-in
  // users generated no backgrounds at all, and 71% of songs were made by
  // guests, who were never shown the offer.
  //
  // So: offered on every song that has real lyrics and is still on the plain
  // white page, to guests as well, until it is used or closed for that song.
  const looksUnstyled =
    !songStyle.backgroundImage && (songStyle.background ?? "#ffffff").toLowerCase() === "#ffffff";
  const lyricLineCount = lines.filter((l) => l.type === "lyric" && l.text.trim()).length;
  const lookOffer =
    !closedLookOffers.includes(songId) && looksUnstyled && lyricLineCount >= BG_TIP_MIN_LINES && !showDemoBanner;
  // Once started it stays until it has said how it went.
  const showStunningTip = lookOffer || bgTip !== "idle";
  // One strip at a time. The offer goes first: its result is the better
  // reason to make an account, and the reminder is back as soon as it is settled.
  const showGuestSaveReminder = saveState === "saved" && guestReminderDue && !showStunningTip;

  function closeLookOffer() {
    setClosedLookOffers((prev) => {
      if (prev.includes(songId)) return prev;
      const next = [...prev, songId].slice(-200);
      try { localStorage.setItem(LOOK_OFFER_CLOSED_KEY, JSON.stringify(next)); } catch { /* private mode */ }
      return next;
    });
  }

  // One click for the whole look. The two AI features lived on two tabs of a
  // side panel, behind "Tools" on a phone, and almost nobody found either;
  // this asks for both at once and shows the result behind the song.
  async function styleWithAi(from: "toolbar" | "offer" | "panel" | "again" = "toolbar") {
    if (bgTip === "working") return;
    const lyrics = lines.filter((l) => l.type === "lyric").map((l) => (l.type === "lyric" ? l.text : "")).filter(Boolean).join("\n");
    setLookPartial("");
    setBgTipError("");
    setShowDemoBanner(false);
    if (!lyrics.trim() && !title.trim()) {
      setBgTipError("Add a title or a few lines first — the look is made from them.");
      setBgTip("error");
      return;
    }
    trackStyleIt("clicked", from);
    // "Try another" keeps the first undo point: Undo means "as it was before
    // any of this", not "the attempt before this one".
    if (from !== "again" || !styleBeforeLook.current) styleBeforeLook.current = songStyle;
    setLookStage("both");
    setBgTip("working");

    // The type comes back in a few seconds and the picture in about twenty.
    // Show the type as soon as it is here rather than holding it for the picture.
    const typeRun = generateTextStyle({ title, artist, lyrics }).then((text) => {
      if (text.ok) {
        setSongStyle((prev) => ({ ...prev, ...text.style, aiStyled: true }));
        setLookStage("picture");
      }
      return text;
    });
    const [text, picture] = await Promise.all([
      typeRun,
      generateBackground({ title, artist, lyrics, bgStyle: DEFAULT_BG_STYLE, via: from }),
    ]);
    if (!text.ok && !picture.ok) {
      trackStyleIt("failed", from);
      setBgTipError(picture.error || text.error);
      setBgTip("error");
      return;
    }
    activityBeacon("style_changed", { songId, title });
    if (picture.ok) {
      // The existing backgroundImage effect saves the picture at once.
      setSongStyle((prev) => ({
        ...prev,
        backgroundImage: picture.image,
        backgroundSource: "ai" as const,
        overlayOpacity: prev.overlayOpacity ?? 0.5,
      }));
    }
    const partial = !picture.ok ? "no-picture" : !text.ok ? "no-type" : "";
    setLookPartial(partial);
    trackStyleIt(partial ? "partial" : "done", from);
    closeLookOffer();
    setBgTip("done");
  }

  function undoLook() {
    if (styleBeforeLook.current) setSongStyle(styleBeforeLook.current);
    styleBeforeLook.current = null;
    trackStyleIt("undone");
    setBgTip("idle");
  }

  const stunningTipShownFired = useRef(false);
  useEffect(() => {
    if (showStunningTip && !stunningTipShownFired.current) {
      stunningTipShownFired.current = true;
      trackStunningTip("shown");
    }
  }, [showStunningTip]);

  // Fire the "shown" analytics event once, the first time the reminder appears.
  useEffect(() => {
    if (showGuestSaveReminder && !guestNudgeFired.current) {
      guestNudgeFired.current = true;
      trackSignupNudge("shown");
    }
  }, [showGuestSaveReminder]);

  // ── Render ───────────────────────────────────────────────────────────────────

  const displayLines = transposeSong(lines, semitones);

  if (viewMode) {
    return (
      <SongViewer
        title={title}
        artist={artist}
        lines={displayLines}
        onEdit={() => { setViewMode(false); maybeShowKeepModal(); }}
        songStyle={songStyle}
        songId={songId}
      />
    );
  }

  const lastLineId = lines[lines.length - 1].id;

  const renderLine = (line: SongLine) =>
    line.type === "lyric" ? (
      <LyricLineEditor
        line={line}
        activeChord={activeChord}
        onClearActiveChord={() => setActiveChord(null)}
        onUpdate={(text) => updateLineText(line.id, text)}
        onAddChord={(pos, chord) => addChord(line.id, pos, chord)}
        onUpdateChord={(cid, chord) => updateChord(line.id, cid, chord)}
        onMoveChord={(cid, pos) => moveChord(line.id, cid, pos)}
        onDeleteChord={(cid) => deleteChord(line.id, cid)}
        onAddLineAfter={() => addLineAfter(line.id)}
        onAddSectionAfter={(label) => addSectionAfter(line.id, label)}
        onDelete={() => deleteLine(line.id)}
        onDuplicate={() => duplicateLine(line.id)}
        songStyle={songStyle}
      />
    ) : (
      <SectionHeaderBlock
        section={line as SectionHeader}
        onUpdate={(label) => updateSection(line.id, label)}
        onDelete={() => deleteLine(line.id)}
        onDuplicate={() => duplicateLine(line.id)}
        onAddLineAfter={() => addLineAfter(line.id)}
        onAddSectionAfter={(label) => addSectionAfter(line.id, label)}
        color={songStyle.section?.color ?? songStyle.chords.color ?? "#4f46e5"}
        fontSize={songStyle.section?.fontSize ?? 11}
        bold={songStyle.section?.bold ?? true}
        italic={songStyle.section?.italic ?? false}
        align={songStyle.sectionAlign ?? "left"}
        showDivider={songStyle.sectionDivider ?? true}
      />
    );

  return (
    <div className={`${LANDING_FONTS} flex flex-col h-screen bg-white`}>
      {/* "Nothing to play yet" hint — shown when Play is tapped on an empty sheet */}
      {showEmptyPlayHint && (
        <div className="fixed top-16 left-1/2 -translate-x-1/2 z-[60] flex items-center gap-2 bg-zinc-900 text-white text-sm px-4 py-2.5 rounded-full shadow-xl whitespace-nowrap">
          <span>🎸</span> Nothing to play yet — add some lyrics or chords first
        </div>
      )}

      {/* Chord placement mode — floating status pill with an exit */}
      {activeChord && (
        <div className={`fixed bottom-5 left-1/2 -translate-x-1/2 z-50 flex items-center gap-2.5 pl-4 pr-1.5 py-1.5 rounded-full ${/* on a phone the panel covers the lines it speaks of */ showRightPanel ? "max-md:hidden" : ""} text-white shadow-2xl border border-white/15 backdrop-blur-md`}
          style={{ background: "rgba(28, 25, 23, 0.94)" }}>
          <span className="text-sm whitespace-nowrap">
            Placing <strong className="font-bold text-chord-light">{activeChord}</strong>
            <span className="text-white/60">
              {" — "}
              <span className="sm:hidden">tap</span>
              <span className="hidden sm:inline">click</span>
              {" a lyric line"}
            </span>
          </span>
          <button
            onClick={() => setActiveChord(null)}
            className="text-[11px] font-medium bg-white/10 hover:bg-white/25 rounded-full px-2.5 py-1 transition-colors"
            title="Cancel (Esc)"
          >
            Esc
          </button>
        </div>
      )}

      {/* Keyboard shortcuts cheatsheet */}
      {showShortcuts && <ShortcutsDialog mode="edit" onClose={() => setShowShortcuts(false)} />}

      {/* Small-screen tip — friendly, and never stacked on top of other banners.
          That includes the "Style it" offer, which this rule used to forget,
          so a phone could show the two at once. */}
      {showSmallScreenBanner && !showDemoBanner && !showGuestSaveReminder && !showStunningTip && (
        <div className="md:hidden flex items-center gap-3 px-4 py-2.5 bg-zinc-50 border-b border-zinc-200 text-zinc-600 text-sm">
          <span className="shrink-0">💡</span>
          <span className="flex-1">Tip: editing is easiest on a bigger screen — playing works great right here.</span>
          <button
            onClick={() => setShowSmallScreenBanner(false)}
            className="text-zinc-400 hover:text-zinc-600 transition-colors"
            aria-label="Dismiss"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      )}

      {/* Toolbar */}
      <header className="flex items-center gap-2 sm:gap-3 px-3 sm:px-6 h-14 border-b border-rule bg-paper z-10 shrink-0">
        <Link href="/" onNavigate={(event) => { event.preventDefault(); leaveEditor.current("/"); }} className="hidden sm:block shrink-0"><Wordmark className="text-lg" /></Link>
        <>
          <Link href="/songs" onNavigate={(event) => { event.preventDefault(); leaveEditor.current("/songs"); }} className="text-sm text-stone-600 hover:text-ink transition-colors flex items-center gap-1.5 shrink-0">
            ← Songs {isLoggedIn && <span className="hidden sm:inline"><Kbd variant="light">S</Kbd></span>}
          </Link>
        </>
        <div className="flex items-center gap-2 ml-auto">
          {/* Undo / Redo. Undo is on every screen: on a phone the delete
              buttons are small and close together, and a slip had no way
              back. Redo lives in the ••• menu there. */}
          <div className="flex items-center border border-ink/20 rounded-lg overflow-hidden">
            <button
              onClick={undo}
              disabled={historyPos <= 0 && !pendingSnap.current}
              className="w-8 h-8 sm:w-7 sm:h-7 flex items-center justify-center text-stone-500 hover:text-ink hover:bg-ink/5 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
              title="Undo (Ctrl+Z)"
              aria-label="Undo"
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-3.5 h-3.5">
                <path d="M12.5 8c-2.65 0-5.05.99-6.9 2.6L2 7v9h9l-3.62-3.62c1.39-1.16 3.16-1.88 5.12-1.88 3.54 0 6.55 2.31 7.6 5.5l2.37-.78C21.08 11.03 17.15 8 12.5 8Z"/>
              </svg>
            </button>
            <button
              onClick={redo}
              disabled={historyPos >= historyStack.current.length - 1}
              className="hidden sm:flex w-7 h-7 items-center justify-center text-stone-500 hover:text-ink hover:bg-ink/5 disabled:opacity-30 disabled:cursor-not-allowed transition-colors border-l border-ink/20"
              title="Redo (Ctrl+Y)"
              aria-label="Redo"
            >
              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-3.5 h-3.5">
                <path d="M18.4 10.6C16.55 8.99 14.15 8 11.5 8c-4.65 0-8.58 3.03-9.96 7.22L3.9 16c1.05-3.19 4.05-5.5 7.6-5.5 1.95 0 3.73.72 5.12 1.88L13 16h9V7l-3.6 3.6Z"/>
              </svg>
            </button>
          </div>

          {/* Keyboard shortcuts */}
          <button
            onClick={() => setShowShortcuts(true)}
            className="hidden lg:flex h-7 px-2 items-center gap-1.5 text-sm text-stone-600 hover:text-ink hover:bg-ink/5 border border-ink/20 rounded-lg transition-colors"
            title="Keyboard shortcuts (?)"
            aria-label="Keyboard shortcuts"
          >
            <KeyboardIcon className="w-[18px] h-[18px]" />
            <span className="hidden xl:inline">Shortcuts</span>
            <Kbd variant="light">?</Kbd>
          </button>

          {/* Transpose: − key + */}
          <div className="hidden sm:flex items-center border border-ink/20 rounded-lg overflow-hidden">
            <button
              onClick={() => setSemitones((s) => s - 1)}
              className="w-7 h-7 flex items-center justify-center text-stone-600 hover:text-ink hover:bg-ink/5 transition-colors text-base font-medium"
              title="Transpose down 1 semitone"
            >−</button>
            <button
              onClick={() => setSemitones(0)}
              className={`text-xs px-2 min-w-[3.5rem] text-center border-x border-ink/20 h-7 transition-colors ${
                semitones === 0
                  ? "text-stone-500"
                  : "text-chord font-semibold hover:bg-ink/5"
              }`}
              title="Reset to original key"
            >
              {semitoneLabel(semitones)}
            </button>
            <button
              onClick={() => setSemitones((s) => s + 1)}
              className="w-7 h-7 flex items-center justify-center text-stone-600 hover:text-ink hover:bg-ink/5 transition-colors text-base font-medium"
              title="Transpose up 1 semitone"
            >+</button>
          </div>


          {/* Chords panel toggle — mobile only (panel is always visible on md+) */}
          <button
            onClick={() => setShowRightPanel((v) => !v)}
            className={`md:hidden flex items-center gap-1.5 px-3 h-8 rounded-lg text-sm font-medium transition-colors ${
              showRightPanel
                ? "bg-ink/5 text-stone-700 hover:text-ink hover:bg-ink/10"
                : "bg-ink/5 text-stone-700 hover:text-ink hover:bg-ink/10"
            }`}
            title="Toggle tools panel"
          >
            {showRightPanel ? (
              <>
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                </svg>
                Sheet
              </>
            ) : (
              <>
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4 21v-7m0-4V3m8 18v-9m0-4V3m8 18v-5m0-4V3M1 14h6M9 8h6M17 16h6" />
                </svg>
                Tools
              </>
            )}
          </button>

          {/* The whole look in one click: fonts, colours and a picture, from the lyrics */}
          <button
            onClick={() => styleWithAi("toolbar")}
            disabled={bgTip === "working"}
            className="hidden sm:flex items-center gap-1.5 px-2.5 lg:px-3 h-8 rounded-lg text-sm font-medium border border-ink/20 text-ink hover:border-ink/60 transition-colors disabled:opacity-50 disabled:cursor-wait"
            title="Style this song with AI — fonts, colours and a background, made from the lyrics"
            aria-label="Style this song with AI"
          >
            <svg className="w-4 h-4 shrink-0 text-chord" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24" aria-hidden>
              <path strokeLinecap="round" strokeLinejoin="round" d="M9.53 16.122a3 3 0 0 0-5.78 1.128 2.25 2.25 0 0 1-2.4 2.245 4.5 4.5 0 0 0 8.4-2.245c0-.399-.078-.78-.22-1.128Zm0 0a15.998 15.998 0 0 0 3.388-1.62m-5.043-.025a15.994 15.994 0 0 1 1.622-3.395m3.42 3.42a15.995 15.995 0 0 0 4.764-4.648l3.876-5.814a1.151 1.151 0 0 0-1.597-1.597L14.146 6.32a15.996 15.996 0 0 0-4.649 4.763m3.42 3.42a6.776 6.776 0 0 0-3.42-3.42" />
            </svg>
            <span className="hidden lg:inline">Style it</span>
          </button>

          {/* Play / performance mode — always visible (one tap on mobile) */}
          <button
            onClick={enterPlayMode}
            className="flex items-center gap-1.5 px-2.5 sm:px-3 h-8 rounded-lg text-sm font-medium border border-ink/20 text-ink hover:border-ink/60 transition-colors"
            title="Play mode — hands-free auto-scroll"
          >
            <svg className="w-4 h-4 shrink-0" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z" /></svg>
            <span className="hidden sm:inline">Play</span>
            <span className="hidden md:inline"><Kbd variant="light">P</Kbd></span>
          </button>

          {/* Overflow menu — Import, Replace, View, Print, New */}
          <div className="relative" ref={overflowRef}>
            <button
              onClick={() => setShowOverflow((v) => !v)}
              className="w-8 h-8 flex items-center justify-center text-stone-600 hover:text-ink hover:bg-ink/5 rounded-lg transition-colors text-lg leading-none"
              title="More options"
            >•••</button>
            {showOverflow && (
              <div className="absolute right-0 top-full mt-1.5 w-56 bg-white rounded-xl shadow-lg border border-zinc-200 py-1.5 z-50">
                <button
                  onClick={() => { setShowOverflow(false); styleWithAi("toolbar"); }}
                  disabled={bgTip === "working"}
                  className="sm:hidden flex items-center gap-2.5 w-full px-3 py-2 text-sm font-semibold text-ink hover:bg-zinc-50 transition-colors disabled:opacity-40"
                >
                  <svg className="w-4 h-4 text-chord" fill="none" stroke="currentColor" strokeWidth="1.75" viewBox="0 0 24 24" aria-hidden>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9.53 16.122a3 3 0 0 0-5.78 1.128 2.25 2.25 0 0 1-2.4 2.245 4.5 4.5 0 0 0 8.4-2.245c0-.399-.078-.78-.22-1.128Zm0 0a15.998 15.998 0 0 0 3.388-1.62m-5.043-.025a15.994 15.994 0 0 1 1.622-3.395m3.42 3.42a15.995 15.995 0 0 0 4.764-4.648l3.876-5.814a1.151 1.151 0 0 0-1.597-1.597L14.146 6.32a15.996 15.996 0 0 0-4.649 4.763m3.42 3.42a6.776 6.776 0 0 0-3.42-3.42" />
                  </svg>
                  Style it with AI
                </button>
                <div className="sm:hidden my-1 border-t border-zinc-100" />
                {/* Phones only: what the toolbar has no room for. The menu
                    stays open while you step the key. */}
                <div className="sm:hidden flex items-center justify-between gap-2 px-3 py-1.5">
                  <span className="text-sm text-zinc-600">Key</span>
                  <div className="flex items-center border border-zinc-200 rounded-lg overflow-hidden">
                    <button
                      onClick={() => setSemitones((v) => v - 1)}
                      className="w-9 h-8 flex items-center justify-center text-zinc-600 hover:bg-zinc-50 text-base"
                      aria-label="Transpose down 1 semitone"
                    >−</button>
                    <button
                      onClick={() => setSemitones(0)}
                      className={`text-xs px-2 min-w-[4.25rem] h-8 text-center border-x border-zinc-200 ${semitones === 0 ? "text-zinc-400" : "text-chord font-semibold"}`}
                      aria-label="Reset to original key"
                    >
                      {semitones === 0 ? "Original" : semitoneLabel(semitones)}
                    </button>
                    <button
                      onClick={() => setSemitones((v) => v + 1)}
                      className="w-9 h-8 flex items-center justify-center text-zinc-600 hover:bg-zinc-50 text-base"
                      aria-label="Transpose up 1 semitone"
                    >+</button>
                  </div>
                </div>
                <button
                  onClick={redo}
                  disabled={historyPos >= historyStack.current.length - 1}
                  className="sm:hidden flex items-center gap-2.5 w-full px-3 py-1.5 text-sm text-zinc-600 hover:bg-zinc-50 transition-colors disabled:opacity-40"
                >
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4 text-zinc-400"><path d="M18.4 10.6C16.55 8.99 14.15 8 11.5 8c-4.65 0-8.58 3.03-9.96 7.22L3.9 16c1.05-3.19 4.05-5.5 7.6-5.5 1.95 0 3.73.72 5.12 1.88L13 16h9V7l-3.6 3.6Z"/></svg>
                  Redo
                </button>
                <div className="sm:hidden my-1 border-t border-zinc-100" />
                <button onClick={() => { setShowImport("search"); setShowOverflow(false); }}
                  className="flex items-center gap-2.5 w-full px-3 py-1.5 text-sm text-zinc-600 hover:bg-zinc-50 transition-colors">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4 text-zinc-400"><path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5Zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14Z"/></svg>
                  Find a song
                </button>
                <button onClick={() => { setShowImport("text"); setShowOverflow(false); }}
                  className="flex items-center gap-2.5 w-full px-3 py-1.5 text-sm text-zinc-600 hover:bg-zinc-50 transition-colors">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4 text-zinc-400"><path d="M19 9h-4V3H9v6H5l7 7 7-7ZM5 18v2h14v-2H5Z"/></svg>
                  Import from web or photo
                </button>
                <button onClick={() => { setShowFindReplace(true); setShowOverflow(false); }}
                  className="flex items-center gap-2.5 w-full px-3 py-1.5 text-sm text-zinc-600 hover:bg-zinc-50 transition-colors">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4 text-zinc-400"><path d="M15.5 14h-.79l-.28-.27A6.471 6.471 0 0 0 16 9.5 6.5 6.5 0 1 0 9.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5Zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14Z"/></svg>
                  Find &amp; Replace
                </button>
                <button onClick={() => { setShowOverflow(false); enterPlayMode(); }}
                  className="flex items-center gap-2.5 w-full px-3 py-1.5 text-sm text-zinc-600 hover:bg-zinc-50 transition-colors">
                  <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-4 h-4 text-zinc-400"><path d="M8 5v14l11-7z"/></svg>
                  Play <Kbd variant="light" className="ml-auto">P</Kbd>
                </button>
                <button onClick={() => { setShowOverflow(false); setShowShortcuts(true); }}
                  className="flex items-center gap-2.5 w-full px-3 py-1.5 text-sm text-zinc-600 hover:bg-zinc-50 transition-colors">
                  <KeyboardIcon className="w-4 h-4 text-zinc-400" />
                  Keyboard shortcuts <Kbd variant="light" className="ml-auto">?</Kbd>
                </button>
              </div>
            )}
          </div>

          <button onClick={handleSave} aria-live="polite"
            className={`text-sm px-3 py-1.5 rounded-lg font-semibold ${
              saveState === "saved" ? "bg-green-700 text-white" :
              dirtyLabel ? "bg-red-700 text-white" : "bg-ink text-paper"
            }`}>
            {dirtyLabel || (saveState === "saving" ? "Saving…" : saveState === "saved" ? "Saved" : "Save")}
          </button>
        </div>
      </header>

      {/* Demo bridge — turn "I tried it" into "I'll make my own" */}
      {showDemoBanner && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3 px-4 sm:px-6 py-2.5 bg-ink text-paper shrink-0">
          <span className="flex items-start sm:items-center gap-2 min-w-0 text-sm">
            <span>
              <strong className="font-semibold">This is a demo song.</strong>
              <span className="text-stone-300"> The look was made by AI from its lyrics — <span className="hidden sm:inline">“Style it” does that for any song. </span>Drag a chord, edit the lyrics, change the key — or </span>
              <span className="text-stone-300 sm:hidden">tap ▶ above to play.</span>
              <span className="text-stone-300 hidden sm:inline">press <Kbd>P</Kbd> for play mode.</span>
            </span>
          </span>
          <div className="flex items-center gap-1.5 shrink-0 self-end sm:self-auto">
            <button
              onClick={() => { trackStartChoice("search"); setShowImport("search"); setShowDemoBanner(false); }}
              className="inline-flex items-center gap-1 bg-paper text-ink font-semibold rounded-lg px-3 py-1.5 text-xs sm:text-sm hover:bg-white transition-colors"
            >
              Make your own
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5-5 5M6 12h12" />
              </svg>
            </button>
            <button
              onClick={() => setShowDemoBanner(false)}
              className="w-7 h-7 flex items-center justify-center rounded-md text-stone-400 hover:text-white hover:bg-white/10 transition-colors"
              aria-label="Dismiss"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      )}

      {/* "Don't lose your work" reminder — stays for guests while editing content */}
      {showGuestSaveReminder && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3 px-4 sm:px-6 py-2.5 bg-emerald-600 text-white shrink-0">
          <span className="flex items-start sm:items-center gap-2 min-w-0 text-sm">
            <span className="shrink-0">✓</span>
            <span>
              <strong className="font-semibold">Saved — but only on this device.</strong>
              <span className="text-emerald-100"> Create a free account to keep your song and open it anywhere.</span>
            </span>
          </span>
          <Link
            href="/login?next=/songs&from=save"
            onClick={() => trackSignupNudge("clicked")}
            className="inline-flex items-center gap-1 bg-white text-emerald-700 font-semibold rounded-lg px-3 py-1.5 text-xs sm:text-sm hover:bg-emerald-50 transition-colors shrink-0 self-end sm:self-auto"
          >
            Keep my song
            <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M13 7l5 5-5 5M6 12h12" />
            </svg>
          </Link>
        </div>
      )}

      {/* The background banner: offer → painting → result, all in this strip,
          so the song stays in view and the picture arrives behind it. */}
      {showStunningTip && (
        <div
          role="status"
          className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3 px-4 sm:px-6 py-2.5 bg-ink text-paper shrink-0"
        >
          <span className="flex items-start sm:items-center gap-2 min-w-0 text-sm">
            {bgTip === "error" && <span className="shrink-0" aria-hidden>⚠️</span>}
            {bgTip === "working" ? (
              <span>
                <strong className="font-semibold">
                  {lookStage === "picture" ? "Fonts and colours are in." : "Styling your song…"}
                </strong>
                <span className="text-white/80">
                  {lookStage === "picture"
                    ? " Now painting the picture — about twenty seconds. You can keep working."
                    : " The AI is reading your lyrics. Fonts and colours in a few seconds, the picture in about twenty."}
                </span>
              </span>
            ) : bgTip === "done" ? (
              <span>
                <strong className="font-semibold">There it is.</strong>
                <span className="text-white/80">
                  {lookPartial === "no-picture"
                    ? " Fonts and colours from your lyrics. The picture didn't come through — try again in a minute."
                    : lookPartial === "no-type"
                    ? " A picture from your lyrics. The fonts and colours didn't come through — try again in a minute."
                    : isLoggedIn
                    ? " Fonts, colours and a picture, all made from your lyrics."
                    : " Made from your lyrics. A free account keeps it everywhere."}
                </span>
              </span>
            ) : bgTip === "error" ? (
              <span>
                <strong className="font-semibold">That didn&apos;t work.</strong>
                <span className="text-white/80"> {bgTipError}</span>
              </span>
            ) : (
              <span>
                <strong className="font-semibold">Give this song a look.</strong>
                <span className="text-white/80"> The AI reads your lyrics and picks fonts, colours and a picture for it. One click — undo it if you don&apos;t like it.</span>
              </span>
            )}
          </span>
          <span className="flex items-center gap-1.5 shrink-0 self-end sm:self-auto">
            {bgTip === "working" ? (
              <svg className="w-4 h-4 animate-spin mr-2" viewBox="0 0 24 24" fill="none" aria-hidden>
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z" />
              </svg>
            ) : bgTip === "done" ? (
              <>
                {/* Few people love the first one; another is one click away. */}
                <button
                  onClick={() => styleWithAi("again")}
                  className="bg-paper text-ink font-semibold rounded-lg px-3 py-1.5 text-xs sm:text-sm hover:bg-white transition-colors whitespace-nowrap"
                >
                  Try another
                </button>
                <button
                  onClick={() => { setBgTip("idle"); setRightPanel("background"); setShowRightPanel(true); }}
                  className="text-white/85 hover:text-white underline underline-offset-2 text-xs sm:text-sm px-1.5 py-1 whitespace-nowrap"
                >
                  Adjust
                </button>
                <button
                  onClick={undoLook}
                  className="text-white/85 hover:text-white underline underline-offset-2 text-xs sm:text-sm px-1.5 py-1 whitespace-nowrap"
                >
                  Undo
                </button>
              </>
            ) : (
              <button
                onClick={() => { if (bgTip !== "error") trackStunningTip("clicked"); styleWithAi(bgTip === "error" ? "toolbar" : "offer"); }}
                className="bg-paper text-ink font-semibold rounded-lg px-3 py-1.5 text-xs sm:text-sm hover:bg-white transition-colors whitespace-nowrap"
              >
                {bgTip === "error" ? "Try again" : "Style it"}
              </button>
            )}
            {bgTip !== "working" && (
              <button
                onClick={() => {
                  // Closing the offer is a "no thanks" for this song; closing a
                  // result or a failure just puts the strip away.
                  if (bgTip === "idle") { trackStunningTip("dismissed"); closeLookOffer(); }
                  setBgTip("idle");
                }}
                aria-label={bgTip === "idle" ? "Dismiss" : "Close"}
                className="text-white/60 hover:text-white px-1.5 py-1 transition-colors"
              >
                ✕
              </button>
            )}
          </span>
        </div>
      )}

      <div className="flex flex-1 overflow-hidden">
        {/* Editor area */}
        <div className="flex-1 overflow-y-auto" style={{ ...backgroundStyle(songStyle), ...haloVariable(songStyle) }}>
          <div className="max-w-3xl mx-auto px-2 sm:px-12 py-10 space-y-0">
            {/* Title & artist — editable inline */}
            <div
              className="mb-10"
              style={{
                textAlign: songStyle.titleAlign ?? "center",
                paddingLeft: (songStyle.titleAlign ?? "center") === "left" ? 28 : 0,
              }}
            >
              <input
                ref={titleInputRef}
                value={title}
                onChange={(e) => { userEditedRef.current = true; setGuestEdited(true); setTitle(e.target.value); }}
                onFocus={(e) => e.target.select()}
                placeholder="Song title"
                className="w-full bg-transparent border-none outline-none"
                style={{
                  fontFamily: songStyle.title.fontFamily,
                  fontSize: songStyle.title.fontSize,
                  fontWeight: songStyle.title.bold !== false ? "bold" : "normal",
                  fontStyle: songStyle.title.italic ? "italic" : "normal",
                  color: songStyle.title.color ?? "#18181b",
                  textShadow: SHEET_HALO,
                  lineHeight: 1.2,
                  opacity: title ? 1 : 0.35,
                  textAlign: songStyle.titleAlign ?? "center",
                }}
              />
              <input
                value={artist}
                onChange={(e) => { userEditedRef.current = true; setGuestEdited(true); setArtist(e.target.value); }}
                onFocus={(e) => e.target.select()}
                placeholder="Artist"
                className="w-full bg-transparent border-none outline-none mt-1"
                style={{
                  fontFamily: songStyle.artist?.fontFamily ?? songStyle.lyrics.fontFamily,
                  fontSize: songStyle.artist?.fontSize ?? 13,
                  fontWeight: songStyle.artist?.bold ? "bold" : "normal",
                  fontStyle: songStyle.artist?.italic ? "italic" : "normal",
                  color: songStyle.artist?.color ?? "#71717a",
                  textShadow: SHEET_HALO,
                  opacity: artist ? 1 : 0.35,
                  textAlign: songStyle.titleAlign ?? "center",
                }}
              />
            </div>
            {/* Ghost example — shown on blank canvas after start modal dismissed */}
            {startModalDismissed &&
              lines.length === 1 &&
              lines[0].type === "lyric" &&
              (lines[0] as LyricLine).text === "" &&
              (lines[0] as LyricLine).chords.length === 0 && (
                <div className="opacity-20 pointer-events-none select-none py-4 pl-1">
                  <div className="relative h-6">
                    <span className="absolute top-0 text-xs font-mono text-indigo-500" style={{ left: 0 }}>Am</span>
                    <span className="absolute top-0 text-xs font-mono text-indigo-500" style={{ left: "6.5ch" }}>G</span>
                  </div>
                  <div className="text-sm font-mono text-zinc-700 leading-snug">This is an example line</div>
                </div>
              )}

            {mounted ? (
              <DndContext
                id="song-editor-dnd"
                sensors={sensors}
                collisionDetection={closestCenter}
                onDragEnd={handleDragEnd}
              >
                <SortableContext
                  items={lines.map((l) => l.id)}
                  strategy={verticalListSortingStrategy}
                >
                  {displayLines.map((line) => (
                    <SortableLine key={line.id} id={line.id}>
                      {renderLine(line)}
                    </SortableLine>
                  ))}
                </SortableContext>
              </DndContext>
            ) : (
              displayLines.map((line) => (
                <div key={line.id} className="pl-4">
                  {renderLine(line)}
                </div>
              ))
            )}

            {/* End-of-sheet: always-visible way to grow the song */}
            <div className="flex items-center gap-2 mt-6 pl-4 pb-4">
              <button
                onClick={() => addLineAfter(lastLineId)}
                className="flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-ink border border-dashed border-zinc-300 hover:border-ink/50 rounded-lg px-3 py-1.5 transition-colors"
              >
                <span className="text-sm leading-none">＋</span> Line
              </button>
              <div className="relative">
                <button
                  onClick={() => setShowEndSectionPicker((v) => !v)}
                  className="flex items-center gap-1.5 text-xs font-medium text-zinc-400 hover:text-ink border border-dashed border-zinc-300 hover:border-ink/50 rounded-lg px-3 py-1.5 transition-colors"
                >
                  <span className="text-sm leading-none">＋</span> Section
                </button>
                {showEndSectionPicker && (
                  <div className="absolute left-0 bottom-full mb-1.5 w-36 bg-white rounded-xl shadow-lg border border-zinc-200 py-1.5 z-30">
                    {SECTION_LABELS.map((label) => (
                      <button
                        key={label}
                        onClick={() => { addSectionAfter(lastLineId, label); setShowEndSectionPicker(false); }}
                        className="block w-full text-left px-3 py-1.5 text-sm text-zinc-600 hover:bg-paper hover:text-ink transition-colors"
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

          </div>
        </div>

        {/* Right panel with tabs — always visible on desktop, toggled on mobile */}
        <div className={`md:flex md:w-80 md:shrink-0 md:relative md:inset-auto md:z-auto md:border-l md:border-rule flex-col overflow-hidden bg-paper ${showRightPanel ? "fixed inset-0 z-40 flex" : "hidden md:flex"}`}>
            <div className="flex shrink-0 border-b border-rule bg-paper-deep">
              {/* Back to the sheet — mobile only; mirrors the toolbar Tools/Sheet pill */}
              <button
                onClick={() => setShowRightPanel(false)}
                className="md:hidden flex items-center gap-1.5 self-center m-1 px-3 h-8 rounded-lg text-sm font-semibold bg-ink text-paper hover:bg-stone-700 shrink-0 transition-colors"
                aria-label="Close panel"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                </svg>
                Sheet
              </button>
              {([
                { id: "chords", label: "Chords", icon: (
                  <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M9 18V5l12-2v13" /><circle cx="6" cy="18" r="3" /><circle cx="18" cy="16" r="3" /></svg>
                ) },
                { id: "background", label: "Background", icon: (
                  <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><rect x="3" y="3" width="18" height="18" rx="2" /><circle cx="8.5" cy="8.5" r="1.5" /><path strokeLinecap="round" strokeLinejoin="round" d="m21 15-5-5L5 21" /></svg>
                ) },
                { id: "text", label: "Text", icon: (
                  <svg className="w-3.5 h-3.5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" d="M4 7V4h16v3M9 20h6M12 4v16" /></svg>
                ) },
              ] as const).map((t) => {
                const active = rightPanel === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => setRightPanel(t.id)}
                    className={`flex-1 flex items-center justify-center gap-1.5 py-2.5 text-xs font-semibold border-b-2 transition-all ${
                      active
                        ? "text-ink border-ink bg-white"
                        : "text-stone-500 border-transparent hover:text-ink hover:bg-ink/5"
                    }`}
                  >
                    {t.icon}
                    {t.label}
                  </button>
                );
              })}
            </div>
            {rightPanel === "chords" ? (
              <ChordPalette
                activeChord={activeChord}
                onSelectChord={setActiveChord}
                onConfirmChord={() => {
                  if (typeof window !== "undefined" && window.innerWidth < 768) {
                    setShowRightPanel(false);
                  }
                }}
                // As they are shown: a song that has been transposed is no longer in the chords it is stored in.
                songChords={displayLines.flatMap((l) => (l.type === "lyric" ? l.chords.map((c) => c.chord) : []))}
                asideClassName="flex flex-col overflow-hidden flex-1 bg-paper"
              />
            ) : (
              <StylePanel
                style={songStyle}
                earlierPictures={earlierPictures}
                onChange={(s) => {
                  // Throttled server-side (one row per song per 30 min)
                  activityBeacon("style_changed", { songId, title });
                  setSongStyle(s);
                }}
                songTitle={title}
                songArtist={artist}
                isLoggedIn={isLoggedIn}
                activeTab={rightPanel}
                stylingAll={bgTip === "working"}
                onStyleAll={() => {
                  // On a phone the panel covers the song; get out of the way
                  // so the result is what they see.
                  if (typeof window !== "undefined" && window.innerWidth < 768) setShowRightPanel(false);
                  styleWithAi("panel");
                }}
                lyricsText={lines
                  .filter((l) => l.type === "lyric")
                  .map((l) => (l.type === "lyric" ? l.text : ""))
                  .filter(Boolean)
                  .join("\n")}
              />
            )}
          </div>
      </div>

      {/* Print view — invisible on screen, rendered by @media print */}
      <PrintView title={title} artist={artist} lines={displayLines} songStyle={songStyle} watermark />

      {/* Start modal — full-page overlay for blank new songs */}
      {mounted && !startModalDismissed && (
        <StartModal
          scene={startScene}
          onSearch={(query) => { trackStartChoice("search"); setStartModalDismissed(true); setStartQuery(query); setShowImport("search"); }}
          onPhoto={(picture) => { trackStartChoice("photo"); setStartModalDismissed(true); setStartWith({ picture }); setShowImport("image"); }}
          onPaste={(song) => { trackStartChoice("import"); setStartModalDismissed(true); setStartWith({ song }); setShowImport("text"); }}
          onWriteMyself={() => { trackStartChoice("scratch"); setStartModalDismissed(true); }}
          onTemplate={(t) => {
            trackStartChoice("template");
            creationOrigin.current = "template";
            const built = t.build();
            suppressAutoSave.current = true; // don't save until user actually edits
            setLines(built);
            historyStack.current = [built];
            setHistoryPos(0);
            setStartModalDismissed(true);
          }}
          onClose={() => router.push("/songs")}
          showDemo={!hasSongs && (isLoggedIn ? true : listSongs().length === 0)}
          onDemo={() => {
            trackStartChoice("demo");
            setTitle(DEMO_SONG.title);
            setArtist(DEMO_SONG.artist);
            setLines(DEMO_SONG.lines);
            setSongStyle(DEMO_STYLE);
            historyStack.current = [DEMO_SONG.lines];
            setHistoryPos(0);
            setStartModalDismissed(true);
          }}
        />
      )}

      {/* Import modal */}
      {showImport && (
        <ImportModal
          defaultTab={showImport}
          initialQuery={startQuery}
          initialText={startWith.song}
          initialPicture={startWith.picture}
          onImport={(imported, meta, source) => {
            creationOrigin.current =
              source === "search" ? "ai-search" : source === "photo" ? "photo" : "pasted-text";
            setLines(imported);
            // Their own song must not arrive wearing the demo's road at dawn,
            // nor with it on offer as a picture the song once had.
            if (songStyle.backgroundImage === DEMO_STYLE.backgroundImage) {
              shownPicture.current = null;
              setSongStyle(DEFAULT_STYLE);
            }
            if (meta?.title && meta.title !== "Unknown") setTitle(meta.title);
            if (meta?.artist) setArtist(meta.artist);
          }}
          onClose={(didImport) => {
            setShowImport(false);
            setStartQuery("");
            setStartWith({});
            // Closed without a song: back to the other ways in, or to the library
            // for someone who came straight to this dialog and never saw them.
            if (!didImport) {
              const stillBlank = !title && !artist &&
                lines.length === 1 && lines[0].type === "lyric" &&
                (lines[0] as LyricLine).text === "" &&
                (lines[0] as LyricLine).chords.length === 0;
              if (stillBlank && initialMode) router.push("/songs");
              else if (stillBlank) setStartModalDismissed(false);
            }
          }}
        />
      )}

      {/* Find & Replace modal */}
      {showFindReplace && (
        <FindReplaceModal
          lines={lines}
          onReplace={handleFindReplace}
          onClose={() => setShowFindReplace(false)}
        />
      )}

      {/* The song limit — a new song past it can't be saved */}
      {showLimitModal && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 backdrop-blur-sm px-4" onClick={() => setShowLimitModal(false)}>
          <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-sm text-center" onClick={(e) => e.stopPropagation()}>
            <div className="w-12 h-12 rounded-xl bg-paper-deep flex items-center justify-center mx-auto mb-4">
              <svg className="w-6 h-6 text-ink" fill="currentColor" viewBox="0 0 24 24"><path d="M12 1a5 5 0 0 0-5 5v3H6a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-9a2 2 0 0 0-2-2h-1V6a5 5 0 0 0-5-5Zm3 8H9V6a3 3 0 0 1 6 0v3Z"/></svg>
            </div>
            <h2 className="text-lg font-bold text-zinc-900 mb-1.5">
              {isLoggedIn ? "Your library is full" : <>You&apos;ve reached the free limit</>}
            </h2>
            <p className="text-sm text-zinc-500 leading-relaxed mb-5">
              {`Free includes ${getSongLimit("free")} songs. `}
              {isLoggedIn
                ? <>This one is not saved yet. Pro has unlimited songs, PDF export and sharing. The plans open in a new tab, so the song stays here: come back and press Save.</>
                : <>Create a free account to keep the ones you&apos;ve made, then go Pro for unlimited songs, PDF export and sharing — a 7-day free trial, no card charged today.</>}
            </p>
            {/* Signed in, the plans open in a tab of their own. The song has
                not been saved (that is what this dialog is about), so it lives
                only in this page: following the link here would throw it away
                at the very moment its owner is asked to pay to keep it. Back
                in this tab after upgrading, Save goes through. */}
            <Link
              href={isLoggedIn ? "/pricing" : "/login?next=/songs&from=save"}
              {...(isLoggedIn ? { target: "_blank", rel: "noopener" } : {})}
              className="block w-full bg-ink text-paper hover:bg-stone-700 text-sm font-semibold py-3 rounded-lg transition-colors"
            >
              {isLoggedIn ? "See the plans ↗" : "Create a free account →"}
            </Link>
            <button onClick={() => setShowLimitModal(false)} className="mt-3 text-sm text-zinc-400 hover:text-zinc-600 transition-colors">
              Maybe later
            </button>
          </div>
        </div>
      )}

      {/* "Keep your song" modal — one-time guest signup moment */}
      {showKeepModal && saveState === "saved" && !showLimitModal && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 backdrop-blur-sm px-4"
          onClick={() => { setShowKeepModal(false); trackKeepModal("dismissed"); }}
        >
          <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-sm text-center" onClick={(e) => e.stopPropagation()}>
            <div className="text-4xl mb-3" aria-hidden>🎉</div>
            <h2 className="text-lg font-bold text-zinc-900 mb-1.5">Your chart looks great!</h2>
            <p className="text-sm text-zinc-500 leading-relaxed mb-5">
              Right now it lives only in this browser — clear your history and it&apos;s gone.
              Create a free account in 30 seconds and your songs follow you to any device.
              Everything you&apos;ve made moves over automatically.
            </p>
            <Link
              href="/login?next=/songs&from=save"
              onClick={() => trackKeepModal("clicked")}
              className="block w-full bg-ink text-paper hover:bg-stone-700 text-sm font-semibold py-3 rounded-lg transition-colors"
            >
              Keep my songs — free →
            </Link>
            <button
              onClick={() => { setShowKeepModal(false); trackKeepModal("dismissed"); }}
              className="mt-3 text-sm text-zinc-400 hover:text-zinc-600 transition-colors"
            >
              Not now
            </button>
          </div>
        </div>
      )}

    </div>
  );
}
