// How the start page dresses for each example song: the page takes the song's
// picture as its ground and these colours for its own words. The sheet itself
// is not touched by any of this; it wears the song's real style.
//
// `ink` and `soft` are read over `ground` (the picture is veiled with it
// behind the words), and `buttonInk` over `button`. All were measured at 4.5:1
// or better; measure again if you change one.

export interface Look {
  /** What the picture is faded into behind the words. */
  ground: string;
  ink: string;
  soft: string;
  /** The chords over the heading, the wordmark's second half, small marks. */
  accent: string;
  button: string;
  buttonInk: string;
  /** The player's control bar, and what stands on it. */
  bar: string;
  barInk: string;
  /** Which part of the picture to keep when the frame crops it. */
  focus: string;
  dark: boolean;
}

export const LOOKS: Record<string, Look> = {
  "salt-and-clover": {
    ground: "#f5f3ec", ink: "#18301f", soft: "#3f4f44", accent: "#8a4f1d",
    button: "#1f4a33", buttonInk: "#fdfcf7", bar: "#1b3526", barInk: "#f5f3ec",
    focus: "50% 46%", dark: false,
  },
  "half-past-blue": {
    ground: "#0b1424", ink: "#f8ecd2", soft: "#c4cddb", accent: "#f3b562",
    button: "#f3b562", buttonInk: "#1a1204", bar: "#060c17", barInk: "#f6e7c4",
    focus: "50% 58%", dark: true,
  },
  "midnight-signal": {
    ground: "#0b0e17", ink: "#effcff", soft: "#c3cbd8", accent: "#ff7ba0",
    button: "#5ff0ff", buttonInk: "#04161a", bar: "#05070d", barInk: "#dff9ff",
    focus: "50% 50%", dark: true,
  },
  "burning-gold": {
    ground: "#0f141d", ink: "#fff1d2", soft: "#d3d6dc", accent: "#fbbf24",
    button: "#fbbf24", buttonInk: "#1c1302", bar: "#080b11", barInk: "#fde9bd",
    focus: "50% 62%", dark: true,
  },
};

/** The songs in the order the page offers them. The first is what a visitor lands on. */
export const STAGE_ORDER = ["salt-and-clover", "half-past-blue", "burning-gold", "midnight-signal"];
