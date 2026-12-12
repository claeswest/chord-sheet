import { describe, it, expect } from "vitest";
import { parseChordSheet, tidyLyricSpacing } from "./parseChordSheet";
import type { LyricLine, SongLine } from "@/types/song";

/** The words of a line, and under each chord the word it sits over. */
function overWhat(line: SongLine) {
  const l = line as LyricLine;
  return {
    text: l.text,
    chords: l.chords.map((c) => `${c.chord}:${l.text.slice(c.position).split(" ")[0]}`),
  };
}

const lyric = (text: string, chords: [string, number][] = []): LyricLine => ({
  id: "l", type: "lyric", text, chords: chords.map(([chord, position], i) => ({ id: `c${i}`, chord, position })),
});

describe("tidyLyricSpacing", () => {
  it("closes the gaps a typewriter sheet pads its words with, and keeps each chord over its word", () => {
    const [line] = parseChordSheet("Em7   A7    Dm   C    Bb\nWhy   she   had  to   go");
    expect(overWhat(line)).toEqual({
      text: "Why she had to go",
      chords: ["Em7:Why", "A7:she", "Dm:had", "C:to", "Bb:go"],
    });
  });

  it("does the same for chords written in brackets", () => {
    const [line] = parseChordSheet("[Em7]Why   [A7]she   [Dm]had  [C]to   [Bb]go");
    expect(overWhat(line)).toEqual({
      text: "Why she had to go",
      chords: ["Em7:Why", "A7:she", "Dm:had", "C:to", "Bb:go"],
    });
  });

  it("leaves a line that was never stretched exactly as it was", () => {
    const line = lyric("Hello darkness, my old friend", [["Am", 0], ["G", 6]]);
    expect(tidyLyricSpacing([line])[0]).toBe(line);
  });

  it("takes away spaces before the first word", () => {
    const [line] = tidyLyricSpacing([lyric("   Hello world", [["C", 3], ["G", 9]])]);
    expect(overWhat(line)).toEqual({ text: "Hello world", chords: ["C:Hello", "G:world"] });
  });

  it("keeps a chord in the middle of a word where it was", () => {
    const [line] = tidyLyricSpacing([lyric("Yes   ter   day", [["F", 0], ["Em", 8], ["A7", 14]])]);
    expect(line).toMatchObject({ text: "Yes ter day", chords: [{ position: 0 }, { position: 6 }, { position: 10 }] });
  });

  it("leaves a gap with a chord in it: that change falls between the words", () => {
    // A held note or a pause, with the chord changing under it.
    const line = lyric("Hello          world", [["G", 0], ["D", 9]]);
    expect(tidyLyricSpacing([line])[0]).toBe(line);
  });

  it("leaves a gap that holds the chords of a break, so they do not pile up", () => {
    // Two chords inside the gap, and a third on the next word.
    const line = lyric("Stop          go", [["C", 0], ["F", 6], ["G", 10], ["Am", 14]]);
    expect(tidyLyricSpacing([line])[0]).toBe(line);
  });

  it("closes the padded gaps in a line and still keeps the one with a chord in it", () => {
    const [line] = tidyLyricSpacing([lyric("One   two        three   four", [["C", 0], ["G", 6], ["Am", 12], ["F", 17], ["C", 25]])]);
    expect(line).toMatchObject({
      text: "One two        three four",
      chords: [{ position: 0 }, { position: 4 }, { position: 10 }, { position: 15 }, { position: 21 }],
    });
  });

  it("leaves a line without chords as it was written", () => {
    const line = lyric("Oh    oh    oh");
    expect(tidyLyricSpacing([line])[0]).toBe(line);
  });

  it("keeps the room at the end of a line for chords after the last word", () => {
    const line = lyric("Fade out      ", [["C", 0], ["G", 10], ["D", 13]]);
    expect(tidyLyricSpacing([line])[0]).toBe(line);
  });

  it("drops spaces at the end that hold nothing", () => {
    const [line] = tidyLyricSpacing([lyric("Fade  out   ", [["C", 0]])]);
    expect(line).toMatchObject({ text: "Fade out", chords: [{ position: 0 }] });
  });

  it("keeps a chord placed past the end as far past it as it was", () => {
    const [line] = tidyLyricSpacing([lyric("One   two", [["C", 0], ["G", 12]])]);
    expect(line).toMatchObject({ text: "One two", chords: [{ position: 0 }, { position: 10 }] });
  });

  it("does not touch a line of chords with no words", () => {
    const line = lyric("    ", [["F", 0], ["C", 2]]);
    expect(tidyLyricSpacing([line])[0]).toBe(line);
  });

  it("never puts two chords on the same spot", () => {
    const padded = "[C]One    [G]two  [Am]  [F]three      [C]four   [G]";
    for (const line of parseChordSheet(padded)) {
      if (line.type !== "lyric") continue;
      const spots = line.chords.map((c) => c.position);
      expect(new Set(spots).size).toBe(spots.length);
      // and in the order they were written
      expect([...spots].sort((a, b) => a - b)).toEqual(spots);
    }
  });
});
