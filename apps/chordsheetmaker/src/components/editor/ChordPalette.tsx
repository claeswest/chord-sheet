"use client";

import { useEffect, useMemo, useState } from "react";
import { guitarShape, pitchOf, readChord, tidyChord, voicing } from "@/lib/chordTheory";
import { prettyAccidentals } from "@/lib/chordFormat";
import { strum } from "@/lib/strum";
import { chordsInKey } from "@/lib/transpose";
import GuitarShape from "./GuitarShape";
import PianoKeys from "./PianoKeys";

// The chord panel: what chord is in the hand, and three ways to get one — type
// it, take one that is in the song or fits its key, or build it on the piano.
// Whatever is picked is shown at the top as notes, as a guitar shape and, if
// wanted, as sound, so it can be told from its neighbours before it is placed.

// Ordered roughly by how often each is met in popular music.
const QUALITIES = ["", "m", "7", "m7", "maj7", "sus4", "sus2", "add9", "6", "9", "dim", "dim7"];
/** Behind "More chords": extended and altered, mostly for jazz. */
const MORE_QUALITIES = ["maj9", "m9", "13", "11", "m7b5", "aug", "7b9", "7#9", "m11", "m13", "6/9", "7alt"];

/** What a beginner can play on a guitar, and most songs are made of. */
const FIRST_CHORDS = ["G", "C", "D", "Em", "Am", "E", "A", "F"];

interface Parts { root: string; quality: string; bass: string | null }
const nameOf = (p: Parts) => `${p.root}${p.quality}${p.bass ? `/${p.bass}` : ""}`;

/** The reverse of nameOf, for whatever begins as a chord does. */
function partsOf(chord: string | null): Parts | null {
  const m = chord ? /^([A-G][#b]?)(.*?)(?:\/([A-G][#b]?))?$/.exec(chord) : null;
  return m ? { root: m[1], quality: m[2], bass: m[3] ?? null } : null;
}

const recall = (key: string) => { try { return localStorage.getItem(key) === "1"; } catch { return false; } };
const remember = (key: string, on: boolean) => { try { localStorage.setItem(key, on ? "1" : "0"); } catch { /* optional */ } };
const MORE_KEY = "chordPalette:showAdvanced";
const SOUND_KEY = "chordPalette:sound";

const heading = "text-[13px] font-semibold text-stone-600";
const quiet = "cursor-pointer rounded-lg text-[13px] font-medium text-chord transition-colors hover:bg-chord/8 focus-visible:outline-2 focus-visible:outline-chord";
const chipBase = "h-10 min-w-11 cursor-pointer rounded-full px-3.5 text-[15px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-chord";

function Chips({ chords, active, onPick, inSong = false }: { chords: string[]; active: string | null; onPick: (chord: string) => void; inSong?: boolean }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {chords.map((chord) => (
        <button key={chord} type="button" onClick={() => onPick(chord)} aria-pressed={active === chord} aria-label={chord}
          className={`${chipBase} ${active === chord ? "bg-chord text-white" : inSong ? "bg-[#e3e9f6] text-chord hover:bg-[#d3dcf0]" : "bg-white text-chord ring-1 ring-inset ring-rule hover:bg-chord/8 hover:ring-chord/40"}`}
        >{prettyAccidentals(chord)}</button>
      ))}
    </div>
  );
}

interface Props {
  activeChord: string | null;
  onSelectChord: (chord: string | null) => void;
  /** The chord is settled on: on a phone, back to the song to place it. */
  onConfirmChord?: () => void;
  /** Every chord in the song as it is shown, in order, with repeats. */
  songChords?: string[];
  asideClassName?: string;
}

export default function ChordPalette({ activeChord, onSelectChord, onConfirmChord, songChords = [], asideClassName }: Props) {
  const parts = partsOf(activeChord);
  const chord = useMemo(() => (activeChord ? readChord(activeChord) : null), [activeChord]);
  const shape = useMemo(() => (activeChord ? guitarShape(activeChord) : null), [activeChord]);

  const inSong = useMemo(() => [...new Set(songChords)], [songChords]);
  const home = useMemo(() => chordsInKey(songChords), [songChords]);
  const alsoFits = home ? home.chords.filter((c) => !inSong.includes(c)) : FIRST_CHORDS;

  const [more, setMore] = useState(false);
  const [sound, setSound] = useState(false);
  const [bassOpen, setBassOpen] = useState(false);
  // How the black keys are named: as the song's key has them until somebody says otherwise.
  const [flatsAsked, setFlatsAsked] = useState<boolean | null>(null);
  // Read after mount: the server has no storage.
  // eslint-disable-next-line react-hooks/set-state-in-effect
  useEffect(() => { setMore(recall(MORE_KEY)); setSound(recall(SOUND_KEY)); }, []);
  const flats = flatsAsked ?? home?.flats ?? false;
  const showMore = more || (!!parts && MORE_QUALITIES.includes(parts.quality));

  // What is in the field, and the chord it gave. Once another chord is in the
  // hand, or none, it is no longer what was typed and the field is empty.
  const [entry, setEntry] = useState<{ text: string; gave: string | null }>({ text: "", gave: null });
  const typed = entry.gave === activeChord ? entry.text : "";

  const choose = (next: string | null) => {
    onSelectChord(next);
    if (next && sound) strum(voicing(next));
  };
  const take = (next: string) => { choose(next); onConfirmChord?.(); };
  const build = (change: Partial<Parts>) => choose(nameOf({ root: "C", quality: "", bass: null, ...parts, ...change }));

  const nameBlackKeys = (asFlats: boolean) => {
    setFlatsAsked(asFlats);
    if (!parts) return;
    const again = (note: string) => (note.length === 1 ? note : (asFlats ? ["Db", "Eb", "Gb", "Ab", "Bb"] : ["C#", "D#", "F#", "G#", "A#"])[[1, 3, 6, 8, 10].indexOf(pitchOf(note))] ?? note);
    const next = nameOf({ ...parts, root: again(parts.root), bass: parts.bass && again(parts.bass) });
    if (next !== activeChord) onSelectChord(next);
  };

  const type = (value: string) => {
    const tidy = tidyChord(value);
    const gave = tidy && readChord(tidy) ? tidy : null;
    setEntry({ text: value, gave });
    if (gave !== activeChord) onSelectChord(gave);
  };
  const useTyped = (e: React.FormEvent) => {
    e.preventDefault();
    const value = tidyChord(typed) ?? typed.trim();
    if (!value) return;
    // Whatever it says: "N.C." is written over a line too.
    setEntry({ text: typed, gave: value });
    choose(value);
    (document.activeElement as HTMLElement | null)?.blur();
    onConfirmChord?.();
  };

  const toggleSound = () => {
    setSound(!sound);
    remember(SOUND_KEY, !sound);
    if (!sound) strum(voicing(activeChord ?? "G"));
  };

  const speaker = (
    <button type="button" onClick={toggleSound} aria-pressed={sound} aria-label="Hear the chords you pick"
      title={sound ? "Sound is on: you hear every chord you pick" : "Hear the chords you pick"}
      className={`flex h-9 cursor-pointer items-center gap-1.5 rounded-lg px-2.5 text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-current ${activeChord ? "bg-white/12 text-white hover:bg-white/22" : "bg-chord/8 text-chord hover:bg-chord/15"}`}
    >
      <svg viewBox="0 0 24 24" className="h-[18px] w-[18px]" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
        <path d="M11 5 6.5 9H3v6h3.5l4.5 4z" fill="currentColor" />
        {sound ? <path d="M15 9.2a4 4 0 0 1 0 5.6M17.8 6.5a8 8 0 0 1 0 11" /> : <path d="m15.5 9.5 5 5m0-5-5 5" />}
      </svg>
      Sound
    </button>
  );

  const qualityButton = (quality: string) => {
    const down = parts?.quality === quality;
    return (
      <button key={quality} type="button" aria-pressed={down}
        onClick={() => build({ quality: down ? "" : quality })}
        title={readChord(`C${quality}`)?.words.replace(/^C /, "")}
        className={`h-10 cursor-pointer rounded-lg text-[14px] font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-chord ${down ? "bg-chord text-white" : "bg-paper-deep/70 text-ink hover:bg-chord/12 hover:text-chord"}`}
      >{quality ? prettyAccidentals(quality) : "maj"}</button>
    );
  };

  const shown = activeChord ? prettyAccidentals(activeChord) : "";

  return (
    <aside className={asideClassName ?? "flex w-80 shrink-0 flex-col overflow-hidden border-l border-rule bg-paper"}>
      {/* ── The chord in the hand. As tall with one as without, so that nothing
             below it moves under the pointer when the first is picked. ── */}
      <div className="shrink-0 space-y-2.5 px-4 pb-3 pt-4 font-sans">
        <div className={`flex h-[10.5rem] gap-2 rounded-2xl p-4 ${activeChord ? "bg-chord text-white shadow-md shadow-chord/25" : "bg-white text-ink ring-1 ring-inset ring-rule"}`}>
          <div className="flex min-w-0 flex-1 flex-col items-start">
            {activeChord ? (
              <>
                <button type="button" onClick={() => strum(voicing(activeChord))} disabled={!chord} aria-label={`Hear ${activeChord}`} title={chord ? "Hear it" : undefined}
                  className={`max-w-full cursor-pointer truncate rounded text-left font-display font-semibold leading-[1.15] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white disabled:cursor-default ${shown.length > 7 ? "text-2xl" : shown.length > 4 ? "text-3xl" : "text-[2.4rem]"}`}
                >{shown}</button>
                <p className="mt-1 text-[13px] leading-snug text-white/85">
                  {chord ? chord.words.replace(/\b([A-G])#/g, "$1♯").replace(/\b([A-G])b/g, "$1♭") : "Placed as it is written"}
                </p>
                {chord && <p className="mt-1 flex flex-wrap gap-x-2 text-sm font-semibold">{chord.notes.map((n) => <span key={n}>{prettyAccidentals(n)}</span>)}</p>}
              </>
            ) : (
              <>
                <p className="font-display text-xl font-semibold leading-tight">Pick a chord</p>
                <p className="mt-1.5 text-[13px] leading-snug text-stone-600">
                  Then <span className="sm:hidden">tap</span><span className="hidden sm:inline">click</span> a lyric line to place it.
                  {/* Only once there is a chord to move: before that it is noise. */}
                  {inSong.length > 0 && " Drag a placed one to move it."}
                </p>
              </>
            )}
            <div className="mt-auto flex gap-1.5">
              {speaker}
              {activeChord && (
                <button type="button" onClick={() => { setEntry({ text: "", gave: null }); onSelectChord(null); }}
                  className="h-9 cursor-pointer rounded-lg px-2.5 text-[13px] font-medium text-white/90 transition-colors hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white">Clear</button>
              )}
            </div>
          </div>
          <div className="flex shrink-0 flex-col items-end justify-between">
            <GuitarShape shape={shape} label={shape ? `${activeChord} on guitar: ${shape.map((f) => f ?? "x").join(" ")}` : undefined}
              className={`-mr-1 h-[104px] w-[102px] ${shape ? "" : activeChord ? "opacity-30" : "text-stone-400"}`} />
            {activeChord && onConfirmChord && (
              <button type="button" onClick={onConfirmChord} className="h-9 rounded-lg bg-white px-3 text-[13px] font-semibold text-chord md:hidden">Place →</button>
            )}
          </div>
        </div>

        <form onSubmit={useTyped} className="relative">
          <input
            value={typed}
            onChange={(e) => type(e.target.value)}
            aria-label="Type a chord"
            placeholder="Type a chord, like F♯m7 or D/A"
            autoComplete="off" autoCapitalize="off" spellCheck={false} maxLength={16}
            className="h-11 w-full rounded-xl border border-rule bg-white px-3.5 text-base text-ink outline-none placeholder:text-stone-500 focus:border-chord focus:ring-2 focus:ring-chord/20 md:text-[15px]"
          />
          {typed.trim() && !chord && <span className="pointer-events-none absolute inset-y-0 right-3.5 flex items-center bg-white pl-2 text-[13px] text-stone-600">Enter to use as is</span>}
        </form>
      </div>

      <div className="flex-1 space-y-5 overflow-y-auto border-t border-rule px-4 py-4 font-sans">
        {inSong.length > 0 && (
          <section>
            <h3 className={`${heading} mb-2`}>In this song</h3>
            <Chips chords={inSong} active={activeChord} onPick={take} inSong />
          </section>
        )}
        {alsoFits.length > 0 && (
          <section>
            <h3 className={`${heading} mb-2`}>{home ? `Also at home in ${prettyAccidentals(home.name.replace(/m$/, ""))}${home.name.endsWith("m") ? " minor" : ""}` : "Good ones to start with"}</h3>
            <Chips chords={alsoFits} active={activeChord} onPick={take} />
          </section>
        )}

        <section>
          <div className="mb-2 flex h-8 items-center justify-between">
            <h3 className={heading}>{parts ? "Build it" : "Or build one from its root"}</h3>
            <div role="group" aria-label="Names of the black keys" className="flex rounded-lg bg-paper-deep p-0.5">
              {[false, true].map((f) => (
                <button key={String(f)} type="button" aria-pressed={flats === f} aria-label={f ? "Flats" : "Sharps"} onClick={() => nameBlackKeys(f)}
                  className={`h-7 w-9 cursor-pointer rounded-md text-base font-semibold leading-none transition-colors focus-visible:outline-2 focus-visible:outline-chord ${flats === f ? "bg-white text-chord shadow-sm" : "text-stone-600 hover:text-ink"}`}
                >{f ? "♭" : "♯"}</button>
              ))}
            </div>
          </div>
          <PianoKeys says="Root" picked={parts?.root ?? null} lit={chord ? [...chord.pitches, chord.lowest] : []} flats={flats}
            onPick={(note) => (parts?.root === note ? choose(null) : build({ root: note }))} />

          {/* What can be made of the root, once there is one */}
          {parts && (
            <>
              <div className="mt-3 grid grid-cols-4 gap-1.5" role="group" aria-label="Kind of chord">
                {QUALITIES.map(qualityButton)}
                {showMore && MORE_QUALITIES.map(qualityButton)}
              </div>
              <div className="mt-1.5 flex justify-between">
                <button type="button" aria-expanded={showMore} onClick={() => { setMore(!showMore); remember(MORE_KEY, !showMore); }} className={`${quiet} -ml-2 px-2 py-2`}>
                  {showMore ? "Fewer chords" : "More chords"}
                </button>
                {!parts.bass && (
                  <button type="button" aria-expanded={bassOpen} onClick={() => setBassOpen(!bassOpen)} className={`${quiet} -mr-2 px-2 py-2`}>
                    {bassOpen ? "No bass note" : `Add a bass note, ${prettyAccidentals(parts.root)}/…`}
                  </button>
                )}
              </div>
              {(bassOpen || parts.bass) && (
                <div className="mt-2">
                  <div className="mb-2 flex items-center justify-between">
                    <h3 className={heading}>Bass note</h3>
                    {parts.bass && <button type="button" onClick={() => { setBassOpen(false); build({ bass: null }); }} className={`${quiet} -mr-2 px-2 py-1`}>Remove</button>}
                  </div>
                  <PianoKeys says="Bass" low picked={parts.bass} flats={flats} onPick={(note) => build({ bass: parts.bass === note ? null : note })} />
                </div>
              )}
            </>
          )}
        </section>
      </div>
    </aside>
  );
}
