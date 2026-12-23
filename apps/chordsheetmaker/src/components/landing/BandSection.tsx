"use client";

// One chart, three people reading it. Each page has the control its reader
// would reach for, and it works on that page alone, which is how it is in the
// app: what someone sets in play mode is theirs and changes nobody else's.

import { useState } from "react";
import Image from "next/image";
import type { SongLine } from "@/types/song";
import { hexToRgba, type SongStyle } from "@/lib/songStyle";
import { songKey, transposeSong } from "@/lib/transpose";
import SheetLines from "./SheetLines";

/** The band plays it up here, where the singer wants it: G becomes B♭. */
const BAND_SHIFT = 3;
const MAX_CAPO = 9;

export default function BandSection({ song, freeShares }: {
  song: { title: string; lines: SongLine[]; style: SongStyle; picture: string };
  freeShares: string;
}) {
  const [size, setSize] = useState(3);
  const [capo, setCapo] = useState(3);
  const [shift, setShift] = useState(BAND_SHIFT);
  const key = songKey(song.lines, shift);

  const readers = [
    {
      who: "The singer",
      does: "hides the chords and makes the words big.",
      note: "Words only",
      lines: song.lines, words: true, scale: 1 + size * 0.09,
      value: "Text size",
      less: { label: "Smaller text", off: size === 0, go: () => setSize((n) => Math.max(0, n - 1)) },
      more: { label: "Larger text", off: size === 5, go: () => setSize((n) => Math.min(5, n + 1)) },
    },
    {
      who: "The guitarist",
      does: "puts on a capo and gets the easy shapes.",
      note: capo ? `Capo ${capo}` : "No capo",
      lines: transposeSong(song.lines, BAND_SHIFT - capo), words: false, scale: 1,
      value: capo ? `Capo ${capo}` : "No capo",
      less: { label: "Capo down a fret", off: capo === 0, go: () => setCapo((n) => Math.max(0, n - 1)) },
      more: { label: "Capo up a fret", off: capo === MAX_CAPO, go: () => setCapo((n) => Math.min(MAX_CAPO, n + 1)) },
    },
    {
      who: "The pianist",
      does: "reads the key it sounds in.",
      note: `Key of ${key}`,
      lines: transposeSong(song.lines, shift), words: false, scale: 1,
      value: `Key ${key}`,
      less: { label: "Down a semitone", off: shift === -11, go: () => setShift((n) => Math.max(-11, n - 1)) },
      more: { label: "Up a semitone", off: shift === 11, go: () => setShift((n) => Math.min(11, n + 1)) },
    },
  ];

  return (
    <section id="band" className="lp-band scroll-mt-16">
      <div className="lp-wide">
        <div className="lp-head">
          <h2>One link for the whole band</h2>
          <p>
            Send the chart and everyone opens it in their own browser, without an account. Each of
            them sets up the page their way, and nobody&apos;s changes touch anyone else&apos;s.
          </p>
        </div>
        <ul className="lp-readers">
          {readers.map((r) => (
            <li key={r.who}>
              <div className="lp-page">
                <Image src={song.picture} alt="" fill sizes="(max-width: 900px) 90vw, 380px" className="object-cover" />
                <div className="lp-page-sheet" style={{ background: hexToRgba(song.style.background ?? "#ffffff", 0.78) }}>
                  <p className="lp-page-note" style={{ color: song.style.chords.color }}>{r.note}</p>
                  <SheetLines lines={r.lines} style={song.style} words={r.words} scale={r.scale} />
                </div>
                <div className="lp-stepper lp-page-step" role="group" aria-label={`${r.who}: ${r.value}`}>
                  <button type="button" onClick={r.less.go} disabled={r.less.off} aria-label={r.less.label}>−</button>
                  <output aria-live="polite">{r.value}</output>
                  <button type="button" onClick={r.more.go} disabled={r.more.off} aria-label={r.more.label}>+</button>
                </div>
              </div>
              <p className="lp-reader"><strong>{r.who}</strong> {r.does}</p>
            </li>
          ))}
        </ul>
        <p className="lp-foot-note">{freeShares}</p>
      </div>
    </section>
  );
}
