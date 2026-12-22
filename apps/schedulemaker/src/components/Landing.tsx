"use client";

// The front page.
//
// It shows the thing itself. Every claim this page could make about the sheet
// — that lessons are as tall as they are long, that lunch reads as lunch, that
// the codes come out as words — is visible in ten seconds by looking at one,
// and a page of feature cards describing it would be a worse version of the
// same information. So the page opens with a before and an after on a fridge
// door, and right under it stands a real ScheduleSheet, rendered by the same
// component and the same stylesheet that print uses, to try the styles on.
//
// Redrawn on 22 Dec 2026, when the owner asked for it to be modern, fresh and
// easy to read (docs/schedulemaker.md). The page's own rules are in
// app/landing.css.
//
// The three ways in are ranked by how people actually arrive: a photo from a
// phone, an image dragged or pasted from a desktop, and typed text last. Only
// the first is a button; the other two are things the page already accepts
// without being asked.
//
// A PDF counts as a picture here. It goes in by the same button, the same drop
// and the same paste, and is drawn to a picture in the browser before anything
// is sent (src/lib/pdfPage.ts).

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import ProductShowcase from "./ProductShowcase";
import { productQuery, type ShopItem } from "@/lib/storefront";
import ScheduleSheet from "./ScheduleSheet";
import FitToWidth from "./FitToWidth";
import Check from "./Check";
import Stepper from "./Stepper";
import { LockIcon } from "./UiIcon";
import { SAMPLE_SCHEDULE, SAMPLE_TEACHERS } from "@/lib/sample";
import { EMPTY_GLOSSARY, codesIn, edgeOn, inkOn, withDefaultColors, withKnownNames } from "@/lib/glossary";
import SubjectIcon from "./SubjectIcon";
import { THEMES, type Theme } from "@/lib/themes";
import { isPdf } from "@/lib/pdfPage";

/** What the page can read out of a file: a picture, or a PDF. */
const readable = (f: File) => f.type.startsWith("image/") || isPdf(f);

/** For a fact about the device that does not change while the page is open. */
const noChange = () => () => {};

/**
 * The lessons in a style's picture: day, first row, row after the last, and
 * the colour of a subject. The colours are the first of the ones a schedule's
 * subjects are given (lib/glossary.ts), the same in every picture — as on the
 * sheet, where the peach one stays maths whichever style it is printed in.
 * What differs from picture to picture is what a style changes.
 */
const PIC: [number, number, number, string][] = [
  [1, 1, 4, "#fbe2c6"], [1, 5, 8, "#d1e0fb"],
  [2, 1, 3, "#d0f1c4"], [2, 3, 4, "#fbcbdf"], [2, 5, 7, "#e1d5f7"],
  [3, 1, 4, "#f6eeaa"], [3, 5, 6, "#c2efe2"],
  [4, 1, 2, "#c3e8f5"], [4, 2, 4, "#fbe2c6"], [4, 5, 8, "#d0f1c4"],
  [5, 1, 4, "#e1d5f7"], [5, 5, 7, "#fbcbdf"],
];

/**
 * A style, at the size of a button: its paper, a heading, the five days over
 * its rule, and a week of lessons with lunch across the middle.
 *
 * It wears the style the way the sheet does — `data-theme` sets the same
 * variables — so a plain style needs nothing here. The ones that are more
 * than their variables (tabs for the days, a ribbon, a glow) have a few lines
 * each in globals.css, next to this picture's own rules.
 */
function StylePic({ id }: { id: string }) {
  return (
    <span className="style-pic" data-theme={id || undefined} aria-hidden>
      <span className="sp-title" />
      <span className="sp-days">
        {[0, 1, 2, 3, 4].map((d) => (
          <i key={d} />
        ))}
      </span>
      <span className="sp-week">
        {PIC.map(([day, from, to, colour], i) => (
          <i key={i} style={{ gridColumn: day, gridRow: `${from} / ${to}`, background: colour }} />
        ))}
      </span>
    </span>
  );
}

const SAMPLE_SUBJECTS = codesIn(SAMPLE_SCHEDULE).subjects;
const SAMPLE_GLOSSARY = withDefaultColors(
  withKnownNames({ ...EMPTY_GLOSSARY, teachers: SAMPLE_TEACHERS }, SAMPLE_SUBJECTS),
  SAMPLE_SUBJECTS,
);

// The voice, everywhere on this page: one parent to another. Short sentences,
// everyday words, a concrete morning rather than an abstract benefit — the
// fridge, a Tuesday, "MA blir Matematik". Light, but never cute at the cost of
// being clear, and never a promise the app doesn't keep: the AI reading, where
// the photo goes and where the schedule is kept are all still said plainly.

// The three steps, each under a picture of what is done in it: the school's own
// printout, a lesson being given its names, and the finished sheet. The first
// and the last are the same week — a before and an after — and both open large
// when pressed. Each step says one thing, and what is a second thing in it
// stands after it in smaller type (`aside`).
type Shot = { src: string; size: [number, number]; alt: string; open: string; mono?: boolean };
const STEPS: { title: string; body: string; aside: string; shot?: Shot }[] = [
  {
    title: "Fota schemat",
    // PDF is named: it is what most schools send, and the upload takes it.
    body: "Ta en bild med mobilen, eller ladda upp en skärmbild eller PDF.",
    aside: "Lite snett eller skrynkligt går bra.",
    shot: {
      src: "/solglantan.webp",
      size: [900, 990],
      alt: "Foto av ett utskrivet skolschema för klass 3B, här i svartvitt: en tidsaxel från 06:00 till 17:30, lektioner märkta med förkortningar som SO, MA och KRN, och små klockslag på rutornas kanter.",
      open: "Visa skolans schema i stor bild",
      mono: true,
    },
  },
  {
    title: "Gör det till ert",
    body: "Skriv in lärarnas namn en gång, så står de på varje lektion. Välj ert barns grupp i språk och slöjd.",
    aside: "Kolla tiderna mot originalet – AI:n läser bra, men inte felfritt.",
  },
  {
    title: "Upp på kylskåpet",
    body: "Skriv ut på A4 eller A3, spara som PDF eller dela med klassen.",
    // The tip about several children ends the job it belongs to.
    aside: "Flera barn? Välj Börja om när du har skrivit ut det första schemat.",
    // A picture of this page's own example with Äng pressed: the sheet and
    // nothing round it, 1196px wide (docs/schedulemaker.md says how). To be
    // taken again if the sample week or the style changes.
    shot: {
      src: "/exempel-ang.webp",
      size: [1196, 844],
      alt: "Samma vecka som ett färdigt schema i stilen Äng: varje lektion en ruta i ämnets färg, lika hög som lektionen är lång, med hela ämnesnamn och lärarnas namn.",
      open: "Visa det färdiga schemat i stor bild",
    },
  },
];

// Never "koder" alone where a visitor reads it. It is this app's own word for
// MA and KRN — the code is full of it — and the owner's point was that someone
// arriving cold does not know what it refers to. Say "förkortningar", or show
// a pair instead of naming the thing at all.

/**
 * Step two as it looks while it is done (13 Dec 2026): a lesson as it was
 * read, with the school's letters, beside the same lesson once the names are
 * in — in maths' own colour and with its symbol, as the sheet draws it — and
 * under them a choice of group, the other thing done in that step.
 *
 * It was three lines of "MA → Matematik" on a pale card, which the owner
 * found dull beside a photograph and a finished sheet. Drawn rather than
 * photographed, so it stays sharp and needs no new picture when the app
 * changes; the colours come from the sample's own glossary, like the sheet
 * at the top.
 */
function StepEdit() {
  const tint = SAMPLE_GLOSSARY.colors?.MA ?? "#fde2c8";
  const { ink } = inkOn(tint);
  return (
    <div
      className="step-edit"
      role="img"
      aria-label="En lektion som lästes av som MA KRN blir Matematik med Karin. För slöjd väljer du ert barns grupp, textilslöjd eller träslöjd."
    >
      <div className="se-row">
        <div className="se-card se-raw">
          <span className="se-time">08:00 – 09:20</span>
          <span className="se-subj">MA</span>
          <span className="se-who">KRN</span>
        </div>
        <svg className="se-arrow" viewBox="0 0 24 24" aria-hidden focusable="false">
          <path d="M4 12h15M13 6l6 6-6 6" />
        </svg>
        <div className="se-card" style={{ background: tint, color: ink, borderLeftColor: edgeOn(tint) }}>
          <span className="se-time">08:00 – 09:20</span>
          <span className="se-subj">
            <SubjectIcon subject="Matematik" />
            Matematik
          </span>
          <span className="se-who">Karin</span>
        </div>
      </div>
      <div className="se-choice">
        {/* The editor's own words for an open choice. */}
        <span className="se-ask">Slöjd · välj det som gäller</span>
        <span className="se-pills">
          <span className="se-pill on">
            <svg viewBox="0 0 24 24" aria-hidden focusable="false">
              <path d="M5 12.5l4.5 4.5L19 7.5" />
            </svg>
            Textilslöjd
          </span>
          <span className="se-pill">Träslöjd</span>
        </span>
      </div>
    </div>
  );
}

/**
 * A small picture in a step, which opens large when pressed.
 *
 * A dialog of the browser's own: Escape closes it, the page behind cannot be
 * reached while it is open, and focus goes back to the picture afterwards —
 * none of which has to be written here. A press beside the picture closes it
 * too; the dialog has no padding, so such a press lands on the dialog itself.
 */
function StepShot({ shot }: { shot: Shot }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const cls = shot.mono ? " mono" : "";
  return (
    <>
      <button type="button" className={`step-shot${cls}`} aria-label={shot.open} onClick={() => dialog.current?.showModal()}>
        {/* Described by the button's own name; the large one has the words. */}
        <img src={shot.src} width={shot.size[0]} height={shot.size[1]} loading="lazy" alt="" />
        <span className="step-zoom" aria-hidden>
          <svg viewBox="0 0 24 24" focusable="false">
            <circle cx="10.5" cy="10.5" r="6" />
            <path d="M15 15l5 5M10.5 8v5M8 10.5h5" />
          </svg>
        </span>
      </button>
      <dialog
        ref={dialog}
        className={`shot-dialog${cls}`}
        aria-label={shot.open}
        onClick={(e) => {
          if (e.target === dialog.current) dialog.current?.close();
        }}
      >
        <img src={shot.src} width={shot.size[0]} height={shot.size[1]} loading="lazy" alt={shot.alt} />
        <form method="dialog">
          <button className="shot-close" aria-label="Stäng">
            ×
          </button>
        </form>
      </dialog>
    </>
  );
}

/**
 * The week the example at the top was made from, as it came home from school.
 * The same photograph as in step one and under "Känner du igen det här?" —
 * here in its own colours, since this is where it hangs beside the result.
 */
const ORIGINAL = {
  src: "/solglantan.webp",
  size: [900, 990] as [number, number],
  alt: "Foto av skolans utskrivna schema för klass 3B, samma vecka som exemplet: en tidsaxel från 06:00 till 17:30 där mer än hälften är grått, och lektioner märkta med förkortningar som SO, MA och KRN.",
};

const EXAMPLE = STEPS[2].shot!;

const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
const WEEK_FROM = 8 * 60;
const WEEK_TO = 14 * 60;
const isBreak = (subject: string) => subject === "Rast" || subject === "Lunch";

/**
 * The sample week in miniature, from the same data as the sheet: every lesson
 * where it is and as tall as it is long. Two of the pictures below are made of
 * it. With `only` one subject keeps its colour and the rest step back; with
 * `ends` it says under each day when that day is over.
 */
function MiniWeek({ only, ends = false }: { only?: string; ends?: boolean }) {
  return (
    <div className={only ? "mini-week has-one" : "mini-week"}>
      {SAMPLE_SCHEDULE.weeks[0].days.map((day) => (
        <div key={day.id}>
          <b>{day.name.slice(0, 3)}</b>
          <div className="mini-day">
            {day.lessons.map((l) => {
              // Friday's two groups share the hour, side by side.
              const same = day.lessons.filter((o) => o.start === l.start);
              const mine = !only || l.subject === only;
              return (
                <i
                  key={l.id}
                  className={isBreak(l.subject) ? "is-break" : mine ? "is-on" : undefined}
                  style={{
                    top: `${((minutes(l.start) - WEEK_FROM) / (WEEK_TO - WEEK_FROM)) * 100}%`,
                    height: `${((minutes(l.end) - minutes(l.start)) / (WEEK_TO - WEEK_FROM)) * 100}%`,
                    left: `${(same.indexOf(l) / same.length) * 100}%`,
                    width: `${100 / same.length}%`,
                    background: mine && !isBreak(l.subject) ? SAMPLE_GLOSSARY.colors[l.subject] : undefined,
                  }}
                >
                  {only && mine && <SubjectIcon subject={SAMPLE_GLOSSARY.subjects[l.subject]} />}
                </i>
              );
            })}
          </div>
          {ends && <small>{day.lessons[day.lessons.length - 1].end}</small>}
        </div>
      ))}
    </div>
  );
}

/** A lesson as the sheet draws one, for the pictures below. */
function MiniLesson({ code, name, note }: { code: string; name: string; note: string }) {
  const tint = SAMPLE_GLOSSARY.colors[code];
  return (
    <span className="mini-lesson" style={{ background: tint, color: inkOn(tint).ink, borderLeftColor: edgeOn(tint) }}>
      <SubjectIcon subject={name} />
      <strong>{name}</strong>
      <small>{note}</small>
    </span>
  );
}

const NAMED: [string, string][] = [["IDH", "VSL"], ["EN", "KRN"], ["MU", "QRP"]];

// What one gets, each shown rather than told: until 22 Dec 2026 these were six
// cards of grey text. The pictures are hidden from a screen reader, because
// the words beside them say the same thing. The sixth, about styles and
// symbols, went: the whole section under the hero is that.
const BENEFITS: { id: string; term: string; body: string; pic: React.ReactNode }[] = [
  {
    id: "names",
    term: "Namn i stället för förkortningar",
    body: "Vanliga ämnen får sina riktiga namn direkt. Lärarnas namn skriver du in en gång.",
    pic: (
      <div className="pic-names">
        {NAMED.map(([code, who]) => (
          <div key={code}>
            <span className="mini-code">
              {code} <em>{who}</em>
            </span>
            <svg className="se-arrow" viewBox="0 0 24 24" focusable="false">
              <path d="M4 12h15M13 6l6 6-6 6" />
            </svg>
            <MiniLesson code={code} name={SAMPLE_GLOSSARY.subjects[code]} note={SAMPLE_TEACHERS[who]} />
          </div>
        ))}
      </div>
    ),
  },
  {
    id: "length",
    term: "Du ser hur lång dagen är",
    body: "En lång lektion blir en hög ruta, en kort blir låg. Du ser direkt när skoldagen slutar.",
    pic: <MiniWeek ends />,
  },
  {
    // The owner's idea (30 Nov 2026): the school's sheet ends with the last
    // lesson, and for a child in the lower years the day does not.
    id: "after",
    term: "Fritids får också plats",
    body: "Lägg till fritids, läxhjälp eller träningen, så syns hela dagen.",
    pic: (
      <div className="pic-after">
        <MiniLesson code="SV" name="Svenska" note="12:20 – 13:30" />
        <span className="mini-add">
          <b>+</b>
          <strong>Fritids</strong>
          <small>13:30 – 16:30</small>
        </span>
        <span className="mini-add">
          <b>+</b>
          <strong>Fotboll</strong>
          <small>17:00 – 18:00</small>
        </span>
      </div>
    ),
  },
  {
    id: "colour",
    term: "En färg per ämne",
    body: "Matten har samma färg hela veckan. Byt färger om ni vill.",
    pic: <MiniWeek only="MA" />,
  },
  {
    id: "own",
    term: "Bara det som gäller ert barn",
    body: "Fem språk i samma ruta? Välj ert, så försvinner resten.",
    pic: (
      <div className="pic-own">
        {["Franska", "Spanska", "Tyska", "Engelska", "Svenska"].map((l) => (
          <span key={l} className={l === "Spanska" ? "se-pill on" : "se-pill"}>
            {l === "Spanska" && (
              <svg viewBox="0 0 24 24" focusable="false">
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
            )}
            {l}
          </span>
        ))}
      </div>
    ),
  },
];

// What a school's printout does, and what this app does instead — shown against
// a real one: the photograph beside this list is the same week as the sample
// sheet at the top of the page, as the school printed it. Each entry is pinned
// to the place on that sheet it talks about, so the list is a caption for a
// picture rather than a set of claims to take on trust.
//
// The copy is plain and practical on purpose: say what is hard to read and
// what happens here instead, not what is wrong with the school's sheet. The
// reader did not make that sheet and cannot change it.
//
// `at` is the pin's position on public/solglantan.webp, in percent of its
// width and height. It is set beside the thing rather than on it, so the
// fault stays visible under its number.
type Fault = { term: string; body: React.ReactNode; at: [number, number] };

const FAULTS: Fault[] = [
  {
    // Named for what you get, like the five after it. It was "Koder i stället
    // för ord" — the fault, where every other heading in the list is the fix,
    // and the mirror image of the first benefit's heading two sections up.
    term: "Ord i stället för förkortningar",
    // Subjects as well as teachers. The examples are Friday's TK with MTP,
    // which the sample prints as Teknik and Mattias. "Vanliga ämnen", not all
    // of them: SO and NO are left as they are on purpose (see KNOWN_SUBJECTS).
    //
    // The pin is under Monday's "IDH VSL Sporthallen" rather than at Friday's
    // TK: that box is too narrow to hold a pin without covering the code it
    // points at, and IDH VSL is the same fault with grey space beneath it.
    body: (
      <>
        TK blir <strong>Teknik</strong> och MTP blir <strong>Mattias</strong>. Då går det snabbt att
        läsa, även en stressig tisdag.
      </>
    ),
    at: [18.9, 73.2],
  },
  {
    // The pin sits in the grey below the day: the hours the axis prints and
    // the school day never uses. If the grey fill itself is ever mentioned
    // again, it has been measured — low-saturation, mid-lightness pixels in the
    // photo's day columns, 06:00 to 17:30, came to 59.1%.
    term: "Mer plats för själva dagen",
    body: "Originalet visar 06:00 till 17:30, fast skoldagen är mycket kortare. Här följer schemat skoldagen.",
    at: [49.7, 82.8],
  },
  {
    term: "Ämnet syns först",
    body: "Ämnet är störst. Tid, lärare och sal står i mindre text bredvid.",
    at: [64.5, 74.1],
  },
  {
    term: "Färger som hjälper",
    body: "Starka färger gör texten svår att läsa. Här får varje ämne en mjuk färg, och texten syns alltid.",
    at: [48.8, 47.3],
  },
  {
    term: "Tiden på ett ställe",
    body: "Små klockslag längs kanterna blir en tydlig start- och sluttid inne i varje ruta.",
    at: [20.3, 45.0],
  },
  {
    // Not "rasten syns inte": on this sheet it does — white on the grey.
    // Lunch is the one that hides, as a box among the lessons.
    term: "Lunchen syns",
    body: "Rast och lunch får ett eget utseende, så att dagens pauser är lätta att hitta.",
    at: [36.8, 60.0],
  },
];

// A second sheet, for what the first one doesn't do. Only faults that are new
// here: this one is grey and full of codes too, but ① and ② already say so,
// and saying it twice would make the list longer without making it truer.
const MORE_FAULTS: Fault[] = [
  {
    term: "Rätt språk, inte fem",
    body: "Fem språkgrupper i samma lilla ruta. Välj den ert barn går i, så döljs resten.",
    at: [19.8, 24.2],
  },
  {
    // Offers both rather than calling a colourless sheet wrong: ink-saving is
    // colourless too, and it is a reasonable thing to want.
    term: "Färg eller svartvitt – ni väljer",
    body: "Vill du spara bläck? Slå på bläcksnål utskrift. Allt viktigt står kvar.",
    at: [35.9, 49.0],
  },
];

/**
 * The photographs, each with the faults pinned to it.
 *
 * Both were rebuilt by the parent they belong to with invented schools,
 * years and teacher codes before they came here — see docs/schedulemaker.md.
 * The first is the same week as the sample sheet; the second is not, and its
 * caption does not claim to be.
 */
const SPECIMENS: {
  src: string;
  size: [number, number];
  alt: string;
  caption: string;
  faults: Fault[];
}[] = [
  {
    src: "/solglantan.webp",
    size: [900, 990],
    alt: "Foto av ett utskrivet skolschema för klass 3B: tidsaxel från 06:00 till 17:30 där mer än hälften är grått, lektioner i mättade färger märkta med förkortningar som SO, MA och KRN, och små klockslag på rutornas kanter.",
    caption:
      "Samma vecka som exemplet högst upp. (Skola och lärare är anonymiserade.)",
    faults: FAULTS,
  },
  {
    src: "/manskensskolan.webp",
    size: [900, 994],
    alt: "Foto av ett utskrivet högstadieschema för klass 7B, helt i svartvitt: vita lektionsrutor på grå botten, förkortningar som NO, HeLo och Sl tx, och en måndagsruta med fem språkval i mycket liten text.",
    caption: "Ett högstadieschema från en annan skola. (Skola och lärare är anonymiserade.)",
    faults: MORE_FAULTS,
  },
];

export default function Landing({
  product,
  hasSchedule,
  busy,
  phase,
  error,
  onPhoto,
  onText,
  theme,
  onTheme,
  ink,
  onInk,
  icons,
  onIcons,
  illustration,
  onIllustration,
  caps,
  onCaps,
  details,
  onDetails,
  accounts = false,
  plus = false,
  postersAvailable,
  trying,
  setTrying,
  signedIn = false,
  google = false,
}: {
  busy: boolean;
  product?: ShopItem;
  hasSchedule: boolean;
  phase: null | "open" | "shrink" | "read";
  error: string | null;
  onPhoto: (file: File) => void;
  onText: (text: string) => void;
  theme: string;
  onTheme: (id: string) => void;
  ink: boolean;
  onInk: (on: boolean) => void;
  icons: boolean;
  onIcons: (on: boolean) => void;
  illustration: boolean;
  onIllustration: (on: boolean) => void;
  caps: boolean;
  onCaps: (on: boolean) => void;
  /** Room and teacher under each lesson. */
  details: boolean;
  onDetails: (on: boolean) => void;
  /** Whether this site has accounts. Decides what the privacy text may promise. */
  accounts?: boolean;
  /** Whether whoever is here is on Plus, and so may choose its styles. */
  plus?: boolean;
  postersAvailable: boolean;
  trying: string | null;
  setTrying: (id: string | null) => void;
  /** Whether whoever is here is signed in. Decides whether an account is offered. */
  signedIn?: boolean;
  /** Whether signing in is done with Google, so that the offer can say so. */
  google?: boolean;
}) {
  const [dragging, setDragging] = useState(false);
  const [typing, setTyping] = useState(false);
  /** Which fault the pointer is on, so its pin on the photo can answer. */
  const [pointing, setPointing] = useState<number | null>(null);
  const [text, setText] = useState("");
  const area = useRef<HTMLTextAreaElement>(null);
  const working = busy || phase !== null;
  /**
   * A finger, not a mouse — the same question the page's wording asks in CSS
   * (.on-touch). It decides what the upload button offers. On a phone it asks
   * for pictures only, because that is what brings up the phone's own chooser
   * with the camera and the latest photos in it; add a second kind of file and
   * Android swaps that for a plain file browser, which is a worse start for
   * everyone who is about to photograph a sheet of paper. A PDF has its own
   * line below instead.
   */
  const touch = useSyncExternalStore(
    noChange,
    () => window.matchMedia("(hover: none) and (pointer: coarse)").matches,
    () => false,
  );
  /** Whether the Plus styles are folded out. They start folded in — see the panel. */
  const [more, setMore] = useState(false);
  const locked = (t: Theme) => Boolean(t.plus) && !plus;
  const tried = THEMES.find((t) => t.id === trying && locked(t));
  // The account is fetched after the page is drawn. Someone on Plus who
  // presses a Plus style before the answer is in has chosen it, not tried it.
  useEffect(() => {
    if (plus && trying !== null) {
      onTheme(trying);
      setTrying(null);
    }
  }, [plus, trying, onTheme, setTrying]);
  /** What the visitor's own schedule will wear, and what the example wears now. */
  const kept = THEMES.find((t) => t.id === theme);
  const shown = tried ? tried.id : theme;
  /** The style the sample is wearing, for the line that says what it is. */
  const chosen = tried ?? kept;

  /**
   * Seconds since the import started.
   *
   * The only honest number available: nothing between "sent" and "answered" is
   * observable from a browser, so a progress bar would be a drawing of a
   * guess. Elapsed time is measured, and it is what lets the page stop
   * promising ten seconds once ten seconds have passed.
   */
  const [elapsed, setElapsed] = useState(0);
  useEffect(() => {
    if (!working) {
      setElapsed(0);
      return;
    }
    const started = Date.now();
    const id = setInterval(() => setElapsed(Math.floor((Date.now() - started) / 1000)), 500);
    return () => clearInterval(id);
  }, [working]);

  const waiting =
    elapsed < 12
      ? "Vi läser av dagar, tider och lektioner – det brukar gå på en liten stund."
      // Measured, not guessed: a photographed 7A högstadieschema with 43
      // lessons took 36 seconds. "Half a minute" was already wrong for it.
      : "Ett späckat schema tar lite längre tid. Oftast är det klart inom en minut.";

  // A screenshot of the school's PDF is already on the clipboard by the time
  // most people get here, and asking them to save it to disk first so they can
  // pick it out of a file dialog is a step that exists for no one's benefit.
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      if (working) return;
      const file = [...(e.clipboardData?.files ?? [])].find(readable);
      if (file) {
        e.preventDefault();
        onPhoto(file);
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [working, onPhoto]);

  useEffect(() => {
    if (typing) area.current?.focus();
  }, [typing]);

  // Whether the upload has been scrolled past. The page is long on a phone —
  // the example, seventeen styles, three steps, two specimens — and its one
  // action is at the top of it. Past that, a button along the bottom leads
  // back up (the owner asked for it, 13 Dec 2026). Shown by the stylesheet
  // on small screens only: beside the hero on a wide one the way back is short.
  const original = useRef<HTMLDialogElement>(null);

  const panel = useRef<HTMLDivElement>(null);
  const [past, setPast] = useState(false);
  useEffect(() => {
    const el = panel.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    // Above the screen, not merely out of it: before the first scroll the
    // panel can be below the fold on a short screen, and then it is ahead.
    const seen = new IntersectionObserver(([e]) => setPast(!e.isIntersecting && e.boundingClientRect.bottom <= 0));
    seen.observe(el);
    return () => seen.disconnect();
  }, []);
  // Whether the style panel is where the button would lie. It lay over the
  // styles and the switches while they were being chosen among, which a
  // review of the page pointed out (13 Dec 2026). The strip watched is the
  // bottom eighth of the screen, which is where the button is: it comes back
  // when the end of the panel has passed that strip — when the choosing is
  // done, which is when the way back up is wanted.
  const styles = useRef<HTMLDivElement>(null);
  const [under, setUnder] = useState(false);
  useEffect(() => {
    const el = styles.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const seen = new IntersectionObserver(([e]) => setUnder(e.isIntersecting), { rootMargin: "-87% 0px 0px 0px" });
    seen.observe(el);
    return () => seen.disconnect();
  }, []);
  const toUpload = () => {
    const el = panel.current;
    if (!el) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // In one column the panel is a screen of its own. In two it stands under
    // the headline and beside the example, a short way down: there the top
    // of the page is the place to arrive at.
    const behavior = calm ? "auto" : "smooth";
    if (window.matchMedia("(min-width: 901px)").matches) window.scrollTo({ top: 0, behavior });
    else el.scrollIntoView({ behavior, block: "start" });
    // The real button gets the focus, and with it the ring that says "this
    // one". Without scrolling to it: the line above already goes to the top
    // of the panel, which is where the heading is.
    el.querySelector<HTMLInputElement>("input.filein")?.focus({ preventScroll: true });
  };

  const drop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    if (working) return;
    const file = [...e.dataTransfer.files].find(readable);
    if (file) onPhoto(file);
  };

  return (
    <div
      className={`landing no-print ${dragging ? "dropping" : ""}`}
      onDragOver={(e) => {
        e.preventDefault();
        if (!working) setDragging(true);
      }}
      onDragLeave={(e) => {
        // Only when the pointer has actually left the page, not when it
        // crosses from one child to the next.
        if (e.currentTarget === e.target) setDragging(false);
      }}
      onDrop={drop}
    >
      <section className="hero">
        <div className="hero-copy">
          <h1>
            Ett skolschema som barnen <span className="hl">faktiskt kan läsa</span>
          </h1>
          <p className="lead">
            Fota schemat från skolan och få en vecka med tydliga namn och färger. Skriv ut gratis,
            eller beställ det som affisch, <span className="keys">T-shirt</span> eller tygkasse.
          </p>

          <div className="upload-panel" ref={panel} id="skapa">
            {/* The whole job, before it starts: this is step one of three. */}
            <Stepper current={1} canOrder={postersAvailable} />
            {/* The step above says it to the eye. */}
            <h2 className={product ? undefined : "visually-hidden"}>{product ? product.title : "Börja här"}</h2>
            {product && <p className="shop-selection">
              Du har valt <strong>{product.name}</strong>. Valet följer med till Beställ tryck.
              {hasSchedule && <> <Link href={"/schema" + productQuery(product)}>Använd mitt befintliga schema →</Link></>}
            </p>}
            <div className="start">
              {/* The input is transparent and laid over the label rather than
                  hidden. `hidden` takes it out of the tab order too, which left
                  the one action on this page unreachable from a keyboard. */}
              <label className={`pickfile ${working ? "is-working" : ""}`}>
                <input
                  type="file"
                  accept={touch ? "image/*" : "image/*,application/pdf"}
                  className="filein"
                  disabled={working}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) onPhoto(f);
                    e.target.value = ""; // so the same file can be picked twice
                  }}
                />
                {working ? (
                  <>
                    <span className="spinner" aria-hidden />
                    {/* Not "Förminskar bilden": the step does shrink the photo
                        before it is sent, but on a page about printing a
                        schedule, "shrinking" reads as the schedule coming out
                        smaller. The step is preparation; the label says so. */}
                    {phase === "open" ? "Öppnar PDF:en" : phase === "shrink" ? "Förbereder bilden" : "Läser av schemat"}
                  </>
                ) : (
                  <>
                    <svg className="pick-icon" viewBox="0 0 24 24" aria-hidden focusable="false">
                      <path d="M3.5 9A1.8 1.8 0 0 1 5.3 7.2h2.1l1.3-2.2h6.6l1.3 2.2h2.1A1.8 1.8 0 0 1 20.5 9v8.7a1.8 1.8 0 0 1-1.8 1.8H5.3a1.8 1.8 0 0 1-1.8-1.8Z" />
                      <circle cx="12" cy="13.2" r="3.5" />
                    </svg>
                    Ladda upp schemat
                  </>
                )}
              </label>
              {/* The two things that decide whether the button is pressed, on
                  a line of their own straight under it. They began the small
                  print under the panel, where they were the first of three
                  sentences in grey. */}
              <p className="free-line">
                Gratis <span aria-hidden>·</span> Inget konto behövs
              </p>
              <p className="or" role="status">
                {working ? (
                  waiting
                ) : (
                  <>
                    <span className="on-mouse">
                      {/* The keys are held together: at the end of a line "Ctrl +"
                          stood alone and a lone "V" began the next. */}
                      Ett vanligt mobilfoto funkar fint. Du kan också dra hit en bild eller PDF, eller
                      klistra in med{" "}
                      <span className="keys">
                        <kbd>Ctrl</kbd> + <kbd>V</kbd>
                      </span>
                      .
                    </span>
                    <span className="on-touch">
                      Ta ett foto eller välj en bild. Lite snett går bra.
                    </span>
                  </>
                )}
              </p>
            </div>

            {/* Only where the button above is the phone's own photo chooser,
                which a PDF cannot be picked from. With a mouse that button
                takes a PDF too, and so does dropping one on the page. */}
            {!working && (
              <label className="linky pickpdf">
                <input
                  type="file"
                  accept="application/pdf"
                  className="filein"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) onPhoto(f);
                    e.target.value = "";
                  }}
                />
                Välj en PDF →
              </label>
            )}

            {/* The two smaller doors, side by side: the same schedule as text,
                and the things it can be printed on. */}
            {!typing ? (
              <div className="upload-more">
                <button className="linky" onClick={() => setTyping(true)}>
                  Klistra in som text
                </button>
                {!working && <Link className="linky" href="/produkter">Se produkter och priser</Link>}
              </div>
            ) : (
              <div className="typein">
                <label htmlFor="paste">Klistra in eller skriv av schemat</label>
                <textarea
                  id="paste"
                  ref={area}
                  rows={7}
                  value={text}
                  onChange={(e) => setText(e.target.value)}
                  placeholder={"Måndag\n08:10–09:00 Svenska, sal 12\n09:10–10:00 Matematik, sal 12"}
                />
                <div className="typein-actions">
                  <button
                    className="primary"
                    disabled={working || text.trim().length < 20}
                    onClick={() => onText(text)}
                  >
                    Läs av schemat
                  </button>
                  <button className="linky" onClick={() => setTyping(false)}>
                    Avbryt
                  </button>
                </div>
              </div>
            )}

            {error && (
              <p className="error" role="alert">
                {error}
              </p>
            )}
          </div>

          {/* One line, not the privacy paragraph: that argument is made once,
              at the foot of the page, and making it twice reads as protesting.
              What belongs beside the button is only what you need before you
              press it.
              Two plain sentences, one fact each; that it is free and needs no
              account is under the button since 13 Dec 2026. It was "Schemat läses av med
              AI hos Google och sparas inte hos oss", which the owner read twice
              without being sure what happens to the photo: it did not say that
              the photo is sent anywhere, or what is not kept. */}
          <p className="fineprint">
            Bilden skickas till Googles AI-tjänst, som läser av schemat. Vi sparar varken bilden
            eller schemat.
          </p>
        </div>

        {/* The whole idea in one picture: the finished week on the fridge, and
            the paper it was made from beside it. A picture and not the live
            sheet, which stands in the next section where it can be played
            with. The fridge is the one the product pages use. */}
        <figure className="hero-scene">
          <img
            className="scene-ground"
            src="/produkter/kylskap.webp"
            width={1254}
            height={1254}
            fetchPriority="high"
            alt=""
          />
          <div className="scene-sheet">
            <img src={EXAMPLE.src} width={EXAMPLE.size[0]} height={EXAMPLE.size[1]} fetchPriority="high" alt={EXAMPLE.alt} />
            <span className="scene-tag">Fixat schema</span>
          </div>
          <button
            type="button"
            className="scene-original"
            aria-label="Visa skolans schema i stor bild"
            onClick={() => original.current?.showModal()}
          >
            <img src={ORIGINAL.src} width={ORIGINAL.size[0]} height={ORIGINAL.size[1]} alt="" />
            <span className="scene-tag" aria-hidden>
              Från skolan
            </span>
          </button>
        </figure>
        <dialog
          ref={original}
          className="shot-dialog"
          aria-label="Skolans schema i stor bild"
          onClick={(e) => {
            if (e.target === original.current) original.current?.close();
          }}
        >
          <img src={ORIGINAL.src} width={ORIGINAL.size[0]} height={ORIGINAL.size[1]} loading="lazy" alt={ORIGINAL.alt} />
          <form method="dialog">
            <button className="shot-close" aria-label="Stäng">
              ×
            </button>
          </form>
        </dialog>
      </section>

      {/* The styles, on the sheet itself. The ground of the whole section is the
          chosen style's own pale colour, so a press changes the room and not
          only the paper. The style is set on the three things that wear it and
          not on the section, because the buttons are small pictures in styles
          of their own and Papper's would have inherited the chosen one. */}
      <section className="studio" aria-labelledby="studio-heading">
        <div className="studio-ground" data-theme={shown || undefined} aria-hidden />
        <div className="studio-head" data-theme={shown || undefined}>
          <h2 id="studio-heading">Välj stil till ert schema</h2>
          <p className="lead">Prova en stil på exemplet. Du kan byta senare.</p>
        </div>
        <figure className="hero-sheet" aria-label="Exempel: en skolvecka i den stil du väljer">
          {/* The choice is lifted to the app, so it is still yours after you
              upload. */}
          <div className="paper" data-theme={shown || undefined} data-ink={ink ? "save" : undefined}>
            <FitToWidth>
              <ScheduleSheet
                schedule={SAMPLE_SCHEDULE}
                glossary={SAMPLE_GLOSSARY}
                icons={icons}
                theme={shown}
                illustration={illustration}
                caps={caps}
                details={details}
              />
            </FitToWidth>
          </div>

          <div className="style-panel" ref={styles}>
            {/* Each style is a small picture of itself. The free ones are
                here from the start; the Plus ones are behind "Visa fler
                stilar", which the owner asked for the same day all seventeen
                were first put here in two open rows (6 Dec 2026): what a
                visitor meets is what is theirs, and the rest is one press
                away for whoever wants to look. A style nobody can see is a
                style nobody can want — so they are all here, but not all at
                once. Until that day this was the free ones only, as names
                with a dot, and the others were first met as padlocks on the
                last step.
                Not on a site without accounts, where there is no Plus to be on.
                The Plus ones are two sets since the five for work came (6
                Dec 2026): somebody making a rota for a ward should not have
                to find Kontor between a robot and a rainbow, nor a child
                Sport between two shades of grey. */}
            {(accounts
              ? [
                  { isPlus: false, work: false },
                  { isPlus: true, work: false },
                  { isPlus: true, work: true },
                ]
              : [{ isPlus: false, work: false }]
            ).map(({ isPlus, work }) => (
              <div key={`${isPlus}-${work}`} className="style-set" hidden={work && !more}>
                {accounts && !isPlus && <p className="style-group">Ingår gratis</p>}
                {isPlus && !work && (
                  <button
                    className="style-more"
                    aria-expanded={more}
                    aria-controls="plus-styles work-styles"
                    onClick={() => {
                      // A poster preview stays selected even with the gallery closed.
                      if (more && !postersAvailable) setTrying(null);
                      setMore(!more);
                    }}
                  >
                    <span className="style-more-sign" aria-hidden>
                      {more ? "–" : "+"}
                    </span>
                    {more ? "Visa färre stilar" : "Visa fler stilar"}
                    {/* How many, and whose: said while they are out of sight.
                        Folded out, the row's own label says it. */}
                    {!more && (
                      <span className="style-more-count">
                        {THEMES.filter((t) => t.plus).length} till{plus ? "" : ", ingår i Plus"}
                      </span>
                    )}
                  </button>
                )}
                {isPlus && !work && more && (
                  <p className="style-group">
                    {postersAvailable ? "Alla Plus-stilar ingår vid beställning av tryck" : "Ingår i Plus"}
                    {!plus && <Link href="/plus">Läs om Plus →</Link>}
                  </p>
                )}
                {work && more && <p className="style-group">För jobbet{plus ? "" : " – ingår i Plus"}</p>}
                <div
                  className={work ? "style-grid is-plus is-work" : isPlus ? "style-grid is-plus" : "style-grid"}
                  id={work ? "work-styles" : isPlus ? "plus-styles" : undefined}
                  hidden={isPlus && !more}
                  role="group"
                  aria-label={work ? "Stilar för jobbet, i Plus" : isPlus ? "Stilar i Plus" : "Stilar som ingår gratis"}
                >
                  {THEMES.filter((t) => Boolean(t.plus) === isPlus && Boolean(t.work) === work).map((t) => (
                    <button
                      key={t.id}
                      className="style-tile"
                      aria-pressed={shown === t.id}
                      aria-label={locked(t) ? `${t.name} – ingår i Plus` : t.name}
                      onClick={() => {
                        if (locked(t)) setTrying(t.id);
                        else {
                          setTrying(null);
                          onTheme(t.id);
                        }
                      }}
                      title={t.note}
                    >
                      <StylePic id={t.id} />
                      {locked(t) && (
                        <span className="style-lock" aria-hidden>
                          <LockIcon />
                        </span>
                      )}
                      {t.name}
                    </button>
                  ))}
                </div>
              </div>
            ))}
            {/* What the chosen style is, straight under the buttons that choose
                it and with its name in front. It used to be the last line of the
                panel, under the three switches, where "Rent och luftigt med blå
                detaljer" read as a remark about nothing in particular.
                Explain what follows the upload. */}
            <p className="style-note" aria-live="polite">
              <strong>{chosen?.name ?? "Papper"}{ink ? ", bläcksnålt" : ""}:</strong>{" "}
              {ink ? "svart på vitt utan färgade rutor. Stilens typsnitt är kvar." : chosen?.note}
              {tried && (
                <>
                  {" "}
                  <span className="style-plus">
                    {postersAvailable ? (
                      <>
                        {tried.name} följer med när du laddar upp schemat. När du beställer ett tryck ingår
                        alla stilar. För att skriva ut själv eller spara som PDF i den här stilen behöver du Plus.
                      </>
                    ) : (
                      <>
                        Du provar {tried.name}. Utan Plus får ditt schema stilen {kept?.name ?? "Papper"} när du laddar upp det.
                      </>
                    )}
                  </span>
                </>
              )}
            </p>
            {/* Under the styles rather than among them, because they are not
                styles: each applies to whichever style is chosen. One under the
                other — three in two columns left the third alone on a row of
                its own. What is drawn on the sheet first, and the one that is a
                question about your printer rather than your taste last. */}
            <div className="inkrow">
              {/* Why these five are not among the pictures. */}
              <p className="style-group">Gäller alla stilar</p>
              <Check
                label="Ämnessymboler"
                hint="en liten bild vid varje ämne, för den som inte läser än"
                on={icons}
                onChange={(on) => {
                  onIcons(on);
                }}
              />
              {/* Next to the symbols: both are about how a subject is shown
                  to a child who is only starting to read. */}
              <Check
                label="Versaler"
                hint="ämnena med STORA BOKSTÄVER, för den som nyss har börjat läsa"
                on={caps}
                onChange={(on) => {
                  onCaps(on);
                }}
              />
              {/* After the two about the subject: what else a lesson says. Off
                  for a young child in one room with one teacher all day. */}
              <Check
                label="Sal och lärare"
                hint="under varje lektion – utan dem blir schemat luftigare"
                on={details}
                onChange={(on) => {
                  onDetails(on);
                }}
              />
              <Check
                label="Illustration"
                hint="en liten teckning uppe i hörnet, olika för varje stil"
                on={illustration}
                onChange={(on) => {
                  onIllustration(on);
                }}
              />
              <Check
                label="Bläcksnål utskrift"
                hint="svart på vitt utan färgade rutor – snällt mot skrivaren"
                on={ink}
                onChange={(on) => {
                  onInk(on);
                }}
              />
            </div>
          </div>
        </figure>
      </section>

      <ProductShowcase />
      <section className="steps" aria-labelledby="steps-heading">
        <h2 id="steps-heading">Från foto till kylskåp i tre steg</h2>
        <p className="lead">Det tar några minuter, och du behöver inget konto.</p>
        {/* A list in order: that is what three steps are. */}
        <ol className="steps-list">
          {STEPS.map((step, i) => (
            <li key={step.title}>
              {step.shot ? <StepShot shot={step.shot} /> : <StepEdit />}
              <h3>
                <span className="stepno">{i + 1}</span>
                {step.title}
              </h3>
              <p>{step.body}</p>
              <p className="step-aside">{step.aside}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="benefits" aria-labelledby="benefits-heading">
        <h2 id="benefits-heading">Gjort för stressiga morgnar</h2>
        <p className="lead">
          När alla ska ut genom dörren samtidigt ska ingen behöva tyda förkortningar.
        </p>
        <div className="bento">
          {BENEFITS.map(({ id, term, body, pic }) => (
            <article key={id} className={`tile tile-${id}`}>
              <div className="tile-pic" aria-hidden>
                {pic}
              </div>
              <h3>{term}</h3>
              <p>{body}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="pitfalls" aria-labelledby="pitfalls-heading">
        {/* About the printout, not the reader. An earlier heading said "arket
            du fått hem", which pointed at their own child's sheet — something
            they did not choose and cannot help. */}
        <h2 id="pitfalls-heading">Känner du igen det här?</h2>
        <p className="lead">
          Så här ser många scheman ut när de kommer hem. Siffrorna visar vad som är svårt att läsa, och
          listan visar vad du får i stället.
        </p>
        {SPECIMENS.map((s, si) => {
          // Numbered straight through, so the second sheet's faults read as
          // more of the same list rather than a new one starting again at 1.
          const first = SPECIMENS.slice(0, si).reduce((n, p) => n + p.faults.length, 0);
          return (
            <div key={s.src} className={`pitfalls-body ${si % 2 ? "flip" : ""}`}>
              <figure className="specimen">
                <div className="specimen-img">
                  <img src={s.src} width={s.size[0]} height={s.size[1]} loading="lazy" alt={s.alt} />
                  {/* Decorative: the numbers in the list carry the meaning, and a
                      screen reader would otherwise hear "1 2 3 4 5 6" first. */}
                  {s.faults.map((f, i) => (
                    <span
                      key={f.term}
                      className={`pin ${pointing === first + i ? "on" : ""}`}
                      style={{ left: `${f.at[0]}%`, top: `${f.at[1]}%` }}
                      aria-hidden
                      onMouseEnter={() => setPointing(first + i)}
                      onMouseLeave={() => setPointing(null)}
                    >
                      {first + i + 1}
                    </span>
                  ))}
                </div>
                <figcaption>{s.caption}</figcaption>
              </figure>

              <ol className="faults" start={first + 1}>
                {s.faults.map((f, i) => (
                  <li
                    key={f.term}
                    className={pointing === first + i ? "on" : undefined}
                    onMouseEnter={() => setPointing(first + i)}
                    onMouseLeave={() => setPointing(null)}
                  >
                    <h3>
                      <span className="faultno" aria-hidden>
                        {first + i + 1}
                      </span>
                      {f.term}
                    </h3>
                    <p>{f.body}</p>
                  </li>
                ))}
              </ol>
            </div>
          );
        })}
      </section>

      {/* The end of the argument, and the way back to where it is acted on.
          On a wide screen only: in one column the button along the bottom of
          the screen is that way, and two of them at once is one too many. */}
      <section className="closing" aria-labelledby="closing-heading">
        <div className="closing-card">
          <div>
            <h2 id="closing-heading">Gör ert eget schema</h2>
            <p>Det tar några minuter. Gratis, och du behöver inget konto.</p>
            <button type="button" className="primary" onClick={toUpload}>
              <svg viewBox="0 0 24 24" aria-hidden focusable="false">
                <path d="M12 19V5M5.5 11.5 12 5l6.5 6.5" />
              </svg>
              Ladda upp schemat
            </button>
          </div>
          <img src={EXAMPLE.src} width={EXAMPLE.size[0]} height={EXAMPLE.size[1]} loading="lazy" alt="" />
        </div>
      </section>

      {/* What happens to a schedule, as six short points. It was four
          paragraphs of grey text, each true and none of them easy to find
          one's question in; the owner asked for it to be gone through (13 Dec
          2026). Every point is a sentence of the privacy page, and goes out of
          date when that page does: its list of what to look at again when the
          code changes is the list for this block too. Two things are here
          that were not: that printing sends nothing, and that there are no
          ads, no visitor statistics and no cookies for whoever is not signed
          in. */}
      <footer className="landing-foot" aria-labelledby="keeps-heading">
        <h2 id="keeps-heading">Ert schema stannar hos er</h2>
        <p className="lead">
          Ett skolschema säger var ett barn är varje timme. Därför är appen byggd så att vi har så
          lite av det som möjligt.
        </p>
        <dl className="keeps">
          <div>
            <dt>Inget konto behövs</dt>
            <dd>
              {accounts
                ? "Du kan göra, skriva ut och dela schemat utan att logga in. Då sparar vi ingenting om er."
                : "Det finns inget att logga in på, och vi sparar ingenting om er."}
            </dd>
          </div>
          <div>
            <dt>Bilden sparas inte</dt>
            <dd>
              Bilden eller texten skickas till Googles AI-tjänst, som läser av schemat. Vi sparar
              varken den eller det avlästa schemat.
            </dd>
          </div>
          <div>
            <dt>Schemat ligger i din webbläsare</dt>
            <dd>
              Använd samma webbläsare om du vill fortsätta senare. Rensar du webbläsarens data
              försvinner schemat.
            </dd>
          </div>
          <div>
            <dt>Delar du, ligger schemat i länken</dt>
            <dd>Länken du skickar till klassen innehåller själva schemat. Det skickas aldrig till oss.</dd>
          </div>
          <div>
            {/* True only while PRINT_ON_SERVER is on in SchedulerApp.tsx. The
                picture PDF is drawn in the browser and sends nothing. */}
            <dt>PDF:en sparas inte</dt>
            <dd>
              Trycker du på Skapa PDF skickas schemat till vår server medan filen görs, och sparas
              inte där. Skriv ut sköter din egen webbläsare.
            </dd>
          </div>
          <div>
            <dt>Ingen reklam, ingen spårning</dt>
            <dd>
              {accounts
                ? "Inga annonser, ingen besöksstatistik och inga kakor så länge du inte loggar in."
                : "Inga annonser, ingen besöksstatistik och inga kakor."}
            </dd>
          </div>
        </dl>
        {/* Said only where it is true. On a site without accounts nothing is
            ever kept, and the points above are the whole story. The last
            sentence is the one case where a stored schedule is shown to
            someone other than its owner. */}
        {/* An offer and not a remark since 13 Dec 2026: it said that one
            "can create an account", in the middle of a paragraph, with no way
            to do it but the word "Logga in" in the page's corner — and the
            owner asked for it to be said straight out. Signed in, it is where
            the saved ones are instead. */}
        {accounts && (
          <div className="keeps-account">
            <div>
              <h3>Vill du hitta schemat igen nästa termin?</h3>
              {signedIn ? (
                <p>
                  Du är inloggad. Tryck på Spara när schemat är klart, så ligger det kvar i ditt
                  konto tills du tar bort det.
                </p>
              ) : (
                <p>
                  Skapa ett gratis konto{google ? " genom att logga in med Google" : ""} och spara
                  schemat där. Det lagras hos oss tills du tar bort det, och du kan ta bort hela
                  kontot när du vill.
                </p>
              )}
            </div>
            {signedIn ? (
              <Link href="/scheman" className="btn">
                Mina scheman
              </Link>
            ) : (
              <Link href="/login" className="btn primary">
                {google ? "Skapa konto med Google" : "Skapa konto"}
              </Link>
            )}
          </div>
        )}
        {accounts && (
          <p className="keeps-more">
            Ger du schemat en egen webbsida med Plus visas det sparade schemat för alla som har
            länken.
          </p>
        )}
        <p className="keeps-more">
          Produktbilderna i redigeraren skapas i din webbläsare. När du förhandsgranskar varukorgen
          skickas tryckfilerna till Gelato.
        </p>
        {/* The points above are the short version. This is the whole of it. */}
        <p className="keeps-all">
          <a href="/integritet">Allt om hur vi hanterar era uppgifter →</a>
        </p>
      </footer>

      {/* The links to the guides were here, as a row of small words under
          everything ("Läs mer"). They are in the site's foot since 6 Dec
          2026 — see SiteFooter.tsx — which is on this page too. */}

      {/* The way back up to the upload, on a small screen. It has the words of
          the button it leads to, so that what is pressed and what is arrived
          at are plainly the same thing, and an arrow for where that is.
          Always in the page and hidden by a class, so that it can glide in;
          hidden, it is out of the tab order too. Not while a photo is being
          read: there is nothing to upload then. */}
      <button type="button" className={`to-upload ${past && !under && !working ? "on" : ""}`} onClick={toUpload}>
        <svg viewBox="0 0 24 24" aria-hidden focusable="false">
          <path d="M12 19V5M5.5 11.5 12 5l6.5 6.5" />
        </svg>
        Ladda upp schemat
      </button>

      {dragging && (
        <div className="dropnote" aria-hidden>
          Släpp bilden här
        </div>
      )}
    </div>
  );
}
