// The styles a sheet can be printed in.
//
// Themes set colours and display fonts. Card fitting is repeated when fonts load.
//
// The subject tints are not in here. They belong to the glossary, a colour
// per subject from a list chosen by eye (lib/glossary.ts), so they follow the
// schedule from style to style — the peach one stays maths whichever paper it
// is printed on.
//
// Nor is ink-saving. It used to sit in this list as a sixth style, which asked
// the wrong question: whether to spend a cartridge on a timetable is a fact
// about your printer, not about your taste, and someone who liked Krita and
// owned a mono laser had to give one up for the other. It is a switch over
// the top of any style now — and it wins on colour, since printing a dark
// paper to save ink is the one combination that makes no sense at all. What
// survives it is the style's letterform.

// `dot` is the swatch that stands for the style, so it has to tell the eight
// apart, not just repeat each accent. Accents alone gave three blues and two
// browns — Klassisk #79502e and Lekfull #87522b could not be told apart at 26px.
// So Skymning is its dark paper and Lekfull its sunny yellow: each is the
// colour that most says what that style is.
export type Theme = {
  id: string;
  name: string;
  dot: string;
  note: string;
  /**
   * Part of Plus (see lib/plans.ts). Shown to everyone, with a lock for those
   * on Gratis — a style nobody can see is a style nobody can want.
   */
  plus?: boolean;
  /**
   * One of the styles for a workplace rather than a child's room. They are
   * shown together, under a label of their own, so that somebody making a
   * rota finds them without reading past a robot and a rainbow.
   */
  work?: boolean;
};

// Five are free since 6 Dec 2026, by the owner's choice: Papper, Krita,
// Skymning, Äng and Godis. The others are Plus. Until then nine were
// free; Skolbok, Klassisk, Lekfull and Regnbåge are the four that moved. A
// schedule already saved in one of those opens, saves and prints in Papper
// for an account without Plus (withinPlan() in lib/auth.ts).
export const THEMES: Theme[] = [
  { id: "", name: "Papper", dot: "#3b5bdb", note: "Rent och luftigt med blå detaljer. Passar alla." },
  { id: "chalk", name: "Krita", dot: "#c08a5e", note: "Varmt och lugnt, som ett gammalt klassrum." },
  { id: "dusk", name: "Skymning", dot: "#1c2148", note: "Mörkt och mysigt, med ljusa lektionsrutor." },
  { id: "meadow", name: "Äng", dot: "#2f7d46", note: "Mjuka gröna toner – lugnt för ögat." },
  { id: "candy", name: "Godis", dot: "#d6336c", note: "Rosa och rundat, för den som gillar det sött." },
  { id: "schoolbook", name: "Skolbok", dot: "#245e85", note: "Ljusblått med extra tydliga ämnesrubriker.", plus: true },
  { id: "classic", name: "Klassisk", dot: "#79502e", note: "Elfenbensvitt och klassiska rubriker, lite som en gammal bok.", plus: true },
  { id: "playful", name: "Lekfull", dot: "#f2c14e", note: "Solgult med handskriven rubrik – glatt och busigt.", plus: true },
  // The one style that is more than colours and a typeface: each day's name
  // on a tab of its own colour, the heading on a ribbon, and drawings on both
  // sides of it. Its swatch is all of its colours, because no one of them is
  // the style — and a ninth plain dot would have been one more blue or pink.
  {
    id: "rainbow",
    name: "Regnbåge",
    dot: "conic-gradient(from 200deg, #ff9db5, #ffd76a, #a8e0a0, #93cbff, #c9b3ff, #ff9db5)",
    note: "En färg för varje dag, rubriken på en banderoll och små teckningar runt om.",
    plus: true,
  },
  // The styles that were made for Plus. The first three are colours the free ones do not have —
  // a teal, a violet and a grey — so that they read as more to choose from,
  // not as variations on what is already free. The last two are looks the
  // free ones do not have: a poster from the seventies, and a page somebody
  // has taped things onto. Klippbok, like Regnbåge, is more than variables.
  { id: "ocean", name: "Hav", dot: "#12a3a8", note: "Turkost och friskt, som en dag vid vattnet.", plus: true },
  { id: "lavender", name: "Lavendel", dot: "#9b7fe8", note: "Mjukt lila med lugna rubriker.", plus: true },
  { id: "graphite", name: "Grafit", dot: "#55555b", note: "Grått och stramt med en orange accent.", plus: true },
  { id: "retro", name: "Retro", dot: "#e2711d", note: "Senapsgult, orange och brunt – som en affisch från 70-talet.", plus: true },
  {
    id: "scrapbook",
    name: "Klippbok",
    dot: "linear-gradient(135deg, #f3b7a6 50%, #a9cfe6 50%)",
    note: "Tejpade dagar, rubriken på en lapp och klistermärken i hörnen.",
    plus: true,
  },
  // Three the owner asked for by name, each for a child with one great
  // interest. Their swatches are two or four colours for the same reason
  // Regnbåge's is: a seventeenth plain dot would be one more blue or red.
  {
    id: "sport",
    name: "Sport",
    dot: "linear-gradient(135deg, #10213a 50%, #e8432e 50%)",
    note: "Marinblått och rött som en resultattavla, med pokal och fotboll.",
    plus: true,
  },
  {
    id: "arcade",
    name: "TV-spel",
    dot: "conic-gradient(#e0483e 0 25%, #ffd23f 0 50%, #38b764 0 75%, #3b82f6 0)",
    note: "Pixlar som i ett gammalt tv-spel, med handkontroll, mynt och hjärtan.",
    plus: true,
  },
  {
    id: "robot",
    name: "Robot",
    dot: "radial-gradient(circle, #2de2c8 0 36%, #0c1222 40%)",
    note: "Mörkt och futuristiskt med lysande turkos – och en robot i hörnet.",
    plus: true,
  },
  // Three more for a child's room (13 Dec 2026), so that the Plus styles are
  // fifteen and fill three rows of five in the picker; twelve left a row of
  // two. Chosen for what was missing: there was no space, no animal and no
  // fairy tale. Rymd is the third dark paper, after Skymning and Robot, and
  // is told from them by a warm yellow and a sky of stars in the header.
  {
    id: "space",
    name: "Rymd",
    dot: "radial-gradient(circle at 36% 36%, #ffd166 0 24%, #161437 28%)",
    note: "Djupblått med stjärnor, en planet och en raket.",
    plus: true,
  },
  {
    id: "dino",
    name: "Dino",
    dot: "linear-gradient(135deg, #4f8a2b 50%, #f2d58a 50%)",
    note: "Grönt och sandfärgat med taggar under dagarna – och en dinosaurie.",
    plus: true,
  },
  {
    id: "fairytale",
    name: "Saga",
    dot: "linear-gradient(135deg, #f7b6d2 50%, #b9a2f0 50%)",
    note: "Pastell och glitter, med ett sagoslott i hörnet.",
    plus: true,
  },
  // Five for work (6 Dec 2026). The owner asked for styles that are "för
  // vuxna och seriösa" — an office, a company, a hospital, a municipality.
  // Everything above was drawn for a child and a fridge. These have plain
  // faces, straight corners and one quiet colour each, and their drawings are
  // things on a desk rather than things in a toy box. The lessons still take
  // their colours from the glossary, as in every style.
  { id: "office", name: "Kontor", dot: "#1e3a5f", note: "Vitt och marinblått med raka linjer. Stramt och lättläst.", plus: true, work: true },
  {
    id: "business",
    name: "Business",
    dot: "linear-gradient(135deg, #23272f 50%, #b08a3e 50%)",
    note: "Dagarna på en mörk list med en mässingsfärgad linje under.",
    plus: true,
    work: true,
  },
  { id: "care", name: "Vård", dot: "#1b8f76", note: "Ljust och lugnt i grönt, med mjuka former.", plus: true, work: true },
  { id: "civic", name: "Kommun", dot: "#7b2d3b", note: "Vinrött och klassiska bokstäver, som ett formellt dokument.", plus: true, work: true },
  {
    id: "minimal",
    name: "Minimal",
    dot: "linear-gradient(135deg, #111111 50%, #d9d9d9 50%)",
    note: "Svart, vitt och tunna linjer. Inget i onödan.",
    plus: true,
    work: true,
  },
];

/** The styles anyone may use. */
export const FREE_THEMES = THEMES.filter((t) => !t.plus);

/**
 * How many styles are free, as a word in a Swedish sentence. Counted, not
 * typed: the guides went on saying "nio" when it had become five.
 */
export const FREE_COUNT_IN_WORDS =
  ["noll", "en", "två", "tre", "fyra", "fem", "sex", "sju", "åtta", "nio", "tio", "elva", "tolv"][FREE_THEMES.length] ??
  String(FREE_THEMES.length);

/** Whether a style, by id, is one of the Plus ones. An unknown id is not. */
export function isPlusTheme(id: string): boolean {
  return THEMES.some((t) => t.id === id && t.plus);
}
