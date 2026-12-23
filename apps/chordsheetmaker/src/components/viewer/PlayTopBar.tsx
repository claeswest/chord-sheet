"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import CtaLink from "@/components/ui/CtaLink";
import { Wordmark } from "@/components/landing/kit";
import { KeyboardIcon } from "@/components/editor/ShortcutsDialog";
import type { QueuePosition } from "@/lib/playQueue";

const PLATE = "pointer-events-auto flex items-center rounded-xl bg-[#161412]/80 p-1 text-white ring-1 ring-white/10";
const ITEM = "flex h-9 min-w-9 cursor-pointer items-center justify-center gap-2 rounded-lg px-2 text-sm text-white/85 transition-colors hover:bg-white/12 hover:text-white focus-visible:outline-2 focus-visible:outline-white disabled:cursor-default disabled:opacity-35 disabled:hover:bg-transparent";

function Icon({ children, className = "h-[18px] w-[18px]" }: { children: ReactNode; className?: string }) {
  return <svg className={`shrink-0 ${className}`} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" viewBox="0 0 24 24" aria-hidden>{children}</svg>;
}
const Spinner = () => <Icon className="h-[18px] w-[18px] animate-spin"><path d="M21 12a9 9 0 1 1-6.219-8.56" /></Icon>;
const Lock = () => (
  <svg className="h-3 w-3 shrink-0 text-amber-300 max-[360px]:hidden" fill="currentColor" viewBox="0 0 24 24" aria-label="Pro feature">
    <path d="M12 1a5 5 0 0 0-5 5v3H6a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-9a2 2 0 0 0-2-2h-1V6a5 5 0 0 0-5-5Zm3 8H9V6a3 3 0 0 1 6 0v3Z" />
  </svg>
);

/** One thing that can be done with the song. `locked` shows the padlock beside it. */
export interface SongAction { run: () => void; busy: boolean; locked: boolean; title: string }

/** Which song this is among the others, and what can be done with it. */
export default function PlayTopBar({ promoCta, queue, onQueueGo, onEdit, share, copied, pdf, fullscreen, onShortcuts }: {
  promoCta: boolean;
  queue: QueuePosition | null;
  onQueueGo?: (url: string) => void;
  onEdit?: () => void;
  share?: SongAction;
  copied: boolean;
  pdf?: SongAction;
  /** undefined where the browser cannot do it, as on an iPhone. */
  fullscreen?: { on: boolean; toggle: () => void };
  onShortcuts: () => void;
}) {
  return (
    <div className="flex items-start gap-2 p-3 font-sans sm:grid sm:grid-cols-[1fr_auto_1fr]">
      <div className="flex">
        {/* Someone sent here by a friend gets the name of the place; the
            owner knows where they are and wants the way back. */}
        {promoCta ? (
          <Link href="/" className={`${PLATE} px-3 py-2 transition-colors hover:bg-[#161412]`}><Wordmark onInk className="text-base sm:text-lg" /></Link>
        ) : (
          <div className={PLATE}>
            <Link href="/songs" className={`${ITEM} pr-3`} title={onEdit ? "Your songs (S)" : "Your songs"}>
              <Icon><path d="m15 18-6-6 6-6" /></Icon>
              <span className="max-[400px]:sr-only">Songs</span>
            </Link>
          </div>
        )}
      </div>

      <div className="flex min-w-0 flex-1 justify-center">
        {queue && onQueueGo && (
          <div className={`${PLATE} min-w-0`}>
            <button type="button" onClick={() => queue.prev && onQueueGo(queue.prev.url)} disabled={!queue.prev} className={ITEM}
              title={queue.prev ? `Previous: ${queue.prev.title} (B)` : "This is the first song"}
              aria-label={queue.prev ? `Previous song: ${queue.prev.title}` : "No previous song"}>
              <Icon><path d="m15 18-6-6 6-6" /></Icon>
            </button>
            <span className="truncate whitespace-nowrap px-1 text-sm tabular-nums">
              {queue.index + 1} <span className="text-white/65 max-[360px]:sr-only">of {queue.total}</span>
              <span className="hidden text-white/65 lg:inline"> in {queue.label}</span>
            </span>
            <button type="button" onClick={() => queue.next && onQueueGo(queue.next.url)} disabled={!queue.next} className={ITEM}
              title={queue.next ? `Next: ${queue.next.title} (N)` : "This is the last song"}
              aria-label={queue.next ? `Next song: ${queue.next.title}` : "No next song"}>
              <Icon><path d="m9 18 6-6-6-6" /></Icon>
            </button>
          </div>
        )}
      </div>

      <div className="flex justify-end gap-2">
        {/* Read out. Not on the button itself, which would lose its name to it. */}
        <span role="status" className="sr-only">{copied ? "Link copied" : ""}</span>
        {/* On an example song there may be nothing in it but what a small screen leaves out. */}
        <div className={`${PLATE} ${onEdit || share || pdf ? "" : fullscreen ? "max-sm:hidden" : "max-lg:hidden"}`}>
          {onEdit && (
            <button type="button" onClick={onEdit} className={ITEM} title="Edit this song (E)">
              <Icon><path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z" /></Icon>
              <span className="max-md:sr-only">Edit</span>
            </button>
          )}
          {share && (
            <button type="button" onClick={share.run} disabled={share.busy} className={ITEM} title={share.title}>
              {copied ? <Icon><path d="m5 12.5 4.5 4.5L19 7" /></Icon> : share.busy ? <Spinner /> : (
                <Icon><circle cx="18" cy="5" r="3" /><circle cx="6" cy="12" r="3" /><circle cx="18" cy="19" r="3" /><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4" /></Icon>
              )}
              <span className={copied ? "" : "max-md:sr-only"}>{copied ? "Link copied" : "Share"}</span>
              {share.locked && !copied && !share.busy && <Lock />}
            </button>
          )}
          {pdf && (
            <button type="button" onClick={pdf.run} disabled={pdf.busy} className={ITEM} title={pdf.title}>
              {pdf.busy ? <Spinner /> : <Icon><path d="M12 4v11M7.5 10.5 12 15l4.5-4.5M5 20h14" /></Icon>}
              <span className="max-md:sr-only">PDF</span>
              {pdf.locked && <Lock />}
            </button>
          )}
          {fullscreen && (
            <button type="button" onClick={fullscreen.toggle} className={`${ITEM} max-sm:hidden`} title={fullscreen.on ? "Leave full screen (F)" : "Full screen (F)"} aria-label={fullscreen.on ? "Leave full screen" : "Full screen"}>
              <Icon>{fullscreen.on ? <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" /> : <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />}</Icon>
            </button>
          )}
          {/* Where there is likely to be a keyboard */}
          <button type="button" onClick={onShortcuts} className={`${ITEM} max-lg:hidden`} title="Keyboard shortcuts (?)" aria-label="Keyboard shortcuts">
            <KeyboardIcon className="h-5 w-5" />
          </button>
        </div>
        {/* This viewer got the link from a bandmate, which is the warmest
            welcome there is. One offer, and it fades with the rest. */}
        {promoCta && (
          <CtaLink from="share-page" href="/editor/new?start=demo" className="pointer-events-auto flex h-11 items-center whitespace-nowrap rounded-xl bg-paper px-3 text-sm font-semibold text-ink transition-colors hover:bg-white sm:px-4">
            Make your own<span className="max-sm:sr-only">&nbsp;— free</span>
          </CtaLink>
        )}
      </div>
    </div>
  );
}
