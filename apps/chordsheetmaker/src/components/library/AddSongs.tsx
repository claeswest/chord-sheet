"use client";

import { useEffect, useState } from "react";
import type { DbCategory } from "@/lib/categoryDb";
import type { LibrarySong } from "./songLook";

/** Fills a setlist by ticking songs. Dragging them one by one was the only way, and no way at all on a tablet. */
export default function AddSongs({ setlist, songs, onToggle, onClose }: {
  setlist: DbCategory;
  songs: LibrarySong[];
  onToggle: (songId: string) => void;
  onClose: () => void;
}) {
  const [find, setFind] = useState("");
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, [onClose]);

  const q = find.trim().toLowerCase();
  const shown = songs.filter((s) => !q || s.title.toLowerCase().includes(q) || (s.artist ?? "").toLowerCase().includes(q));
  const n = songs.filter((s) => s.categoryIds.includes(setlist.id)).length;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-ink/45 sm:items-center sm:p-4" onClick={onClose}>
      <div role="dialog" aria-modal="true" aria-labelledby="add-songs-title" className="flex max-h-[85vh] w-full max-w-lg flex-col rounded-t-3xl bg-paper shadow-xl sm:rounded-3xl" onClick={(e) => e.stopPropagation()}>
        <div className="px-6 pb-3 pt-6">
          <h2 id="add-songs-title" className="truncate font-display text-2xl font-medium tracking-[-0.015em]">Songs in {setlist.name}</h2>
          {songs.length > 8 && (
            <input value={find} onChange={(e) => setFind(e.target.value)} autoFocus placeholder="Find a song" aria-label="Find a song" className="mt-4 h-11 w-full rounded-full border border-rule bg-white px-5 outline-none focus:border-chord focus:ring-2 focus:ring-chord/20" />
          )}
        </div>
        <ul className="min-h-0 flex-1 overflow-y-auto px-3">
          {shown.map((s) => (
            <li key={s.id}>
              <label className="flex cursor-pointer items-center gap-4 rounded-xl px-3 py-2.5 hover:bg-white">
                <input type="checkbox" checked={s.categoryIds.includes(setlist.id)} onChange={() => onToggle(s.id)} className="h-5 w-5 shrink-0 accent-chord" />
                <span className="min-w-0"><span className="block truncate font-medium">{s.title || "Untitled song"}</span>{s.artist && <span className="block truncate text-sm text-stone-600">{s.artist}</span>}</span>
              </label>
            </li>
          ))}
          {shown.length === 0 && <li className="px-3 py-6 text-stone-600">Nothing matches “{find}”.</li>}
        </ul>
        <div className="flex items-center justify-between gap-4 border-t border-rule px-6 py-4">
          <span className="text-stone-600">{n} {n === 1 ? "song" : "songs"}</span>
          <button type="button" onClick={onClose} className="h-11 cursor-pointer rounded-full bg-ink px-6 font-semibold text-paper transition-colors hover:bg-chord">Done</button>
        </div>
      </div>
    </div>
  );
}
