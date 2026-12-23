import { describe, expect, it } from "vitest";
import { guitarShape, pitchOf, readChord, tidyChord, voicing } from "./chordTheory";

const ROOTS = ["C", "C#", "Db", "D", "Eb", "E", "F", "F#", "Gb", "G", "Ab", "A", "Bb", "B"];
const ON_THE_PANEL = ["", "m", "7", "m7", "maj7", "sus4", "sus2", "add9", "6", "9", "dim", "dim7",
  "maj9", "m9", "13", "11", "m7b5", "aug", "7b9", "7#9", "m11", "m13", "6/9", "7alt"];

describe("readChord", () => {
  it("names the notes with the letters a musician would use", () => {
    expect(readChord("G")?.notes).toEqual(["G", "B", "D"]);
    expect(readChord("G#m")?.notes).toEqual(["G#", "B", "D#"]);
    expect(readChord("Ebm7")?.notes).toEqual(["Eb", "Gb", "Bb", "Db"]);
    expect(readChord("Bdim")?.notes).toEqual(["B", "D", "F"]);
    expect(readChord("C9")?.notes).toEqual(["C", "E", "G", "Bb", "D"]);
  });

  it("says it in words, bass and all", () => {
    expect(readChord("F#m7")?.words).toBe("F# minor seventh");
    expect(readChord("D/F#")?.words).toBe("D major over F#");
  });

  it("knows the slash in a six-nine from the one before a bass", () => {
    expect(readChord("C6/9")).toMatchObject({ quality: "6/9", bass: null });
    expect(readChord("C6/9/G")).toMatchObject({ quality: "6/9", bass: "G" });
  });

  it("understands other ways of writing the same chord", () => {
    expect(readChord("CM7")?.notes).toEqual(readChord("Cmaj7")?.notes);
    expect(readChord("Bø")?.notes).toEqual(readChord("Bm7b5")?.notes);
  });

  it("does not guess", () => {
    for (const odd of ["N.C.", "Cfoo", "H", "", "Cconstructor"]) expect(readChord(odd)).toBeNull();
  });
});

describe("tidyChord", () => {
  it("writes what was typed the way a chart does", () => {
    expect(["f#m7", "bb", "b", "am/g", "dsus4 / a", "E♭maj7", "D/f#"].map(tidyChord))
      .toEqual(["F#m7", "Bb", "B", "Am/G", "Dsus4/A", "Ebmaj7", "D/F#"]);
  });
  it("leaves alone what is no chord", () => expect(tidyChord("N.C.")).toBeNull());
});

describe("guitarShape", () => {
  // Every chord the panel can build, with its root and with every bass its own notes give.
  const chords = ROOTS.flatMap((root) => ON_THE_PANEL.flatMap((quality) => {
    const name = root + quality;
    return [name, ...readChord(name)!.notes.slice(1, 3).map((bass) => `${name}/${bass}`)];
  }));

  it("has only the chord's own notes, the right one lowest, and those that make it what it is", () => {
    const wrong: string[] = [];
    for (const name of chords) {
      const shape = guitarShape(name);
      if (!shape) continue;
      const chord = readChord(name)!;
      const heard = voicing(name).map((n) => n % 12);
      const ok = heard.every((p) => chord.pitches.includes(p) || p === chord.lowest)
        && heard[0] === chord.lowest
        && chord.needed.every((p) => heard.includes(p));
      if (!ok) wrong.push(`${name} ${shape.map((f) => f ?? "x").join(" ")}`);
    }
    expect(wrong).toEqual([]);
  });

  it("can be reached by a hand", () => {
    const wide = chords.filter((name) => {
      const pressed = (guitarShape(name) ?? []).filter((f): f is number => !!f);
      return pressed.length > 0 && Math.max(...pressed) - Math.min(...pressed) > 3;
    });
    expect(wide).toEqual([]);
  });

  it("finds one for every chord without a bass of its own", () => {
    expect(chords.filter((n) => !readChord(n)!.bass && !guitarShape(n))).toEqual([]);
  });

  it("gives the shapes a guitarist expects", () => {
    const written = (name: string) => guitarShape(name)!.map((f) => f ?? "x").join("");
    expect(["G", "Am", "F#m", "Bb", "Bm", "Cm", "D/F#", "C#m"].map(written))
      .toEqual(["320003", "x02210", "244222", "x13331", "x24432", "x35543", "200232", "x46654"]);
  });
});

it("tells the notes apart by pitch", () => {
  expect([pitchOf("C#"), pitchOf("Db"), pitchOf("Cb"), pitchOf("B#")]).toEqual([1, 1, 11, 0]);
});
