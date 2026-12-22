"use client";

// A small drawing per subject.
//
// The knife and fork on lunch turned out to do more than decorate: on a sheet
// meant for a fridge, a child who does not yet read fluently can find the
// thing by its shape. This is the same idea for the rest of the week.
//
// ── Four rounds ──────────────────────────────────────────────────────────────
// First they were outlines in one colour, then outlines with a faint wash, and
// from 4 Dec 2026 small pictures in colour with a black line round them. On
// 22 Dec 2026 the owner asked for them to look more professional. The line was
// what stood in the way: at five millimetres a black line on both sides of a
// shape is most of the shape, and it was the line one saw and not the colour.
//
// So there is no line round them now. Each is made of solid shapes in clear
// colours, strong enough to stand on any of the pale cards, with a darker half
// or edge for the side that is in shadow. That is the whole language, and the
// styles' illustrations (ThemeIllustration.tsx) are drawn in it too.
//
// Their colours are written on the shapes as attributes. The ink-saving sheet
// is made by the stylesheet (globals.css, "Drawings") out of the same shapes:
//
//   a shape with a fill    → white, with a black line round it
//   a line with a stroke   → a black line
//   class "t", a tone      → gone: it is only light and shade
//   class "d", a dark part → solid black
//
// Every drawing has to make sense that way too.
//
// They are drawn on a 24 grid and printed at 4 to 7mm, and that still decides
// what can be in them: four dabs on the palette, two lines on a page.
//
// ── Which subjects ───────────────────────────────────────────────────────────
// Slöjd is a pair of scissors, which both halves use; träslöjd is a hammer and
// textilslöjd a reel of thread where the schedule says which. NO is a flask
// and SO a globe, and their subjects have had one each since 22 Dec 2026: in
// the upper years they stand side by side on the sheet, and four globes told
// nobody anything. SO/NO together in one box still gets nothing: it is two
// subjects, and half a label is a wrong one.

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
  | "kite"
  | "leaf"
  | "magnet"
  | "temple"
  | "candle"
  | "people"
  | "thread";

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

  no: "flask", ke: "flask", kemi: "flask",
  bi: "leaf", biologi: "leaf",
  fy: "magnet", fysik: "magnet",

  so: "globe", ge: "globe", geografi: "globe",
  hi: "temple", historia: "temple",
  re: "candle", religion: "candle", religionskunskap: "candle",
  sh: "people", samhällskunskap: "people",

  idh: "ball", id: "ball", idrott: "ball", "idrott och hälsa": "ball",

  mu: "note", musik: "note",

  bd: "palette", bl: "palette", bild: "palette",

  hkk: "pot", hemkunskap: "pot", "hem- och konsumentkunskap": "pot",

  sl: "scissors", slöjd: "scissors",
  "sl tx": "thread", textilslöjd: "thread", textil: "thread",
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

// The colours, each with the one it has in the shade. Shared between the
// drawings so that they look like one set.
const RED = "#e8505b";
const RED_SHADE = "#c23645";
const ORANGE = "#f58a2c";
const YELLOW = "#ffc238";
const YELLOW_SHADE = "#e79f16";
const GREEN = "#43b06a";
const GREEN_SHADE = "#2d8c50";
const BLUE = "#3f86e6";
const BLUE_SHADE = "#2a65bd";
const PURPLE = "#7a5bd6";
const PURPLE_SHADE = "#5a3db3";
const PINK = "#e4588f";
const PINK_SHADE = "#bf3a70";
const WOOD = "#b8763c";
const WOOD_SHADE = "#8f5626";
const SAND = "#d9a05f";
const STEEL = "#8493ad";
const STEEL_SHADE = "#5f6d88";
const MIST = "#dbe3ef";
const WHITE = "#ffffff";
/** Dark, but on a shape of its own and so never against the card. */
const NAVY = "#232b45";
/** The card's own ink, for a dark thing that stands on the card itself: on a
 *  dark style's lunch band the words are light, and so must the fork be. */
const INK = "currentColor";

/** A cog as one shape: `n` teeth between two circles, and a hole. */
function cog(n: number, inner: number, outer: number, hole: number): string {
  const at = (r: number, a: number) => `${(12 + r * Math.cos(a)).toFixed(2)} ${(12 + r * Math.sin(a)).toFixed(2)}`;
  const step = (2 * Math.PI) / n;
  let d = "";
  for (let i = 0; i < n; i++) {
    const a = i * step - Math.PI / 2;
    d += `${i ? "L" : "M"}${at(inner, a - step * 0.3)}L${at(outer, a - step * 0.18)}L${at(outer, a + step * 0.18)}L${at(inner, a + step * 0.3)}`;
  }
  return `${d}ZM${12 + hole} 12A${hole} ${hole} 0 1 0 ${12 - hole} 12A${hole} ${hole} 0 1 0 ${12 + hole} 12Z`;
}
const COG = cog(8, 7.1, 9.9, 3);

const PATHS: Record<Key, React.ReactNode> = {
  // A plate between a fork and a knife.
  meal: (
    <>
      <circle cx="12" cy="12" r="6" fill={STEEL_SHADE} />
      <circle className="t" cx="12" cy="12" r="4.9" fill={WHITE} />
      <circle cx="12" cy="12" r="3.1" fill={MIST} />
      <path d="M1.9 4v3.7a1.75 1.75 0 0 0 3.5 0V4M3.65 4v15.8" stroke={INK} strokeWidth="1.4" />
      <path className="d" d="M22.2 3.7c-2.3 1.1-3.2 4.1-3.1 8 0 .6.4 1 1 1h.5v6.9a.8.8 0 0 0 1.6 0Z" fill={INK} />
    </>
  ),
  // A football: a patch in the middle and five at the rim. With only the
  // middle one and its seams it was a steering wheel.
  ball: (
    <>
      <circle cx="12" cy="12" r="9.1" fill={WHITE} stroke={NAVY} strokeWidth="1.1" />
      <path
        className="d"
        d="M10.71 5.94L9.16 4.2A8.3 8.3 0 0 1 14.84 4.2L13.29 5.94ZM17.37 8.9L18.54 6.89A8.3 8.3 0 0 1 20.29 12.29L18.17 11.35ZM16.61 16.15L18.88 16.64A8.3 8.3 0 0 1 14.29 19.98L14.52 17.66ZM9.48 17.66L9.71 19.98A8.3 8.3 0 0 1 5.12 16.64L7.39 16.15ZM5.83 11.35L3.71 12.29A8.3 8.3 0 0 1 5.46 6.89L6.63 8.9Z"
        fill={NAVY}
        transform="matrix(1.06 0 0 1.06 -.72 -.72)"
      />
      <path className="d" d="M12 8.3l3.5 2.55-1.34 4.12H9.84L8.5 10.85z" fill={NAVY} />
      <path d="M12 8.3V5.6M15.5 10.85l2.5-.81M14.16 14.97l1.56 2.15M9.84 14.97l-1.56 2.15M8.5 10.85l-2.5-.81" stroke={NAVY} strokeWidth="1" />
    </>
  ),
  note: (
    <>
      <path d="M8.3 5.7v12M18.9 3.7v12" stroke={PURPLE} strokeWidth="2" />
      <path d="M7.3 5.3a1 1 0 0 1 .8-1l10.6-2.1a1 1 0 0 1 1.2 1v3.7L7.3 9.4Z" fill={PURPLE_SHADE} />
      <ellipse cx="6.1" cy="18" rx="3.5" ry="2.7" transform="rotate(-18 6.1 18)" fill={PURPLE} />
      <ellipse cx="16.7" cy="16" rx="3.5" ry="2.7" transform="rotate(-18 16.7 16)" fill={PURPLE} />
    </>
  ),
  // Bild: a palette with its edge below it, and a brush across.
  palette: (
    <>
      <path
        className="t"
        d="M11.5 5.1C6 5.1 1.9 8.9 1.9 13.5c0 4.7 3.8 8.2 8.3 8.2 1.7 0 2.4-1.1 2-2.5-.4-1.4.4-2.5 2-2.5h2.7c2.8 0 4.8-2 4.8-4.9 0-3.9-4.3-6.7-10.2-6.7z"
        fill={WOOD}
      />
      <path
        d="M11.5 3.7C6 3.7 1.9 7.5 1.9 12.1c0 4.7 3.8 8.2 8.3 8.2 1.7 0 2.4-1.1 2-2.5-.4-1.4.4-2.5 2-2.5h2.7c2.8 0 4.8-2 4.8-4.9 0-3.9-4.3-6.7-10.2-6.7z"
        fill="#f0bd80"
      />
      <circle cx="6.1" cy="12.3" r="1.8" fill={RED} />
      <circle cx="9" cy="7.9" r="1.8" fill={YELLOW} />
      <circle cx="14" cy="7.3" r="1.8" fill={BLUE} />
      <circle cx="17.9" cy="10.6" r="1.8" fill={GREEN} />
    </>
  ),
  // An open book: white pages, the right one in the shade, in a blue cover.
  book: (
    <>
      <path d="M1.5 7.2a1 1 0 0 1 1-1h19a1 1 0 0 1 1 1v12.4a1 1 0 0 1-1 1h-7.4c-.7 1.2-3.5 1.2-4.2 0H2.5a1 1 0 0 1-1-1Z" fill={BLUE_SHADE} />
      <path d="M12 5.8C9.7 3.9 6.7 3.3 3.3 3.6v14.2c3.4-.3 6.4.3 8.7 2.1Z" fill={WHITE} />
      <path d="M12 5.8c2.3-1.9 5.3-2.5 8.7-2.2v14.2c-3.4-.3-6.4.3-8.7 2.1Z" fill={MIST} />
      <path d="M5.5 7.7c1.6 0 3 .3 4.2.9M5.5 11.2c1.6 0 3 .3 4.2.9M18.5 7.7c-1.6 0-3 .3-4.2.9M18.5 11.2c-1.6 0-3 .3-4.2.9" stroke={STEEL} strokeWidth="1.2" />
    </>
  ),
  // Two bubbles, because a language is something said to somebody.
  speech: (
    <>
      <path
        d="M12.5 9.3H20a2.5 2.5 0 0 1 2.5 2.5v5a2.5 2.5 0 0 1-2.5 2.5h-.3v2.3c0 .6-.7.9-1.1.5l-2.8-2.8h-3.3a2.5 2.5 0 0 1-2.5-2.5v-5a2.5 2.5 0 0 1 2.5-2.5Z"
        fill={ORANGE}
      />
      <path
        d="M4.3 2.6h9a2.8 2.8 0 0 1 2.8 2.8v5.2a2.8 2.8 0 0 1-2.8 2.8H8.5l-3.2 3.1c-.4.4-1.1.1-1.1-.5v-2.6a2.8 2.8 0 0 1-2.7-2.8V5.4a2.8 2.8 0 0 1 2.8-2.8Z"
        fill={BLUE}
      />
      <circle cx="5.2" cy="8" r="1.15" fill={WHITE} />
      <circle cx="8.8" cy="8" r="1.15" fill={WHITE} />
      <circle cx="12.4" cy="8" r="1.15" fill={WHITE} />
    </>
  ),
  // A flask with something green in it, bubbling.
  flask: (
    <>
      <path d="M9.3 6.5v4.3L4 18.7a2.1 2.1 0 0 0 1.7 3.3h12.6a2.1 2.1 0 0 0 1.7-3.3l-5.3-7.9V6.5z" fill={WHITE} stroke={STEEL_SHADE} strokeWidth="1.3" />
      <path d="M7.1 15.3h9.8l2.4 3.7a1.5 1.5 0 0 1-1.2 2.3H5.9A1.5 1.5 0 0 1 4.7 19z" fill={GREEN} />
      <path className="t" d="M13 15.3h3.9l2.4 3.7a1.5 1.5 0 0 1-1.2 2.3H15z" fill={GREEN_SHADE} />
      <rect x="7.7" y="5" width="8.6" height="2.3" rx="1.15" fill={STEEL_SHADE} />
      <circle className="t" cx="9.7" cy="18.4" r="1.1" fill={WHITE} opacity=".75" />
      <circle cx="10.5" cy="2.6" r="1.2" fill={GREEN} />
      <circle cx="14" cy="1.7" r=".9" fill={GREEN} />
    </>
  ),
  // The globe from the classroom: sea, land, and an arm on a foot.
  globe: (
    <>
      <path d="M17.2 2.5A9 9 0 0 1 8.3 18.1M13 18.7v2.3" stroke={WOOD} strokeWidth="1.7" />
      <rect x="7.6" y="20.2" width="10.8" height="2.2" rx="1.1" fill={WOOD_SHADE} />
      <circle cx="10.7" cy="9.9" r="7.3" fill={BLUE} />
      <path className="t" d="M14.9 3.9A7.3 7.3 0 0 1 5.5 15a8.6 8.6 0 0 0 9.4-11.1z" fill={BLUE_SHADE} />
      <path d="M4.9 5.5C6 4 7.7 3 9.5 2.7c1.3.6 1.6 1.7.7 2.5-.9.7-.5 1.6-1.4 2.4-.8.7-.3 2-1.1 2.7-1.2.9-2.9.1-3.7-1.2-.5-.9 0-2.5.9-3.6Z" fill="#62cc84" />
      <path d="M12.1 8.1c1.3-.9 3.3-.5 3.8.8.5 1.5-.7 3.1-1.6 4.2-.8.9-2 .5-2-.7 0-1-.9-1.3-1.1-2.3-.1-.8.3-1.6.9-2Z" fill="#62cc84" />
    </>
  ),
  // The four signs a child meets in maths, a key each. A ruler was the first
  // attempt, long ago, and read as a battery.
  maths: (
    <>
      <rect x="1.9" y="1.9" width="9.6" height="9.6" rx="2.5" fill={RED} />
      <rect x="12.5" y="1.9" width="9.6" height="9.6" rx="2.5" fill={BLUE} />
      <rect x="1.9" y="12.5" width="9.6" height="9.6" rx="2.5" fill={GREEN} />
      <rect x="12.5" y="12.5" width="9.6" height="9.6" rx="2.5" fill={ORANGE} />
      <path d="M6.7 4.3v4.8M4.3 6.7h4.8M14.9 6.7h4.8M5 15.6l3.4 3.4M8.4 15.6L5 19M14.9 15.9h4.8M14.9 18.7h4.8" stroke={WHITE} strokeWidth="1.8" />
    </>
  ),
  // A red pot with its lid on and something cooking in it.
  pot: (
    <>
      <path d="M9.2 1.7c-1.2 1.3 1.2 2.2 0 3.7M14.8 1.7c-1.2 1.3 1.2 2.2 0 3.7" stroke={STEEL} strokeWidth="1.5" />
      <rect x="1.3" y="13" width="21.4" height="2.5" rx="1.25" fill={STEEL_SHADE} />
      <path d="M4 11.3h16v6.4a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4Z" fill={RED} />
      <path className="t" d="M14.5 11.3H20v6.4a4 4 0 0 1-4 4h-3.5c1.3-1.7 2-5 2-10.4Z" fill={RED_SHADE} />
      <rect x="10.3" y="6.6" width="3.4" height="2.6" rx="1.1" fill={STEEL_SHADE} />
      <rect x="2.9" y="8.6" width="18.2" height="3" rx="1.5" fill={STEEL} />
    </>
  ),
  // Slöjd: both halves cut.
  scissors: (
    <>
      <path d="M18.5 1.9c1.2 1.9 1 3.9-.3 5.7L10 16.9l-2.1-1.7Z" fill={STEEL} />
      <path d="M5.5 1.9c-1.2 1.9-1 3.9.3 5.7L14 16.9l2.1-1.7Z" fill={STEEL_SHADE} />
      <circle cx="6.4" cy="18.3" r="2.9" stroke={ORANGE} strokeWidth="2.4" />
      <circle cx="17.6" cy="18.3" r="2.9" stroke={ORANGE} strokeWidth="2.4" />
      <circle className="d" cx="12" cy="12.3" r="1" fill={NAVY} />
    </>
  ),
  // Textiles, only where the schedule says so: a reel of thread and a needle.
  thread: (
    <>
      <path d="M13.5 16.5c3.5 0 3.2 4.7 5.8 4.3 2-.3.8-3.6.8-5.6" stroke={PINK} strokeWidth="1.3" />
      <rect x="4.3" y="5.5" width="9.9" height="13" fill={PINK} />
      <path className="t" d="M10.5 5.5h3.7v13h-3.7z" fill={PINK_SHADE} />
      <path d="M4.3 10.3l9.9-2.2M4.3 13.5l9.9-2.2M4.3 16.7l9.9-2.2" stroke={WHITE} strokeWidth="1" />
      <rect x="2.3" y="2.7" width="13.9" height="3.3" rx="1.3" fill={WOOD} />
      <rect x="2.3" y="18" width="13.9" height="3.3" rx="1.3" fill={WOOD_SHADE} />
      <path d="M20.1 2.2c.9 0 1.3.9 1.2 2.2l-.7 11.3a.5.5 0 0 1-1 0L18.9 4.4c-.1-1.3.3-2.2 1.2-2.2Z" fill={STEEL_SHADE} />
    </>
  ),
  // Woodwork, only where the schedule says woodwork.
  hammer: (
    <g transform="translate(-.8 1.4) rotate(38 12 12) scale(.93)">
      <rect x="10.3" y="7" width="3.4" height="16" rx="1.5" fill={WOOD} />
      <path className="t" d="M12.2 7h1.5v14.5a1.5 1.5 0 0 1-1.5 1.5z" fill={WOOD_SHADE} />
      <path d="M4.7 2.2h2a1 1 0 0 1 1 1v.3h6.6c3 0 5.6 1.5 6.7 4.3.2.5-.2.9-.7.8-1.9-.5-3.5-.6-5.2-.4H7.7v.3a1 1 0 0 1-1 1h-2a1 1 0 0 1-1-1V3.2a1 1 0 0 1 1-1Z" fill={STEEL_SHADE} />
      <path className="t" d="M7.7 3.5h6.6c1.5 0 2.9.4 4.1 1.1-3 .4-7 .5-10.7.4z" fill={STEEL} />
    </g>
  ),
  // Teknik: a cog.
  gear: (
    <>
      <path d={COG} fill={STEEL_SHADE} />
      <path className="t" d="M12 6.3a5.7 5.7 0 1 1 0 11.4 5.7 5.7 0 0 1 0-11.4Zm0 2.7a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z" fill={STEEL} fillRule="evenodd" />
    </>
  ),
  // Fritids: a kite, for the part of the day that is nobody's lesson.
  kite: (
    <>
      <path d="M8.4 17c-.6 2.4-2.6 1.4-4 2.7-.8.7-.9 1.6-.4 2.6" stroke={STEEL_SHADE} strokeWidth="1.4" />
      <path d="M20.8 2.2 10.2 5.6l3.1 4.3Z" fill={RED} />
      <path d="M20.8 2.2 17.4 13.1l-4.1-3.2Z" fill={YELLOW} />
      <path d="M10.2 5.6 8.2 17.2l5.1-7.3Z" fill={BLUE} />
      <path d="M17.4 13.1 8.2 17.2l5.1-7.3Z" fill={GREEN} />
      <path d="M5.4 19.4 2.5 17.4l-.3 3.3ZM5.4 19.4l2 2.7.8-3.1Z" fill={RED} />
    </>
  ),
  // Biologi: a leaf, half of it in the shade.
  leaf: (
    <>
      <path d="M21.6 2.4C9.8 1.7 2.7 7 3 14.6c.1 1.9.7 3.4 1.7 4.7C15.5 21.4 22.7 14.6 21.6 2.4Z" fill={GREEN} />
      <path className="t" d="M21.6 2.4C17.6 6.6 8.8 13.3 4.7 19.3 15.5 21.4 22.7 14.6 21.6 2.4Z" fill={GREEN_SHADE} />
      <path d="M2.4 22.3C5.5 16.3 10 11.7 16.3 7.5" stroke={WHITE} strokeWidth="1.3" />
      <path d="M2.4 22.3c.7-1.5 1.5-2.8 2.4-4.1" stroke={GREEN_SHADE} strokeWidth="1.9" />
    </>
  ),
  // Fysik: a horseshoe magnet.
  magnet: (
    <g transform="rotate(-38 12 12)">
      <path d="M3.3 6.6V13a8.7 8.7 0 0 0 17.4 0V6.6h-5.4V13a3.3 3.3 0 0 1-6.6 0V6.6Z" fill={RED} />
      <path className="t" d="M12 21.7a8.7 8.7 0 0 0 8.7-8.7V6.6h-5.4V13a3.3 3.3 0 0 1-3.3 3.3Z" fill={RED_SHADE} />
      <path d="M3.3 4.3a.8.8 0 0 1 .8-.8h3.8a.8.8 0 0 1 .8.8v3.7H3.3ZM15.3 4.3a.8.8 0 0 1 .8-.8h3.8a.8.8 0 0 1 .8.8v3.7h-5.4Z" fill={STEEL} />
    </g>
  ),
  // Historia: an old temple.
  temple: (
    <>
      <path d="M4.5 9.5h3.2v9H4.5zM10.4 9.5h3.2v9h-3.2zM16.3 9.5h3.2v9h-3.2z" fill={SAND} />
      <path className="t" d="M6.3 9.5h1.4v9H6.3zM12.2 9.5h1.4v9h-1.4zM18.1 9.5h1.4v9h-1.4z" fill={WOOD} />
      <path d="M11.5 2.2a1 1 0 0 1 1 0l9.2 5.2c.9.5.5 2.3-.5 2.3H2.8c-1 0-1.4-1.8-.5-2.3Z" fill={WOOD} />
      <circle className="t" cx="12" cy="6.6" r="1.3" fill="#f3d3a6" />
      <rect x="1.9" y="18" width="20.2" height="3.5" rx="1" fill={WOOD_SHADE} />
    </>
  ),
  // Religion: a lit candle, which most of them have.
  candle: (
    <>
      <path d="M12 1.3c2.3 2.6 3.4 4.2 3.4 5.9a3.4 3.4 0 0 1-6.8 0c0-1.7 1.1-3.3 3.4-5.9Z" fill={ORANGE} />
      <path className="t" d="M12 4.9c1.1 1.2 1.6 2 1.6 2.9a1.6 1.6 0 0 1-3.2 0c0-.9.5-1.7 1.6-2.9Z" fill="#ffe27a" />
      <path d="M8.3 12.6a1.2 1.2 0 0 1 1.2-1.2h5a1.2 1.2 0 0 1 1.2 1.2v7.2H8.3Z" fill="#fffaf0" />
      <path className="t" d="M12.9 11.4h1.6a1.2 1.2 0 0 1 1.2 1.2v7.2h-2.8Z" fill="#f0dcb4" />
      <path d="M18.5 17.3h1.2a2 2 0 0 1 0 4h-1.5" stroke={YELLOW_SHADE} strokeWidth="1.4" />
      <path d="M4 18.2h16c0 2.6-1.8 4.3-4.3 4.3H8.3C5.8 22.5 4 20.8 4 18.2Z" fill={YELLOW_SHADE} />
    </>
  ),
  // Samhällskunskap: people together.
  people: (
    <>
      <circle cx="5.5" cy="8.1" r="2.7" fill={ORANGE} />
      <path d="M.9 18.7v-2.4a4.6 4.6 0 0 1 9.2 0v2.4Z" fill={ORANGE} />
      <circle cx="18.5" cy="8.1" r="2.7" fill={GREEN} />
      <path d="M13.9 18.7v-2.4a4.6 4.6 0 0 1 9.2 0v2.4Z" fill={GREEN} />
      <circle cx="12" cy="7.3" r="3.5" fill={BLUE_SHADE} />
      <path d="M6 21v-2.9a6 6 0 0 1 12 0V21Z" fill={BLUE} />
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
