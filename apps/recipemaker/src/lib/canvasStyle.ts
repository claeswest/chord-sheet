// The canvas style — how a recipe itself looks, as opposed to the app around
// it. See design/canvas/spec.html.
//
// This lives in lib/ rather than inside a component because three places need
// it: the landing page samples, the cook view, and (once it exists) the AI that
// generates a style per recipe into Recipe.style. The contract is the set of
// --c-* variables below; anything that can produce those can style a recipe.

import type { CSSProperties } from "react";

export type CanvasStyle = {
  bg: string;
  ink: string;
  muted: string;
  accent: string;
  qty: string;
  rule: string;
  display: string;
  body: string;
  /**
   * Sizes in px, both optional. The generator doesn't set them — it picks
   * faces and colours, and typography sizing is where a model adds nothing a
   * sensible default doesn't already give. These exist so a person can
   * override, which is the whole point of the manual controls.
   */
  titleSize?: number;
  bodySize?: number;
};

export const TITLE_SIZE_DEFAULT = 36;
export const BODY_SIZE_DEFAULT = 18;

/** Clamped hard: these go straight into a style attribute and onto paper. */
export const TITLE_SIZE_RANGE = [20, 64] as const;
export const BODY_SIZE_RANGE = [13, 26] as const;

function clamp(v: unknown, [lo, hi]: readonly [number, number]): number | undefined {
  const n = typeof v === "number" ? v : Number(v);
  if (!Number.isFinite(n)) return undefined;
  return Math.min(hi, Math.max(lo, Math.round(n)));
}

// Colours below clear the same contrast bar the generator is held to (see
// styleGen.ts). Three of them originally didn't — HEIRLOOM's quantities sat at
// 3.74:1 against the paper, which matters because quantities are the most
// scanned thing on a recipe and HEIRLOOM is the default. Checking the presets
// against the validator written for the AI is what surfaced it.
export const HEIRLOOM: CanvasStyle = {
  bg: "#f4ece0", ink: "#3b2f24", muted: "#746554", accent: "#965732",
  qty: "#5c6d46", rule: "#ddd0bd",
  display: '"Iowan Old Style", Georgia, serif', body: "Georgia, serif",
};

export const NORDIC: CanvasStyle = {
  bg: "#f7f7f5", ink: "#22252a", muted: "#676d7b", accent: "#557182",
  qty: "#3f6b4f", rule: "#e3e3e0",
  display: "ui-sans-serif, system-ui, sans-serif", body: "ui-sans-serif, system-ui, sans-serif",
};

export const BOTANICAL: CanvasStyle = {
  bg: "#eef2ea", ink: "#1f2a20", muted: "#5c6b58", accent: "#3f6b4f",
  qty: "#8a5a2b", rule: "#d6dfd2",
  display: "Georgia, serif", body: "Georgia, serif",
};

export const DEFAULT_STYLE = HEIRLOOM;

/**
 * The fonts a generated style may use.
 *
 * Nunito is the only webfont this app loads (see layout.tsx); everything else
 * here ships with the OS. A generator left to name fonts freely will happily
 * pick Playfair Display, which would silently fall back to a default serif and
 * make the whole feature look broken in a way nobody can debug from the
 * output. So it chooses a KEY from this map and the value is what reaches CSS.
 */
export const FONT_STACKS: Record<string, string> = {
  // Always available, no download.
  serif: 'Georgia, "Iowan Old Style", "Times New Roman", serif',
  sans: 'ui-sans-serif, system-ui, -apple-system, "Segoe UI", sans-serif',
  mono: 'ui-monospace, "Cascadia Mono", Menlo, Consolas, monospace',
  rounded: 'var(--font-nunito), ui-sans-serif, system-ui, sans-serif',

  // Loaded lazily from the layout. Each keeps a real fallback so a recipe
  // still reads properly in the moment before the file arrives — and on the
  // printed page if it never does.
  fraunces: 'var(--font-fraunces), Georgia, serif', // warm, characterful serif
  playfair: 'var(--font-playfair), Georgia, serif', // high contrast, formal
  lora: 'var(--font-lora), Georgia, serif', // quiet, easy over long method text
  worksans: 'var(--font-work-sans), ui-sans-serif, system-ui, sans-serif',
  caveat: "var(--font-caveat), 'Segoe Script', cursive", // handwriting
};

// The looks on the start page, which the AI made for three of its recipes. Here
// so that a look someone chose before signing in is one they can find again.
const SUMMER: CanvasStyle = {
  bg: "#fcf6f2", ink: "#2b2224", muted: "#6e555b", accent: "#a82e3e", qty: "#7a2835", rule: "#eadbd7",
  display: FONT_STACKS.fraunces, body: FONT_STACKS.lora,
};
const HANDWRITTEN: CanvasStyle = {
  bg: "#faf5ec", ink: "#2d241e", muted: "#6b5c52", accent: "#8c2d33", qty: "#783e1f", rule: "#e6ddce",
  display: FONT_STACKS.caveat, body: FONT_STACKS.lora,
};
const SAFFRON: CanvasStyle = {
  bg: "#fbf6ee", ink: "#291e17", muted: "#6e5849", accent: "#a04705", qty: "#834015", rule: "#e8dfd0",
  display: FONT_STACKS.fraunces, body: FONT_STACKS.lora,
};

/** Keys are stored nowhere, but /api/ai/style takes them from the browser. */
export const PRESETS: Record<string, CanvasStyle> = { HEIRLOOM, SUMMER, HANDWRITTEN, SAFFRON, BOTANICAL, NORDIC };

export const sameStyle = (a: CanvasStyle, b: CanvasStyle) =>
  a.bg === b.bg && a.accent === b.accent && a.display === b.display && a.body === b.body;

export const FONT_KEYS = Object.keys(FONT_STACKS);

/**
 * Faces allowed for body text.
 *
 * Handwriting is charming in a title and punishing in a method — a whole page
 * of Caveat read from a worktop is a chore. Mono is out for the same reason:
 * it belongs to code, not cooking. Both stay available for headings.
 */
export const BODY_FONT_KEYS = FONT_KEYS.filter((k) => k !== "caveat" && k !== "mono");

/** Maps a font key to a real stack; falls back to serif for anything unknown. */
export function resolveFont(key: unknown): string {
  return typeof key === "string" && FONT_STACKS[key] ? FONT_STACKS[key] : FONT_STACKS.serif;
}

/** #abc / #aabbcc / #aabbccdd — the only colour form a generated style may use. */
export function isHexColor(v: unknown): v is string {
  return typeof v === "string" && /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i.test(v.trim());
}

function channel(hex: string): [number, number, number] {
  let h = hex.trim().slice(1);
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
}

/** WCAG relative luminance. */
function luminance(hex: string): number {
  const [r, g, b] = channel(hex).map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** WCAG contrast ratio, 1 (identical) to 21 (black on white). */
export function contrast(a: string, b: string): number {
  const [la, lb] = [luminance(a), luminance(b)];
  const [hi, lo] = la > lb ? [la, lb] : [lb, la];
  return (hi + 0.05) / (lo + 0.05);
}

/** Someone can choose a dark paper. A picture must not be multiplied into one. */
export const isDark = (s: CanvasStyle) => isHexColor(s.bg) && luminance(s.bg) < 0.3;

/**
 * What a styled recipe lies on: its own paper with some of its accent in it.
 * Always light, since the app's own dark text and buttons stand on it.
 */
export const groundOf = (s: CanvasStyle) =>
  `color-mix(in oklab, ${s.accent} 20%, ${isDark(s) ? "#fbf7ef" : s.bg})`;

const KEYS = ["bg", "ink", "muted", "accent", "qty", "rule", "display", "body"] as const;

/**
 * Reads Recipe.style (an untyped JSON column) into a CanvasStyle.
 *
 * Every field falls back individually rather than rejecting the whole object:
 * a style with a colour the generator got wrong should still contribute its
 * good fields. Values are length-capped because they go straight into a style
 * attribute — a font stack is a short string, and anything longer is either a
 * mistake or an attempt to smuggle in CSS.
 */
export function parseStyle(raw: unknown): CanvasStyle {
  if (!raw || typeof raw !== "object") return DEFAULT_STYLE;
  const r = raw as Record<string, unknown>;
  const out = { ...DEFAULT_STYLE };
  for (const k of KEYS) {
    const v = r[k];
    if (typeof v !== "string") continue;
    const s = v.trim();
    // No braces, semicolons or url() — those only appear if something is
    // trying to break out of the property value it was written into.
    if (!s || s.length > 120 || /[;{}]|url\(|expression\(/i.test(s)) continue;
    out[k] = s;
  }

  const title = clamp(r.titleSize, TITLE_SIZE_RANGE);
  const body = clamp(r.bodySize, BODY_SIZE_RANGE);
  if (title !== undefined) out.titleSize = title;
  if (body !== undefined) out.bodySize = body;

  return out;
}

/** The --c-* custom properties a styled recipe reads. */
export function styleVars(s: CanvasStyle): CSSProperties {
  return {
    "--c-bg": s.bg,
    "--c-ink": s.ink,
    "--c-muted": s.muted,
    "--c-accent": s.accent,
    "--c-qty": s.qty,
    "--c-rule": s.rule,
    "--c-display": s.display,
    "--c-body": s.body,
    background: "var(--c-bg)",
    color: "var(--c-ink)",
  } as CSSProperties;
}

/**
 * ½ reads better than 0.5 on a recipe — and so does 1½ rather than 1.5, which
 * is how a card actually written by hand says it.
 */
const VULGAR: Record<string, string> = { "0.5": "½", "0.25": "¼", "0.75": "¾", "0.33": "⅓", "0.67": "⅔" };

export function pretty(q: number): string {
  if (!Number.isFinite(q) || q < 0) return String(q);
  const whole = Math.floor(q);
  const frac = VULGAR[(Math.round((q - whole) * 100) / 100).toFixed(2).replace(/0$/, "")];
  if (!frac) return String(q);
  return whole === 0 ? frac : `${whole}${frac}`;
}

/** "1 dl", "3", "—" — the left column of an ingredient line. */
export function amount(quantity: number | null, unit: string): string {
  // A unit with no number is not an amount. "2 1/2 - 3 dl vetemjöl" imports as
  // quantity null, unit "dl", note "2 1/2 - 3 dl" — ranges can't be a number,
  // and the note is where the range goes. Printing the bare unit put "dl" in
  // the amount column and "dl" again in the note, and told the cook nothing.
  // The dash says "look at the line" instead.
  if (quantity == null) return "—";
  return `${pretty(quantity)}${unit ? ` ${unit}` : ""}`;
}
