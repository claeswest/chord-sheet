import { describe, expect, it } from "vitest";
import type { LyricLine } from "@/types/song";
import { clock, lineWidth, placeChords, sheetScale, wrapLine, type Ruler } from "./fitSheet";

// Every letter ten pixels wide, so the sums can be done in the head.
const ruler: Ruler = { lyric: (t) => t.length * 10, chord: (t) => t.length * 10, gap: 5, wideGap: 20 };

const line = (text: string, ...chords: [string, number][]): LyricLine => ({
  id: "l", type: "lyric", text, chords: chords.map(([chord, position], i) => ({ id: `c${i}`, chord, position })),
});

/** What stands over each chord: its row's words from there on. */
const under = (rows: LyricLine[]) =>
  rows.flatMap((r) => r.chords.map((c) => `${c.chord}:${r.text.slice(c.position).split(" ")[0]}`));

describe("placeChords", () => {
  it("puts a chord over its letter and pushes crowded ones apart", () => {
    expect(placeChords(line("hello there", ["Am7", 0], ["G", 1], ["C", 6]), ruler).map((p) => p.x)).toEqual([0, 35, 60]);
  });

  it("counts a chord past the last word in the line's width", () => {
    expect(lineWidth(line("hey", ["G", 5]), ruler)).toBe(60);
  });
});

describe("wrapLine", () => {
  const long = line("walking down the road at night", ["Am", 0], ["G", 8], ["C", 17], ["F", 25]);

  it("leaves a line that fits alone", () => {
    expect(wrapLine(long, 300, ruler)).toEqual([long]);
  });

  it("breaks between words and keeps every chord over its word", () => {
    const rows = wrapLine(long, 170, ruler);
    expect(rows.map((r) => r.text)).toEqual(["walking down the", "road at night"]);
    expect(under(rows)).toEqual(["Am:walking", "G:down", "C:road", "F:night"]);
    expect(new Set(rows.map((r) => r.id)).size).toBe(2);
  });

  it("loses no words and no chords at any width", () => {
    for (let width = 10; width < 320; width += 10) {
      const rows = wrapLine(long, width, ruler);
      expect(rows.map((r) => r.text).join(" ")).toBe(long.text);
      expect(under(rows)).toEqual(["Am:walking", "G:down", "C:road", "F:night"]);
    }
  });

  it("does not leave an indent on a row of its own", () => {
    expect(wrapLine(line("    hello there", ["G", 0]), 60, ruler).map((r) => r.text)).toEqual(["    hello", "there"]);
  });

  it("breaks a row of chords only, and starts the next one at the left", () => {
    const rows = wrapLine(line("", ["Am", 0], ["G", 6], ["C", 12], ["F", 18]), 100, ruler);
    expect(rows.map((r) => r.chords.map((c) => c.chord))).toEqual([["Am", "G"], ["C", "F"]]);
    expect(rows[1].chords[0].position).toBe(0);
  });
});

describe("sheetScale", () => {
  it("makes the type larger on a large screen", () => {
    expect(sheetScale({ widest: 300, lyricPx: 14, width: 1700, height: 1000 })).toBeCloseTo(1.61, 1);
  });

  it("stops where the longest line fills the screen", () => {
    expect(sheetScale({ widest: 320, lyricPx: 14, width: 350, height: 844 })).toBeCloseTo(350 / 320);
  });

  it("does not shrink below what can be read, however long the line", () => {
    expect(sheetScale({ widest: 900, lyricPx: 16, width: 350, height: 844 }) * 16).toBe(14);
  });

  it("lets A+ go past what fits, since the lines then break", () => {
    const at = (steps: number) => sheetScale({ widest: 900, lyricPx: 14, width: 350, height: 844, steps });
    expect(at(2)).toBeGreaterThan(at(1));
    expect(at(-1)).toBeLessThan(at(0));
  });
});

it("writes a time as minutes and seconds", () => {
  expect([clock(225_000), clock(59_700), clock(5_000)]).toEqual(["3:45", "1:00", "0:05"]);
});
