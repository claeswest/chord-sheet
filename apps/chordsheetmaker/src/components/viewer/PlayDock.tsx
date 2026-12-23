"use client";

import type { ReactNode } from "react";

const BUTTON = "grid h-10 min-w-10 cursor-pointer place-items-center rounded-lg text-white/80 transition-colors hover:bg-white/12 hover:text-white focus-visible:outline-2 focus-visible:outline-white disabled:cursor-default disabled:opacity-35 disabled:hover:bg-transparent";
const NAME = "select-none text-[13px] text-white/65";

function Stepper({ name, children }: { name?: string; children: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-2">
      {name && <span className={NAME}>{name}</span>}
      <div className={`flex items-center rounded-lg bg-white/8 ${name ? "" : "max-lg:w-full max-lg:justify-between"}`}>{children}</div>
    </div>
  );
}

export interface DockProps {
  /** The song's own accent, and the ink that can be read on it. */
  tint: string;
  tintInk: string;
  active: boolean;
  onPlay: () => void;
  atTop: boolean;
  onTop: () => void;

  speed: number;
  maxSpeed: number;
  onSpeed: (speed: number) => void;
  /** How long the song takes at this speed, as "m:ss". Empty when it does not scroll. */
  takes: string;
  duration: string;
  durationBad: boolean;
  durationFocused: boolean;
  onDuration: (value: string) => void;
  onDurationFocus: () => void;
  onDurationBlur: () => void;

  onSize: (step: 1 | -1) => void;

  hideChords: boolean;
  onHideChords: () => void;
  playedKey: string | null | undefined;
  keyShift: number;
  onKeyShift: (shift: number) => void;
  capo: number;
  maxCapo: number;
  onCapo: (fret: number) => void;

  /** Below a laptop's width the settings are behind one button. */
  open: boolean;
  onOpen: (open: boolean) => void;
}

/**
 * What is used while playing, in one bar: start, speed, and how the sheet is
 * read. What is done with the song (edit, share, PDF) is at the top instead.
 */
export default function PlayDock(p: DockProps) {
  return (
    <div className="pointer-events-auto relative flex items-center gap-1.5 rounded-2xl bg-[#161412]/95 p-2 font-sans text-white shadow-2xl shadow-black/40 ring-1 ring-white/12 max-lg:w-full max-lg:max-w-xl lg:gap-2">
      <button type="button" onClick={p.onTop} disabled={p.atTop} className={BUTTON} aria-label="Scroll to top" title="Back to the top (T)">
        <svg viewBox="0 0 20 20" fill="currentColor" className="h-5 w-5" aria-hidden><rect x="4" y="4.5" width="2.2" height="11" rx="1" /><path d="M15.5 5.1v9.8a.8.8 0 0 1-1.25.66L7.4 10.66a.8.8 0 0 1 0-1.32l6.85-4.9a.8.8 0 0 1 1.25.66z" /></svg>
      </button>
      <button
        type="button"
        onClick={(e) => { p.onPlay(); e.currentTarget.blur(); }}
        className="grid h-12 w-12 shrink-0 cursor-pointer place-items-center rounded-full transition-transform hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white active:scale-95"
        style={{ background: p.tint, color: p.tintInk }}
        title={p.active ? "Pause (Space)" : "Play (Space)"}
        aria-label={p.active ? "Pause" : "Play"}
      >
        {p.active ? (
          <svg viewBox="0 0 20 20" fill="currentColor" className="h-6 w-6" aria-hidden><rect x="5" y="4" width="3.2" height="12" rx="1" /><rect x="11.8" y="4" width="3.2" height="12" rx="1" /></svg>
        ) : (
          <svg viewBox="0 0 20 20" fill="currentColor" className="h-6 w-6" aria-hidden><path d="M6.5 3.9v12.2a.9.9 0 0 0 1.4.75l9-6.1a.9.9 0 0 0 0-1.5l-9-6.1a.9.9 0 0 0-1.4.75z" /></svg>
        )}
      </button>

      {/* Speed and length are one thing said two ways: move the slider and the
          time changes, or write the time and the scroll keeps to it. */}
      <div className="flex min-w-0 flex-1 items-center gap-2.5 px-1.5 lg:flex-none">
        <label className="flex min-w-0 flex-1 items-center gap-2.5">
          <span className={`${NAME} max-sm:sr-only`}>Speed</span>
          <input
            type="range"
            min={1}
            max={p.maxSpeed}
            value={p.speed}
            onChange={(e) => p.onSpeed(Number(e.target.value))}
            className="h-10 w-full min-w-0 cursor-pointer lg:w-28"
            style={{ accentColor: p.tint }}
            title="Slower and faster (← →)"
            aria-label="Scroll speed"
            aria-valuetext={p.takes ? `${p.speed} of ${p.maxSpeed}, the song takes ${p.takes}` : undefined}
          />
        </label>
        <span className="relative hidden sm:block">
          <input
            aria-label="Song duration in minutes and seconds"
            title="How long the song takes. Write its real length, like 3:45, and the scroll ends when the song does."
            placeholder={p.takes || "m:ss"}
            value={p.duration}
            maxLength={6}
            inputMode="numeric"
            onFocus={p.onDurationFocus}
            onBlur={p.onDurationBlur}
            onChange={(e) => p.onDuration(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" || e.key === "Escape") e.currentTarget.blur(); }}
            aria-invalid={p.durationBad}
            className="h-9 w-16 rounded-lg bg-white/8 px-1 text-center text-sm tabular-nums text-white outline-none ring-1 ring-transparent placeholder:text-white/75 hover:ring-white/25 focus:bg-white/14 focus:ring-white/60 focus:placeholder:text-white/40 aria-invalid:ring-red-400"
          />
          {/* Not while it is being typed: "3:4" is on its way to "3:45". */}
          {p.durationBad && !p.durationFocused && <span role="status" className="absolute bottom-full left-1/2 mb-3 -translate-x-1/2 whitespace-nowrap rounded-lg bg-red-900 px-2.5 py-1 text-[13px]">Write it like 3:45</span>}
        </span>
      </div>

      <button
        type="button"
        onClick={() => p.onOpen(!p.open)}
        aria-expanded={p.open}
        aria-controls="play-settings"
        aria-label="Text, key and chords"
        className={`${BUTTON} px-2.5 lg:hidden ${p.open ? "bg-white/15 text-white" : ""}`}
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" className="h-5 w-5" aria-hidden><path d="M4 8h8M18 8h2M4 16h2M12 16h8" /><circle cx="15" cy="8" r="2.6" /><circle cx="9" cy="16" r="2.6" /></svg>
      </button>

      <div
        id="play-settings"
        className={`max-lg:absolute max-lg:bottom-[calc(100%+0.5rem)] max-lg:right-0 max-lg:w-full max-lg:max-w-xs max-lg:flex-col max-lg:items-stretch max-lg:gap-3 max-lg:rounded-2xl max-lg:bg-[#161412] max-lg:p-4 max-lg:shadow-2xl max-lg:ring-1 max-lg:ring-white/12 lg:flex lg:items-center lg:gap-4 lg:border-l lg:border-white/15 lg:pl-4 lg:pr-1 ${p.open ? "flex" : "hidden"}`}
      >
        <Stepper name="Text">
          <button type="button" onClick={() => p.onSize(-1)} className={`${BUTTON} text-sm`} title="Smaller text (−)" aria-label="Smaller text">A−</button>
          <button type="button" onClick={() => p.onSize(1)} className={`${BUTTON} text-lg`} title="Larger text (+)" aria-label="Larger text">A+</button>
        </Stepper>

        {/* Nothing to move once the chords are hidden */}
        {!p.hideChords && (
          <>
            <Stepper name="Key">
              <button type="button" onClick={() => p.onKeyShift(Math.max(-11, p.keyShift - 1))} className={BUTTON} title="Down a semitone" aria-label="Transpose down a semitone">−</button>
              <button
                type="button"
                onClick={() => p.onKeyShift(0)}
                disabled={p.keyShift === 0}
                className="flex h-10 min-w-11 cursor-pointer items-center justify-center gap-1 rounded-lg px-1 text-[15px] font-semibold tabular-nums hover:bg-white/12 disabled:cursor-default disabled:hover:bg-transparent"
                title={p.keyShift === 0 ? "The song's own key" : "Back to the song's own key"}
                aria-label={p.keyShift === 0
                  ? (p.playedKey ? `Key of ${p.playedKey}, as written` : "Key: as written")
                  : `${p.playedKey ? `Key of ${p.playedKey}, ` : ""}${Math.abs(p.keyShift)} ${Math.abs(p.keyShift) === 1 ? "semitone" : "semitones"} ${p.keyShift > 0 ? "up" : "down"}. Back to the song's own key`}
              >
                {p.playedKey ?? (p.keyShift === 0 ? "–" : "")}
                {p.keyShift !== 0 && <span className="text-[13px] font-normal text-white/70">{p.keyShift > 0 ? "+" : "−"}{Math.abs(p.keyShift)}</span>}
              </button>
              <button type="button" onClick={() => p.onKeyShift(Math.min(11, p.keyShift + 1))} className={BUTTON} title="Up a semitone" aria-label="Transpose up a semitone">+</button>
            </Stepper>

            {/* One quiet word until a guitarist wants it */}
            {p.capo === 0 ? (
              <button type="button" onClick={() => p.onCapo(1)} className={`${BUTTON} px-3 text-sm max-lg:bg-white/8`} title="For guitar: show the chord shapes to play with a capo on" aria-label="Add a capo">Capo</button>
            ) : (
              <Stepper>
                <button type="button" onClick={() => p.onCapo(p.capo - 1)} className={BUTTON} title="Down a fret" aria-label="Capo down a fret">−</button>
                <button type="button" onClick={() => p.onCapo(0)} className="h-10 min-w-16 cursor-pointer rounded-lg px-1 text-sm font-semibold tabular-nums hover:bg-white/12" title="Take the capo off" aria-label={`Capo on fret ${p.capo}. Take it off`}>Capo {p.capo}</button>
                <button type="button" onClick={() => p.onCapo(p.capo + 1)} disabled={p.capo === p.maxCapo} className={BUTTON} title="Up a fret" aria-label="Capo up a fret">+</button>
              </Stepper>
            )}
          </>
        )}

        <button
          type="button"
          onClick={p.onHideChords}
          className={`${BUTTON} whitespace-nowrap px-3 text-sm max-lg:bg-white/8 ${p.hideChords ? "bg-white/15 text-white" : ""}`}
          title={p.hideChords ? "Show the chords again (C)" : "Only the words, for a singer (C)"}
        >
          {p.hideChords ? "Show chords" : "Hide chords"}
        </button>
      </div>
    </div>
  );
}
