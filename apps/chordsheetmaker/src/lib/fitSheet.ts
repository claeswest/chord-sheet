// How a song is fitted to the screen in play mode: how large the type is, and
// where a line is broken when it is too long for it. No DOM in here: whoever
// asks brings something that measures text.

import type { ChordToken, LyricLine, SongLine } from "@/types/song";

/** How wide a piece of text is, in pixels. */
export type Measure = (text: string) => number;

export interface Ruler {
  lyric: Measure;
  chord: Measure;
  /** Least space between two chords on a line of words. */
  gap: number;
  /** The same on a line of chords only, where each gap reads as a bar. */
  wideGap: number;
}

/** Where each chord on a line goes, from the left, without any of them overlapping. */
export function placeChords(line: LyricLine, ruler: Ruler): { chord: ChordToken; x: number; right: number }[] {
  const gap = line.text.trim() ? ruler.gap : ruler.wideGap;
  const column = ruler.lyric("M");
  const wanted = (position: number) =>
    position <= line.text.length && line.text
      ? ruler.lyric(line.text.slice(0, position))
      : (line.text ? ruler.lyric(line.text) : 0) + (position - line.text.length) * column;
  let edge = -Infinity;
  return line.chords
    .map((chord) => ({ chord, x: wanted(chord.position) }))
    .sort((a, b) => a.x - b.x)
    .map(({ chord, x }) => {
      const at = Math.max(x, edge + gap);
      edge = at + ruler.chord(chord.chord);
      return { chord, x: at, right: edge };
    });
}

/** How wide a line is, with the chords that reach past its words. */
export function lineWidth(line: SongLine, ruler: Ruler): number {
  if (line.type !== "lyric") return 0;
  const chords = placeChords(line, ruler);
  return Math.max(line.text ? ruler.lyric(line.text) : 0, chords.length ? chords[chords.length - 1].right : 0);
}

/**
 * The line in as many rows as it takes to stay within `max`, broken between
 * words. Every chord stays over its own syllable. A single word longer than
 * the row is left whole: it sticks out, but it can be sung.
 */
export function wrapLine(line: LyricLine, max: number, ruler: Ruler): LyricLine[] {
  if (lineWidth(line, ruler) <= max) return [line];
  const row = (n: number, text: string, chords: ChordToken[], from: number): LyricLine => ({
    ...line,
    id: n ? `${line.id}~${n}` : line.id,
    text,
    chords: chords.map((c) => ({ ...c, position: c.position - from })),
  });

  if (!line.text.trim()) {
    const rows: LyricLine[] = [];
    let held: ChordToken[] = [];
    let start = 0;
    for (const chord of [...line.chords].sort((a, b) => a.position - b.position)) {
      const tried = row(0, "", [...held, chord], held.length ? start : chord.position);
      if (held.length && lineWidth(tried, ruler) > max) {
        rows.push(row(rows.length, "", held, start));
        held = [];
      }
      if (!held.length) start = rows.length ? chord.position : 0;
      held.push(chord);
    }
    if (held.length) rows.push(row(rows.length, "", held, start));
    return rows;
  }

  const { text } = line;
  const rows: LyricLine[] = [];
  let start = 0;
  while (start < text.length) {
    let end = text.length;
    if (ruler.lyric(text.slice(start)) > max) {
      // An indent is not a place to break: it would leave an empty row.
      const firstWord = start + (text.slice(start).length - text.slice(start).trimStart().length);
      let cut = -1;
      for (let i = text.indexOf(" ", firstWord); i !== -1; i = text.indexOf(" ", i + 1)) {
        if (cut !== -1 && ruler.lyric(text.slice(start, i)) > max) break;
        cut = i;
        if (ruler.lyric(text.slice(start, i)) > max) break;
      }
      if (cut !== -1) {
        end = cut;
        while (text[end] === " ") end++;
      }
    }
    const last = end >= text.length;
    const chords = line.chords.filter((c) => c.position >= start && (last || c.position < end));
    rows.push(row(rows.length, last ? text.slice(start) : text.slice(start, end).trimEnd(), chords, start));
    start = end;
  }
  return rows;
}

/** Below this the words cannot be read from a music stand, so a long line is broken instead. */
const SMALLEST_LYRIC = 14;
const LARGEST_LYRIC = 72;
/** How much one press of A+ or A− changes the size. */
export const SIZE_STEP = 1.1;

/**
 * How many times its written size the song is shown at. It grows with the
 * screen, so that it fills a monitor as well as it fills a phone, until the
 * longest line is as wide as there is room for.
 */
export function sheetScale({ widest, lyricPx, width, height, steps = 0 }: {
  /** The longest line at the written size. */
  widest: number;
  /** The written size of the words. */
  lyricPx: number;
  /** The room there is. */
  width: number;
  height: number;
  /** Presses of A+ (or, below zero, A−). */
  steps?: number;
}): number {
  const comfortable = Math.max(1, Math.min(height / 620, height / 36 / lyricPx));
  const fits = widest > 0 ? width / widest : comfortable;
  const auto = Math.max(Math.min(comfortable, fits), Math.min(1, SMALLEST_LYRIC / lyricPx));
  const asked = auto * SIZE_STEP ** steps;
  return Math.min(LARGEST_LYRIC / lyricPx, Math.max(8 / lyricPx, asked));
}

/** Milliseconds as "m:ss". */
export function clock(ms: number): string {
  const seconds = Math.round(ms / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}
