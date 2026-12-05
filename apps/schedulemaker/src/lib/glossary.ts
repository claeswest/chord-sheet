// Turning the school's codes into words a child can read.
//
// A timetable is written for the people who made it: "MA AAC" is a subject
// code and a teacher's initials. It is the single biggest reason a printed
// schedule is worse than it could be — the information is all there and none
// of it is legible to the person it is for.
//
// A mapping rather than per-cell editing, because a code repeats. "DLE"
// appears eight times on one of these sheets; typing "Denise" eight times is
// tedious, and the ninth time you would type "Denice".

import type { Schedule } from "@/types/schedule";

export type Glossary = {
  /** "DLE" → "Denise" */
  teachers: Record<string, string>;
  /** "MA" → "Matematik" */
  subjects: Record<string, string>;
  /** "MA" → "#f4c9de". The school's own sheet is colour-coded and that is how
   *  a child finds Tuesday; a monochrome copy throws that away. */
  colors: Record<string, string>;
};

export const EMPTY_GLOSSARY: Glossary = { teachers: {}, subjects: {}, colors: {} };

/**
 * A glossary with every map present, whatever was handed in.
 *
 * Anything restored from storage was written by an older version of this file,
 * and an older version had fewer maps. Reading `glossary.colors[code]` off a
 * two-map object throws and takes the whole page with it — which is exactly
 * what happened the first time colours shipped to a browser that already had a
 * schedule saved. JSON.parse succeeds on that data; only the shape is old, so
 * a try/catch around parsing never sees it.
 */
export function normalizeGlossary(g: Partial<Glossary> | null | undefined): Glossary {
  return {
    teachers: g?.teachers ?? {},
    subjects: g?.subjects ?? {},
    colors: g?.colors ?? {},
  };
}

/**
 * Subject codes standard enough across Swedish schools to fill in unasked.
 *
 * Only the ones that are not a guess. "Sv" is Svenska everywhere; "Sp" is
 * Spanska on one sheet and Språkval on the next, so it stays a code. NO and SO
 * are missing on purpose — they are what everyone actually calls them, and
 * writing "Naturorienterande ämnen" across a Tuesday helps nobody.
 *
 * Short forms where the short form is the spoken one: Idrott, not "Idrott och
 * hälsa"; Hemkunskap, not "Hem- och konsumentkunskap". These have to fit in a
 * column an inch wide, and the long name would push out the room number.
 *
 * Matched whole and case-insensitively, so "Eng2" — English, group two — is
 * left alone rather than being flattened to Engelska and losing the group.
 */
const KNOWN_SUBJECTS: Record<string, string> = {
  sv: "Svenska",
  sva: "Svenska som andraspråk",
  ma: "Matematik",
  en: "Engelska",
  eng: "Engelska",
  ty: "Tyska",
  fr: "Franska",
  bi: "Biologi",
  fy: "Fysik",
  ke: "Kemi",
  ge: "Geografi",
  hi: "Historia",
  re: "Religion",
  sh: "Samhällskunskap",
  bd: "Bild",
  bl: "Bild",
  mu: "Musik",
  sl: "Slöjd",
  "sl tr": "Träslöjd",
  "sl tx": "Textilslöjd",
  idh: "Idrott",
  id: "Idrott",
  hkk: "Hemkunskap",
  tk: "Teknik",
  te: "Teknik",
  mo: "Modersmål",
};

/** The name this app would fill in for a code, if it knows one. */
export function suggestedName(code: string): string | undefined {
  return KNOWN_SUBJECTS[code.trim().toLowerCase().replace(/\s+/g, " ")];
}

/**
 * Writes in the names it is sure of, leaving everything else as printed.
 *
 * Keyed on whether the code has been *touched*, not on whether it is empty.
 * Clearing a name is how you say "print the code as the school wrote it", and
 * refilling it on the next load would overrule that every time the page
 * opened.
 */
export function withKnownNames(glossary: Glossary, subjects: string[]): Glossary {
  const named = { ...normalizeGlossary(glossary).subjects };
  for (const code of subjects) {
    if (code in named) continue;
    const guess = suggestedName(code);
    if (guess && guess.toLowerCase() !== code.trim().toLowerCase()) named[code] = guess;
  }
  return { ...normalizeGlossary(glossary), subjects: named };
}

/**
 * Colours assigned to subjects on first read, so the sheet arrives looking
 * like something rather than a wall of one blue.
 *
 * Pale on purpose. These sit behind black text on paper, and a saturated fill
 * costs a fortune in ink and makes the text harder to read at arm's length —
 * which is the one thing this document has to do.
 *
 * ── Why this is a list of colours and not a rule ─────────────────────────────
 * It was a rule: a hue per subject, 137.5° on from the last, at one fixed pale
 * strength. That angle keeps every next hue as far as possible from all the
 * ones before it — on a colour wheel. To an eye it does not. Of the first
 * fourteen hues it gives, five are a pink or a peach (0°, 328°, 20°, 295°,
 * 348°), and at 92% lightness they are five of the same colour. A review of a
 * real sheet said so on 5 Dec 2026: NO, Idrott and Problemlösning were three
 * pinks, and a key that has to be read is no key.
 *
 * So the colours are chosen by eye, ten that have ten different names, and
 * then ten deeper ones of the same hues. Twenty subjects get twenty colours
 * that can be told apart; a schedule with more than that falls back on the
 * old rule for the rest, which is still better than repeating.
 *
 * The first list is what almost every sheet uses: a child in the lower years
 * has eight or ten subjects. The deeper ones cost more ink, so the ten
 * commonest subjects have the pale ones as their own (OWN_COLOUR below), and a
 * subject with no colour of its own takes a pale one for as long as there is
 * one free.
 */
const PALE = {
  peach: "#fbe2c6",
  lavender: "#e1d5f7",
  green: "#d0f1c4",
  blue: "#d1e0fb",
  pink: "#fbcbdf",
  mint: "#c2efe2",
  yellow: "#f6eeaa",
  sky: "#c3e8f5",
  coral: "#f8c7bd",
  lilac: "#eccbf2",
} as const;

const DEEP = {
  orange: "#f5c88d",
  violet: "#c6b4ef",
  leaf: "#a8dc9a",
  cornflower: "#a8c3f3",
  rose: "#f3a5c3",
  teal: "#96dbca",
  gold: "#ecdb72",
  aqua: "#9ed7ea",
  terracotta: "#efa999",
  orchid: "#daa7e6",
} as const;

/** In the order they are handed out to a subject with no colour of its own. */
const PALETTE: string[] = [...Object.values(PALE), ...Object.values(DEEP)];

/**
 * The colour a subject has on every sheet, if it is free.
 *
 * Maths is peach on Elin's sheet and on her brother's, this term and next: a
 * family learns "the peach one is maths" once. Before this a subject's colour
 * depended on how many lessons it happened to have that term.
 *
 * Keyed by the name in lower case. A schedule that has both NO and Biologi
 * gets both colours; one that has two subjects wanting the same colour gives
 * it to the one with more lessons, and the other takes the next free.
 */
const OWN_COLOUR: Record<string, string> = {
  matematik: PALE.peach,
  svenska: PALE.lavender,
  "svenska som andraspråk": PALE.lavender,
  engelska: PALE.blue,
  franska: PALE.green,
  spanska: PALE.green,
  tyska: PALE.green,
  "moderna språk": PALE.green,
  no: PALE.pink,
  so: PALE.mint,
  idrott: PALE.yellow,
  "idrott och hälsa": PALE.yellow,
  teknik: PALE.sky,
  bild: PALE.coral,
  musik: PALE.lilac,

  hemkunskap: DEEP.orange,
  "hem- och konsumentkunskap": DEEP.orange,
  religion: DEEP.violet,
  religionskunskap: DEEP.violet,
  biologi: DEEP.leaf,
  fysik: DEEP.cornflower,
  kemi: DEEP.rose,
  geografi: DEEP.teal,
  historia: DEEP.gold,
  samhällskunskap: DEEP.aqua,
  slöjd: DEEP.terracotta,
  träslöjd: DEEP.terracotta,
  textilslöjd: DEEP.terracotta,
  modersmål: DEEP.orchid,
};

/** That colour, for a code or a name: "MA", "Matematik" and "Ma2" are all maths. */
function ownColour(code: string): string | undefined {
  const key = code.trim().toLowerCase().replace(/\s+/g, " ");
  const ungrouped = key.replace(/\s*\d+$/, "");
  for (const k of [key, ungrouped]) {
    const hit = OWN_COLOUR[k] ?? OWN_COLOUR[(suggestedName(k) ?? "").toLowerCase()];
    if (hit) return hit;
  }
  return undefined;
}

/**
 * Past the palette: a hue 137.5° on from the last, the old rule. Only a
 * schedule with more than twenty subjects ever gets here.
 */
function tintFor(index: number, start = 0): string {
  const hue = (start + index * 137.508) % 360;
  return hslToHex(hue, 0.62, 0.92);
}

/** The first colour nobody has: from the palette, and after it from the rule. */
function nextFree(used: Set<string>, order: string[] = PALETTE): string {
  const free = order.find((c) => !used.has(c));
  if (free) return free;
  for (let i = 0; ; i++) {
    const c = tintFor(i);
    if (!used.has(c)) return c;
  }
}

const inUse = (colors: Record<string, string>) =>
  new Set(Object.values(colors).filter((c) => typeof c === "string" && c !== "").map((c) => c.toLowerCase()));

/**
 * Text that contrasts with the card it sits on, not with the paper.
 *
 * A subject tint is stored data — one hue per subject, the same value whatever
 * style the sheet is printed in — while the ink flips with the style. On the
 * dark paper the two met: near-white text on a pale pink card measured 1.16 to
 * 1, against the 4.5 that readable body text needs. Every lesson on the sheet,
 * which is to say all of its content, was unreadable.
 *
 * The same trap is one colour-picker click away in every other style: the
 * glossary lets anyone choose navy for Matematik, and dark text on navy fails
 * exactly as badly.
 *
 * 0.179 is where the two candidates cross — above it black wins, below it
 * white does — so this is the choice the contrast formula would make, not a
 * guess at one.
 *
 * The small text — the times, the room — is a grey, and a dark one: 7 to 1 or
 * better on the palette's pale colours and 4.8 on its deepest, and still
 * plainly lighter than the subject's name above it. It was a paler grey on
 * the pale cards, 4.2 to 5.3 to 1, which passes on a screen; a review of a
 * real sheet found it too light, above all in print, where a home printer
 * makes small grey type out of dots.
 */
export function inkOn(hex: string): { ink: string; muted: string } {
  return luminance(hex) > 0.179
    ? { ink: "#1a1a1a", muted: "#45454d" }
    : { ink: "#f4f5ff", muted: "#c5cae8" };
}

/**
 * The colour of the bar down a card's left edge: the card's own colour, a
 * good deal stronger.
 *
 * The fill is pale so that the words can be read, and a pale box against pale
 * paper has an edge that is hard to place — which is the edge that says when
 * the lesson starts and ends. The bar is the same hue, three tenths darker
 * and no more saturated than ink can afford, so the box has a side that can
 * be seen from across the kitchen. On a card somebody has made dark it goes
 * the other way.
 */
export function edgeOn(hex: string): string {
  const m = hex.trim().match(/^#?([0-9a-f]{6})$/i);
  if (!m) return "transparent";
  const n = parseInt(m[1], 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => v / 255);
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const l = (max + min) / 2;
  const d = max - min;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (d !== 0) {
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h = (h * 60 + 360) % 360;
  }
  const dark = luminance(hex) <= 0.179;
  return hslToHex(h, Math.min(s, 0.6), dark ? Math.min(0.8, l + 0.3) : Math.max(0.36, l - 0.3));
}

function luminance(hex: string): number {
  const m = hex.trim().match(/^#?([0-9a-f]{6})$/i);
  if (!m) return 1; // unparseable: assume a light card and keep dark ink
  const n = parseInt(m[1], 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

function hslToHex(h: number, s: number, l: number): string {
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const a = s * Math.min(l, 1 - l);
    const v = l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1));
    return Math.round(v * 255).toString(16).padStart(2, "0");
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

/**
 * A colour for one subject that has none, for the lesson somebody adds by hand
 * — "Fritids" after the last lesson of the day, which no school prints.
 *
 * Its own colour if it is a subject that has one and nobody has taken it;
 * otherwise the first colour in the palette that the schedule is not using.
 * A break gets none, as everywhere.
 */
export function withColorFor(glossary: Glossary, subject: string): Glossary {
  const code = subject.trim();
  const colors = normalizeGlossary(glossary).colors;
  if (!code || isBreak(code) || colors[code]) return glossary;
  const used = inUse(colors);
  const own = ownColour(code);
  return { ...glossary, colors: { ...colors, [code]: own && !used.has(own) ? own : nextFree(used) } };
}

/**
 * Fills in a colour for every subject that hasn't got one.
 *
 * In two passes, so that a subject's own colour is not taken by something
 * that merely came earlier in the list: first every subject that has a colour
 * of its own gets it, most lessons first; then the rest take what is free.
 * Colours already in the glossary are left alone and count as taken — which
 * is also what keeps a lesson added by hand from coming out in the colour of
 * the schedule's first subject, as it did until 30 Nov 2026.
 *
 * The same schedule always gives the same colours: a link shared with the
 * class leaves out every colour that is the default, and the other end works
 * them out again with this (lib/share.ts).
 */
export function withDefaultColors(glossary: Glossary, subjects: string[]): Glossary {
  const colors = { ...normalizeGlossary(glossary).colors };
  const used = inUse(colors);
  const waiting: string[] = [];
  for (const code of subjects) {
    if (colors[code]) continue;
    // Breaks stay uncoloured — they are not a subject, and the sheet gives
    // them a band of their own instead.
    if (isBreak(code)) {
      colors[code] = "";
      continue;
    }
    const own = ownColour(code);
    if (own && !used.has(own)) {
      colors[code] = own;
      used.add(own);
    } else {
      waiting.push(code);
    }
  }
  for (const code of waiting) {
    const c = nextFree(used);
    colors[code] = c;
    used.add(c);
  }
  return { ...glossary, colors };
}

/**
 * New colours for every subject, at random: "Slumpa färger".
 *
 * The pale colours are dealt out in a random order, and the deeper ones after
 * them if there are more subjects than pale colours — so every click looks
 * different, a sheet with ten subjects or fewer stays pale, and no two
 * subjects ever share a colour. Nothing keeps its own colour here: that is
 * what the button is for.
 *
 * It replaces colours somebody chose by hand as well. That is what the button
 * says it does, and the editor keeps what was there so it can be put back.
 */
export function withShuffledColors(
  glossary: Glossary,
  subjects: string[],
  random: () => number = Math.random,
): Glossary {
  const colors = { ...normalizeGlossary(glossary).colors };
  const shuffled = <T,>(list: readonly T[]): T[] => {
    const out = [...list];
    for (let i = out.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1));
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  };
  // Breaks stay uncoloured, as in withDefaultColors.
  const order = shuffled(subjects.filter((code) => !isBreak(code)));
  const deal: string[] = [...shuffled(Object.values(PALE)), ...shuffled(Object.values(DEEP))];
  const used = new Set<string>();
  const start = random() * 360;
  order.forEach((code, i) => {
    let c: string | undefined = deal[i];
    for (let k = i - deal.length; c === undefined || used.has(c); k++) c = tintFor(k, start);
    colors[code] = c;
    used.add(c);
  });
  return { ...glossary, colors };
}

/**
 * Every distinct code, most-used first.
 *
 * A real timetable produced 36 of them in first-seen order, which put "MaAr",
 * who teaches six lessons, somewhere in the middle and "PhHe", who teaches
 * one, above him. Naming the four that matter should not mean reading
 * thirty-six boxes to find them.
 */
export function codesIn(schedule: Schedule): { teachers: string[]; subjects: string[] } {
  const teacherCount = new Map<string, number>();
  const subjectCount = new Map<string, number>();
  const teachers: string[] = [];
  const subjects: string[] = [];
  for (const week of schedule.weeks) {
    for (const day of week.days) {
      for (const l of day.lessons) {
        // A cell can name two people — "MaAr,LiOv" — and each is its own code.
        for (const t of (l.teacher ?? "").split(/[,/]/).map((s) => s.trim())) {
          if (!t) continue;
          if (!teachers.includes(t)) teachers.push(t);
          teacherCount.set(t, (teacherCount.get(t) ?? 0) + 1);
        }
        const s = l.subject.trim();
        if (!s) continue;
        if (!subjects.includes(s)) subjects.push(s);
        subjectCount.set(s, (subjectCount.get(s) ?? 0) + 1);
      }
    }
  }
  // Stable: equal counts keep first-seen order rather than shuffling between
  // renders, which would move a box out from under the cursor.
  const by = (counts: Map<string, number>, order: string[]) => (a: string, b: string) =>
    (counts.get(b) ?? 0) - (counts.get(a) ?? 0) || order.indexOf(a) - order.indexOf(b);

  return {
    teachers: [...teachers].sort(by(teacherCount, teachers)),
    subjects: [...subjects].sort(by(subjectCount, subjects)),
  };
}

/**
 * Applies the glossary to one field.
 *
 * An unmapped code is left exactly as printed. A half-filled glossary must
 * never turn a room number into a blank: what the sheet said is always better
 * than nothing, and this is a document someone acts on.
 */
export function say(value: string | undefined, map: Record<string, string>): string | undefined {
  if (!value) return value;
  return value
    .split(/([,/])/) // keep the separators, so "MaAr,LiOv" stays a pair
    .map((part) => {
      const key = part.trim();
      if (key === "" || key === "," || key === "/") return part;
      const named = map[key]?.trim();
      return named ? part.replace(key, named) : part;
    })
    .join("");
}

/**
 * Which codes are worth asking about.
 *
 * Lunch and Rast are not subjects anyone needs renamed, and offering to
 * rename them buries the four codes that matter under a list of things that
 * are already words.
 */
/**
 * A break: not a lesson, but not nothing either.
 *
 * These used to be lumped in with administrative slots and both were faded
 * out together. They are not the same thing. Lunch is the fixed point a school
 * day is measured against — "before lunch" and "after lunch" is how a child
 * describes their own day — so it earns a shape of its own on the sheet,
 * distinct from a lesson without being quieter than one.
 *
 * A break has no subject colour because it is not a subject; it gets a band
 * instead, in the sheet's stylesheet.
 */
// "Lunchrast" and "Mellis" were a meal to the knife and fork (MEAL_WORDS
// below) and a lesson to everything else, so they came out as a coloured box
// with cutlery on it. And a school that writes "Förmiddagsrast" means a break.
const BREAK_WORDS = /^(lunch|lunchrast|frukost|mellanmål|mellis|håltimme|paus|\S*rast)$/i;

export function isBreak(subject: string): boolean {
  return BREAK_WORDS.test(subject.trim());
}

/**
 * A break you eat at, as opposed to one you just have.
 *
 * Narrower than isBreak on purpose: a knife and fork against "Rast" or
 * "Håltimme" would be telling a child there is food when there isn't.
 */
const MEAL_WORDS = /^(lunch|lunchrast|frukost|mellanmål|mellis)$/i;

export function isMeal(subject: string): boolean {
  return MEAL_WORDS.test(subject.trim());
}

/**
 * Everything else is a lesson, including "Extra studietid Matematik" and
 * "Prov-komplettering".
 *
 * They were treated as filler and left uncoloured, which on a sheet where
 * every other block is coloured does not read as unimportant — it reads as
 * unfinished. They are also real: they have a room, a teacher and a time, and
 * a child who misses one has missed something. Colour them like the rest, and
 * let whoever prints it decide otherwise.
 */
export function worthNaming(codes: string[]): string[] {
  // 32 rather than 24: "Extra studietid Matematik" is 25 characters, and the
  // cap was quietly deciding it wasn't worth naming.
  return codes.filter((c) => !isBreak(c) && c.length <= 32);
}
