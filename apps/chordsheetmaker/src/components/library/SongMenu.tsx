"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import Link from "next/link";
import { createPortal } from "react-dom";
import type { DbCategory } from "@/lib/categoryDb";
import { editUrl, setlistTone, type LibrarySong } from "./songLook";

const ITEM = "flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-paper focus-visible:bg-paper focus-visible:outline-none disabled:opacity-40";

/**
 * Everything that can be done to a song besides playing and editing it, behind
 * one button that is always in sight. The cards had these only under a mouse
 * pointer, which left a phone without them.
 */
export default function SongMenu({ song, setlists, onSetlist, onDuplicate, onDelete, withEdit, onMove }: {
  song: LibrarySong;
  /** Empty for a visitor without an account. */
  setlists: DbCategory[];
  onSetlist: (setlistId: string) => void;
  onDuplicate?: () => void;
  onDelete: () => void;
  /** On a phone's rows there is no room for Edit beside the menu, so it is in it. */
  withEdit?: boolean;
  /** In a setlist's running order. undefined for a direction it cannot go. */
  onMove?: { up?: () => void; down?: () => void };
}) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const menu = useRef<HTMLDivElement>(null);

  // Placed by the button and kept on screen. On the body, since the lists clip.
  useLayoutEffect(() => {
    if (!open || !menu.current || !button.current) return;
    const b = button.current.getBoundingClientRect();
    const m = menu.current;
    m.style.left = `${Math.max(8, Math.min(b.right - m.offsetWidth, window.innerWidth - m.offsetWidth - 8))}px`;
    const below = b.bottom + 6;
    m.style.top = `${below + m.offsetHeight > window.innerHeight - 8 ? Math.max(8, b.top - m.offsetHeight - 6) : below}px`;
    [...m.querySelectorAll<HTMLElement>("a, button:not(:disabled)")].find((el) => el.offsetParent)?.focus();
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") { close(); button.current?.focus(); }
      if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
      e.preventDefault();
      const items = [...(menu.current?.querySelectorAll<HTMLElement>("a, button:not(:disabled)") ?? [])].filter((el) => el.offsetParent);
      const at = items.indexOf(document.activeElement as HTMLElement);
      items[(at + (e.key === "ArrowDown" ? 1 : -1) + items.length) % items.length]?.focus();
    };
    window.addEventListener("keydown", key);
    window.addEventListener("resize", close);
    window.addEventListener("scroll", close);
    return () => { window.removeEventListener("keydown", key); window.removeEventListener("resize", close); window.removeEventListener("scroll", close); };
  }, [open]);

  const then = (action: () => void) => () => { setOpen(false); action(); };

  return (
    <>
      <button
        ref={button}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={`More for ${song.title || "Untitled song"}`}
        aria-haspopup="menu"
        aria-expanded={open}
        className="relative z-10 grid h-10 w-10 shrink-0 cursor-pointer place-items-center rounded-full text-stone-600 transition-colors hover:bg-ink/8 hover:text-ink"
      >
        <svg viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5" aria-hidden><circle cx="5" cy="12" r="1.9" /><circle cx="12" cy="12" r="1.9" /><circle cx="19" cy="12" r="1.9" /></svg>
      </button>
      {open && createPortal(
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div ref={menu} role="menu" aria-label={song.title} className="fixed z-50 max-h-[calc(100vh-1rem)] w-64 overflow-y-auto rounded-2xl border border-rule bg-white p-1.5 font-sans text-[15px] text-ink shadow-xl">
            {withEdit && <Link role="menuitem" href={editUrl(song)} className={`${ITEM} sm:hidden`}>Edit</Link>}
            {onMove && (
              <>
                <button role="menuitem" className={ITEM} disabled={!onMove.up} onClick={then(() => onMove.up?.())}>Move up</button>
                <button role="menuitem" className={ITEM} disabled={!onMove.down} onClick={then(() => onMove.down?.())}>Move down</button>
                <div className="mx-3 my-1.5 border-t border-rule" />
              </>
            )}
            {setlists.length > 0 && (
              <>
                <p className="px-3 pb-1 pt-2 text-[13px] text-stone-600">Setlists</p>
                {/* Stays open: a song is often put in more than one. */}
                {setlists.map((c) => {
                  const inIt = song.categoryIds.includes(c.id);
                  return (
                    <button key={c.id} role="menuitemcheckbox" aria-checked={inIt} className={ITEM} onClick={() => onSetlist(c.id)}>
                      <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: setlistTone(c.id, setlists) }} aria-hidden />
                      <span className="min-w-0 flex-1 truncate">{c.name}</span>
                      {inIt && <svg viewBox="0 0 20 20" className="h-4 w-4 shrink-0 text-chord" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden><path d="m4 10.5 4 4 8-9" /></svg>}
                    </button>
                  );
                })}
                <div className="mx-3 my-1.5 border-t border-rule" />
              </>
            )}
            {onDuplicate && <button role="menuitem" className={ITEM} onClick={then(onDuplicate)}>Duplicate</button>}
            <button role="menuitem" className={`${ITEM} text-red-700`} onClick={then(onDelete)}>Delete song</button>
          </div>
        </>,
        document.body,
      )}
    </>
  );
}
