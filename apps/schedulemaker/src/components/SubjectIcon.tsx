"use client";

// A small drawing per subject.
//
// The knife and fork on lunch turned out to do more than decorate: on a sheet
// meant for a fridge, a child who does not yet read fluently can find the
// thing by its shape. This is the same idea for the rest of the week, in one
// visual language: a round-ended stroke in currentColor, and nothing that
// depends on a colour surviving a black-and-white printer.
//
// Redrawn on 29 Nov 2026, when the owner asked for them to be more charming
// and more professional. Two things changed.
//
// They have a wash now: the main shape is filled with the same colour as the
// line at about a sixth of its strength. It is what makes a set of outlines
// look drawn rather than traced, and it carries no meaning — every shape is
// still complete in its line alone, which is how the ink-saving sheet prints
// them (the wash is switched off there, in globals.css).
//
// And each has one small thing happening in it: steam over the pot, bubbles
// over the flask, the line the pencil has just drawn, a second voice behind
// the speech bubble. One, not three. They are drawn on a 24 grid and printed
// at 4 to 6mm, and that still decides everything: two tines rather than four,
// a globe with one meridian rather than a map. Anything with more detail
// closes into a smudge at that size, and a smudge is worse than nothing.
//
// The wash and the solid dots are written as attributes on the shapes, not as
// classes in the stylesheet: the PDF made in the browser lifts each drawing
// out of the page as a picture of its own, and a class means nothing there.
//
// Subjects with no unambiguous shape get no icon rather than a bad one.
// Slöjd, Teknik and SO/NO are deliberately absent: a hammer reads as
// woodwork but not as textiles, and half a subject is a wrong label.

type Key =
  | "meal"
  | "ball"
  | "note"
  | "pencil"
  | "book"
  | "speech"
  | "flask"
  | "globe"
  | "ruler"
  | "pot";

/**
 * Codes, and the words they become once named.
 *
 * Both, because the glossary rewrites the sheet as you name things and the
 * icon should not disappear the moment "Ma" becomes "Matematik".
 */
const FOR: Record<string, Key> = {
  lunch: "meal", lunchrast: "meal", frukost: "meal", mellanmål: "meal", mellis: "meal",

  ma: "ruler", matematik: "ruler",

  sv: "book", svenska: "book", sva: "book",

  en: "speech", eng: "speech", engelska: "speech",
  fr: "speech", franska: "speech", sp: "speech", spanska: "speech",
  ty: "speech", tyska: "speech", mo: "speech", modersmål: "speech",

  no: "flask", bi: "flask", fy: "flask", ke: "flask",
  biologi: "flask", fysik: "flask", kemi: "flask",

  so: "globe", hi: "globe", ge: "globe", re: "globe", sh: "globe",
  historia: "globe", geografi: "globe", religion: "globe", samhällskunskap: "globe",

  idh: "ball", id: "ball", idrott: "ball",

  mu: "note", musik: "note",

  bd: "pencil", bl: "pencil", bild: "pencil",

  hkk: "pot", hemkunskap: "pot",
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
  // is two subjects at once and half a label is a wrong one.
  return FOR[s] ?? FOR[ungrouped] ?? FOR[s.split(/[-–]/)[0].trim()];
}

/** The wash: the line's own colour, faint. On a shape that also has its line. */
const WASH = { fill: "currentColor", fillOpacity: 0.16 };
/** The wash on its own, for a part of a shape — the liquid in the flask. */
const WASH_ONLY = { ...WASH, stroke: "none" };
/** Solid, for what is too small to be an outline: a note's head, a bubble. */
const SOLID = { fill: "currentColor", stroke: "none" };

const PATHS: Record<Key, React.ReactNode> = {
  // Two tines, and a knife with a blade: the old one was a curved line beside
  // a straight one, and it took the fork next to it to say what it was.
  meal: (
    <>
      <path d="M6 3v5a2.8 2.8 0 0 0 5.6 0V3" />
      <path d="M8.8 10.8V21" />
      <path d="M16.2 13.5h3c.8-4.3-.2-8.5-3-10.3z" {...WASH} />
      <path d="M16.2 13.5V21" />
    </>
  ),
  // Three seams turning out from one point, the way a beach ball or a
  // volleyball is sewn. Curved all the way, for the reason the old two seams
  // bowed hard: a straight line across a circle is a prohibition sign, and
  // the globe is already in this set. The point is off-centre: with the seams
  // meeting in the middle it was a pie chart, and moved up and to the left it
  // is a round thing seen from one side.
  ball: (
    <>
      <circle cx="12" cy="12" r="8.5" {...WASH} />
      <path d="M10.2 10.4C11.2 7.6 13.8 5.6 17.3 5.4" />
      <path d="M10.2 10.4C13 11.6 14.6 15.6 14 20.2" />
      <path d="M10.2 10.4C8 12.6 5.4 12.6 3.6 11" />
    </>
  ),
  // Solid heads. As outlines they were two small rings on sticks.
  note: (
    <>
      <path d="M9.7 17.4V6.4l8.5-2.1v11" />
      <path d="M9.7 9.6l8.5-2.1" />
      <ellipse cx="7.3" cy="17.6" rx="2.7" ry="2.1" transform="rotate(-16 7.3 17.6)" {...SOLID} />
      <ellipse cx="15.8" cy="15.5" rx="2.7" ry="2.1" transform="rotate(-16 15.8 15.5)" {...SOLID} />
    </>
  ),
  // The pencil, and the line it has just drawn.
  pencil: (
    <>
      <path d="M16.4 3l3.4 3.4L9.4 16.8l-4.6 1.2L6 13.4z" {...WASH} />
      <path d="M14 5.4l3.4 3.4" />
      <path d="M10.4 20.6c1.6-1.5 2.8.8 4.4-.1s2.7-1.3 4.4-.2" />
    </>
  ),
  book: (
    <>
      <path d="M12 6.6C10 5 7.2 4.5 4.4 5v12.8c2.8-.5 5.6 0 7.6 1.6z" />
      <path d="M12 6.6c2-1.6 4.8-2.1 7.6-1.6v12.8c-2.8-.5-5.6 0-7.6 1.6z" {...WASH} />
    </>
  ),
  // Two bubbles, because a language is something said to somebody. The one
  // behind is drawn only where the one in front leaves it showing.
  speech: (
    <>
      <path
        d="M5.5 3.5h7A2.5 2.5 0 0 1 15 6v4a2.5 2.5 0 0 1-2.5 2.5H8l-3 2.6v-2.7A2.5 2.5 0 0 1 3 10V6a2.5 2.5 0 0 1 2.5-2.5z"
        {...WASH}
      />
      <path d="M17.8 9.5h.7A2.5 2.5 0 0 1 21 12v4a2.5 2.5 0 0 1-2.5 2.5v2.4l-2.8-2.4H12a2.5 2.5 0 0 1-2.5-2.5v-.4" />
    </>
  ),
  // Lower in its square than it was, to leave the bubbles somewhere to go.
  flask: (
    <>
      <path d="M6.75 15.5h10.5L18.8 18a1.9 1.9 0 0 1-1.7 2.8H6.9A1.9 1.9 0 0 1 5.2 18z" {...WASH_ONLY} />
      <path d="M9.8 7v3.6L5.2 18a1.9 1.9 0 0 0 1.7 2.8h10.2a1.9 1.9 0 0 0 1.7-2.8l-4.6-7.4V7" />
      <path d="M8.6 7h6.8" />
      <path d="M7 15.5h10" />
      <circle cx="10.6" cy="3.5" r="1.25" {...SOLID} />
      <circle cx="14.3" cy="2.5" r="0.9" {...SOLID} />
    </>
  ),
  // On a foot, which is what makes it the globe from the classroom and not a
  // ball. One meridian: two closed up into a blot inside a circle this small.
  globe: (
    <>
      <circle cx="12" cy="10.3" r="7.3" {...WASH} />
      <ellipse cx="12" cy="10.3" rx="3" ry="7.3" />
      <path d="M4.7 10.3h14.6" />
      <path d="M12 17.6v3" />
      <path d="M8.4 20.9h7.2" />
    </>
  ),
  // A ruler was the first attempt and it read as a battery: at this size the
  // tick marks close up and all that is left is a rectangle. The signs a child
  // already meets in maths survive it, because they are strokes — all four of
  // them now, where there were two with an empty corner beside each.
  ruler: (
    <>
      <path d="M7.5 4.6v5.8M4.6 7.5h5.8" />
      <path d="M13.6 7.5h5.8" />
      <path d="M5.5 14.5l4 4M9.5 14.5l-4 4" />
      <path d="M13.6 15.1h5.8M13.6 18h5.8" />
    </>
  ),
  // With its lid on and something cooking in it.
  pot: (
    <>
      <path d="M5.2 12h13.6v4.2a3.4 3.4 0 0 1-3.4 3.4H8.6a3.4 3.4 0 0 1-3.4-3.4z" {...WASH} />
      <path d="M5.2 13.9H3M18.8 13.9H21" />
      <path d="M7 12a5 3 0 0 1 10 0" />
      <path d="M9.6 2.9c-.9 1.1.9 1.9 0 3.1M14.4 2.9c-.9 1.1.9 1.9 0 3.1" />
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
