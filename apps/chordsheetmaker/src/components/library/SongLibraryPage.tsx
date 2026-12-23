"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import AddSongs from "./AddSongs";
import EmptyLibrary from "./EmptyLibrary";
import SongMenu from "./SongMenu";
import { SongCard, SongRow } from "./SongTile";
import { playUrl, setlistTone, type LibrarySong as Song } from "./songLook";
import GuestImportBanner from "./GuestImportBanner";
import { fetchSongs, removeSong, duplicateSong, reorderAllSongs, upsertSong, SongLimitError } from "@/lib/songDb";
import { listSongs, deleteSong } from "@/lib/storage";
import {
  fetchCategories, createCategory, renameCategory, deleteCategory,
  addSongToCategory, removeSongFromCategory, reorderSongsInCategory, reorderCategories, type DbCategory,
} from "@/lib/categoryDb";
import WorkingNotes from "@/components/ui/WorkingNotes";
import ScrollToTop from "@/components/ui/ScrollToTop";
import UserMenu from "@/components/ui/UserMenu";
import { trackPaywallSeen, trackSignUp, trackCategoriesTip } from "@/lib/analytics";
import { LANDING_FONTS } from "@/components/landing/fonts";
import { Wordmark } from "@/components/landing/kit";
import { songKey } from "@/lib/transpose";
import { savePlayQueue } from "@/lib/playQueue";
import { loadStyleFonts } from "@/lib/songStyle";
import type { SongLine } from "@/types/song";

// Dialogs, in the page's own paper and ink.
const VEIL = "fixed inset-0 z-50 flex items-center justify-center bg-ink/45 backdrop-blur-[2px]";
const DIALOG = "bg-paper rounded-3xl border border-rule shadow-xl p-6 w-full max-w-sm mx-4";
const DIALOG_TITLE = "font-display font-medium text-xl tracking-[-0.01em] text-ink";
const BTN_QUIET = "px-4 py-2 text-sm font-medium text-stone-700 bg-white border border-rule hover:border-ink/40 hover:text-ink rounded-full transition-colors";
const BTN_MAIN = "inline-flex h-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full bg-ink px-5 font-semibold text-paper whitespace-nowrap transition-colors hover:bg-chord";
const BTN_LINE = "inline-flex h-11 shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full border border-ink/25 px-5 font-semibold text-ink whitespace-nowrap transition-colors hover:border-ink/60";
const BTN_DANGER = "px-4 py-2 text-sm font-semibold text-white bg-red-700 hover:bg-red-800 rounded-full transition-colors";

// The page's one column. On a very wide screen a row's title, setlists and
// date would otherwise sit a hand's width apart.
const COLUMN = "mx-auto w-full max-w-[1240px]";

interface Props {
  isLoggedIn: boolean;
  userName?: string | null;
  userImage?: string | null;
  /** null = unlimited (paid plan). number = max songs allowed on free plan. */
  songLimit?: number | null;
  /** ISO timestamp of account creation — used to fire the sign_up event once. */
  userCreatedAt?: string | null;
}

/** The strip above the songs. Only ever one, so that it is read. */
function Notice({ title, children, action, onDismiss }: { title: string; children: React.ReactNode; action: React.ReactNode; onDismiss?: () => void }) {
  return (
    <aside className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-4 rounded-3xl bg-paper-deep px-5 py-4 sm:px-7 sm:py-5">
      <p className="min-w-0 flex-1 basis-72 leading-relaxed text-stone-700"><strong className="block font-semibold text-ink">{title}</strong>{children}</p>
      <span className="flex items-center gap-2">
        {action}
        {onDismiss && <button type="button" onClick={onDismiss} className="h-11 cursor-pointer rounded-full px-4 font-medium text-stone-600 hover:text-ink">Not now</button>}
      </span>
    </aside>
  );
}

export default function SongLibraryPage({ isLoggedIn, userName, userImage, songLimit = null, userCreatedAt = null }: Props) {
  const [songs, setSongs] = useState<Song[]>([]);
  const [categories, setCategories] = useState<DbCategory[]>([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [importBannerKey, setImportBannerKey] = useState(0); // bump to re-evaluate after import
  const [duplicatingId, setDuplicatingId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<"date" | "title" | "artist" | null>(null);
  // Cards show what each song looks like, so they come first. Whoever prefers
  // the list says so once: the choice is kept.
  const [viewMode, setViewMode] = useState<"list" | "grid">("grid");
  useEffect(() => {
    try { if (localStorage.getItem("libraryView") === "list") setViewMode("list"); } catch { /* cards it is */ }
  }, []);
  const chooseView = (v: "list" | "grid") => {
    setViewMode(v);
    try { localStorage.setItem("libraryView", v); } catch { /* for this visit, then */ }
  };
  const [addingSongs, setAddingSongs] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<{ id: string; title: string; source: "db" | "local" } | null>(null);
  // A category takes its subcategories with it and cannot be undone, so it
  // asks first — unless it is empty, when there is nothing to lose.
  const [confirmDeleteCategory, setConfirmDeleteCategory] = useState<{ id: string; name: string; subCount: number; songCount: number } | null>(null);
  const searchRef   = useRef<HTMLInputElement>(null);

  // Switch category and clear any active sort; close sidebar on mobile
  const selectCategory = (id: string | null) => {
    setSelectedCategoryId(id);
    setSortBy(null);
    setSearch("");
    if (window.innerWidth < 1024) setSidebarOpen(false);
  };

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 2500);
  };

  // "/" focuses the search box (like GitHub / Linear / Notion)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "/") return;
      const tag = (e.target as HTMLElement).tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return; // already typing
      e.preventDefault();
      searchRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // Category editing
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
  const [editingCategoryName, setEditingCategoryName] = useState("");
  const [showAddCategory, setShowAddCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [showAddSubCategory, setShowAddSubCategory] = useState<string | null>(null); // parentId
  const [newSubCategoryName, setNewSubCategoryName] = useState("");
  const [collapsedCategories, setCollapsedCategories] = useState<Set<string>>(new Set());
  const toggleCollapse = (id: string) =>
    setCollapsedCategories((prev) => { const next = new Set(prev); next.has(id) ? next.delete(id) : next.add(id); return next; });

  // Drag and drop — category assignment
  const [dragSongId, setDragSongId] = useState<string | null>(null);
  const [dragOverCategoryId, setDragOverCategoryId] = useState<string | null>(null);

  // Drag and drop — reorder within category
  const [dragOverSongId, setDragOverSongId] = useState<string | null>(null);

  // Drag and drop — reorder categories
  const [dragCatId, setDragCatId] = useState<string | null>(null);
  const [dragOverCatReorderId, setDragOverCatReorderId] = useState<string | null>(null);
  const touchCatDragRef = useRef<{ catId: string; startY: number } | null>(null);

  // Sidebar open/close — hidden by default on mobile, open on desktop
  const [sidebarOpen, setSidebarOpen] = useState(false);
  // It slides when somebody opens or closes it, not every time the page loads.
  const [sidebarSlides, setSidebarSlides] = useState(false);
  // Categories discovery tip — almost nobody finds the feature on their own
  const [categoriesTipDismissed, setCategoriesTipDismissed] = useState(
    () => typeof window !== "undefined" && localStorage.getItem("categoriesTipDismissed") === "1"
  );
  const dismissTip = () => {
    setCategoriesTipDismissed(true);
    try { localStorage.setItem("categoriesTipDismissed", "1"); } catch { /* it may come back */ }
  };
  const tipShows = isLoggedIn && !loading && !categoriesTipDismissed && songs.length >= 3 && categories.length === 0;
  const categoriesTipFired = useRef(false);
  useEffect(() => {
    if (!tipShows || categoriesTipFired.current) return;
    categoriesTipFired.current = true;
    trackCategoriesTip("shown");
  }, [tipShows]);
  const closeAddSongs = useCallback(() => setAddingSongs(false), []);
  useEffect(() => {
    if (window.innerWidth >= 1024) setSidebarOpen(true);
  }, []);

  // Upgrade modal
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  // Funnel: fire once when the paywall is shown (user already created value).
  const paywallTracked = useRef(false);
  useEffect(() => {
    if (showUpgradeModal && !paywallTracked.current) {
      paywallTracked.current = true;
      trackPaywallSeen("song_limit");
    }
  }, [showUpgradeModal]);

  // Which songs are locked: those beyond the plan limit (by current sort order).
  // Only for logged-in users — guests keep access to songs they already made
  // locally; the cap just blocks creating new ones.
  const lockedSongIds: Set<string> = isLoggedIn && songLimit !== null && songs.length > songLimit
    ? new Set(songs.slice(songLimit).map((s) => s.id))
    : new Set();
  const atLimit = songLimit !== null && songs.length >= songLimit;

  // Ensure drag highlight never gets stuck if the browser skips onDragEnd
  useEffect(() => {
    const clear = () => { setDragSongId(null); setDragOverSongId(null); setDragOverCategoryId(null); };
    window.addEventListener("dragend", clear);
    window.addEventListener("drop", clear);
    return () => { window.removeEventListener("dragend", clear); window.removeEventListener("drop", clear); };
  }, []);

  // Fire the GA sign_up event once, on the first visit after registration.
  // The account is created server-side (OAuth/magic link), where gtag can't
  // run — so we detect a freshly created account here and guard with
  // localStorage so it can't double-fire.
  useEffect(() => {
    if (!isLoggedIn || !userCreatedAt) return;
    const ageMs = Date.now() - new Date(userCreatedAt).getTime();
    if (ageMs < 0 || ageMs > 15 * 60 * 1000) return; // only brand-new accounts
    const guard = "cs_signup_tracked";
    if (localStorage.getItem(guard)) return;
    localStorage.setItem(guard, "1");
    trackSignUp();
  }, [isLoggedIn, userCreatedAt]);

  useEffect(() => {
    async function load() {
      setLoading(true);
      try {
        if (isLoggedIn) {
          // Migrate guest songs into the account — the signup nudge promises
          // "create an account to keep it everywhere", so device-local songs
          // must follow the user in. Oldest first so newest ends up on top.
          const guestSongs = listSongs();
          for (const s of [...guestSongs].reverse()) {
            try {
              await upsertSong({
                id: s.id,
                title: s.title,
                artist: s.artist,
                lines: s.lines,
                tags: s.tags ?? [],
                style: s.style,
                semitones: s.semitones,
              });
              deleteSong(s.id); // only clear the local copy once it's in the DB
            } catch (e) {
              if (e instanceof SongLimitError) break; // plan full — keep the rest local
              // other errors (e.g. offline): keep local copy, retry next visit
            }
          }

          const [db, cats] = await Promise.all([fetchSongs(), fetchCategories()]);
          setSongs(db.map((s) => ({ ...s, categoryIds: s.categoryIds ?? [], source: "db" as const })));
          setCategories(cats);
        } else {
          const local = listSongs();
          setSongs(
            local.map((s) => ({
              id: s.id,
              title: s.title,
              artist: s.artist,
              lines: s.lines,
              style: s.style,
              semitones: s.semitones,
              tags: [],
              updatedAt: s.updatedAt,
              categoryIds: [],
              source: "local" as const,
            }))
          );
        }
      } catch {
        // fall back silently
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [isLoggedIn]);

  // ── Delete song ──────────────────────────────────────────────────────────────
  const handleDelete = async (id: string, source: "db" | "local") => {
    if (source === "db") await removeSong(id);
    else deleteSong(id);
    setSongs((prev) => prev.filter((s) => s.id !== id));
  };

  // ── Duplicate song ───────────────────────────────────────────────────────────
  const handleDuplicate = async (song: Song) => {
    if (song.source !== "db") return;
    setDuplicatingId(song.id);
    try {
      const newSong = await duplicateSong(song);
      setSongs((prev) => [
        { ...newSong, categoryIds: newSong.categoryIds ?? [], source: "db" as const },
        ...prev,
      ]);
    } finally {
      setDuplicatingId(null);
    }
  };

  // ── Categories ───────────────────────────────────────────────────────────────
  const handleCreateCategory = async () => {
    const name = newCategoryName.trim();
    setNewCategoryName("");
    setShowAddCategory(false);
    if (!name) return;
    const cat = await createCategory(name);
    setCategories((prev) => [...prev, cat]);
  };

  const handleCreateSubCategory = async (parentId: string) => {
    const name = newSubCategoryName.trim();
    setNewSubCategoryName("");
    setShowAddSubCategory(null);
    if (!name) return;
    const cat = await createCategory(name, parentId);
    setCategories((prev) => [...prev, cat]);
  };

  const startRename = (cat: DbCategory) => {
    setEditingCategoryId(cat.id);
    setEditingCategoryName(cat.name);
  };

  const handleRenameCategory = async (id: string) => {
    const name = editingCategoryName.trim();
    setEditingCategoryId(null);
    if (!name) return;
    setCategories((prev) => prev.map((c) => (c.id === id ? { ...c, name } : c)));
    await renameCategory(id, name);
  };

  const handleDeleteCategory = async (id: string) => {
    // Collect the category + all its children so local state stays consistent
    const childIds = categories.filter((c) => c.parentId === id).map((c) => c.id);
    const allIds = [id, ...childIds];
    setCategories((prev) => prev.filter((c) => !allIds.includes(c.id)));
    setSongs((prev) => prev.map((s) => ({ ...s, categoryIds: s.categoryIds.filter((cid) => !allIds.includes(cid)) })));
    if (selectedCategoryId && allIds.includes(selectedCategoryId)) setSelectedCategoryId(null);
    await deleteCategory(id); // DB cascade removes children automatically
  };

  const askDeleteCategory = (cat: DbCategory) => {
    const childIds = categories.filter((c) => c.parentId === cat.id).map((c) => c.id);
    const songCount = songs.filter((sg) => sg.categoryIds.includes(cat.id) || childIds.some((cid) => sg.categoryIds.includes(cid))).length;
    if (childIds.length === 0 && songCount === 0) { handleDeleteCategory(cat.id); return; }
    setConfirmDeleteCategory({ id: cat.id, name: cat.name, subCount: childIds.length, songCount });
  };

  // ── Drag and drop ────────────────────────────────────────────────────────────
  const handleDragStart = (e: React.DragEvent, songId: string) => {
    e.dataTransfer.setData("songId", songId);
    e.dataTransfer.effectAllowed = "move";
    setDragSongId(songId);

    // Replace the default (full-width row) ghost with a compact pill so the
    // cursor sits at the left edge — much less distance to drag to the sidebar.
    const song = songs.find((s) => s.id === songId);
    const ghost = document.createElement("div");
    ghost.textContent = song ? `${song.title}` : "Song";
    ghost.style.cssText = [
      "position:fixed", "top:-999px", "left:-999px",
      "background:#1c1917", "color:#faf6ee",
      "padding:5px 12px", "border-radius:8px",
      "font-size:13px", "font-family:sans-serif",
      "white-space:nowrap", "pointer-events:none",
      "box-shadow:0 2px 8px rgba(0,0,0,0.25)",
    ].join(";");
    document.body.appendChild(ghost);
    // xOffset=8 keeps cursor just inside the left edge; yOffset centres vertically
    e.dataTransfer.setDragImage(ghost, 8, 16);
    setTimeout(() => document.body.removeChild(ghost), 0);
  };

  const handleDragEnd = () => {
    setDragSongId(null);
    setDragOverCategoryId(null);
    setDragOverSongId(null);
  };

  // Reorder songs — works for "All Songs" (selectedCategoryId === null) and named categories
  const handleDropOnSong = (e: React.DragEvent, targetSongId: string) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOverSongId(null);
    const sourceSongId = e.dataTransfer.getData("songId");
    if (!sourceSongId || sourceSongId === targetSongId) return;

    if (selectedCategoryId === null) {
      // All Songs — compute the new order, update state and persist in one go
      const fromIdx = songs.findIndex((s) => s.id === sourceSongId);
      const toIdx = songs.findIndex((s) => s.id === targetSongId);
      if (fromIdx === -1 || toIdx === -1) return;
      const reordered = [...songs];
      const [moved] = reordered.splice(fromIdx, 1);
      reordered.splice(toIdx, 0, moved);
      setSongs(reordered);
      reorderAllSongs(reordered.map((s) => s.id))
        .then(() => showToast("Sort order saved"))
        .catch((err) => showToast(`Failed: ${err?.message ?? "unknown error"}`));
    } else {
      // Named category — use category's songIds as source of truth
      const cat = categories.find((c) => c.id === selectedCategoryId);
      if (!cat) return;

      const currentOrder = [...cat.songIds];
      const fromIdx = currentOrder.indexOf(sourceSongId);
      const toIdx = currentOrder.indexOf(targetSongId);
      if (fromIdx === -1 || toIdx === -1) return;

      const [moved] = currentOrder.splice(fromIdx, 1);
      currentOrder.splice(toIdx, 0, moved);

      setCategories((cats) => cats.map((c) =>
        c.id === selectedCategoryId ? { ...c, songIds: currentOrder } : c
      ));

      reorderSongsInCategory(selectedCategoryId, currentOrder)
        .then(() => showToast("Sort order saved"))
        .catch((err) => showToast(`Failed: ${err?.message ?? "unknown error"}`));
    }
  };

  const handleDrop = async (e: React.DragEvent, categoryId: string) => {
    e.preventDefault();
    const songId = e.dataTransfer.getData("songId");
    setDragSongId(null);
    setDragOverCategoryId(null);
    if (!songId) return;
    const song = songs.find((s) => s.id === songId);
    if (!song || song.categoryIds.includes(categoryId)) return;
    setSongs((prev) =>
      prev.map((s) => (s.id === songId ? { ...s, categoryIds: [...s.categoryIds, categoryId] } : s))
    );
    setCategories((prev) =>
      prev.map((c) => (c.id === categoryId ? { ...c, songIds: [...c.songIds, songId] } : c))
    );
    await addSongToCategory(categoryId, songId);
  };

  const toggleInSetlist = async (songId: string, setlistId: string) => {
    const song = songs.find((s) => s.id === songId);
    if (!song) return;
    if (song.categoryIds.includes(setlistId)) { await handleRemoveFromCategory(songId, setlistId); return; }
    setSongs((prev) => prev.map((s) => (s.id === songId ? { ...s, categoryIds: [...s.categoryIds, setlistId] } : s)));
    setCategories((prev) => prev.map((c) => (c.id === setlistId ? { ...c, songIds: [...c.songIds, songId] } : c)));
    await addSongToCategory(setlistId, songId);
  };

  /** Swaps a song with the one before or after it in the setlist on screen. */
  const moveInSetlist = (songId: string, otherId: string) => {
    const cat = categories.find((c) => c.id === selectedCategoryId);
    if (!cat) return;
    const order = [...cat.songIds];
    const a = order.indexOf(songId), b = order.indexOf(otherId);
    if (a < 0 || b < 0) return;
    [order[a], order[b]] = [order[b], order[a]];
    setCategories((cats) => cats.map((c) => (c.id === cat.id ? { ...c, songIds: order } : c)));
    reorderSongsInCategory(cat.id, order).catch((err) => showToast(`Failed: ${err?.message ?? "unknown error"}`));
  };

  const moveCategoryStep = (catId: string, direction: "up" | "down") => {
    const parentId = categories.find((c) => c.id === catId)?.parentId ?? null;
    const siblings = categories.filter((c) => c.parentId === parentId);
    const idx = siblings.findIndex((c) => c.id === catId);
    const newIdx = direction === "up" ? idx - 1 : idx + 1;
    if (newIdx < 0 || newIdx >= siblings.length) return;
    handleCatReorder(catId, siblings[newIdx].id);
  };

  const handleCatReorder = (fromId: string, toId: string) => {
    if (fromId === toId) return;
    setCategories((prev) => {
      const next = [...prev];
      const fromIdx = next.findIndex((c) => c.id === fromId);
      const toIdx = next.findIndex((c) => c.id === toId);
      if (fromIdx === -1 || toIdx === -1) return prev;
      const [moved] = next.splice(fromIdx, 1);
      next.splice(toIdx, 0, moved);
      return next;
    });
    // Compute new order outside the updater and persist it
    const next = [...categories];
    const fromIdx = next.findIndex((c) => c.id === fromId);
    const toIdx = next.findIndex((c) => c.id === toId);
    if (fromIdx === -1 || toIdx === -1) return;
    const [moved] = next.splice(fromIdx, 1);
    next.splice(toIdx, 0, moved);
    reorderCategories(next.map((c) => c.id));
  };

  const handleRemoveFromCategory = async (songId: string, categoryId: string) => {
    setSongs((prev) =>
      prev.map((s) => (s.id === songId ? { ...s, categoryIds: s.categoryIds.filter((id) => id !== categoryId) } : s))
    );
    setCategories((prev) =>
      prev.map((c) => (c.id === categoryId ? { ...c, songIds: c.songIds.filter((id) => id !== songId) } : c))
    );
    await removeSongFromCategory(categoryId, songId);
  };

  // ── Filtering ────────────────────────────────────────────────────────────────
  // When a parent category is selected, also include songs from its subcategories
  const selectedChildIds = selectedCategoryId
    ? categories.filter((c) => c.parentId === selectedCategoryId).map((c) => c.id)
    : [];

  const filtered = songs
    .filter((s) => {
      if (selectedCategoryId) {
        const inSelected = s.categoryIds.includes(selectedCategoryId);
        const inChild = selectedChildIds.some((id) => s.categoryIds.includes(id));
        if (!inSelected && !inChild) return false;
      }
      const q = search.toLowerCase();
      return !q || s.title.toLowerCase().includes(q) || (s.artist ?? "").toLowerCase().includes(q);
    })
    .sort((a, b) => {
      // No sort active — natural order (drag order for named categories, server order otherwise)
      if (!sortBy) {
        if (selectedCategoryId) {
          const cat = categories.find((c) => c.id === selectedCategoryId);
          if (cat) {
            return (cat.songIds.indexOf(a.id) ?? 999) - (cat.songIds.indexOf(b.id) ?? 999);
          }
        }
        return 0;
      }
      if (sortBy === "title")  return a.title.localeCompare(b.title);
      // Songs without an artist last, not first.
      if (sortBy === "artist") return (a.artist || "\uffff").localeCompare(b.artist || "\uffff") || a.title.localeCompare(b.title);
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });

  // Play mode steps through the list that is on screen — a setlist in its
  // order, or all songs as sorted and searched — so opening a song from here
  // gives it a "next". Locked songs are left out: they cannot be opened.
  const queueSignature = `${selectedCategoryId ?? "all"}|${filtered.map((s) => (lockedSongIds.has(s.id) ? "" : s.id)).join(",")}`;
  useEffect(() => {
    savePlayQueue({
      label: selectedCategoryId ? (categories.find((c) => c.id === selectedCategoryId)?.name ?? "this setlist") : "All songs",
      items: filtered
        .filter((s) => !lockedSongIds.has(s.id))
        .map((s) => ({
          id: s.id,
          title: s.title || "Untitled song",
          url: playUrl(s),
        })),
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queueSignature]);

  const selectedCategory = selectedCategoryId ? categories.find((c) => c.id === selectedCategoryId) ?? null : null;

  const songKeys = useMemo(
    () => new Map(songs.map((s) => [s.id, songKey((s.lines ?? []) as SongLine[], s.semitones ?? 0)])),
    [songs],
  );

  // Cards wear their song's own typefaces.
  useEffect(() => {
    if (viewMode === "grid" && !selectedCategoryId) songs.forEach((s) => { if (s.style) loadStyleFonts(s.style); });
  }, [songs, viewMode, selectedCategoryId]);

  // A setlist is a running order, and is always shown as one.
  const asCards = viewMode === "grid" && !selectedCategoryId;
  const firstToPlay = filtered.find((s) => !lockedSongIds.has(s.id));
  const topSetlists = categories.filter((c) => !c.parentId);
  // An order made by hand can only be changed while all of it is on screen.
  const canReorder = isLoggedIn && !sortBy && !search;

  /** What a card and a row have in common. */
  const partsOf = (song: Song, idx: number) => {
    const locked = lockedSongIds.has(song.id);
    const prev = filtered[idx - 1], next = filtered[idx + 1];
    const ownOrder = selectedCategory && selectedCategory.songIds.includes(song.id) && canReorder;
    return {
      song,
      songKey: songKeys.get(song.id) ?? null,
      setlists: categories,
      onLocked: locked ? () => setShowUpgradeModal(true) : undefined,
      faded: dragSongId === song.id,
      drag: {
        draggable: isLoggedIn && !locked,
        onDragStart: (e: React.DragEvent) => { if (!locked) handleDragStart(e, song.id); },
        onDragEnd: handleDragEnd,
      },
      menu: (
        <SongMenu
          song={song}
          setlists={isLoggedIn && !locked ? categories : []}
          onSetlist={(id) => toggleInSetlist(song.id, id)}
          onDuplicate={song.source === "db" && !locked && duplicatingId !== song.id ? () => handleDuplicate(song) : undefined}
          withEdit={!locked && !asCards}
          onDelete={() => setConfirmDelete({ id: song.id, title: song.title, source: song.source })}
          onMove={ownOrder ? {
            up: prev && selectedCategory.songIds.includes(prev.id) ? () => moveInSetlist(song.id, prev.id) : undefined,
            down: next && selectedCategory.songIds.includes(next.id) ? () => moveInSetlist(song.id, next.id) : undefined,
          } : undefined}
        />
      ),
    };
  };

  return (
    <div className={`${LANDING_FONTS} font-sans min-h-screen bg-paper text-ink flex flex-col`}>

      {/* Header */}
      <header className="bg-paper border-b border-rule px-4 sm:px-6 h-16 flex items-center gap-3 shrink-0">
        {isLoggedIn && (
          <button
            onClick={() => { setSidebarSlides(true); setSidebarOpen((o) => !o); }}
            className="p-1.5 rounded-md text-stone-500 hover:text-ink hover:bg-ink/5 transition-colors shrink-0"
            title={sidebarOpen ? "Hide sidebar" : "Show sidebar"}
            aria-label={sidebarOpen ? "Hide sidebar" : "Show sidebar"}
          >
            <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5">
              <path d="M3 18h18v-2H3v2Zm0-5h18v-2H3v2Zm0-7v2h18V6H3Z"/>
            </svg>
          </button>
        )}
        <Link href="/" aria-label="ChordSheetMaker — home"><Wordmark className="text-[1.2rem] sm:text-2xl" /></Link>
        <div className="flex-1" />
        {isLoggedIn && songLimit !== null && (
          <Link
            href="/pricing"
            className="inline-flex items-center text-sm font-semibold bg-ink text-paper hover:bg-chord px-4 h-10 rounded-full transition-colors whitespace-nowrap"
            title="Go unlimited — start a 7-day free trial"
          >
            Upgrade
          </Link>
        )}
        {isLoggedIn
          ? <UserMenu userName={userName} userImage={userImage} tone="paper" />
          : (
            <div className="flex items-center gap-3">
              {/* Returning users need a visible way in — the pill alone reads as signup-only */}
              <Link
                href="/login?next=/songs"
                className="text-sm text-stone-600 hover:text-ink transition-colors whitespace-nowrap"
              >
                Sign in
              </Link>
              <Link
                href="/login?next=/songs&from=save"
                className="inline-flex items-center gap-1.5 text-sm font-semibold bg-ink text-paper hover:bg-chord px-4 h-10 rounded-full transition-colors whitespace-nowrap"
              >
                Sign up free
              </Link>
            </div>
          )
        }
      </header>

      <div className="flex flex-1 relative">
        {isLoggedIn && (<>
        {/* Mobile backdrop */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 z-30 bg-black/50 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

        {/* Sidebar — full-screen overlay on mobile, inline on desktop */}
        <aside className={`shrink-0 bg-paper-deep border-r border-rule flex flex-col py-3 overflow-hidden ${sidebarSlides ? "transition-all duration-200" : ""}
          ${sidebarOpen
            ? "fixed inset-0 z-40 w-full overflow-y-auto overscroll-contain lg:relative lg:inset-auto lg:z-auto lg:w-64 xl:lg:w-80 lg:overflow-hidden"
            : "w-0 py-0 border-r-0 lg:w-0"
          }`}>
            {/* Mobile close button */}
            <div className="lg:hidden flex items-center justify-between px-4 pb-3 border-b border-rule mb-1">
              <span className="font-display text-xl font-medium">Library</span>
              <button
                onClick={() => setSidebarOpen(false)}
                className="w-8 h-8 flex items-center justify-center rounded-full text-stone-600 hover:text-ink hover:bg-ink/5 transition-colors"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>

            <button
              onClick={() => selectCategory(null)}
              className={`flex items-center gap-2 pl-3 pr-3 py-2.5 text-[15px] w-full text-left transition-colors border-l-4 ${
                selectedCategoryId === null
                  ? "bg-white text-ink font-semibold border-l-ink"
                  : "text-stone-600 hover:bg-ink/5 border-l-transparent"
              }`}
            >
              <span className="w-2 h-2 rounded-full shrink-0 bg-ink/30" />
              <span className="flex-1">All songs</span>
              <span className="text-[13px] tabular-nums text-stone-500 shrink-0">{songs.length}</span>
            </button>

            <div className="flex items-center gap-2 px-4 pt-3 pb-1">
              <span className="text-sm font-semibold text-stone-600">Setlists &amp; collections</span>
            </div>


            <div className="flex-1 overflow-y-auto overscroll-contain pb-2">
              {/* Render parent categories, each followed by their subcategories */}
              {categories.filter((c) => !c.parentId).map((cat) => {
                const children = categories.filter((c) => c.parentId === cat.id);
                // Count: songs directly in parent + songs in any child
                const allChildIds = children.map((c) => c.id);
                const totalCount = songs.filter((s) =>
                  s.categoryIds.includes(cat.id) || allChildIds.some((cid) => s.categoryIds.includes(cid))
                ).length;

                return (
                  <div key={cat.id}>
                    {/* Parent category row */}
                    <div
                      data-cat-id={cat.id}
                      onDragOver={(e) => {
                        e.preventDefault();
                        if (dragCatId && dragCatId !== cat.id) { setDragOverCatReorderId(cat.id); return; }
                        setDragOverCategoryId(cat.id);
                      }}
                      onDragLeave={(e) => {
                        if (!e.currentTarget.contains(e.relatedTarget as Node)) {
                          setDragOverCategoryId(null);
                          setDragOverCatReorderId(null);
                        }
                      }}
                      onDrop={(e) => {
                        if (dragCatId) { handleCatReorder(dragCatId, cat.id); setDragCatId(null); setDragOverCatReorderId(null); return; }
                        handleDrop(e, cat.id);
                      }}
                      className={`group relative flex items-center gap-1 pl-3 pr-3 transition-all duration-100 border-l-4 ${
                        dragSongId ? "py-3.5" : "py-2"
                      } ${
                        dragOverCatReorderId === cat.id
                          ? "bg-white ring-2 ring-inset ring-ink/30 border-l-transparent"
                          : dragOverCategoryId === cat.id
                          ? "bg-chord/10 ring-2 ring-inset ring-chord border-l-transparent"
                          : dragSongId
                          ? "bg-paper ring-1 ring-inset ring-ink/10 border-l-transparent"
                          : dragCatId === cat.id
                          ? "opacity-40 border-l-transparent"
                          : selectedCategoryId === cat.id
                          ? "bg-white border-l-ink"
                          : "hover:bg-ink/5 border-l-transparent"
                      }`}
                    >
                      {editingCategoryId === cat.id ? (
                        <input autoFocus value={editingCategoryName}
                          onChange={(e) => setEditingCategoryName(e.target.value)}
                          onKeyDown={(e) => { if (e.key === "Enter") handleRenameCategory(cat.id); if (e.key === "Escape") setEditingCategoryId(null); }}
                          onBlur={() => handleRenameCategory(cat.id)}
                          className="flex-1 text-sm bg-white border border-ink/40 rounded px-2 py-0.5 outline-none min-w-0 text-ink placeholder:text-stone-400"
                        />
                      ) : (
                        <>
                          {/* Category drag handle — desktop only */}
                          <span
                            draggable
                            onDragStart={(e) => { e.stopPropagation(); e.dataTransfer.effectAllowed = "move"; setDragCatId(cat.id); }}
                            onDragEnd={() => { setDragCatId(null); setDragOverCatReorderId(null); }}
                            className="hidden sm:block absolute left-0 top-1/2 -translate-y-1/2 w-3 text-center text-stone-400 hover:text-stone-700 opacity-0 group-hover:opacity-100 cursor-grab active:cursor-grabbing transition-all select-none text-[11px] leading-none"
                            title="Drag to reorder"
                          >⠿</span>
                          {/* ▲ ▼ reorder pill — mobile only (no drag on touch).
                              Joined buttons with real tap areas; arrows that
                              can't move further are dimmed and inert. */}
                          {(() => {
                            const sibs = categories.filter((c) => (c.parentId ?? null) === (cat.parentId ?? null));
                            const idx = sibs.findIndex((c) => c.id === cat.id);
                            return (
                              <span className="hidden max-sm:flex pointer-coarse:flex flex-col shrink-0 mr-1 rounded-lg overflow-hidden border border-ink/15 bg-white">
                                <button
                                  onClick={(e) => { e.stopPropagation(); moveCategoryStep(cat.id, "up"); }}
                                  disabled={idx <= 0}
                                  className="text-stone-500 active:bg-ink/10 active:text-ink transition-colors px-1.5 pt-1.5 pb-1 disabled:opacity-20"
                                  title="Move up"
                                  aria-label={`Move ${cat.name} up`}
                                >
                                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" />
                                  </svg>
                                </button>
                                <span className="h-px bg-ink/10" />
                                <button
                                  onClick={(e) => { e.stopPropagation(); moveCategoryStep(cat.id, "down"); }}
                                  disabled={idx >= sibs.length - 1}
                                  className="text-stone-500 active:bg-ink/10 active:text-ink transition-colors px-1.5 pt-1 pb-1.5 disabled:opacity-20"
                                  title="Move down"
                                  aria-label={`Move ${cat.name} down`}
                                >
                                  <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth="2.5" viewBox="0 0 24 24">
                                    <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
                                  </svg>
                                </button>
                              </span>
                            );
                          })()}
                          <button
                            onClick={() => selectCategory(cat.id === selectedCategoryId ? null : cat.id)}
                            onDoubleClick={() => startRename(cat)}
                            className={`flex-1 flex items-center gap-2 text-left text-sm min-w-0 ${selectedCategoryId === cat.id ? "text-ink font-semibold" : "text-stone-600"}`}
                            title="Double-click to rename"
                          >
                            <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: setlistTone(cat.id, categories) }} />
                            <span className="truncate">{cat.name}</span>
                            {children.length > 0 && (
                              <span
                                role="button"
                                tabIndex={0}
                                onClick={(e) => { e.stopPropagation(); toggleCollapse(cat.id); }}
                                onDoubleClick={(e) => e.stopPropagation()}
                                onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); e.stopPropagation(); toggleCollapse(cat.id); } }}
                                className="shrink-0 -ml-1 rounded text-stone-400 hover:text-ink hover:bg-ink/5 transition-colors"
                                title={collapsedCategories.has(cat.id) ? "Show the lists inside" : "Hide the lists inside"}
                                aria-label={collapsedCategories.has(cat.id) ? `Show the lists inside ${cat.name}` : `Hide the lists inside ${cat.name}`}
                              >
                                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className={`w-4 h-4 transition-transform duration-150 ${collapsedCategories.has(cat.id) ? "-rotate-90" : ""}`} aria-hidden><path d="M7 10l5 5 5-5H7Z"/></svg>
                              </span>
                            )}
                          </button>
                        </>
                      )}
                      {/* Add subcategory */}
                      <button onClick={() => { setShowAddSubCategory(cat.id); setNewSubCategoryName(""); }}
                        className="opacity-0 group-hover:opacity-100 pointer-coarse:opacity-100 pointer-coarse:p-1.5 text-stone-400 hover:text-ink transition-opacity shrink-0 ml-0.5"
                        title="Add a list inside this one">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-3.5 h-3.5"><path d="M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2Z"/></svg>
                      </button>
                      {/* Rename */}
                      <button onClick={() => startRename(cat)}
                        className="opacity-0 group-hover:opacity-100 pointer-coarse:opacity-100 pointer-coarse:p-1.5 text-stone-400 hover:text-ink transition-opacity shrink-0"
                        title="Rename">
                        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-3.5 h-3.5"><path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25Zm17.71-10.08a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83Z"/></svg>
                      </button>
                      {/* Delete */}
                      <button onClick={() => askDeleteCategory(cat)}
                        className="opacity-0 group-hover:opacity-100 pointer-coarse:opacity-100 pointer-coarse:px-2 pointer-coarse:py-1 text-stone-400 hover:text-red-600 transition-opacity shrink-0 text-base leading-none"
                        title="Delete">×</button>
                      <span className="text-[13px] tabular-nums text-stone-500 shrink-0 min-w-[1.25rem] text-right">{totalCount}</span>
                    </div>

                    {/* Subcategory rows + add input — wrapped in a tree-line container */}
                    {!collapsedCategories.has(cat.id) && (children.length > 0 || showAddSubCategory === cat.id) && (
                      <div className="ml-[19px] border-l border-ink/15 mb-2">
                        {children.map((sub) => (
                          <div key={sub.id}
                            onDragOver={(e) => { e.preventDefault(); setDragOverCategoryId(sub.id); }}
                            onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragOverCategoryId(null); }}
                            onDrop={(e) => handleDrop(e, sub.id)}
                            className={`group flex items-center gap-1 pl-4 pr-3 transition-all duration-100 ${
                              dragSongId ? "py-2" : "py-1"
                            } ${
                              dragOverCategoryId === sub.id
                                ? "bg-chord/10 ring-2 ring-inset ring-chord"
                                : dragSongId
                                ? "bg-paper ring-1 ring-inset ring-ink/10"
                                : selectedCategoryId === sub.id
                                ? "bg-white"
                                : "hover:bg-ink/5"
                            }`}
                          >
                            {editingCategoryId === sub.id ? (
                              <input autoFocus value={editingCategoryName}
                                onChange={(e) => setEditingCategoryName(e.target.value)}
                                onKeyDown={(e) => { if (e.key === "Enter") handleRenameCategory(sub.id); if (e.key === "Escape") setEditingCategoryId(null); }}
                                onBlur={() => handleRenameCategory(sub.id)}
                                className="flex-1 text-xs bg-white border border-ink/40 rounded px-2 py-0.5 outline-none min-w-0 text-ink placeholder:text-stone-400"
                              />
                            ) : (
                              <button
                                onClick={() => selectCategory(sub.id === selectedCategoryId ? null : sub.id)}
                                onDoubleClick={() => startRename(sub)}
                                className={`flex-1 flex items-center gap-1.5 text-left text-xs truncate min-w-0 ${selectedCategoryId === sub.id ? "text-ink font-semibold" : "text-stone-600"}`}
                                title="Double-click to rename"
                              >
                                <span className="w-2 h-2 rounded-full shrink-0" style={{ background: setlistTone(sub.id, categories) }} />
                                {sub.name}
                              </button>
                            )}
                            {/* Rename */}
                            <button onClick={() => startRename(sub)}
                              className="opacity-0 group-hover:opacity-100 pointer-coarse:opacity-100 pointer-coarse:p-1.5 text-stone-400 hover:text-ink transition-opacity shrink-0"
                              title="Rename">
                              <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-3 h-3"><path d="M3 17.25V21h3.75L17.81 9.94l-3.75-3.75L3 17.25Zm17.71-10.08a1 1 0 0 0 0-1.41l-2.34-2.34a1 1 0 0 0-1.41 0l-1.83 1.83 3.75 3.75 1.83-1.83Z"/></svg>
                            </button>
                            {/* Delete */}
                            <button onClick={() => askDeleteCategory(sub)}
                              className="opacity-0 group-hover:opacity-100 pointer-coarse:opacity-100 pointer-coarse:px-2 pointer-coarse:py-1 text-stone-400 hover:text-red-600 transition-opacity shrink-0 text-base leading-none"
                              title="Delete">×</button>
                            <span className="text-[13px] tabular-nums text-stone-500 shrink-0 min-w-[1.25rem] text-right">{sub.songIds.length}</span>
                          </div>
                        ))}

                        {/* Add subcategory input */}
                        {showAddSubCategory === cat.id && (
                        <div className="pl-3 pr-3 py-1">
                          <input autoFocus value={newSubCategoryName}
                            onChange={(e) => setNewSubCategoryName(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === "Enter") handleCreateSubCategory(cat.id);
                              if (e.key === "Escape") { setShowAddSubCategory(null); setNewSubCategoryName(""); }
                            }}
                            onBlur={() => { if (newSubCategoryName.trim()) handleCreateSubCategory(cat.id); else setShowAddSubCategory(null); }}
                            placeholder="Name…"
                            className="w-full text-xs bg-white border border-ink/40 rounded px-2 py-1 outline-none text-ink placeholder:text-stone-400"
                        />
                        </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}

              {/* Add category row */}
              {showAddCategory ? (
                <div className="pl-3 pr-4 py-1.5 mt-1">
                  <input autoFocus value={newCategoryName}
                    onChange={(e) => setNewCategoryName(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleCreateCategory();
                      if (e.key === "Escape") { setShowAddCategory(false); setNewCategoryName(""); }
                    }}
                    onBlur={() => { if (newCategoryName.trim()) handleCreateCategory(); else setShowAddCategory(false); }}
                    placeholder="Setlist name…"
                    className="w-full text-sm bg-white border border-ink/40 rounded px-2 py-1 outline-none text-ink placeholder:text-stone-400"
                  />
                </div>
              ) : (
                <button onClick={() => setShowAddCategory(true)}
                  className="flex items-center gap-2 w-full pl-3 pr-3 py-2.5 text-[15px] text-stone-600 hover:text-ink hover:bg-ink/5 transition-colors border-l-4 border-l-transparent mt-1"
                >
                  <span className="w-2 shrink-0 flex items-center justify-center text-base leading-none" aria-hidden>+</span>
                  Add a setlist
                </button>
              )}

            </div>
        </aside>
        </>)}

        {/* Main content */}
        <main className="flex-1 min-w-0 px-4 sm:px-8 pb-24">
          {loading ? (
            <div className="flex items-center justify-center" style={{ height: "60vh" }}>
              {/* The same rising notes as the wait for an AI import. */}
              <WorkingNotes title="Loading your songs…" />
            </div>
          ) : (
          <div className={COLUMN}>
            {/* Guest song import banner — shown to logged-in users who have orphaned localStorage songs */}
            {isLoggedIn && typeof window !== "undefined" && !sessionStorage.getItem("guestImportSnoozed") && (
              <GuestImportBanner
                key={importBannerKey}
                onImported={() => {
                  setImportBannerKey((k) => k + 1);
                  // Re-fetch songs from DB so the newly imported songs appear
                  fetchSongs().then((db) =>
                    setSongs(db.map((s) => ({ ...s, categoryIds: s.categoryIds ?? [], source: "db" as const })))
                  );
                }}
              />
            )}

            {songs.length === 0 ? <EmptyLibrary signedIn={isLoggedIn} /> : (<>
            {/* ── One notice at a time, the most pressing first ── */}
            {atLimit ? (
              <Notice
                title={lockedSongIds.size > 0 ? `${lockedSongIds.size} ${lockedSongIds.size === 1 ? "song is" : "songs are"} locked` : `Your ${songLimit} free songs are in use`}
                action={<button type="button" onClick={() => setShowUpgradeModal(true)} className={BTN_MAIN}>Get unlimited songs</button>}
              >
                {lockedSongIds.size > 0
                  ? <>The free plan keeps {songLimit} songs open. Pro opens all of them, and nothing has been deleted.</>
                  : <>To add another, go Pro. The first 7 days are free.</>}
              </Notice>
            ) : !isLoggedIn ? (
              <Notice
                title="Your songs are saved in this browser only"
                action={<Link href="/login?next=/songs&from=save" className={BTN_MAIN}>Create free account</Link>}
              >
                A free account keeps them safe, opens them on your other devices and gives you setlists.
              </Notice>
            ) : !categoriesTipDismissed && songs.length >= 3 && categories.length === 0 ? (
              <Notice
                title="Playing a gig, or practising a set?"
                action={(
                  <button type="button" className={BTN_MAIN} onClick={() => { trackCategoriesTip("clicked"); dismissTip(); setSidebarOpen(true); setShowAddCategory(true); }}>
                    Make a setlist
                  </button>
                )}
                onDismiss={() => { trackCategoriesTip("dismissed"); dismissTip(); }}
              >
                Put songs in order in a setlist, press play, and the next one is always a tap away.
              </Notice>
            ) : null}

            {/* ── What is on screen, and the main thing to do with it ── */}
            <div className="flex flex-wrap items-center gap-x-4 gap-y-4 pt-8">
              <h1 className="flex min-w-0 flex-1 basis-48 items-baseline gap-3 font-display text-[2rem] font-medium leading-tight tracking-[-0.022em] sm:text-[2.75rem]">
                <span className="line-clamp-2 [overflow-wrap:anywhere]">{selectedCategory ? selectedCategory.name : "Your songs"}</span>
                <span className="shrink-0 font-sans text-base font-normal tracking-normal text-stone-600">
                  {isLoggedIn && songLimit !== null && !selectedCategory && !search && !atLimit
                    ? `${songs.length} of ${songLimit} free`
                    : `${filtered.length} ${filtered.length === 1 ? "song" : "songs"}`}
                </span>
              </h1>
              {selectedCategory ? (
                <>
                  <button type="button" onClick={() => setAddingSongs(true)} className={BTN_LINE}>Add songs</button>
                  {firstToPlay && (
                    <Link href={playUrl(firstToPlay)} className={BTN_MAIN}>
                      <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4" aria-hidden><path d="M6.5 3.9v12.2a.9.9 0 0 0 1.4.75l9-6.1a.9.9 0 0 0 0-1.5l-9-6.1a.9.9 0 0 0-1.4.75z" /></svg>
                      Play setlist
                    </Link>
                  )}
                </>
              ) : atLimit ? (
                <button type="button" onClick={() => setShowUpgradeModal(true)} className={BTN_LINE} title={`Free plan limit: ${songLimit} songs`}>New song</button>
              ) : (
                <Link href="/editor/new" className={BTN_MAIN}>New song</Link>
              )}
            </div>

            {/* On a small screen the setlists are behind the menu button, so the
                way to them is here as well. */}
            {isLoggedIn && topSetlists.length > 0 && (
              <nav aria-label="Setlists" className="-mx-4 mt-5 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] sm:-mx-8 sm:px-8 lg:hidden">
                {[{ id: null, name: "All songs" }, ...topSetlists].map((c) => (
                  <button
                    key={c.id ?? "all"} type="button" aria-pressed={selectedCategoryId === c.id} onClick={() => selectCategory(c.id)}
                    className={`flex h-10 shrink-0 items-center gap-2 rounded-full border px-4 text-[15px] ${selectedCategoryId === c.id ? "border-ink bg-ink text-paper" : "border-rule bg-white text-ink"}`}
                  >
                    {c.id && <span className="h-2.5 w-2.5 rounded-full" style={{ background: setlistTone(c.id, categories) }} />}
                    {c.name}
                  </button>
                ))}
              </nav>
            )}

            {/* ── Finding ── */}
            <div className="sticky top-0 z-20 -mx-4 mt-3 flex items-center gap-2 bg-paper/95 px-4 py-3 backdrop-blur sm:-mx-8 sm:gap-3 sm:px-8">
              <div className="relative min-w-0 flex-1 sm:max-w-sm">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-stone-500" aria-hidden><circle cx="11" cy="11" r="7" /><path d="m20 20-3.8-3.8" /></svg>
                <input
                  ref={searchRef}
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key !== "Escape") return;
                    if (search) setSearch(""); else e.currentTarget.blur();
                  }}
                  placeholder={selectedCategory ? "Search this setlist" : "Search your songs"}
                  aria-label="Search your songs"
                  className="peer h-11 w-full rounded-full border border-rule bg-white pl-11 pr-10 outline-none transition-[border-color,box-shadow] placeholder:text-stone-500 focus:border-chord focus:ring-2 focus:ring-chord/20"
                />
                {search ? (
                  <button onClick={() => { setSearch(""); searchRef.current?.focus(); }} aria-label="Clear the search" className="absolute right-1.5 top-1/2 grid h-8 w-8 -translate-y-1/2 cursor-pointer place-items-center rounded-full text-stone-600 hover:bg-ink/5 hover:text-ink">
                    <svg className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" viewBox="0 0 24 24" aria-hidden><path d="M6 18 18 6M6 6l12 12" /></svg>
                  </button>
                ) : (
                  /* The key that jumps here. Only where there is a keyboard to press it on. */
                  <kbd aria-hidden className="pointer-events-none absolute right-3.5 top-1/2 hidden h-6 min-w-6 -translate-y-1/2 items-center justify-center rounded-md border border-rule bg-paper px-1 text-[13px] text-stone-600 peer-focus:opacity-0 pointer-fine:flex">/</kbd>
                )}
              </div>
              {!selectedCategory && (
                <>
                  <span className="hidden flex-1 sm:block" />
                  <label className="relative shrink-0">
                    <span className="sr-only">Sort by</span>
                    <select value={sortBy ?? ""} onChange={(e) => setSortBy((e.target.value || null) as typeof sortBy)} className="h-11 w-11 cursor-pointer appearance-none rounded-full border border-rule bg-white text-[15px] text-transparent outline-none focus-visible:ring-2 focus-visible:ring-chord/40 sm:w-auto sm:pl-4 sm:pr-10 sm:text-ink [&>option]:text-ink">
                      <option value="">{isLoggedIn ? "My order" : "Newest first"}</option>
                      {isLoggedIn && <option value="date">Last edited</option>}
                      <option value="title">Title</option>
                      <option value="artist">Artist</option>
                    </select>
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="pointer-events-none absolute right-3 top-1/2 h-5 w-5 -translate-y-1/2" aria-hidden><path d="M8 5v14m0 0-3-3m3 3 3-3M16 19V5m0 0-3 3m3-3 3 3" /></svg>
                  </label>
                  <div role="group" aria-label="Show as" className="flex h-11 shrink-0 items-center rounded-full border border-rule bg-white p-1">
                    {(["grid", "list"] as const).map((v) => (
                      <button key={v} type="button" onClick={() => chooseView(v)} aria-pressed={viewMode === v} aria-label={v === "grid" ? "Cards" : "List"} title={v === "grid" ? "Cards" : "List"} className={`grid h-9 w-9 cursor-pointer place-items-center rounded-full transition-colors sm:w-10 ${viewMode === v ? "bg-ink text-paper" : "text-stone-600 hover:text-ink"}`}>
                        <svg viewBox="0 0 24 24" fill="currentColor" className="h-[18px] w-[18px]" aria-hidden><path d={v === "grid" ? "M4 4h7v7H4V4Zm9 0h7v7h-7V4ZM4 13h7v7H4v-7Zm9 0h7v7h-7v-7Z" : "M4 5h16v3H4V5Zm0 5.5h16v3H4v-3ZM4 16h16v3H4v-3Z"} /></svg>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>

            {/* ── The songs ── */}
            {filtered.length === 0 ? (
              <div className="mx-auto max-w-md py-20 text-center">
                {search ? (
                  <>
                    <p className="font-display text-3xl font-medium tracking-[-0.02em] [overflow-wrap:anywhere]">Nothing matches &ldquo;{search}&rdquo;</p>
                    <p className="mb-6 mt-3 text-stone-600">Titles and artists are searched{selectedCategory ? <>, here in {selectedCategory.name} only</> : null}.</p>
                    <button type="button" onClick={() => { setSearch(""); searchRef.current?.focus(); }} className={BTN_LINE}>Clear the search</button>
                  </>
                ) : (
                  <>
                    <p className="font-display text-3xl font-medium tracking-[-0.02em]">Nothing in {selectedCategory?.name ?? "here"} yet</p>
                    <p className="mb-6 mt-3 text-stone-600">Pick the songs, put them in order, and play them one after the other.</p>
                    <button type="button" onClick={() => setAddingSongs(true)} className={BTN_MAIN}>Add songs</button>
                  </>
                )}
              </div>
            ) : asCards ? (
              <ul key={search} className="song-list-enter mt-3 grid grid-cols-[repeat(auto-fill,minmax(min(100%,17rem),1fr))] gap-x-5 gap-y-7">
                {filtered.map((song, idx) => <SongCard key={song.id} {...partsOf(song, idx)} />)}
              </ul>
            ) : (
              <ul key={`${selectedCategoryId}-${search}`} className="song-list-enter mt-2 space-y-1 sm:-mx-2">
                {filtered.map((song, idx) => {
                  const parts = partsOf(song, idx);
                  return (
                    <SongRow
                      key={song.id}
                      {...parts}
                      place={selectedCategory && !search ? idx + 1 : undefined}
                      showSetlists={!selectedCategory && categories.length > 0}
                      target={dragOverSongId === song.id}
                      drag={canReorder ? {
                        ...parts.drag,
                        onDragOver: (e) => { e.preventDefault(); if (dragSongId && dragSongId !== song.id) setDragOverSongId(song.id); },
                        onDragLeave: () => setDragOverSongId(null),
                        onDrop: (e) => handleDropOnSong(e, song.id),
                      } : parts.drag}
                    />
                  );
                })}
              </ul>
            )}
            </>)}
          </div>
          )}
        </main>
      </div>

      {addingSongs && selectedCategory && (
        <AddSongs
          setlist={selectedCategory}
          songs={songs.filter((s) => !lockedSongIds.has(s.id))}
          onToggle={(id) => toggleInSetlist(id, selectedCategory.id)}
          onClose={closeAddSongs}
        />
      )}

      {/* Upgrade modal */}
      {showUpgradeModal && (
        <div className={VEIL} onClick={() => setShowUpgradeModal(false)}>
          <div className={DIALOG} onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-chord/10 flex items-center justify-center shrink-0">
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor" className="w-5 h-5 text-chord">
                  <path d="M18 8h-1V6A5 5 0 0 0 7 6v2H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10a2 2 0 0 0-2-2Zm-6 9a2 2 0 1 1 0-4 2 2 0 0 1 0 4Zm3.1-9H8.9V6a3.1 3.1 0 0 1 6.2 0v2Z"/>
                </svg>
              </div>
              <div>
                <h2 className={DIALOG_TITLE}>You&apos;ve reached the free limit</h2>
                <p className="text-xs text-stone-500">{`Free includes ${songLimit} songs`}</p>
              </div>
            </div>
            <p className="text-sm text-stone-600 mb-5 leading-relaxed">
              {isLoggedIn
                ? <>Go Pro for <strong className="text-stone-800">unlimited songs, PDF export and sharing</strong>. Try it free for 7 days; you won&apos;t be charged today.</>
                : <>Create a free account to keep your songs, then go Pro for <strong className="text-stone-800">unlimited songs, PDF export and sharing</strong> — a 7-day free trial, no card charged today.</>}
            </p>
            <div className="flex gap-2">
              <button
                onClick={() => setShowUpgradeModal(false)}
                className={`flex-1 ${BTN_QUIET}`}
              >
                Not now
              </button>
              {isLoggedIn ? (
                <Link
                  href="/pricing"
                  className="flex-1 px-4 py-2 text-sm font-semibold bg-ink text-paper hover:bg-chord rounded-full transition-colors text-center"
                >
                  Start free trial →
                </Link>
              ) : (
                <Link
                  href="/login?next=/pricing&from=save"
                  className="flex-1 px-4 py-2 text-sm font-semibold bg-ink text-paper hover:bg-chord rounded-full transition-colors text-center"
                >
                  Create free account →
                </Link>
              )}
            </div>
            <p className="text-center text-[11px] text-stone-400 mt-3">No credit card charged today · cancel anytime</p>
          </div>
        </div>
      )}

      {/* Delete-category confirmation */}
      {confirmDeleteCategory && (
        <div className={VEIL} onClick={() => setConfirmDeleteCategory(null)}>
          <div role="alertdialog" aria-modal="true" aria-labelledby="delete-category-title" className={DIALOG} onClick={(e) => e.stopPropagation()}>
            <h2 id="delete-category-title" className={`${DIALOG_TITLE} mb-1.5`}>Delete setlist?</h2>
            <p className="text-sm text-stone-500 mb-5">
              <span className="font-medium text-stone-700">&ldquo;{confirmDeleteCategory.name}&rdquo;</span>
              {confirmDeleteCategory.subCount > 0 && <> and the {confirmDeleteCategory.subCount === 1 ? "list" : `${confirmDeleteCategory.subCount} lists`} inside it</>}
              {" "}will be removed. This cannot be undone.
              {confirmDeleteCategory.songCount > 0 && (
                <> The {confirmDeleteCategory.songCount === 1 ? "song" : `${confirmDeleteCategory.songCount} songs`} in it {confirmDeleteCategory.songCount === 1 ? "stays" : "stay"} in your library.</>
              )}
            </p>
            <div className="flex gap-2 justify-end">
              <button
                autoFocus
                onClick={() => setConfirmDeleteCategory(null)}
                className={BTN_QUIET}
              >
                Cancel
              </button>
              <button
                onClick={() => { handleDeleteCategory(confirmDeleteCategory.id); setConfirmDeleteCategory(null); }}
                className={BTN_DANGER}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete confirmation modal */}
      {confirmDelete && (
        <div className={VEIL} onClick={() => setConfirmDelete(null)}>
          <div role="alertdialog" aria-modal="true" aria-labelledby="delete-song-title" className={DIALOG} onClick={(e) => e.stopPropagation()}>
            <h2 id="delete-song-title" className={`${DIALOG_TITLE} mb-1.5`}>Delete song?</h2>
            <p className="text-sm text-stone-500 mb-5">
              <span className="font-medium text-stone-700">&ldquo;{confirmDelete.title || "Untitled song"}&rdquo;</span> will be permanently deleted. This cannot be undone.
            </p>
            <div className="flex gap-2 justify-end">
              <button
                autoFocus
                onClick={() => setConfirmDelete(null)}
                className={BTN_QUIET}
              >
                Cancel
              </button>
              <button
                onClick={() => { handleDelete(confirmDelete.id, confirmDelete.source); setConfirmDelete(null); }}
                className={BTN_DANGER}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      <ScrollToTop tone="ink" late />

      {/* Toast notification */}
      <div
        className={`fixed bottom-6 left-1/2 -translate-x-1/2 px-4 py-2 rounded-lg text-sm font-medium shadow-lg transition-all duration-300 pointer-events-none ${
          toast ? "opacity-100 translate-y-0 bg-ink text-paper" : "opacity-0 translate-y-2"
        }`}
      >
        {toast}
      </div>
    </div>
  );
}
