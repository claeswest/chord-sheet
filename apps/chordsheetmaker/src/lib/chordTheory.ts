// What a chord is made of: its notes by name, what it is called in words, and
// where to put the fingers for it on a guitar. Used by the chord panel, which
// shows and plays the chord somebody is about to place.

const LETTERS = ["C", "D", "E", "F", "G", "A", "B"];
const LETTER_PITCH = [0, 2, 4, 5, 7, 9, 11];
const mod12 = (n: number) => ((n % 12) + 12) % 12;

/** The pitch class of a written note: C is 0, B is 11. */
export function pitchOf(note: string): number {
  const at = LETTERS.indexOf(note[0]);
  return mod12(LETTER_PITCH[at] + (note[1] === "#" ? 1 : note[1] === "b" ? -1 : 0));
}

// ── Qualities ──────────────────────────────────────────────────────────────

/** Semitones above the root for each degree, as "b3" or "9" is said. */
const DEGREES: Record<string, number> = {
  "1": 0, b9: 1, "2": 2, "9": 2, "#9": 3, b3: 3, "3": 4, "4": 5, "11": 5, b5: 6, "#11": 6,
  "5": 7, "#5": 8, b13: 8, "6": 9, "13": 9, bb7: 9, b7: 10, "7": 11,
};

interface Quality { words: string; degrees: string[] }
const q = (words: string, degrees: string): Quality => ({ words, degrees: degrees.split(" ") });

const QUALITIES: Record<string, Quality> = {
  "": q("major", "1 3 5"),
  m: q("minor", "1 b3 5"),
  "7": q("seventh", "1 3 5 b7"),
  m7: q("minor seventh", "1 b3 5 b7"),
  maj7: q("major seventh", "1 3 5 7"),
  sus4: q("suspended fourth", "1 4 5"),
  sus2: q("suspended second", "1 2 5"),
  add9: q("added ninth", "1 3 5 9"),
  "6": q("sixth", "1 3 5 6"),
  "9": q("ninth", "1 3 5 b7 9"),
  dim: q("diminished", "1 b3 b5"),
  dim7: q("diminished seventh", "1 b3 b5 bb7"),
  maj9: q("major ninth", "1 3 5 7 9"),
  m9: q("minor ninth", "1 b3 5 b7 9"),
  "13": q("thirteenth", "1 3 5 b7 9 13"),
  "11": q("eleventh", "1 3 5 b7 9 11"),
  m7b5: q("half-diminished", "1 b3 b5 b7"),
  aug: q("augmented", "1 3 #5"),
  "7b9": q("seventh, flat nine", "1 3 5 b7 b9"),
  "7#9": q("seventh, sharp nine", "1 3 5 b7 #9"),
  m11: q("minor eleventh", "1 b3 5 b7 9 11"),
  m13: q("minor thirteenth", "1 b3 5 b7 9 13"),
  "6/9": q("six-nine", "1 3 5 6 9"),
  "7alt": q("altered seventh", "1 3 b7 b9 #9 b13"),
  // Not on the panel's buttons, but written often enough.
  "5": q("power chord", "1 5"),
  m6: q("minor sixth", "1 b3 5 6"),
  mmaj7: q("minor, major seventh", "1 b3 5 7"),
  madd9: q("minor, added ninth", "1 b3 5 9"),
  "7sus4": q("seventh, suspended fourth", "1 4 5 b7"),
  "9sus4": q("ninth, suspended fourth", "1 4 5 b7 9"),
  add11: q("added eleventh", "1 3 5 11"),
  "7#5": q("augmented seventh", "1 3 #5 b7"),
  "7b5": q("seventh, flat five", "1 3 b5 b7"),
};

/** The same chord as others write it. */
const ALSO: Record<string, string> = {
  maj: "", M: "", major: "", min: "m", "-": "m", minor: "m", M7: "maj7", Maj7: "maj7", "maj.7": "maj7", "Δ": "maj7", "Δ7": "maj7",
  min7: "m7", "-7": "m7", sus: "sus4", "°": "dim", o: "dim", "°7": "dim7", o7: "dim7", "ø": "m7b5", "ø7": "m7b5", "m7(b5)": "m7b5",
  "+": "aug", aug7: "7#5", "+7": "7#5", M9: "maj9", min9: "m9", mM7: "mmaj7", mMaj7: "mmaj7", "m(maj7)": "mmaj7", "69": "6/9",
  "7sus": "7sus4", "9sus": "9sus4", "m(add9)": "madd9", "(add9)": "add9", "7(b9)": "7b9", "7(#9)": "7#9",
};

const WRITTEN = /^([A-G][#b]?)(.*?)(?:\/([A-G][#b]?))?$/;

export interface Chord {
  root: string;
  bass: string | null;
  /** "G minor seventh over B". */
  words: string;
  /** Its notes from the root up, spelled as they are in this chord. */
  notes: string[];
  /** The pitch classes of those, and which of them give the chord its sound. */
  pitches: number[];
  needed: number[];
  rootPitch: number;
  /** The lowest note: the bass where one is written, else the root. */
  lowest: number;
  quality: string;
}

/** Says a note of a chord with the letter its degree has: the third of G♯ is B♯'s neighbour B, never a C. */
function spell(root: string, degree: string): string {
  const steps = Number(degree.replace(/[#b]/g, "")) - 1;
  const at = (LETTERS.indexOf(root[0]) + steps) % 7;
  const pitch = mod12(pitchOf(root) + DEGREES[degree]);
  const off = mod12(pitch - LETTER_PITCH[at] + 6) - 6;
  const name = LETTERS[at] + (off === 1 ? "#" : off === -1 ? "b" : "");
  if (Math.abs(off) <= 1) return name;
  // A double sharp or flat: say the plain name instead.
  const plain = LETTER_PITCH.indexOf(pitch);
  if (plain !== -1) return LETTERS[plain];
  return off > 0 ? `${LETTERS[LETTER_PITCH.indexOf(mod12(pitch - 1))]}#` : `${LETTERS[LETTER_PITCH.indexOf(mod12(pitch + 1))]}b`;
}

/** null for anything whose notes we do not know. It can still be placed. */
export function readChord(written: string): Chord | null {
  const m = WRITTEN.exec(written.trim());
  if (!m) return null;
  const [, root, suffix, bass = null] = m;
  const quality = ALSO[suffix] ?? suffix;
  const known = Object.hasOwn(QUALITIES, quality) ? QUALITIES[quality] : null;
  if (!known) return null;
  const rootPitch = pitchOf(root);
  const pitch = (d: string) => mod12(rootPitch + DEGREES[d]);
  // On six strings something has to go. The fifth is missed least, and in the
  // big chords the ninth under a higher note.
  const top = known.degrees[known.degrees.length - 1];
  const needed = known.degrees.filter((d) => {
    if (d === "5") return known.degrees.length <= 3;
    if (known.degrees.length === 6) return d !== "9" && d !== "b9" && !(d === "3" && top === "11");
    return true;
  });
  return {
    root, bass, quality, rootPitch,
    words: `${root} ${known.words}${bass ? ` over ${bass}` : ""}`,
    notes: known.degrees.map((d) => spell(root, d)),
    pitches: known.degrees.map(pitch),
    needed: needed.map(pitch),
    lowest: bass ? pitchOf(bass) : rootPitch,
  };
}

/**
 * What somebody typed, as it is written on a chart: "f#m7" is F#m7 and "bb" is
 * Bb. null when it does not begin as a chord does.
 */
export function tidyChord(typed: string): string | null {
  const text = typed.trim().replace(/♯/g, "#").replace(/♭/g, "b").replace(/\s+/g, "");
  if (!/^[a-gA-G]/.test(text)) return null;
  const main = text[0].toUpperCase() + text.slice(1);
  return main.replace(/\/([a-g])([#b]?)$/, (_, note: string, sign: string) => `/${note.toUpperCase()}${sign}`);
}

// ── Guitar ─────────────────────────────────────────────────────────────────

/** The open strings from the lowest, as MIDI notes: E A D G B E. */
const STRINGS = [40, 45, 50, 55, 59, 64];
/** A fret for each string from the lowest: 0 is open, null is not played. */
export type Shape = (number | null)[];

/** The shapes everybody learns first, which no rule would choose. */
const OPEN: Record<string, string> = {
  C: "x32010", D: "xx0232", E: "022100", F: "133211", G: "320003", A: "x02220",
  Am: "x02210", Dm: "xx0231", Em: "022000",
  C7: "x32310", D7: "xx0212", E7: "020100", G7: "320001", A7: "x02020", B7: "x21202",
  Am7: "x02010", Dm7: "xx0211", Em7: "022030",
  Cmaj7: "x32000", Dmaj7: "xx0222", Emaj7: "021100", Fmaj7: "xx3210", Gmaj7: "320002", Amaj7: "x02120",
  Csus4: "x33011", Dsus4: "xx0233", Esus4: "022200", Gsus4: "330013", Asus4: "x02230",
  Csus2: "x30013", Dsus2: "xx0230", Gsus2: "300033", Asus2: "x02200",
  Cadd9: "x32030", Eadd9: "022102", Gadd9: "320203", Aadd9: "x02420",
  C6: "x32210", D6: "xx0202", E6: "022120", G6: "320000", A6: "x02222",
  Dm6: "xx0201", Em6: "022020", Am6: "x02212",
  "C/G": "332010", "C/E": "032010", "C/B": "x22010", "D/F#": "200232", "D/A": "x00232", "E/G#": "422100",
  "F/C": "x33211", "G/B": "x20003", "G/D": "xx0003", "A/E": "002220", "A/C#": "x42220", "Am/G": "302210", "Am/C": "x32210",
};

/** Shapes that move along the neck, as frets above the root on the E and the A string. */
const FROM_E: Record<string, Shape> = {
  "": [0, 2, 2, 1, 0, 0], m: [0, 2, 2, 0, 0, 0], "7": [0, 2, 0, 1, 0, 0], m7: [0, 2, 0, 0, 0, 0], maj7: [0, null, 1, 1, 0, null],
  sus4: [0, 2, 2, 2, 0, 0], "6": [0, null, -1, 1, 0, null], "13": [0, null, 0, 1, 2, null],
  m11: [0, null, 0, 0, -2, null], m13: [0, null, 0, 0, 2, null], "5": [0, 2, 2, null, null, null], "7sus4": [0, 2, 0, 2, 0, 0],
};
const FROM_A: Record<string, Shape> = {
  "": [null, 0, 2, 2, 2, 0], m: [null, 0, 2, 2, 1, 0], "7": [null, 0, 2, 0, 2, 0], m7: [null, 0, 2, 0, 1, 0], maj7: [null, 0, 2, 1, 2, 0],
  sus4: [null, 0, 2, 2, 3, 0], sus2: [null, 0, 2, 2, 0, 0], add9: [null, 0, -1, -3, 0, -3], "9": [null, 0, -1, 0, 0, 0],
  dim: [null, 0, 1, 2, 1, null], dim7: [null, 0, 1, 2, 1, 2], m7b5: [null, 0, 1, 0, 1, null], aug: [null, 0, 3, 2, 2, 1],
  maj9: [null, 0, -1, 1, 0, null], m9: [null, 0, -2, 0, 0, null], "7b9": [null, 0, -1, 0, -1, null], "7#9": [null, 0, -1, 0, 1, null],
  "6/9": [null, 0, -1, -1, 0, null], "7alt": [null, 0, -1, 0, 1, 1], "5": [null, 0, 2, 2, null, null], "7sus4": [null, 0, 2, 0, 3, 0],
};

/** The shape with its root as low on the string as all of its frets allow. */
function moved(shape: Shape | undefined, rootPitch: number, open: number): Shape | null {
  if (!shape) return null;
  const least = Math.min(...shape.filter((f): f is number => f !== null));
  let at = mod12(rootPitch - open);
  while (at + least < 0) at += 12;
  return shape.map((f) => (f === null ? null : f + at));
}

const frets = (shape: Shape) => shape.filter((f): f is number => f !== null && f > 0);

/** Fingers the shape takes, the first one lying flat across its lowest fret where it can. */
function fingers(shape: Shape): number {
  const pressed = frets(shape);
  const low = Math.min(...pressed);
  const from = shape.indexOf(low);
  const flat = !shape.slice(from).includes(0);
  return flat ? 1 + pressed.filter((f) => f > low).length : pressed.length;
}

/** For a chord with no shape of its own above: the easiest there is that has its notes and its bass. */
function sought(chord: Chord): Shape | null {
  const allowed = new Set([...chord.pitches, chord.lowest]);
  let best: { shape: Shape; cost: number } | null = null;
  for (let low = 1; low <= 9; low++) {
    const choices = STRINGS.map((open) => {
      const out: (number | null)[] = [null];
      for (const f of [0, low, low + 1, low + 2, low + 3]) if (allowed.has(mod12(open + f))) out.push(f);
      return out;
    });
    const shape: Shape = [];
    const walk = (string: number) => {
      if (string < 6) {
        for (const f of choices[string]) { shape[string] = f; walk(string + 1); }
        return;
      }
      const first = shape.findIndex((f) => f !== null);
      if (first === -1 || mod12(STRINGS[first] + shape[first]!) !== chord.lowest) return;
      const last = 5 - [...shape].reverse().findIndex((f) => f !== null);
      const silent = shape.slice(first, last + 1).filter((f) => f === null).length;
      const sounding = shape.filter((f) => f !== null).length;
      if (sounding < 4 || silent > 1) return;
      const heard = new Set(shape.flatMap((f, i) => (f === null ? [] : [mod12(STRINGS[i] + f)])));
      if (!chord.needed.every((p) => heard.has(p))) return;
      const taken = frets(shape).length ? fingers(shape) : 0;
      if (taken > 4) return;
      const missing = chord.pitches.filter((p) => !heard.has(p)).length;
      const cost = low * 1.2 + taken + silent * 4 + (6 - sounding) * 1.5 + missing * 2;
      if (!best || cost < best.cost) best = { shape: [...shape], cost };
    };
    walk(0);
  }
  return (best as { shape: Shape } | null)?.shape ?? null;
}

const SHAPES = new Map<string, Shape | null>();

/** Where the fingers go for a chord on a guitar, or null when there is no good place. */
export function guitarShape(written: string): Shape | null {
  const chord = readChord(written);
  if (!chord) return null;
  const name = `${chord.root}${chord.quality}${chord.bass ? `/${chord.bass}` : ""}`;
  const known = SHAPES.get(name);
  if (known !== undefined) return known;
  let shape: Shape | null = OPEN[name] ? [...OPEN[name]].map((f) => (f === "x" ? null : Number(f))) : null;
  if (!shape && chord.lowest === chord.rootPitch) {
    const both = [moved(FROM_E[chord.quality], chord.rootPitch, 4), moved(FROM_A[chord.quality], chord.rootPitch, 9)];
    shape = both.filter((s) => s !== null).sort((a, b) => Math.max(...frets(a)) - Math.max(...frets(b)))[0] ?? null;
  }
  shape ??= sought(chord);
  SHAPES.set(name, shape);
  return shape;
}

/** The notes to sound for a chord, low to high, as MIDI numbers: as a guitar plays it where it can. */
export function voicing(written: string): number[] {
  const chord = readChord(written);
  if (!chord) return [];
  const shape = guitarShape(written);
  if (shape) return shape.flatMap((f, i) => (f === null ? [] : [STRINGS[i] + f]));
  const low = 40 + mod12(chord.lowest - 40);
  let at = low;
  return [low, ...chord.pitches.map((p) => (at = at + 1 + mod12(p - at - 1)))];
}
