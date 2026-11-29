// A small drawing that belongs to the style: a daisy for Äng, a moon for
// Skymning. Decoration, and meant as decoration — it sits in the top-right
// corner of the header, absolutely positioned, so it takes nothing from the
// schedule, and it can be switched off.
//
// One drawing language for all eight, on a 64 grid: round strokes in the
// style's accent, one soft fill in its accent-soft, and at most one colour of
// the thing's own (a daisy's yellow heart, a moon's pale light). Colours are
// classes, not values, so the stylesheet decides them — which is what lets
// each drawing follow its style, and ink-saving turn every one of them into a
// clean black outline. Fills become paper there rather than nothing: a shape in
// front has to go on hiding what is behind it, or a daisy's petals show
// straight through its centre.
//
// Two rounds went into these. A second set was drawn elsewhere from the same
// brief, and both were rendered side by side on every style's paper and in
// ink-saving, at print size and at 40px. The plane, slate, sweet and sun came
// from that set — the slate reads as a school chalkboard where the first read
// as a screen, and the sweet keeps its stripes in black and white. The moon,
// daisy, book and quill stayed: that set's daisy had four petals and read as a
// clover, its quill had no nib and read as a leaf. What the second set got
// right everywhere was weight, so all eight share its heavier stroke now
// (2.8, in the stylesheet); mixed weights would not have looked like a family.
//
// The markup is static and written here, never built from input, which is why
// it is set as HTML rather than spelled out as JSX.

/**
 * A style's drawing. Most are one, 64 by 64, in the header's right corner.
 *
 * Regnbåge is the exception the others were waiting for: its drawings are
 * the point of it, so it has a wider one in that corner and a second in the
 * left — `wide` and `left`, both on an 88 by 64 grid.
 *
 * Its colours are its own and not the style's, so they are written on the
 * shapes: `c` is a shape filled with a colour of its own, `b` a band of the
 * rainbow, and `k` a line that is only drawn on the ink-saving sheet, where
 * the bands are gone and something has to say there were four of them. The
 * stylesheet knows all three by those names.
 */
type Drawing = { svg: string; pop: string; wide?: boolean; left?: string };

/**
 * A drawing made of squares, for TV-spel: each letter in `rows` is one
 * pixel, a full stop is none.
 *
 * These have no line round them, which is the one thing every other drawing
 * here relies on to survive the ink-saving sheet. So each colour says whether
 * it is one of the dark ones: those print black there and the rest print as
 * paper, and every sprite is drawn with a dark outline or in a dark colour so
 * that its shape is still all there (`px` and `d` in the stylesheet).
 */
const PIXEL: Record<string, { fill: string; dark?: boolean }> = {
  X: { fill: "#1c2340", dark: true },
  N: { fill: "#2f9e5b", dark: true },
  R: { fill: "#e0483e" },
  Y: { fill: "#ffd23f" },
  W: { fill: "#ffffff" },
  G: { fill: "#c9d3e6" },
};
function sprite(rows: string[], x: number, y: number, size: number): string {
  let out = "";
  rows.forEach((row, r) => {
    [...row].forEach((ch, c) => {
      const p = PIXEL[ch];
      if (!p) return;
      out += `<rect class="${p.dark ? "px d" : "px"}" style="fill:${p.fill}" shape-rendering="crispEdges" x="${
        x + c * size
      }" y="${y + r * size}" width="${size}" height="${size}"/>`;
    });
  });
  return out;
}
const HEART = [".XX.XX.", "XRRXRRX", "XRRRRRX", "XRRRRRX", ".XRRRX.", "..XRX..", "...X..."];
const COIN = ["..XXXX..", ".XYYYYX.", "XYYWYYYX", "XYYWYYYX", "XYYWYYYX", "XYYWYYYX", ".XYYYYX.", "..XXXX.."];
const INVADER = [
  "..N.....N..",
  "...N...N...",
  "..NNNNNNN..",
  ".NN.NNN.NN.",
  "NNNNNNNNNNN",
  "N.NNNNNNN.N",
  "N.N.....N.N",
  "...NN.NN...",
];
const GAMEPAD = [
  ".XXXXXXXXXXXXX.",
  "XGGGGGGGGGGGGGX",
  "XGGXGGGGGGGRGGX",
  "XGXXXGGGGGRGRGX",
  "XGGXGGGGGGGRGGX",
  "XGGGGXXXXXGGGGX",
  "XGGGX.....XGGGX",
  ".XXX.......XXX.",
];

const DRAWINGS: Record<string, Drawing> = {
  // Papper — a paper plane with its flight trail.
  "": {
    pop: "#ffffff",
    svg: `<path class="l f" d="M17 13 54 28 34 34 26 51 17 13Z"/>
      <path class="l" d="m17 13 17 21"/>
      <path class="l" stroke-dasharray="3 6" d="M27 44C17 50 7 46 8 36c.7-6 6-9 11-7"/>`,
  },
  // Krita — a chalkboard on an easel, a tick on the board, chalk on the ledge.
  chalk: {
    pop: "#79b58a",
    svg: `<path class="l p" d="M14 12h36v29H14z"/>
      <path class="l" d="M19 41 13 55m32-14 6 14M26 41l-3 14m15-14 3 14M11 45h42"/>
      <path class="l f" d="M37 41h10v4H37z"/>
      <path class="l" d="m22 24 6 5 13-10"/>`,
  },
  // Skymning — a crescent moon and stars.
  dusk: {
    pop: "#f6e3a1",
    svg: `<path class="l p" d="M40 8 A 22 22 0 1 0 58 42 A 17 17 0 1 1 40 8 Z"/>
      <path class="l p" d="M14 8 l2 5 l5 2 l-5 2 l-2 5 l-2 -5 l-5 -2 l5 -2 Z"/>
      <path class="l p" d="M52 50 l1.5 4 l4 1.5 l-4 1.5 l-1.5 4 l-1.5 -4 l-4 -1.5 l4 -1.5 Z"/>
      <circle class="p" cx="10" cy="40" r="1.8"/>`,
  },
  // Äng — a daisy.
  meadow: {
    pop: "#f5c542",
    svg: `<path class="l" d="M32 34 C 32 44, 30 52, 31 61"/>
      <path class="l f" d="M31 57 C 22 57, 17 51, 16 45 C 24 45, 30 49, 31 57 Z"/>
      <path class="l f" d="M32 54 C 40 53, 45 48, 47 42 C 39 42, 33 46, 32 54 Z"/>
      <g class="l w">
        <ellipse cx="32" cy="12" rx="5" ry="8"/>
        <ellipse cx="32" cy="12" rx="5" ry="8" transform="rotate(60 32 24)"/>
        <ellipse cx="32" cy="12" rx="5" ry="8" transform="rotate(120 32 24)"/>
        <ellipse cx="32" cy="12" rx="5" ry="8" transform="rotate(180 32 24)"/>
        <ellipse cx="32" cy="12" rx="5" ry="8" transform="rotate(240 32 24)"/>
        <ellipse cx="32" cy="12" rx="5" ry="8" transform="rotate(300 32 24)"/>
      </g>
      <circle class="l p" cx="32" cy="24" r="6"/>
      <path class="l" d="M10 61 l2 -6 l2 6 M50 61 l2 -7 l2 7"/>`,
  },
  // Godis — a wrapped sweet with stripes.
  candy: {
    pop: "#e98fa7",
    svg: `<path class="l f" d="m18 25-10-7 2 11-2 11 10-5m28-10 10-7-2 11 2 11-10-5"/>
      <rect class="l p" x="17" y="20" width="30" height="18" rx="7"/>
      <path class="l" d="m25 23-4 12m12-12-4 12m12-12-4 12"/>`,
  },
  // Skolbok — an open book with a ribbon.
  schoolbook: {
    pop: "#e5484d",
    svg: `<path class="l f" d="M32 18 C 24 12, 14 12, 7 16 V 50 C 14 46, 24 46, 32 52 Z"/>
      <path class="l f" d="M32 18 C 40 12, 50 12, 57 16 V 50 C 50 46, 40 46, 32 52 Z"/>
      <path class="l" d="M13 24 c5 -2 10 -2 14 0 M13 31 c5 -2 10 -2 14 0 M13 38 c5 -2 10 -2 14 0"/>
      <path class="l" d="M37 24 c4 -2 9 -2 14 0 M37 31 c4 -2 9 -2 14 0"/>
      <path class="l p" d="M44 46 V 60 L47 57 L50 60 V 45"/>`,
  },
  // Klassisk — a quill.
  classic: {
    pop: "#30261b",
    svg: `<path class="l f" d="M54 6 C 34 8, 18 24, 15 46 C 32 44, 50 30, 54 6 Z"/>
      <path class="l" d="M52 9 L 9 58"/>
      <path class="l" d="M42 19 l-8 -1 M36 26 l-9 0 M30 33 l-8 1 M44 22 l1 8 M38 29 l2 9"/>
      <path class="l" d="M6 60 c3 -1 6 -4 7 -8"/>`,
  },
  // Lekfull — a smiling sun. The eyes are zero-length strokes: round caps
  // turn them into dots, and they stay dots in ink-saving.
  // Hav — a sailing boat on a wave.
  ocean: {
    pop: "#f08a6b",
    svg: `<path class="l" d="M32 8v36"/>
      <path class="l w" d="M28 13v27H12Z"/>
      <path class="l f" d="M36 19v21h15Z"/>
      <path class="l p" d="M9 44h46l-7 10H16Z"/>
      <path class="l" d="M5 61c4-4 9-4 13 0s9 4 13 0 9-4 13 0 9 4 13 0"/>`,
  },
  // Lavendel — a butterfly.
  lavender: {
    pop: "#cbb8f5",
    svg: `<path class="l p" d="M32 26C24 8 6 10 8 26c1 9 14 11 24 7Z"/>
      <path class="l p" d="M32 26c8-18 26-16 24 0-1 9-14 11-24 7Z"/>
      <path class="l f" d="M32 34c-9 2-17 8-13 16 4 6 12 1 13-8Z"/>
      <path class="l f" d="M32 34c9 2 17 8 13 16-4 6-12 1-13-8Z"/>
      <path class="l" d="M32 22v24M32 22c-2-6-5-9-9-9m9 9c2-6 5-9 9-9"/>`,
  },
  // Grafit — a pencil, and the line it has just drawn.
  graphite: {
    pop: "#f2b84b",
    svg: `<path class="l p" d="M44 8 56 20 24 52 12 40Z"/>
      <path class="l w" d="M12 40 24 52 8 56Z"/>
      <path class="l" d="M38 14 50 26"/>
      <path class="l" d="M30 60h24"/>`,
  },
  // Regnbåge — a rainbow between two clouds on the right; a sun, a star and
  // a heart on the left.
  rainbow: {
    pop: "#ffd76a",
    wide: true,
    svg: `<path class="b" style="stroke:#ff9db5" d="M11 56A33 33 0 0 1 77 56"/>
      <path class="b" style="stroke:#ffd76a" d="M17 56A27 27 0 0 1 71 56"/>
      <path class="b" style="stroke:#a8e0a0" d="M23 56A21 21 0 0 1 65 56"/>
      <path class="b" style="stroke:#93cbff" d="M29 56A15 15 0 0 1 59 56"/>
      <path class="l" d="M8 56A36 36 0 0 1 80 56M32 56A12 12 0 0 1 56 56"/>
      <path class="l k" d="M14 56A30 30 0 0 1 74 56M20 56A24 24 0 0 1 68 56M26 56A18 18 0 0 1 62 56"/>
      <path class="l w" d="M6 62a4.5 4.5 0 0 1-.5-8.9 6.5 6.5 0 0 1 12.3-2.2 5.2 5.2 0 0 1 6.2 5 3.2 3.2 0 0 1-1 6.1Z"/>
      <path class="l w" d="M66 62a4.5 4.5 0 0 1-.5-8.9 6.5 6.5 0 0 1 12.3-2.2 5.2 5.2 0 0 1 6.2 5 3.2 3.2 0 0 1-1 6.1Z"/>
      <path class="l c" style="fill:#c9b3ff" d="M72 3l2 5 5 2-5 2-2 5-2-5-5-2 5-2Z"/>
      <path class="l c" style="fill:#ff9db5" d="M15 17c-5-3.6-7.3-6.4-5.5-9.3 1.4-2.2 4.4-1.8 5.5.5 1.1-2.3 4.1-2.7 5.5-.5 1.8 2.9-.5 5.7-5.5 9.3Z"/>`,
    left: `<path class="l" d="M30 11v5M30 52v5M7 34h5M48 34h5M13.7 17.7l3.6 3.6M42.7 46.7l3.6 3.6M46.3 17.7l-3.6 3.6M17.3 46.7l-3.6 3.6"/>
      <circle class="l c" style="fill:#ffd76a" cx="30" cy="34" r="13"/>
      <path class="l" d="M25 31h.1M35 31h.1M24 38c3.5 4.5 8.5 4.5 12 0"/>
      <path class="l c" style="fill:#ffe58a" d="M68 7 70.2 12.9 76.6 13.2 71.6 17.2 73.3 23.3 68 19.8 62.7 23.3 64.4 17.2 59.4 13.2 65.8 12.9Z"/>
      <path class="l c" style="fill:#ff9db5" d="M72 57c-6.5-4.6-9.5-8.2-7.2-12 1.9-2.9 5.8-2.4 7.2.6 1.4-3 5.3-3.5 7.2-.6 2.3 3.8-.7 7.4-7.2 12Z"/>`,
  },
  // Retro — a sun coming up over two waves, the way a poster drew it.
  retro: {
    pop: "#f0b63f",
    svg: `<path class="l p" d="M14 40a18 18 0 0 1 36 0Z"/>
      <path class="l" d="M32 17v-6M17.2 22.4l-3.8-4.6M46.8 22.4l3.8-4.6M10.4 32.1l-5.7-2M53.6 32.1l5.7-2"/>
      <path class="l" d="M6 47c4.3-3 8.7-3 13 0s8.7 3 13 0 8.7-3 13 0 8.7 3 13 0"/>
      <path class="l" d="M6 55c4.3-3 8.7-3 13 0s8.7 3 13 0 8.7-3 13 0 8.7 3 13 0"/>`,
  },
  // Klippbok — things stuck to the page. A photograph under a strip of tape
  // and a heart on the right; a star with a face, a heart and a paper clip on
  // the left.
  scrapbook: {
    pop: "#ffd76a",
    wide: true,
    svg: `<g transform="rotate(7 48 35)">
        <rect class="l w" x="28" y="13" width="40" height="46" rx="2"/>
        <rect class="l c" style="fill:#bfe3f5" x="33" y="18" width="30" height="26"/>
        <path class="l c" style="fill:#a8d9a0" d="M33 44l9-11 7 7 5-5 9 9Z"/>
        <circle class="c" style="fill:#ffd76a" cx="55" cy="25" r="3.5"/>
      </g>
      <path class="l c" style="fill:#ffd9e2" d="M22 16l19-8 3 7-19 8Z"/>
      <path class="l c" style="fill:#ff9db5" d="M14 56c-6.5-4.6-9.5-8.2-7.2-12 1.9-2.9 5.8-2.4 7.2.6 1.4-3 5.3-3.5 7.2-.6 2.3 3.8-.7 7.4-7.2 12Z"/>`,
    left: `<path class="l c" style="fill:#ffd76a" d="M26 15 30.4 25.9 42.2 26.8 33.1 34.3 36 45.8 26 39.5 16 45.8 18.9 34.3 9.8 26.8 21.6 25.9Z"/>
      <path class="l" d="M22.5 30h.1M29.5 30h.1M22.5 33.5c2 2.4 5 2.4 7 0"/>
      <path class="l c" style="fill:#ff9db5" d="M62 54c-6.5-4.6-9.5-8.2-7.2-12 1.9-2.9 5.8-2.4 7.2.6 1.4-3 5.3-3.5 7.2-.6 2.3 3.8-.7 7.4-7.2 12Z"/>
      <path class="l" d="M58 9v16a5 5 0 0 0 10 0V11a3.2 3.2 0 0 0-6.4 0v13"/>`,
  },
  // Sport — a cup and a medal on the right; a football and a stopwatch on
  // the left.
  sport: {
    pop: "#ffd23f",
    wide: true,
    svg: `<path class="l" d="M32 14h-7c0 9 3 14 9 15M60 14h7c0 9-3 14-9 15"/>
      <path class="l c" style="fill:#ffd23f" d="M32 10h28v12a14 14 0 0 1-28 0Z"/>
      <path class="c" style="fill:#ffffff" d="M46 15 47.5 18.9 51.7 19.1 48.5 21.8 49.5 25.9 46 23.6 42.5 25.9 43.5 21.8 40.3 19.1 44.5 18.9Z"/>
      <path class="l" d="M46 36v9"/>
      <path class="l c" style="fill:#e8432e" d="M36 55h20v-3a5 5 0 0 0-5-5H41a5 5 0 0 0-5 5Z"/>
      <path class="l c" style="fill:#e8432e" d="M8 26h12l-3 11h-6Z"/>
      <circle class="l c" style="fill:#ffd23f" cx="14" cy="44" r="8"/>
      <path class="l c" style="fill:#ffd23f" d="M77 6l1.8 4.6 4.6 1.8-4.6 1.8-1.8 4.6-1.8-4.6-4.6-1.8 4.6-1.8Z"/>`,
    left: `<circle class="l w" cx="28" cy="34" r="16"/>
      <path class="l c" style="fill:#10213a" d="M28 28 33.7 32.1 31.5 38.9H24.5L22.3 32.1Z"/>
      <path class="l" d="M28 28V18M33.7 32.1l9.5-3M31.5 38.9l5.9 8M24.5 38.9l-5.9 8M22.3 32.1l-9.5-3"/>
      <circle class="l w" cx="68" cy="32" r="12"/>
      <path class="l" d="M68 20v-5M64 14h8M77 23l3-3M68 32v-7M68 32l5 3"/>`,
  },
  // TV-spel — a gamepad, a heart and a coin on the right; an invader and two
  // coins on the left. All squares; see sprite().
  arcade: {
    pop: "#ffd23f",
    wide: true,
    svg: sprite(GAMEPAD, 20, 30, 4) + sprite(HEART, 4, 4, 3) + sprite(COIN, 60, 2, 3),
    left: sprite(INVADER, 4, 24, 4) + sprite(COIN, 58, 8, 3) + sprite(COIN, 60, 36, 3),
  },
  // Robot — a robot's head and two sparks on the right; a ringed planet and a
  // rocket on the left.
  robot: {
    pop: "#2de2c8",
    wide: true,
    svg: `<path class="l" d="M44 18v-7M26 28h-4v10h4M62 28h4v10h-4"/>
      <circle class="l c" style="fill:#ff6ad5" cx="44" cy="8" r="3"/>
      <rect class="l c" style="fill:#1a2942" x="26" y="18" width="36" height="30" rx="7"/>
      <circle class="l c" style="fill:#2de2c8" cx="37" cy="30" r="4.5"/>
      <circle class="l c" style="fill:#2de2c8" cx="51" cy="30" r="4.5"/>
      <path class="l" d="M36 40h16M40 38v4M44 38v4M48 38v4"/>
      <path class="l" d="M36 48v5h16v-5M22 61c2-5 7-8 14-8h16c7 0 12 3 14 8"/>
      <path class="l c" style="fill:#2de2c8" d="M76 10l1.8 4.6 4.6 1.8-4.6 1.8-1.8 4.6-1.8-4.6-4.6-1.8 4.6-1.8Z"/>
      <path class="l c" style="fill:#b06cff" d="M12 18l1.3 3.3 3.3 1.3-3.3 1.3-1.3 3.3-1.3-3.3-3.3-1.3 3.3-1.3Z"/>`,
    left: `<circle class="l c" style="fill:#b06cff" cx="30" cy="34" r="12"/>
      <ellipse class="l" cx="30" cy="34" rx="22" ry="6" transform="rotate(-18 30 34)"/>
      <path class="l c" style="fill:#ffb347" d="M63 42c.7 4 1.7 6.5 3 9 1.3-2.5 2.3-5 3-9Z"/>
      <path class="l" d="M60 34l-5 8 6-2M72 34l5 8-6-2"/>
      <path class="l c" style="fill:#e9f7ff" d="M66 12c6 6 8 17 6 28H60c-2-11 0-22 6-28Z"/>
      <circle class="l c" style="fill:#2de2c8" cx="66" cy="26" r="3"/>
      <path class="l c" style="fill:#2de2c8" d="M12 8l1.3 3.3 3.3 1.3-3.3 1.3-1.3 3.3-1.3-3.3-3.3-1.3 3.3-1.3Z"/>`,
  },
  playful: {
    pop: "#f2c866",
    svg: `<path class="l" d="M32 5v6m0 42v6M5 32h6m42 0h6M13 13l5 5m28 28 5 5m0-38-5 5M18 46l-5 5"/>
      <circle class="l p" cx="32" cy="32" r="16"/>
      <path class="l" d="M25 28h.1M39 28h.1M24 36c4 6 12 6 16 0"/>`,
  },
};

export default function ThemeIllustration({ theme }: { theme: string }) {
  const drawing = DRAWINGS[theme];
  // A style added later without a drawing gets none, rather than another
  // style's — a paper plane on a meadow is a mistake, not a default.
  if (!drawing) return null;
  const box = drawing.wide ? "0 0 88 64" : "0 0 64 64";
  const pop = { ["--pop" as string]: drawing.pop };
  return (
    <>
      <svg
        className={drawing.wide ? "sheet-illo wide" : "sheet-illo"}
        viewBox={box}
        aria-hidden
        focusable="false"
        style={pop}
        dangerouslySetInnerHTML={{ __html: drawing.svg }}
      />
      {drawing.left && (
        <svg
          className="sheet-illo wide left"
          viewBox={box}
          aria-hidden
          focusable="false"
          style={pop}
          dangerouslySetInnerHTML={{ __html: drawing.left }}
        />
      )}
    </>
  );
}
