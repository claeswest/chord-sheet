"use client";

import Link from "next/link";
import type { DragEventHandler, ReactNode } from "react";
import SheetLines from "@/components/landing/SheetLines";
import { DEFAULT_STYLE, hexToRgba } from "@/lib/songStyle";
import type { DbCategory } from "@/lib/categoryDb";
import { editUrl, editedLabel, playUrl, readableOn, setlistTone, songPicture, type LibrarySong } from "./songLook";

const LOCK = "M18 8h-1V6A5 5 0 0 0 7 6v2H6a2 2 0 0 0-2 2v10a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V10a2 2 0 0 0-2-2Zm-6 9a2 2 0 1 1 0-4 2 2 0 0 1 0 4Zm3.1-9H8.9V6a3.1 3.1 0 0 1 6.2 0v2Z";

interface Common {
  song: LibrarySong;
  songKey: string | null;
  setlists: DbCategory[];
  /** Past the plan's limit: opens the way to upgrade instead of the song. */
  onLocked?: () => void;
  menu: ReactNode;
  drag?: { draggable: boolean; onDragStart: DragEventHandler; onDragEnd: () => void; onDragOver?: DragEventHandler; onDragLeave?: () => void; onDrop?: DragEventHandler };
  faded?: boolean;
}

function lookOf(song: LibrarySong) {
  const style = { ...DEFAULT_STYLE, ...song.style };
  const ground = style.background ?? "#ffffff";
  const on = <T extends { color?: string } | undefined>(part: T) => ({ ...part, color: readableOn(ground, part?.color) });
  return {
    ground,
    picture: songPicture(song),
    veil: hexToRgba(/^#/.test(ground) ? ground : "#ffffff", style.overlayOpacity ?? 0.5),
    style: { ...style, title: on(style.title), artist: on(style.artist), lyrics: on(style.lyrics), chords: on(style.chords), section: on(style.section) },
  };
}

/** The picture as a layer, tinted as play mode tints it. The page colour shows until it is here. */
function Scene({ picture, veil }: { picture: string | null; veil: string }) {
  if (!picture) return null;
  return (
    <>
      {/* Behind a sign-in, or a data URL: nothing next/image could fetch. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={picture} alt="" loading="lazy" decoding="async" draggable={false} onError={(e) => { e.currentTarget.hidden = true; }} className="absolute inset-0 h-full w-full object-cover" />
      <span className="absolute inset-0" style={{ background: veil }} />
    </>
  );
}

const nameOf = (song: LibrarySong) => song.title || song.artist || "Untitled song";
const EDIT = "relative z-10 rounded-full px-3.5 py-2 text-sm font-semibold text-ink transition-colors hover:bg-ink/8";

/** A song as the top of its own sheet: its picture, its type, its first lines. */
export function SongCard({ song, songKey, setlists, onLocked, menu, drag, faded }: Common) {
  const { ground, picture, veil, style } = lookOf(song);
  const mine = song.categoryIds.filter((id) => setlists.some((c) => c.id === id));
  return (
    <li draggable={drag?.draggable} onDragStart={drag?.onDragStart} onDragEnd={drag?.onDragEnd} className={`min-w-0 transition-opacity ${faded ? "opacity-40" : ""}`}>
      <Link
        href={onLocked ? "#" : playUrl(song)}
        onClick={onLocked ? (e) => { e.preventDefault(); onLocked(); } : undefined}
        aria-label={onLocked ? `${nameOf(song)}, locked` : nameOf(song)}
        draggable={false}
        className="group relative isolate block aspect-[4/3] overflow-hidden rounded-2xl ring-1 ring-ink/12 transition-shadow duration-300 hover:shadow-[0_24px_40px_-22px_rgb(28_25_23/0.65)]"
        style={{ background: ground }}
      >
        <Scene picture={picture} veil={veil} />
        <span aria-hidden className={`absolute inset-0 block p-5 ${onLocked ? "opacity-40" : ""}`}>
          <span className="block" style={{ textAlign: style.titleAlign }}>
            <span className="line-clamp-2 text-[1.45rem] font-bold leading-[1.15]" style={{ fontFamily: style.title.fontFamily, color: style.title.color, fontStyle: style.title.italic ? "italic" : undefined }}>{nameOf(song)}</span>
            {song.title && song.artist && <span className="mt-1 block truncate text-sm" style={{ fontFamily: style.artist.fontFamily, color: style.artist.color, fontStyle: style.artist.italic ? "italic" : undefined }}>{song.artist}</span>}
          </span>
          <span className="mt-4 block"><SheetLines lines={(song.lines ?? []).slice(0, 7)} style={style} scale={0.82} /></span>
        </span>
        {/* The sheet goes on below the card. */}
        <span aria-hidden className="absolute inset-x-0 bottom-0 h-2/5" style={{ background: `linear-gradient(to top, ${ground}, transparent)` }} />
        <span aria-hidden className="absolute bottom-4 right-4 grid h-11 w-11 place-items-center rounded-full bg-paper text-ink shadow-md transition-transform duration-200 group-hover:scale-110">
          {onLocked
            ? <svg viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5"><path d={LOCK} /></svg>
            : <svg viewBox="0 0 20 20" fill="currentColor" className="ml-0.5 h-5 w-5"><path d="M6.5 3.9v12.2a.9.9 0 0 0 1.4.75l9-6.1a.9.9 0 0 0 0-1.5l-9-6.1a.9.9 0 0 0-1.4.75z" /></svg>}
        </span>
      </Link>
      <div className="flex items-center gap-2 pl-1 pt-1.5 text-sm text-stone-600">
        {songKey && <span className="font-semibold text-ink" title={`Key of ${songKey}`}>{songKey}</span>}
        <span className="truncate">{editedLabel(song.updatedAt)}</span>
        {mine.length > 0 && (
          <span className="flex gap-1" title={mine.map((id) => setlists.find((c) => c.id === id)?.name).join(", ")}>
            {mine.slice(0, 4).map((id) => <span key={id} className="h-2 w-2 rounded-full" style={{ background: setlistTone(id, setlists) }} />)}
          </span>
        )}
        <span className="flex-1" />
        {!onLocked && <Link href={editUrl(song)} className={EDIT}>Edit</Link>}
        {menu}
      </div>
    </li>
  );
}

/** A song as a line: for a long library, and for a setlist's running order. */
export function SongRow({ song, songKey, setlists, onLocked, menu, drag, faded, place, target, showSetlists }: Common & {
  /** Its number in the running order. */
  place?: number;
  /** Something is being dragged over it. */
  target?: boolean;
  showSetlists?: boolean;
}) {
  const { ground, picture, veil, style } = lookOf(song);
  const mine = setlists.filter((c) => song.categoryIds.includes(c.id));
  return (
    <li
      draggable={drag?.draggable} onDragStart={drag?.onDragStart} onDragEnd={drag?.onDragEnd}
      onDragOver={drag?.onDragOver} onDragLeave={drag?.onDragLeave} onDrop={drag?.onDrop}
      className={`relative flex items-center gap-3 rounded-2xl py-2 pl-2 pr-1 transition-colors hover:bg-white sm:gap-4 sm:pr-3 ${faded ? "opacity-40" : ""} ${target ? "bg-white ring-2 ring-chord" : ""}`}
    >
      {place !== undefined && <span className="w-6 shrink-0 text-right text-[15px] font-semibold tabular-nums text-stone-600 sm:w-7">{place}</span>}
      <span aria-hidden className="relative isolate grid h-14 w-20 shrink-0 place-items-center overflow-hidden rounded-xl ring-1 ring-ink/12 sm:w-24" style={{ background: ground }}>
        <Scene picture={picture} veil={veil} />
        <span className="relative text-[15px] font-bold" style={{ color: style.chords.color }}>{songKey ?? ""}</span>
      </span>
      <span className={`min-w-0 flex-[3] ${onLocked ? "opacity-55" : ""}`}>
        {/* The link covers the row; Edit and the menu lie on top of it. */}
        <Link
          href={onLocked ? "#" : playUrl(song)}
          onClick={onLocked ? (e) => { e.preventDefault(); onLocked(); } : undefined}
          draggable={false}
          className="block truncate font-display text-lg font-medium leading-snug tracking-[-0.01em] text-ink after:absolute after:inset-0 after:rounded-2xl"
        >
          {nameOf(song)}
        </Link>
        {song.title && song.artist && <span className="block truncate text-sm text-stone-600">{song.artist}</span>}
      </span>
      {showSetlists && (
        <span className="hidden min-w-0 flex-[2] items-center gap-3 overflow-hidden text-sm text-stone-600 lg:flex">
          {mine.slice(0, 2).map((c) => (
            <span key={c.id} className="flex min-w-0 items-center gap-1.5"><span className="h-2 w-2 shrink-0 rounded-full" style={{ background: setlistTone(c.id, setlists) }} /><span className="truncate">{c.name}</span></span>
          ))}
          {mine.length > 2 && <span className="shrink-0">+{mine.length - 2}</span>}
        </span>
      )}
      <span className="hidden w-24 shrink-0 text-sm text-stone-600 md:block">{editedLabel(song.updatedAt)}</span>
      {onLocked
        ? <svg viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5 shrink-0 text-stone-600" aria-label="Locked"><path d={LOCK} /></svg>
        : <Link href={editUrl(song)} className={`${EDIT} max-sm:hidden`}>Edit</Link>}
      {menu}
    </li>
  );
}
