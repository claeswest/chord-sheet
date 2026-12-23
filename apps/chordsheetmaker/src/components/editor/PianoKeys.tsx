"use client";

import { pitchOf } from "@/lib/chordTheory";
import { prettyAccidentals } from "@/lib/chordFormat";

const WHITE = ["C", "D", "E", "F", "G", "A", "B"];
/** The black keys: which gap between white keys each one covers, and its two names. */
const BLACK = [
  { gap: 1, sharp: "C#", flat: "Db" }, { gap: 2, sharp: "D#", flat: "Eb" },
  { gap: 4, sharp: "F#", flat: "Gb" }, { gap: 5, sharp: "G#", flat: "Ab" }, { gap: 6, sharp: "A#", flat: "Bb" },
];

/**
 * One octave to pick a note from, which also shows the notes of the chord. A
 * sharp or a flat is one press here; it used to be two, on buttons of its own.
 */
export default function PianoKeys({ picked, lit = [], flats, onPick, says, low = false }: {
  /** The note that is chosen, as it is written. */
  picked: string | null;
  /** The pitch classes of the chord. */
  lit?: number[];
  /** Whether the black keys go by their flat names. */
  flats: boolean;
  onPick: (note: string) => void;
  /** Said before the note's name to a screen reader: there may be two keyboards. */
  says: string;
  low?: boolean;
}) {
  const at = picked ? pitchOf(picked) : -1;
  const key = (note: string, black: boolean) => {
    const pitch = pitchOf(note);
    const down = pitch === at;
    // The chosen key goes by the name it was given: Bb stays Bb in a song of sharps.
    const name = down && picked ? picked : note;
    const look = down
      ? "bg-chord text-white"
      : black ? "bg-ink text-white/85 hover:bg-stone-700" : "bg-white text-ink hover:bg-chord/8";
    return {
      type: "button" as const,
      onClick: () => onPick(name),
      "aria-pressed": down,
      "aria-label": `${says} ${name}`,
      className: `flex cursor-pointer flex-col items-center justify-end gap-1 font-semibold transition-colors focus-visible:z-20 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-chord ${look} ${black
        ? "absolute top-0 z-10 h-[60%] w-[10%] -translate-x-1/2 rounded-b-md pb-1.5 text-[11px] shadow-sm shadow-black/30"
        : `h-full flex-1 rounded-b-lg border border-rule text-sm ${low ? "pb-1.5" : "pb-2"}`}`,
      children: (
        <>
          {!down && lit.includes(pitch) && <span aria-hidden className={`h-2 w-2 rounded-full ${black ? "bg-chord-light" : "bg-chord"}`} />}
          {prettyAccidentals(name)}
        </>
      ),
    };
  };
  return (
    <div className={`relative flex gap-px ${low ? "h-20" : "h-28"}`}>
      {WHITE.map((n) => { const { children, ...rest } = key(n, false); return <button key={n} {...rest}>{children}</button>; })}
      {BLACK.map((b) => {
        const { children, ...rest } = key(flats ? b.flat : b.sharp, true);
        return <button key={b.gap} {...rest} style={{ left: `${(b.gap / 7) * 100}%` }}>{children}</button>;
      })}
    </div>
  );
}
