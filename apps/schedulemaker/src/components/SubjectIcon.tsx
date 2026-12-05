"use client";

// A small drawing per subject.
//
// The knife and fork on lunch turned out to do more than decorate: on a sheet
// meant for a fridge, a child who does not yet read fluently can find the
// thing by its shape. This is the same idea for the rest of the week.
//
// ── Three rounds ─────────────────────────────────────────────────────────────
// First they were outlines in one colour. On 29 Nov 2026 the owner asked for
// them to be more charming and more professional, and they got a faint wash
// and one small detail each. On 4 Dec he looked again and said what was still
// true: "de är lite simpla och inte så bra". An outline with a tint is still
// an outline, and at five millimetres it is a few grey lines beside a word.
//
// So they are in colour now, each a little picture of the thing: a white
// football with its black patch, a palette with four dabs of paint, a blue
// globe with green land. Colour is what the eye finds at that size — it is
// why an emoji reads at twelve pixels and a line icon does not. The line is
// still there, in the card's own ink, so every one keeps its shape on any of
// the pale colours a subject can have.
//
// Their colours are their own and are written on the shapes as attributes,
// not as classes: the PDF made in the browser lifts each drawing out of the
// page as a picture of its own, and a class means nothing there. The
// ink-saving sheet takes the colours away again and leaves the lines (see
// globals.css) — every drawing has to make sense that way too, which is why
// each coloured shape has a line round it or a line beside it.
//
// They are drawn on a 24 grid and printed at 4 to 7mm, and that still decides
// what can be in them: one pentagon on the ball, four dabs on the palette.
//
// ── Which subjects ───────────────────────────────────────────────────────────
// Slöjd, Teknik and Fritids were without a drawing until this round. The
// reason given for slöjd was that a hammer says woodwork and not textiles;
// true, so slöjd is a pair of scissors, which both halves use, and the hammer
// is kept for a schedule that says träslöjd outright. SO/NO together in one
// box still gets nothing: it is two subjects, and half a label is a wrong one.

type Key =
  | "meal"
  | "ball"
  | "note"
  | "palette"
  | "book"
  | "speech"
  | "flask"
  | "globe"
  | "maths"
  | "pot"
  | "scissors"
  | "hammer"
  | "gear"
  | "kite";

/**
 * Codes, and the words they become once named.
 *
 * Both, because the glossary rewrites the sheet as you name things and the
 * icon should not disappear the moment "Ma" becomes "Matematik".
 */
const FOR: Record<string, Key> = {
  lunch: "meal", lunchrast: "meal", frukost: "meal", mellanmål: "meal", mellis: "meal",

  ma: "maths", matematik: "maths", matte: "maths",

  sv: "book", svenska: "book", sva: "book", "svenska som andraspråk": "book",

  en: "speech", eng: "speech", engelska: "speech",
  fr: "speech", franska: "speech", sp: "speech", spanska: "speech",
  ty: "speech", tyska: "speech", mo: "speech", ml: "speech", modersmål: "speech",
  m1: "speech", m2: "speech", "moderna språk": "speech",

  no: "flask", bi: "flask", fy: "flask", ke: "flask",
  biologi: "flask", fysik: "flask", kemi: "flask",

  so: "globe", hi: "globe", ge: "globe", re: "globe", sh: "globe",
  historia: "globe", geografi: "globe", religion: "globe", religionskunskap: "globe",
  samhällskunskap: "globe",

  idh: "ball", id: "ball", idrott: "ball", "idrott och hälsa": "ball",

  mu: "note", musik: "note",

  bd: "palette", bl: "palette", bild: "palette",

  hkk: "pot", hemkunskap: "pot", "hem- och konsumentkunskap": "pot",

  sl: "scissors", slöjd: "scissors", "sl tx": "scissors", textilslöjd: "scissors", textil: "scissors",
  "sl tr": "hammer", träslöjd: "hammer", "trä- och metallslöjd": "hammer",

  tk: "gear", te: "gear", teknik: "gear",

  fritids: "kite", fritidshem: "kite", fritis: "kite",
};

/**
 * Which drawing a subject gets, if any.
 *
 * Tries the whole label first, then the word before a hyphen — so
 * "Ma-Problemlösning" is still maths, while "Extra studietid Matematik" gets
 * nothing, because its first word is not a subject and guessing from the last
 * one would put a ruler on a study period.
 */
export function iconFor(subject: string): Key | undefined {
  const s = subject.trim().toLowerCase().replace(/\s+/g, " ");
  // "Eng2" is English, group two. The group matters in the name and not at
  // all to the picture.
  const ungrouped = s.replace(/\s*\d+$/, "");
  // Hyphen only, never the slash: "Ma-Problemlösning" is maths, but "SO/NO"
  // is two subjects at once and half a label is a wrong one. The whole label
  // is tried first, so "Hem- och konsumentkunskap" is found before its hyphen
  // is ever looked at.
  return FOR[s] ?? FOR[ungrouped] ?? FOR[s.split(/[-–]/)[0].trim()];
}

// The colours. A handful, shared between the drawings so that they look like
// one set: bright enough to be found on a pale card, and none of them a
// colour a card can have (those are far paler).
const RED = "#ef5b5b";
const ORANGE = "#f59e42";
const YELLOW = "#ffd23f";
const GREEN = "#5cc47a";
const BLUE = "#4f9df0";
const SKY = "#86c5f7";
const PURPLE = "#9b7fe8";
const TAN = "#e9c79c";
const BROWN = "#bb8553";
const GREY = "#c9d3e6";
const WHITE = "#ffffff";

/** A patch of colour with no line of its own: it lies inside a shape that has one. */
const flat = (fill: string) => ({ fill, stroke: "none" });
/**
 * The black of a football's patches. Not the line's colour: on a card somebody
 * has made dark the line turns light, and light patches on a white ball are
 * no patches at all. The ink-saving sheet leaves this one colour alone.
 */
const BLACK = { fill: "#1a1a1a", stroke: "none" };
/** Solid, in the line's own colour: a pivot. Stays on the ink-saving sheet. */
const INK = { fill: "currentColor", stroke: "none" };
/** A white line on a coloured shape. The ink-saving sheet draws it in ink instead. */
const WHITE_LINE = { stroke: WHITE, strokeWidth: 2.1 };

const PATHS: Record<Key, React.ReactNode> = {
  // A plate between a fork and a knife.
  meal: (
    <>
      <circle cx="12" cy="12.4" r="5.2" fill={WHITE} />
      <circle cx="12" cy="12.4" r="2.5" {...flat(GREY)} />
      <path d="M3.1 4.6v3.6a1.6 1.6 0 0 0 3.2 0V4.6M4.7 9.8v9.8" />
      <path d="M20.9 19.6V4.6c-1.8 1.2-2.5 3.9-2.1 7.3h2.1" />
    </>
  ),
  // A football: white, with a black patch in the middle and five at the rim.
  // With only the middle one and its seams it was a steering wheel; the
  // patches at the rim are what make it a ball.
  ball: (
    <>
      <circle cx="12" cy="12" r="8.6" fill={WHITE} />
      <path
        d="M10.71 5.94L9.16 4.2A8.3 8.3 0 0 1 14.84 4.2L13.29 5.94ZM17.37 8.9L18.54 6.89A8.3 8.3 0 0 1 20.29 12.29L18.17 11.35ZM16.61 16.15L18.88 16.64A8.3 8.3 0 0 1 14.29 19.98L14.52 17.66ZM9.48 17.66L9.71 19.98A8.3 8.3 0 0 1 5.12 16.64L7.39 16.15ZM5.83 11.35L3.71 12.29A8.3 8.3 0 0 1 5.46 6.89L6.63 8.9Z"
        {...BLACK}
      />
      <path d="M12 8.2l3.6 2.6-1.4 4.2H9.8l-1.4-4.2z" {...BLACK} />
      <path d="M12 8.2V5.8M15.6 10.8l2.3-.72M14.2 15l1.44 2.02M9.8 15l-1.44 2.02M8.4 10.8l-2.3-.72" strokeWidth="1.5" />
    </>
  ),
  note: (
    <>
      <path d="M9.7 17.2V6.3l8.5-2.1v11" />
      <path d="M9.7 9.4l8.5-2.1" />
      <ellipse cx="7.3" cy="17.5" rx="2.8" ry="2.2" transform="rotate(-16 7.3 17.5)" fill={PURPLE} />
      <ellipse cx="15.8" cy="15.4" rx="2.8" ry="2.2" transform="rotate(-16 15.8 15.4)" fill={PURPLE} />
    </>
  ),
  // Bild. It was a pencil while everything was one colour, because a palette
  // without paint is a bean. With paint it is the better picture.
  palette: (
    <>
      <path
        d="M12 3.6c-5.1 0-9.2 3.6-9.2 8.2 0 4.4 3.5 7.9 7.8 7.9 1.5 0 2.1-1 1.7-2.3-.4-1.3.4-2.4 1.9-2.4h2.5c2.6 0 4.5-1.9 4.5-4.7 0-3.8-4.1-6.7-9.2-6.7z"
        fill={TAN}
      />
      <circle cx="7.3" cy="11.4" r="1.6" {...flat(RED)} />
      <circle cx="10.3" cy="7.5" r="1.6" {...flat(YELLOW)} />
      <circle cx="14.7" cy="7.4" r="1.6" {...flat(BLUE)} />
      <circle cx="17.6" cy="10.6" r="1.6" {...flat(GREEN)} />
    </>
  ),
  // An open book: white pages in a blue cover.
  book: (
    <>
      <path d="M3 7.4v12.3c3.3-.6 6.3 0 9 1.5 2.7-1.5 5.7-2.1 9-1.5V7.4" fill={BLUE} />
      <path
        d="M12 6.8C10 5.2 7.2 4.6 4.4 5.1v12.4c2.8-.5 5.6.1 7.6 1.7 2-1.6 4.8-2.2 7.6-1.7V5.1c-2.8-.5-5.6.1-7.6 1.7z"
        fill={WHITE}
      />
      <path d="M12 6.8v12.4" />
    </>
  ),
  // Two bubbles, because a language is something said to somebody.
  speech: (
    <>
      <path
        d="M12 9h6.5A2.5 2.5 0 0 1 21 11.5V16a2.5 2.5 0 0 1-2.5 2.5v2.4l-2.8-2.4H12A2.5 2.5 0 0 1 9.5 16v-4.5A2.5 2.5 0 0 1 12 9z"
        fill={YELLOW}
      />
      <path
        d="M5.5 3.5h7A2.5 2.5 0 0 1 15 6v4a2.5 2.5 0 0 1-2.5 2.5H8l-3 2.6v-2.7A2.5 2.5 0 0 1 3 10V6a2.5 2.5 0 0 1 2.5-2.5z"
        fill={BLUE}
      />
      <path d="M6.3 8h.01M9 8h.01M11.7 8h.01" {...WHITE_LINE} />
    </>
  ),
  // A flask with something green in it, bubbling.
  flask: (
    <>
      <path
        d="M9.8 7v3.6L5.2 18a1.9 1.9 0 0 0 1.7 2.8h10.2a1.9 1.9 0 0 0 1.7-2.8l-4.6-7.4V7z"
        {...flat(WHITE)}
      />
      <path d="M6.75 15.5h10.5L18.8 18a1.9 1.9 0 0 1-1.7 2.8H6.9A1.9 1.9 0 0 1 5.2 18z" {...flat(GREEN)} />
      <path d="M9.8 7v3.6L5.2 18a1.9 1.9 0 0 0 1.7 2.8h10.2a1.9 1.9 0 0 0 1.7-2.8l-4.6-7.4V7" />
      <path d="M8.6 7h6.8" />
      <circle cx="10.6" cy="3.5" r="1.3" {...flat(GREEN)} />
      <circle cx="14.3" cy="2.6" r="0.95" {...flat(GREEN)} />
    </>
  ),
  // The globe from the classroom: sea, land, and a foot to stand on.
  globe: (
    <>
      <circle cx="12" cy="10.3" r="7.3" {...flat(SKY)} />
      <path
        d="M7.5 6.3c1.8-1 3.9-.4 4.1 1 .2 1.3-1.3 1.7-1.6 3-.3 1.2.7 2.1-.2 3-.9.9-2.6.3-3.3-.9-.9-1.6-.8-4.8 1-6.1z"
        {...flat(GREEN)}
      />
      <path
        d="M14.8 8.9c1.2-.6 2.6 0 2.8 1.2.2 1.3-.6 2.8-1.8 3.1-1.2.3-1.9-.7-1.8-1.9.1-1 .1-2 .8-2.4z"
        {...flat(GREEN)}
      />
      <circle cx="12" cy="10.3" r="7.3" />
      <path d="M12 17.6v3M8.4 20.9h7.2" />
    </>
  ),
  // The four signs a child meets in maths, a key each. A ruler was the first
  // attempt, long ago, and read as a battery.
  maths: (
    <>
      <rect x="2.6" y="2.6" width="8.8" height="8.8" rx="2.2" {...flat(RED)} />
      <rect x="12.6" y="2.6" width="8.8" height="8.8" rx="2.2" {...flat(BLUE)} />
      <rect x="2.6" y="12.6" width="8.8" height="8.8" rx="2.2" {...flat(GREEN)} />
      <rect x="12.6" y="12.6" width="8.8" height="8.8" rx="2.2" {...flat(ORANGE)} />
      <path d="M7 4.8v4.4M4.8 7h4.4" {...WHITE_LINE} />
      <path d="M14.8 7h4.4" {...WHITE_LINE} />
      <path d="M5.4 15.4l3.2 3.2M8.6 15.4l-3.2 3.2" {...WHITE_LINE} />
      <path d="M14.8 15.8h4.4M14.8 18.2h4.4" {...WHITE_LINE} />
    </>
  ),
  // A red pot with its lid on and something cooking in it.
  pot: (
    <>
      <path d="M5.2 12h13.6v4.2a3.4 3.4 0 0 1-3.4 3.4H8.6a3.4 3.4 0 0 1-3.4-3.4z" fill={RED} />
      <path d="M5.2 13.9H3M18.8 13.9H21" />
      <path d="M7 12a5 3 0 0 1 10 0z" fill={GREY} />
      <path d="M9.6 2.9c-.9 1.1.9 1.9 0 3.1M14.4 2.9c-.9 1.1.9 1.9 0 3.1" />
    </>
  ),
  // Slöjd, and textiles when a schedule says so: both halves cut.
  scissors: (
    <>
      <path d="M8.7 15.3L17.8 3.6M15.3 15.3L6.2 3.6" />
      <circle cx="6.9" cy="17.8" r="3" fill={ORANGE} />
      <circle cx="17.1" cy="17.8" r="3" fill={ORANGE} />
      <circle cx="12" cy="11" r="1.1" {...INK} />
    </>
  ),
  // Woodwork, only where the schedule says woodwork.
  hammer: (
    <>
      <path d="M10.8 9.5h2.4V20a1.2 1.2 0 0 1-2.4 0z" fill={BROWN} />
      <path d="M5 4.5h9.5a4 4 0 0 1 4 4v1H5z" fill={GREY} />
    </>
  ),
  // Teknik: a cog. Its teeth are one dashed ring, eight dashes round.
  gear: (
    <>
      <circle cx="12" cy="12" r="7.4" strokeWidth="3.2" strokeDasharray="2.9 2.912" strokeLinecap="butt" />
      <circle cx="12" cy="12" r="6" fill={GREY} />
      <circle cx="12" cy="12" r="2.3" fill={WHITE} />
    </>
  ),
  // Fritids: a kite, for the part of the day that is nobody's lesson.
  kite: (
    <>
      <path d="M12 2.6l6 7.4-6 9.4-6-9.4z" {...flat(YELLOW)} />
      <path d="M12 2.6l6 7.4h-6z" {...flat(RED)} />
      <path d="M6 10h6v9.4z" {...flat(BLUE)} />
      <path d="M12 2.6l6 7.4-6 9.4-6-9.4z" />
      <path d="M12 2.6v16.8M6 10h12" />
      <path d="M12 19.4c1.6.9.4 2 2 2.9" />
    </>
  ),
};

export default function SubjectIcon({ subject }: { subject: string }) {
  const key = iconFor(subject);
  if (!key) return null;
  return (
    <svg className="subject-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      {PATHS[key]}
    </svg>
  );
}
