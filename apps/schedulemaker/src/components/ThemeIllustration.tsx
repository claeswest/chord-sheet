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
// A third round, 5 Dec 2026. The owner looked at them and found them "lite
// grova och ogenomtänkta", and asked for charming, neat and clean. Both
// halves were fair. The heavy stroke that round two settled on was heavy: it
// is 2.1 now, and what it gave up in weight the drawings get back in colour —
// each has a few colours of its own (`c`, written on the shape), where they
// had the style's accent and one tint. And several were the first thing that
// came to mind rather than the thing that belonged: Lavendel was a butterfly
// and is sprigs of lavender, Skolbok an open book like the Svenska symbol and
// is two books with an apple on them, Godis one sweet and is a lollipop with
// a sweet beside it. Three more classes came with it, all in the stylesheet:
// `ch` is a white line drawn on a colour (chalk on the board, the shine on
// the apple), `s` a small solid shape with no line of its own, and `k` a
// line only the ink-saving sheet draws.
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

/**
 * Eight pointed rays round a sun, as one path: for Lekfull.
 *
 * Each ray is a triangle with its base on a circle of radius `inner` and its
 * point on one of radius `outer`.
 */
function rays(cx: number, cy: number, inner: number, outer: number, halfWidthDeg: number): string {
  const at = (r: number, deg: number) => {
    const a = (deg * Math.PI) / 180;
    return `${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`;
  };
  let d = "";
  for (let i = 0; i < 8; i++) {
    const deg = i * 45;
    d += `M${at(inner, deg - halfWidthDeg)}L${at(outer, deg)}L${at(inner, deg + halfWidthDeg)}Z`;
  }
  return d;
}
const RAYS = rays(32, 32, 18.5, 28, 11);

const DRAWINGS: Record<string, Drawing> = {
  // Papper — a paper plane with its flight trail.
  "": {
    pop: "#ffffff",
    svg: `<path class="l" stroke-dasharray="2.5 5" d="M21 46c-7 5.5-15 2.5-15-5 0-5 4.5-8.5 9-7"/>
      <path class="l w" d="M57 8 7 27l19 8 7 19Z"/>
      <path class="l f" d="M57 8 26 35l7 19Z"/>
      <path class="l c" style="fill:#ffd76a" d="M50 42l1.4 3.6 3.6 1.4-3.6 1.4-1.4 3.6-1.4-3.6-3.6-1.4 3.6-1.4Z"/>
      <path class="s" style="fill:#ffd76a" d="M10 14l1 2.6 2.6 1-2.6 1-1 2.6-1-2.6-2.6-1 2.6-1Z"/>`,
  },
  // Krita — a chalkboard on an easel: a heart and three lines in chalk, and the
  // piece of chalk on the ledge.
  chalk: {
    pop: "#8fc3a6",
    svg: `<path class="l" d="M19 44l-6 14M45 44l6 14M32 45v11"/>
      <rect class="l c" style="fill:#d9b48a" x="8" y="7" width="48" height="35" rx="3.5"/>
      <rect class="l p" x="12.5" y="11.5" width="39" height="26" rx="1.5"/>
      <path class="ch" d="M21 19.5c-1.9-2.7-6.2-.9-4.6 2.7 1 1.9 4.6 4.6 4.6 4.6s3.6-2.7 4.6-4.6c1.6-3.6-2.7-5.4-4.6-2.7Z"/>
      <path class="ch" d="M31 19h15M31 24.5h10M31 30h13"/>
      <rect class="l c" style="fill:#d9b48a" x="13" y="41" width="38" height="4.5" rx="1.8"/>
      <rect class="c" style="fill:#ffffff" x="36" y="38.4" width="9" height="2.8" rx="1.2"/>`,
  },
  // Skymning — a crescent moon asleep, a cloud across its foot, and stars.
  dusk: {
    pop: "#f6e3a1",
    svg: `<path class="l p" d="M38 6A23 23 0 1 0 57 41 18 18 0 1 1 38 6Z"/>
      <path class="l" d="M24 27c1.4 1.6 3.6 1.6 5 0M27.5 35.5c1.6 1.3 3.4 1.3 4.8.2"/>
      <path class="l f" d="M36 59a5 5 0 0 1-.5-9.9 7 7 0 0 1 13.4-2.3 5.6 5.6 0 0 1 6.7 5.4 3.5 3.5 0 0 1-1 6.8Z"/>
      <path class="l p" d="M50 9l1.8 4.7 4.7 1.8-4.7 1.8-1.8 4.7-1.8-4.7-4.7-1.8 4.7-1.8Z"/>
      <path class="s" d="M9 9l1.3 3.3 3.3 1.3-3.3 1.3-1.3 3.3-1.3-3.3-3.3-1.3 3.3-1.3Z"/>
      <circle class="s" cx="57" cy="29" r="1.5"/>
      <circle class="s" cx="8" cy="48" r="1.3"/>`,
  },
  // Äng — a daisy, a smaller flower beside it, and grass.
  meadow: {
    pop: "#f5c542",
    svg: `<path class="l" d="M30 36c0 9-1 16 0 24M51 60c0-6 .8-10 2-14"/>
      <path class="l c" style="fill:#bfe3c5" d="M30 56c-9 0-14-5-15-12 8 0 14 4 15 12Z"/>
      <path class="l c" style="fill:#bfe3c5" d="M30 51c8-1 13-6 14-12-8 0-13 4-14 12Z"/>
      <g class="l w">
        <ellipse cx="30" cy="10" rx="4.6" ry="8"/>
        <ellipse cx="30" cy="10" rx="4.6" ry="8" transform="rotate(45 30 22)"/>
        <ellipse cx="30" cy="10" rx="4.6" ry="8" transform="rotate(90 30 22)"/>
        <ellipse cx="30" cy="10" rx="4.6" ry="8" transform="rotate(135 30 22)"/>
        <ellipse cx="30" cy="10" rx="4.6" ry="8" transform="rotate(180 30 22)"/>
        <ellipse cx="30" cy="10" rx="4.6" ry="8" transform="rotate(225 30 22)"/>
        <ellipse cx="30" cy="10" rx="4.6" ry="8" transform="rotate(270 30 22)"/>
        <ellipse cx="30" cy="10" rx="4.6" ry="8" transform="rotate(315 30 22)"/>
      </g>
      <circle class="l p" cx="30" cy="22" r="6"/>
      <circle class="l c" style="fill:#f7b8d0" cx="53" cy="40" r="6"/>
      <circle class="s" cx="53" cy="40" r="2.2"/>
      <path class="l" d="M8 60l2-7 2 7M40 60l1.5-5 1.5 5"/>`,
  },
  // Godis — a lollipop, and a wrapped sweet in front of it.
  candy: {
    pop: "#f58fb0",
    svg: `<path class="l" d="M23 37l-6 21"/>
      <circle class="l p" cx="28" cy="23" r="16"/>
      <path class="ch" style="stroke-width:3" d="M28 12a11 11 0 1 1-11 11 7.5 7.5 0 1 1 7.5 7.5 4 4 0 1 1 4-4"/>
      <g transform="rotate(-18 47 48)">
        <path class="l c" style="fill:#ffd1e0" d="M39 45l-5-3 1 6-1 6 5-3M55 45l5-3-1 6 1 6-5-3"/>
        <rect class="l c" style="fill:#ff7fa8" x="39" y="42" width="16" height="12" rx="5"/>
        <path class="ch" d="M44.5 43.5l-2 9M49.5 43.5l-2 9"/>
      </g>`,
  },
  // Skolbok — two books and the apple on top of them.
  schoolbook: {
    pop: "#ef6b6b",
    svg: `<rect class="l c" style="fill:#7fb2d9" x="8" y="46" width="48" height="12" rx="2.5"/>
      <path class="ch" d="M15 46.5v11M19.5 46.5v11"/>
      <rect class="l c" style="fill:#f2c14e" x="13" y="34" width="40" height="12" rx="2.5"/>
      <path class="ch" d="M43.5 34.5v11M48 34.5v11"/>
      <path class="l p" d="M32 15c-4-3.2-11.5-.5-11.5 7 0 6.5 5 12 8.5 12 1.4 0 1.9-.8 3-.8s1.6.8 3 .8c3.5 0 8.5-5.5 8.5-12 0-7.5-7.5-10.2-11.5-7Z"/>
      <path class="ch" d="M25.5 20c-1 1.5-1.3 3.2-1 5"/>
      <path class="l" d="M32 15c0-3 1.2-5.5 3.5-7"/>
      <path class="l c" style="fill:#8fce8a" d="M36 9.5c3-2.5 6.5-2 8 .5-3 2.5-6.5 2-8-.5Z"/>`,
  },
  // Klassisk — a quill and its ink pot.
  classic: {
    pop: "#30261b",
    svg: `<path class="l f" d="M53 5C36 6 20 21 17 45c5-.5 9.5-2.5 13.5-5.5l.5-5.5 4.5 1.5C44.5 27 51.5 17 53 5Z"/>
      <path class="l" d="M53 5C41 18 27 36 10 58"/>
      <path class="l" d="M39 15.5l-7-.5M33.5 23l-8 .5M44 21.5l.5 7"/>
      <path class="l c" style="fill:#e9dcc4" d="M41.5 43h7v6h-7Z"/>
      <path class="l" d="M39.5 43h11"/>
      <path class="l p" d="M38.5 49c-1.8 1-3 2.8-3 4.8V56a3.5 3.5 0 0 0 3.5 3.5h12a3.5 3.5 0 0 0 3.5-3.5v-2.2c0-2-1.2-3.8-3-4.8Z"/>
      <rect class="c" style="fill:#e9dcc4" x="40.5" y="52.3" width="9" height="4" rx="1"/>
      <path class="l" d="M5 61c4.5-2.6 9-2.6 13-.5"/>`,
  },
  // Hav — a sailing boat with a pennant, a wave under it and a gull above.
  ocean: {
    pop: "#f08a6b",
    svg: `<path class="l" d="M31 6v39"/>
      <path class="l p" d="M31 6l9 3.5-9 3.5Z"/>
      <path class="l w" d="M27 15v27H10C12.5 31 18.5 21 27 15Z"/>
      <path class="l f" d="M35 20c8 5 13 13 15 22H35Z"/>
      <path class="l p" d="M7 46h50l-6 8.4a4 4 0 0 1-3.3 1.6H16.3a4 4 0 0 1-3.3-1.6Z"/>
      <path class="l" d="M4 62c4.3-3.3 8.7-3.3 13 0s8.7 3.3 13 0 8.7-3.3 13 0 8.7 3.3 13 0"/>
      <path class="l" d="M45 9c1.6-1.8 3.2-1.8 4.8 0 1.6-1.8 3.2-1.8 4.8 0"/>`,
  },
  // Lavendel — two sprigs of lavender, and a small butterfly. It was a
  // butterfly alone, which could have belonged to any style; the sprigs are
  // the one drawing that could only be this one's.
  lavender: {
    pop: "#b79df0",
    svg: `<path class="l" d="M22 59C22 45 24 33 28 21M37 59c1-10 4-18 8-26"/>
      <path class="l c" style="fill:#cfe6cf" d="M22 53c-5-2-8-6-9-11 5 1 8 5 9 11Z"/>
      <path class="l c" style="fill:#cfe6cf" d="M37 54c5-1 9-4 11-9-5 0-9 3-11 9Z"/>
      <g class="s">
        <ellipse cx="24" cy="37" rx="2.7" ry="3.7" transform="rotate(-25 24 37)"/>
        <ellipse cx="29.5" cy="34" rx="2.7" ry="3.7" transform="rotate(30 29.5 34)"/>
        <ellipse cx="25" cy="30" rx="2.7" ry="3.7" transform="rotate(-25 25 30)"/>
        <ellipse cx="30.5" cy="27" rx="2.7" ry="3.7" transform="rotate(30 30.5 27)"/>
        <ellipse cx="26.5" cy="23" rx="2.7" ry="3.7" transform="rotate(-20 26.5 23)"/>
        <ellipse cx="31.5" cy="20" rx="2.7" ry="3.7" transform="rotate(30 31.5 20)"/>
        <ellipse cx="28.5" cy="16" rx="2.6" ry="3.6" transform="rotate(-10 28.5 16)"/>
        <ellipse cx="30.5" cy="11" rx="2.4" ry="3.4" transform="rotate(10 30.5 11)"/>
        <ellipse cx="40.5" cy="45" rx="2.5" ry="3.5" transform="rotate(-15 40.5 45)"/>
        <ellipse cx="45.5" cy="42.5" rx="2.5" ry="3.5" transform="rotate(40 45.5 42.5)"/>
        <ellipse cx="42.5" cy="38.5" rx="2.5" ry="3.5" transform="rotate(-10 42.5 38.5)"/>
        <ellipse cx="47.5" cy="36" rx="2.5" ry="3.5" transform="rotate(40 47.5 36)"/>
        <ellipse cx="45.5" cy="31.5" rx="2.4" ry="3.4" transform="rotate(10 45.5 31.5)"/>
        <ellipse cx="48.5" cy="27" rx="2.2" ry="3.2" transform="rotate(25 48.5 27)"/>
      </g>
      <path class="l c" style="fill:#f7c6de" d="M51 13c-2-5-8-4.5-7.5 0 .3 2.6 4.2 3.3 7.5 1.6Z"/>
      <path class="l c" style="fill:#f7c6de" d="M51 13c2-5 8-4.5 7.5 0-.3 2.6-4.2 3.3-7.5 1.6Z"/>
      <path class="l" d="M51 10.5v8M51 10.5c-.6-2-1.6-3-3-3.2M51 10.5c.6-2 1.6-3 3-3.2"/>`,
  },
  // Grafit — a pencil, and the line it has just drawn.
  graphite: {
    pop: "#f2a341",
    svg: `<path class="l" d="M14 50c1 5 6 8 14 8h24"/>
      <g transform="rotate(-45 32 30)">
        <path class="l c" style="fill:#ecd0a8" d="M6 30l11-5.5v11Z"/>
        <path class="s" style="fill:#3a3a3e" d="M6 30l4.2-2.1v4.2Z"/>
        <rect class="l p" x="17" y="24.5" width="30" height="11"/>
        <path class="ch" d="M19.5 28h25"/>
        <rect class="l c" style="fill:#c9ccd4" x="47" y="24.5" width="5" height="11"/>
        <path class="l c" style="fill:#f4a7b4" d="M52 24.5h4a3 3 0 0 1 3 3v5a3 3 0 0 1-3 3h-4Z"/>
      </g>`,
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
  // Retro — a sun going down in three bands over two waves, the way a
  // poster drew it.
  retro: {
    pop: "#f0b63f",
    svg: `<path class="b" style="stroke:#8a4b2a" d="M8 40A24 24 0 0 1 56 40"/>
      <path class="b" style="stroke:#d9641e" d="M14 40A18 18 0 0 1 50 40"/>
      <path class="b" style="stroke:#f0b63f" d="M20 40A12 12 0 0 1 44 40"/>
      <path class="c" style="fill:#f7dc8f" d="M23 40A9 9 0 0 1 41 40Z"/>
      <path class="l k" d="M5 40A27 27 0 0 1 59 40M11 40A21 21 0 0 1 53 40M17 40A15 15 0 0 1 47 40M23 40A9 9 0 0 1 41 40"/>
      <path class="l" d="M3 40h58"/>
      <path class="l" d="M10 48c3.7-2.8 7.3-2.8 11 0s7.3 2.8 11 0 7.3-2.8 11 0 7.3 2.8 11 0"/>
      <path class="l" d="M16 56c3.2-2.4 6.4-2.4 9.6 0s6.4 2.4 9.6 0 6.4-2.4 9.6 0"/>`,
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
      <path class="s" style="fill:#10213a" d="M28 27 34.66 31.84 32.11 39.66H23.89L21.34 31.84ZM25.6 22.75L22.7 19.5A15.4 15.4 0 0 1 33.3 19.5L30.4 22.75ZM37.96 28.25L40.14 24.52A15.4 15.4 0 0 1 43.39 34.54L39.44 32.8ZM36.55 41.7L40.77 42.61A15.4 15.4 0 0 1 32.24 48.8L32.68 44.5ZM23.32 44.5L23.76 48.8A15.4 15.4 0 0 1 15.23 42.61L19.45 41.7ZM16.56 32.8L12.61 34.54A15.4 15.4 0 0 1 15.86 24.52L18.04 28.25Z"/>
      <path class="l" style="stroke-width:1.6" d="M28 27V22.5M34.66 31.84 38.94 30.45M32.11 39.66 34.76 43.3M23.89 39.66 21.24 43.3M21.34 31.84 17.06 30.45"/>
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
  // Rymd — a ringed planet in orange, a rocket on its way up and to the
  // right, and stars. One wide drawing, on the right.
  space: {
    pop: "#ffd166",
    wide: true,
    svg: `<circle class="l c" style="fill:#ff9f68" cx="26" cy="38" r="13"/>
      <path class="ch" d="M15.5 33.5c6 2.5 15 2.5 21 0M14 41c7 2.5 17 2.5 24 0"/>
      <ellipse class="l" cx="26" cy="38" rx="23" ry="6.5" transform="rotate(-16 26 38)"/>
      <g transform="rotate(32 64 32)">
        <path class="l c" style="fill:#ffd166" d="M61 46c.8 4.5 1.8 7 3 9.5 1.2-2.5 2.2-5 3-9.5Z"/>
        <path class="l c" style="fill:#ff6b8b" d="M57.5 36l-6 9 7-2.2ZM70.5 36l6 9-7-2.2Z"/>
        <path class="l c" style="fill:#f4f1ff" d="M64 8c7 7 9.5 19.5 7 32.5H57c-2.5-13 0-25.5 7-32.5Z"/>
        <circle class="l c" style="fill:#5ec8ff" cx="64" cy="24" r="4"/>
      </g>
      <path class="l c" style="fill:#ffd166" d="M10 8l1.4 3.6 3.6 1.4-3.6 1.4-1.4 3.6-1.4-3.6-3.6-1.4 3.6-1.4Z"/>
      <path class="l c" style="fill:#ffffff" d="M82 46l1.1 2.9 2.9 1.1-2.9 1.1-1.1 2.9-1.1-2.9-2.9-1.1 2.9-1.1Z"/>
      <circle class="s" cx="44" cy="10" r="1.6"/>
      <circle class="s" cx="50" cy="58" r="1.3"/>
      <circle class="s" cx="6" cy="56" r="1.4"/>`,
  },
  // Dino — a stegosaurus, smiling, with orange plates down its back and a
  // fern beside it.
  dino: {
    pop: "#8cc63f",
    wide: true,
    svg: `<path class="l c" style="fill:#f4a259" d="M27 34 30 23.5 36 30ZM36 29.5 40.5 17.5 47 27.5ZM47 28 52.5 18.5 56.5 31Z"/>
      <path class="l c" style="fill:#a8d672" d="M26 47.5v9h7v-9ZM48 47.5v9h7v-9Z"/>
      <path class="l c" style="fill:#a8d672" d="M8 47c7 1 13-1 18.5-7C33 30 44 25 54 31.500c3 2 6 3 9 1.5 3.500-3.500 8.5-4 11.5-1 3 3 1.5 7.5-3 8.5-3.500.8-6.500.5-9 1-2.500 3.500-5.500 6-9.500 6.500H24c-6 0-11.5.3-16-1Z"/>
      <circle class="f" cx="34" cy="40" r="2.4"/>
      <circle class="f" cx="42" cy="36" r="2"/>
      <circle class="f" cx="46" cy="42" r="1.8"/>
      <circle class="s" style="fill:#263219" cx="73" cy="35" r="1.5"/>
      <path class="l" d="M71.5 39c1.8 1.2 3.800 1.200 5.500-.3"/>
      <path class="l" d="M80 58c1-9 2.500-15 6-20M81.5 51.5l-4-3M82.5 46.5l-3.5-3.5M83 52l3.500-2.5M84.5 45l3-2.5"/>
      <path class="l" d="M2 58h84"/>`,
  },
  // Saga — a castle of three towers with pointed roofs and flags, and stars
  // round it.
  fairytale: {
    pop: "#f7b6d2",
    wide: true,
    svg: `<path class="l" d="M44 7V1.5M22 13V9M66 13V9"/>
      <path class="l c" style="fill:#ffd166" d="M44 1.5l7 2.3-7 2.300ZM22 9l5 1.7-5 1.700ZM66 9l5 1.7-5 1.700Z"/>
      <rect class="l c" style="fill:#fbe3f1" x="16" y="27" width="12" height="31"/>
      <rect class="l c" style="fill:#fbe3f1" x="60" y="27" width="12" height="31"/>
      <path class="l c" style="fill:#fdf0f8" d="M28 58V33h4v-4h5v4h4v-4h6v4h4v-4h5v4h4v25Z"/>
      <rect class="l c" style="fill:#fbe3f1" x="37" y="19" width="14" height="14"/>
      <path class="l c" style="fill:#f7b6d2" d="M14 27 22 13 30 27Z"/>
      <path class="l c" style="fill:#f7b6d2" d="M58 27 66 13 74 27Z"/>
      <path class="l c" style="fill:#c9b3f5" d="M35 19 44 7 53 19Z"/>
      <path class="l c" style="fill:#c98bd8" d="M39 58v-8a5 5 0 0 1 10 0v8Z"/>
      <rect class="l c" style="fill:#c9b3f5" x="20" y="34" width="4" height="6.5" rx="2"/>
      <rect class="l c" style="fill:#c9b3f5" x="64" y="34" width="4" height="6.5" rx="2"/>
      <rect class="l c" style="fill:#c9b3f5" x="42" y="23" width="4" height="6" rx="2"/>
      <path class="l" d="M6 58h76"/>
      <path class="l c" style="fill:#ffd166" d="M7 14l1.3 3.3 3.3 1.3-3.3 1.3-1.3 3.3-1.3-3.3-3.3-1.3 3.3-1.3Z"/>
      <path class="l c" style="fill:#f7b6d2" d="M81 28l1.1 2.8 2.8 1.1-2.8 1.1-1.1 2.8-1.1-2.8-2.8-1.1 2.8-1.1Z"/>
      <circle class="s" style="fill:#c98bd8" cx="80" cy="10" r="1.5"/>
      <circle class="s" style="fill:#f08bb8" cx="9" cy="40" r="1.4"/>`,
  },
  // The five for work. Things on a desk and outside a window, not in a toy
  // box: each is one object, drawn in the same line as the rest.
  // Kontor — a desk calendar, one day marked.
  office: {
    pop: "#f2b84b",
    svg: `<rect class="l w" x="9" y="13" width="46" height="43" rx="4.5"/>
      <path class="l c" style="fill:#3d5f8a" d="M9 26v-8.5A4.5 4.5 0 0 1 13.5 13h37A4.5 4.5 0 0 1 55 17.500V26Z"/>
      <path class="l" d="M21 8v9M43 8v9"/>
      <rect class="c" style="fill:#c9d4e2" x="16" y="32" width="7" height="6" rx="1.5"/>
      <rect class="c" style="fill:#c9d4e2" x="28.5" y="32" width="7" height="6" rx="1.5"/>
      <rect class="c" style="fill:#c9d4e2" x="41" y="32" width="7" height="6" rx="1.5"/>
      <rect class="c" style="fill:#c9d4e2" x="16" y="43" width="7" height="6" rx="1.5"/>
      <rect class="c" style="fill:#c9d4e2" x="28.5" y="43" width="7" height="6" rx="1.5"/>
      <rect class="l c" style="fill:#f2b84b" x="40" y="42" width="9" height="8" rx="2"/>`,
  },
  // Business — a briefcase.
  business: {
    pop: "#d9b25f",
    svg: `<path class="l" d="M23 21v-6a4 4 0 0 1 4-4h10a4 4 0 0 1 4 4v6"/>
      <rect class="l c" style="fill:#4a4f5a" x="6" y="21" width="52" height="34" rx="5"/>
      <path class="ch" d="M6.5 34c8 4.5 16.5 6.5 25.5 6.500s17.5-2 25.5-6.5"/>
      <rect class="l c" style="fill:#d9b25f" x="27" y="36" width="10" height="9" rx="2.2"/>`,
  },
  // Vård — a heart, and a pulse across it.
  care: {
    pop: "#f29a9a",
    svg: `<path class="l p" d="M32 55C15.5 44 7 34.5 7 24 7 15.5 13.5 10 20.5 10c4.6 0 8.8 2.4 11.5 6.500C34.7 12.4 38.9 10 43.5 10 50.5 10 57 15.5 57 24c0 10.5-8.5 20-25 31Z"/>
      <path class="ch" style="stroke-width:2.4" d="M13 31h9.500l3.5-8 6 15 4.5-10.5 2.5 3.500h11.5"/>`,
  },
  // Kommun — a town hall: a pediment on four columns, and a pennant.
  civic: {
    pop: "#b5475a",
    svg: `<path class="l" d="M32 9V2"/>
      <path class="l p" d="M32 2l8 2.5-8 2.500Z"/>
      <path class="l f" d="M32 9 7 23h50Z"/>
      <circle class="s" cx="32" cy="17.5" r="2.3"/>
      <rect class="l w" x="10" y="23" width="44" height="5"/>
      <rect class="l w" x="13" y="28" width="6" height="21"/>
      <rect class="l w" x="23.7" y="28" width="6" height="21"/>
      <rect class="l w" x="34.3" y="28" width="6" height="21"/>
      <rect class="l w" x="45" y="28" width="6" height="21"/>
      <rect class="l c" style="fill:#eadfd6" x="9" y="49" width="46" height="4.5" rx="1"/>
      <rect class="l c" style="fill:#eadfd6" x="5" y="53.5" width="54" height="5" rx="1"/>`,
  },
  // Minimal — a clock, at ten past ten.
  minimal: {
    pop: "#111111",
    svg: `<circle class="l w" cx="32" cy="32" r="24"/>
      <path class="l" style="stroke-width:1.5" d="M32 12v3.500M32 48.500V52M12 32h3.500M48.5 32H52"/>
      <path class="l" d="M32 32 22.5 23.500M32 32l11-9.5"/>
      <circle class="s" cx="32" cy="32" r="2.4"/>`,
  },
  // Lekfull — a sun with its eyes shut, smiling, pink in the cheeks.
  playful: {
    pop: "#ffd76a",
    svg: `<path class="l c" style="fill:#ffb84d" d="${RAYS}"/>
      <circle class="l p" cx="32" cy="32" r="15"/>
      <path class="l" d="M24.5 29.5c1.2-1.9 3.3-1.9 4.5 0M35 29.5c1.2-1.9 3.3-1.9 4.5 0M25.5 35.5c3.3 4.3 9.7 4.3 13 0"/>
      <circle class="c" style="fill:#f6a5b6" cx="22.5" cy="35" r="2.3"/>
      <circle class="c" style="fill:#f6a5b6" cx="41.5" cy="35" r="2.3"/>`,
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
