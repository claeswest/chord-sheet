import type { CSSProperties } from "react";

export interface TextStyle {
  fontFamily?: string;
  fontSize?: number;
  color?: string;
  bold?: boolean;
  italic?: boolean;
}

export interface SongStyle {
  title: TextStyle;
  artist: TextStyle;
  lyrics: TextStyle;
  chords: TextStyle;
  section?: TextStyle;
  background?: string;
  backgroundImage?: string;   // a base64 data URL (left out of share URLs), or a site path for a bundled picture
  overlayOpacity?: number;    // 0–1, default 0.5
  titleAlign?: "left" | "center";
  sectionAlign?: "left" | "center";
  sectionDivider?: boolean;
  /** Render chords in jazz lead-sheet ("Real Book") style with superscript extensions. */
  jazzChords?: boolean;
  /**
   * Provenance, for the admin's song stats — never read by the editor or the
   * viewer. Set by the style panel from 10 Nov 2026; songs styled before that
   * simply don't carry them, which the admin reports as "not recorded" rather
   * than guessing. aiStyled is the text style; the background's own origin is
   * backgroundSource, cleared together with the image.
   */
  aiStyled?: boolean;
  backgroundSource?: "ai" | "upload";
}

/**
 * The look an AI background gets when nobody has chosen one: the one-click
 * banner, the style panel before a pick, and the API's fallback. A photograph
 * of a real place is the safest first impression — "abstract" was the first
 * entry in the list, not a decision.
 */
export const DEFAULT_BG_STYLE = "photoreal";

export const MONO_STACK = "ui-monospace, SFMono-Regular, Menlo, Consolas, monospace";

const SANS = "'Poppins', sans-serif";
const SANS_BODY = "'Inter', sans-serif";
const SERIF = "'Lora', serif";
const CONDENSED = "'Oswald', sans-serif";
const ROUND = "'Nunito', sans-serif";
const PLAIN = "'Lato', sans-serif";
const STURDY = "'Merriweather', serif";
const ELEGANT = "'Playfair Display', serif";

/**
 * What a new song looks like before anyone styles it: a serif title, words in
 * a plain sans a size up, and chords in the blue ink the rest of the app
 * writes them in. It was small monospace throughout, which read as a text
 * file. Songs saved with that look keep it, since every song stores its own
 * style.
 *
 * The page stays white on purpose. A PDF prints its background, and the
 * "Style it" offer takes a white page with no picture to mean nobody has
 * styled the song yet (looksUnstyled in SongEditor).
 */
export const DEFAULT_STYLE: SongStyle = {
  title:          { fontFamily: SERIF,     fontSize: 28, color: "#1c1917", bold: true,  italic: false },
  artist:         { fontFamily: SANS_BODY, fontSize: 14, color: "#78716c", bold: false, italic: false },
  lyrics:         { fontFamily: SANS_BODY, fontSize: 15, color: "#292524", bold: false, italic: false },
  chords:         { fontFamily: SANS_BODY, fontSize: 14, color: "#1c4a94", bold: true,  italic: false },
  section:        { fontFamily: SANS_BODY, fontSize: 12, color: "#1c4a94", bold: true,  italic: false },
  background:     "#ffffff",
  titleAlign:     "center",
  sectionAlign:   "left",
  sectionDivider: true,
};

const PETALUMA_STACK = "'Petaluma Script', cursive";

/**
 * One-click "Jazz / Real Book" look: handwritten Petaluma Script on every
 * element, black ink on warm manuscript paper, and Real Book chord styling.
 * Applied as a merge so the user's background image (if any) is preserved.
 */
export const JAZZ_PRESET: Partial<SongStyle> = {
  jazzChords:     true,
  background:     "#fbf9f2",
  titleAlign:     "center",
  sectionAlign:   "left",
  sectionDivider: false,
  title:   { fontFamily: PETALUMA_STACK, fontSize: 30, color: "#1a1a1a", bold: false, italic: false },
  artist:  { fontFamily: PETALUMA_STACK, fontSize: 16, color: "#555555", bold: false, italic: false },
  lyrics:  { fontFamily: PETALUMA_STACK, fontSize: 17, color: "#1a1a1a", bold: false, italic: false },
  chords:  { fontFamily: PETALUMA_STACK, fontSize: 18, color: "#1a1a1a", bold: false, italic: false },
  section: { fontFamily: PETALUMA_STACK, fontSize: 14, color: "#1a1a1a", bold: false, italic: false },
};

export interface StylePreset {
  id: string;
  label: string;
  style: Partial<SongStyle>;
}

/**
 * Six looks to start from, named after the kind of song they suit, since that
 * is what a player knows about a song before knowing anything about fonts.
 * Between them: one bright white page, two warm paper ones, a manuscript, and
 * two dark ones for a stage.
 *
 * They used to include "Clean" (the old monospace default) and "Modern", which
 * said nothing about when to pick them, and "Worship". The plain look is the
 * default now, and "Reset" below the list goes back to it.
 *
 * Every font here is in GOOGLE_FONTS, or the Text tab's font menu would show
 * the wrong name for it.
 */
export const STYLE_PRESETS: StylePreset[] = [
  {
    // Bright and friendly: round letters, a white page, chords in pink.
    id: "pop", label: "Pop",
    style: {
      jazzChords: false, background: "#ffffff", titleAlign: "center", sectionAlign: "left", sectionDivider: true,
      title:   { fontFamily: SANS,  fontSize: 30, color: "#1f1235", bold: true,  italic: false },
      artist:  { fontFamily: ROUND, fontSize: 14, color: "#6b7280", bold: false, italic: false },
      lyrics:  { fontFamily: ROUND, fontSize: 16, color: "#27272a", bold: false, italic: false },
      chords:  { fontFamily: SANS,  fontSize: 14, color: "#db2777", bold: true,  italic: false },
      section: { fontFamily: SANS,  fontSize: 12, color: "#db2777", bold: true,  italic: false },
    },
  },
  {
    // A gig poster: tall condensed capitals on black, chords in amber.
    id: "rock", label: "Rock",
    style: {
      jazzChords: false, background: "#161616", titleAlign: "center", sectionAlign: "left", sectionDivider: true,
      title:   { fontFamily: CONDENSED, fontSize: 30, color: "#ffffff", bold: true,  italic: false },
      artist:  { fontFamily: CONDENSED, fontSize: 14, color: "#a1a1aa", bold: false, italic: false },
      lyrics:  { fontFamily: SANS_BODY, fontSize: 15, color: "#e4e4e7", bold: false, italic: false },
      chords:  { fontFamily: CONDENSED, fontSize: 16, color: "#f59e0b", bold: true,  italic: false },
      section: { fontFamily: CONDENSED, fontSize: 13, color: "#f59e0b", bold: true,  italic: false },
    },
  },
  {
    // A songbook: one serif throughout, brown ink on cream.
    id: "folk", label: "Folk",
    style: {
      jazzChords: false, background: "#f7f2e9", titleAlign: "center", sectionAlign: "left", sectionDivider: false,
      title:   { fontFamily: SERIF, fontSize: 26, color: "#3f322a", bold: true,  italic: false },
      artist:  { fontFamily: SERIF, fontSize: 14, color: "#6b5847", bold: false, italic: true  },
      lyrics:  { fontFamily: SERIF, fontSize: 15, color: "#3f322a", bold: false, italic: false },
      chords:  { fontFamily: SERIF, fontSize: 15, color: "#9c5b2e", bold: true,  italic: false },
      section: { fontFamily: SERIF, fontSize: 13, color: "#9c5b2e", bold: true,  italic: false },
    },
  },
  {
    // Denim and barn red: a sturdy serif title, plain words, red chords.
    id: "country", label: "Country",
    style: {
      jazzChords: false, background: "#fdfbf6", titleAlign: "center", sectionAlign: "left", sectionDivider: true,
      title:   { fontFamily: STURDY, fontSize: 26, color: "#1e3a5f", bold: true,  italic: false },
      artist:  { fontFamily: PLAIN,  fontSize: 14, color: "#64748b", bold: false, italic: false },
      lyrics:  { fontFamily: PLAIN,  fontSize: 16, color: "#292524", bold: false, italic: false },
      chords:  { fontFamily: STURDY, fontSize: 14, color: "#b3261e", bold: true,  italic: false },
      section: { fontFamily: PLAIN,  fontSize: 12, color: "#b3261e", bold: true,  italic: false },
    },
  },
  {
    // The Real Book: handwriting on manuscript paper.
    id: "jazz", label: "Jazz",
    style: JAZZ_PRESET,
  },
  {
    // Late at night: an elegant serif title on deep navy, chords in pale blue.
    id: "blues", label: "Blues",
    style: {
      jazzChords: false, background: "#0f1c2e", titleAlign: "center", sectionAlign: "left", sectionDivider: true,
      title:   { fontFamily: ELEGANT, fontSize: 30, color: "#f1f5f9", bold: true,  italic: false },
      artist:  { fontFamily: PLAIN,   fontSize: 14, color: "#94a3b8", bold: false, italic: true  },
      lyrics:  { fontFamily: PLAIN,   fontSize: 16, color: "#e2e8f0", bold: false, italic: false },
      chords:  { fontFamily: PLAIN,   fontSize: 15, color: "#7dd3fc", bold: true,  italic: false },
      section: { fontFamily: PLAIN,   fontSize: 12, color: "#7dd3fc", bold: true,  italic: false },
    },
  },
];

/** Whether a song still looks exactly as a preset left it, so its tile can say so. */
export function presetInUse(style: SongStyle, preset: StylePreset): boolean {
  const same = (a: unknown, b: unknown) => {
    if (a === b) return true;
    if (!a || !b || typeof a !== "object" || typeof b !== "object") return false;
    const keys = Object.keys(b as object);
    return keys.every((k) => (a as Record<string, unknown>)[k] === (b as Record<string, unknown>)[k]);
  };
  return (Object.keys(preset.style) as (keyof SongStyle)[]).every((key) => same(style[key], preset.style[key]));
}

export interface GoogleFont {
  name: string;
  url: string;
  stack: string;
}

export const GOOGLE_FONTS: GoogleFont[] = [
  { name: "Source Code Pro", url: "https://fonts.googleapis.com/css2?family=Source+Code+Pro:wght@400;700&display=swap",  stack: "'Source Code Pro', monospace" },
  { name: "JetBrains Mono",  url: "https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;700&display=swap",   stack: "'JetBrains Mono', monospace" },
  { name: "IBM Plex Mono",   url: "https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;700&display=swap",    stack: "'IBM Plex Mono', monospace" },
  { name: "Space Mono",      url: "https://fonts.googleapis.com/css2?family=Space+Mono:wght@400;700&display=swap",       stack: "'Space Mono', monospace" },
  { name: "Roboto Mono",     url: "https://fonts.googleapis.com/css2?family=Roboto+Mono:wght@400;700&display=swap",      stack: "'Roboto Mono', monospace" },
  { name: "Inconsolata",     url: "https://fonts.googleapis.com/css2?family=Inconsolata:wght@400;700&display=swap",      stack: "'Inconsolata', monospace" },
  { name: "Fira Code",       url: "https://fonts.googleapis.com/css2?family=Fira+Code:wght@400;700&display=swap",        stack: "'Fira Code', monospace" },
  { name: "Playfair Display",url: "https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;700&display=swap", stack: "'Playfair Display', serif" },
  { name: "Merriweather",    url: "https://fonts.googleapis.com/css2?family=Merriweather:wght@400;700&display=swap",     stack: "'Merriweather', serif" },
  { name: "EB Garamond",     url: "https://fonts.googleapis.com/css2?family=EB+Garamond:wght@400;700&display=swap",      stack: "'EB Garamond', serif" },
  { name: "Lora",            url: "https://fonts.googleapis.com/css2?family=Lora:wght@400;700&display=swap",             stack: "'Lora', serif" },
  { name: "Crimson Pro",     url: "https://fonts.googleapis.com/css2?family=Crimson+Pro:wght@400;700&display=swap",      stack: "'Crimson Pro', serif" },
  { name: "Inter",           url: "https://fonts.googleapis.com/css2?family=Inter:wght@400;700&display=swap",            stack: "'Inter', sans-serif" },
  { name: "Lato",            url: "https://fonts.googleapis.com/css2?family=Lato:wght@400;700&display=swap",             stack: "'Lato', sans-serif" },
  { name: "Poppins",         url: "https://fonts.googleapis.com/css2?family=Poppins:wght@400;700&display=swap",          stack: "'Poppins', sans-serif" },
  { name: "Raleway",         url: "https://fonts.googleapis.com/css2?family=Raleway:wght@400;700&display=swap",          stack: "'Raleway', sans-serif" },
  { name: "Oswald",          url: "https://fonts.googleapis.com/css2?family=Oswald:wght@400;700&display=swap",           stack: "'Oswald', sans-serif" },
  { name: "Nunito",          url: "https://fonts.googleapis.com/css2?family=Nunito:wght@400;700&display=swap",           stack: "'Nunito', sans-serif" },
  { name: "Caveat",          url: "https://fonts.googleapis.com/css2?family=Caveat:wght@400;700&display=swap",           stack: "'Caveat', cursive" },
  // Handwritten / jazz lead-sheet style
  { name: "Reenie Beanie",   url: "https://fonts.googleapis.com/css2?family=Reenie+Beanie&display=swap",                stack: "'Reenie Beanie', cursive" },
  { name: "Patrick Hand",    url: "https://fonts.googleapis.com/css2?family=Patrick+Hand&display=swap",                 stack: "'Patrick Hand', cursive" },
  { name: "Kalam",           url: "https://fonts.googleapis.com/css2?family=Kalam:wght@400;700&display=swap",           stack: "'Kalam', cursive" },
  // Self-hosted jazz fonts (loaded via @font-face in globals.css, so url is empty)
  { name: "MuseJazz Text",   url: "",                                                                                 stack: "'MuseJazz Text', cursive" },
  { name: "Petaluma Script", url: "",                                                                                 stack: "'Petaluma Script', cursive" },
];

export const SYSTEM_FONT: GoogleFont = {
  name: "System Mono",
  url: "",
  stack: MONO_STACK,
};

export const ALL_FONTS: GoogleFont[] = [SYSTEM_FONT, ...GOOGLE_FONTS];

const loadedFonts = new Set<string>();
export function loadGoogleFont(url: string): void {
  if (!url || loadedFonts.has(url) || typeof document === "undefined") return;
  loadedFonts.add(url);
  const link = document.createElement("link");
  link.rel = "stylesheet";
  link.href = url;
  document.head.appendChild(link);
}

/**
 * Loads every web font a style uses. Cheap to call often: each font is
 * requested once.
 */
export function loadStyleFonts(s: Partial<SongStyle>): void {
  for (const part of [s.title, s.artist, s.lyrics, s.chords, s.section]) {
    const font = part?.fontFamily ? ALL_FONTS.find((f) => f.stack === part.fontFamily) : undefined;
    if (font) loadGoogleFont(font.url);
  }
}

export function fontByStack(stack: string): GoogleFont {
  return ALL_FONTS.find(f => f.stack === stack) ?? SYSTEM_FONT;
}

/** Converts a hex color (#rrggbb or #rgb) to `rgba(r,g,b,a)`. */
export function hexToRgba(hex: string, alpha: number): string {
  const h = hex.replace("#", "");
  const full = h.length === 3
    ? h.split("").map(c => c + c).join("")
    : h;
  const r = parseInt(full.slice(0, 2), 16);
  const g = parseInt(full.slice(2, 4), 16);
  const b = parseInt(full.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}

/**
 * Whether a page colour is light, by how bright it looks to the eye. An
 * unreadable or missing colour counts as light, like the white default.
 */
export function isLightBg(hex?: string): boolean {
  if (!hex) return true;
  const c = hex.replace("#", "");
  if (c.length !== 6) return true;
  const r = parseInt(c.slice(0, 2), 16), g = parseInt(c.slice(2, 4), 16), b = parseInt(c.slice(4, 6), 16);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 > 0.55;
}

/** At this much wash and above, the wash alone keeps the words readable. */
const HALO_GONE_AT = 0.5;

/**
 * The soft halo behind a song's text when it sits on a picture, as a CSS
 * `text-shadow`, or undefined for none.
 *
 * A picture is covered by a wash of the page colour (overlayOpacity), and the
 * wash is what keeps words readable. The halo is only for when the wash has
 * been turned down and the picture shows through: at the usual wash it did
 * nothing but make the letters look soft. So it fades in as the wash goes
 * from HALO_GONE_AT down to none, with no sudden jump while dragging the
 * slider.
 *
 * A light page gets a light halo and a dark page a dark one: a dark halo
 * round dark letters reads as blur.
 *
 * The editor, play mode and the PDF all ask here, so that what is edited,
 * what is played and what is printed look the same.
 */
export function textHalo(s: SongStyle): string | undefined {
  if (!s.backgroundImage) return undefined;
  const wash = Math.min(1, Math.max(0, s.overlayOpacity ?? 0.5));
  const strength = 1 - wash / HALO_GONE_AT;
  if (strength <= 0) return undefined;
  const a = (alpha: number) => (alpha * strength).toFixed(2);
  return isLightBg(s.background)
    ? `0 0 6px rgba(255,255,255,${a(0.85)}), 0 0 2px rgba(255,255,255,${a(0.6)})`
    : `0 1px 8px rgba(0,0,0,${a(0.65)}), 0 0 2px rgba(0,0,0,${a(0.45)})`;
}

/**
 * How the editor hands the halo to the song's own text. The editor's page is
 * full of controls that must not get it, so it cannot simply be inherited as
 * in play mode: the page sets this variable ({@link haloVariable}) and only
 * the elements that show the song's text use it.
 */
export const SHEET_HALO = "var(--sheet-halo, none)";

/** The style that sets the variable {@link SHEET_HALO} reads. */
export function haloVariable(s: SongStyle): CSSProperties {
  return { "--sheet-halo": textHalo(s) ?? "none" } as CSSProperties;
}

/** Returns a React `style` object for the outermost background div. */
export function backgroundStyle(s: SongStyle): CSSProperties {
  if (s.backgroundImage) {
    const opacity = s.overlayOpacity ?? 0.5;
    // Overlay tints toward the background color so text always stays readable
    const overlay = hexToRgba(s.background ?? "#ffffff", opacity);
    return {
      backgroundImage: `linear-gradient(${overlay}, ${overlay}), url(${s.backgroundImage})`,
      backgroundSize: "cover",
      backgroundPosition: "center",
    };
  }
  return { background: s.background ?? "#ffffff" };
}
