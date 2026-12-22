// A small drawing that belongs to the style: a daisy for Äng, a moon for
// Skymning. Decoration, and meant as decoration — it sits in the top-right
// corner of the header, absolutely positioned, so it takes nothing from the
// schedule, and it can be switched off.
//
// ── The language ─────────────────────────────────────────────────────────────
// The same as the subjects' symbols (SubjectIcon.tsx): solid shapes in clear
// colours with no line round them, and a darker side where the light does not
// reach. Until 22 Dec 2026 they were outlines in the style's accent with pale
// fills; the owner asked for the symbols and the drawings to look more
// professional, and a coloured line round everything was what made them look
// like a colouring book. The style still decides the colours: Hav is teal and
// coral, Kommun wine red, Minimal black.
//
// Light comes from the left in all of them, so the tone is on the right.
//
// ── Ink-saving ───────────────────────────────────────────────────────────────
// Made by the stylesheet (globals.css, "Drawings") out of the same shapes: a
// fill turns white with a black line round it, a line turns black, and
//
//   "t"  a tone, only light and shade: gone
//   "d"  a part that is dark in itself: solid black
//   "b"  a band of a rainbow: gone, and
//   "k"  the lines that say where the bands were: only drawn there
//   "px" a pixel (sprite(), below)
//
// So a shape that is needed to understand the drawing must not be a "t", and
// two shapes that only differ in colour need an edge between them.
//
// The markup is static and written here, never built from input, which is why
// it is set as HTML rather than spelled out as JSX.

/**
 * A style's drawing. Most are one, 64 by 64, in the header's right corner.
 * In the playful styles the drawings are the point of the style, so those
 * have a wider one in that corner (`wide`) and some a second in the left
 * (`left`), both on an 88 by 64 grid.
 */
type Drawing = { svg: string; wide?: boolean; left?: string };

// ── The shapes ───────────────────────────────────────────────────────────────

const cls = (c?: string) => (c ? ` class="${c}"` : "");
/** A filled path. */
const p = (d: string, fill: string, c?: string) => `<path${cls(c)} d="${d}" fill="${fill}"/>`;
/** A line. */
const l = (d: string, stroke: string, width: number, c?: string, more = "") =>
  `<path${cls(c)} d="${d}" stroke="${stroke}" stroke-width="${width}"${more}/>`;
const circle = (x: number, y: number, r: number, fill: string, c?: string) =>
  `<circle${cls(c)} cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
const rect = (x: number, y: number, w: number, h: number, r: number, fill: string, c?: string) =>
  `<rect${cls(c)} x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}"/>`;
const ellipse = (x: number, y: number, rx: number, ry: number, turn: number, fill: string, c?: string) =>
  `<ellipse${cls(c)} cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${turn} ${x} ${y})" fill="${fill}"/>`;

const n = (v: number) => +v.toFixed(2);
/** A point at `r` from (x, y), `deg` clockwise from three o'clock. */
const at = (x: number, y: number, r: number, deg: number) =>
  `${n(x + r * Math.cos((deg * Math.PI) / 180))} ${n(y + r * Math.sin((deg * Math.PI) / 180))}`;

/** A glint: four points with hollow sides. */
function spark(x: number, y: number, r: number, fill: string): string {
  const k = r * 0.2;
  return p(
    `M${x} ${n(y - r)}Q${n(x + k)} ${n(y - k)} ${n(x + r)} ${y}Q${n(x + k)} ${n(y + k)} ${x} ${n(y + r)}Q${n(x - k)} ${n(y + k)} ${n(x - r)} ${y}Q${n(x - k)} ${n(y - k)} ${x} ${n(y - r)}Z`,
    fill,
  );
}
/** A heart, 2r wide, with its right half in the shade. */
function heart(x: number, y: number, r: number, fill: string, shade: string): string {
  const q = (a: number, b: number) => `${n(x + a * r)} ${n(y + b * r)}`;
  const right = `C${q(0.1, -0.7)} ${q(0.3, -0.85)} ${q(0.52, -0.85)}C${q(1.1, -0.85)} ${q(1.25, 0.05)} ${q(0, 0.95)}`;
  return (
    p(`M${q(0, -0.45)}${right}C${q(-1.25, 0.05)} ${q(-1.1, -0.85)} ${q(-0.52, -0.85)}C${q(-0.3, -0.85)} ${q(-0.1, -0.7)} ${q(0, -0.45)}Z`, fill) +
    p(`M${q(0, -0.45)}${right}Z`, shade, "t")
  );
}
/** A five-pointed star with softened points. */
function star(x: number, y: number, r: number, fill: string): string {
  let d = "";
  for (let i = 0; i < 5; i++) {
    const a = i * 72 - 90;
    d += `${i ? "L" : "M"}${at(x, y, r * 0.93, a - 5)}Q${at(x, y, r * 1.02, a)} ${at(x, y, r * 0.93, a + 5)}L${at(x, y, r * 0.5, a + 36)}`;
  }
  return p(`${d}Z`, fill);
}
/** A cloud 24 wide on a flat foot, its left end at (x, y). */
const cloud = (x: number, y: number, fill: string, shade: string) =>
  p(`M${x + 5} ${y}a5 5 0 0 1-.4-10 7.5 7.5 0 0 1 14.2-1.6A5.9 5.9 0 0 1 ${x + 19.5} ${y}Z`, fill) +
  p(`M${x + 5} ${y}a5 5 0 0 1-4.6-3.2h23.6A5.5 5.5 0 0 1 ${x + 19.5} ${y}Z`, shade, "t");
/** The sun of Lekfull and Regnbåge: rays long and short, and a face. */
function sun(x: number, y: number, r: number, face = "#8a4b16"): string {
  let rays = "";
  for (let i = 0; i < 16; i++) {
    const a = i * 22.5;
    const out = i % 2 ? 1.55 : 1.86;
    const w = i % 2 ? 6 : 8;
    rays += `M${at(x, y, r * 1.2, a - w)}L${at(x, y, r * out, a)}L${at(x, y, r * 1.2, a + w)}Z`;
  }
  const q = (a: number, b: number) => `${n(x + a * r)} ${n(y + b * r)}`;
  return (
    `<path d="${rays}" fill="#f58a2c" stroke="#f58a2c" stroke-width="1.4"/>` +
    circle(x, y, r, "#ffc93c") +
    p(`M${at(x, y, r, -50)}A${r} ${r} 0 0 1 ${at(x, y, r, 140)}A${n(r * 1.25)} ${n(r * 1.25)} 0 0 0 ${at(x, y, r, -50)}Z`, "#f7ad24", "t") +
    circle(n(x - r * 0.52), n(y + r * 0.22), n(r * 0.17), "#f58f7c", "t") +
    circle(n(x + r * 0.52), n(y + r * 0.22), n(r * 0.17), "#f58f7c", "t") +
    circle(n(x - r * 0.34), n(y - r * 0.1), n(r * 0.1), face, "d") +
    circle(n(x + r * 0.34), n(y - r * 0.1), n(r * 0.1), face, "d") +
    l(`M${q(-0.3, 0.26)}Q${q(0, 0.62)} ${q(0.3, 0.26)}`, face, 1.7)
  );
}
/** A planet with its ring passing behind it and in front of it. */
function planet(x: number, y: number, r: number, fill: string, shade: string, ring: string): string {
  const [rx, ry, turn] = [n(r * 1.8), n(r * 0.48), -18];
  const [a, b] = [at(x, y, rx, turn + 180), at(x, y, rx, turn)];
  return (
    l(`M${a}A${rx} ${ry} ${turn} 0 1 ${b}`, ring, 2.6) +
    circle(x, y, r, fill) +
    p(`M${at(x, y, r, -55)}A${r} ${r} 0 0 1 ${at(x, y, r, 140)}A${n(r * 1.25)} ${n(r * 1.25)} 0 0 0 ${at(x, y, r, -55)}Z`, shade, "t") +
    circle(n(x - r * 0.4), n(y - r * 0.45), n(r * 0.2), shade, "t") +
    l(`M${a}A${rx} ${ry} ${turn} 0 0 ${b}`, ring, 2.6)
  );
}
/** A rocket 44 long round (x, y), pointing up before it is turned. */
const rocket = (x: number, y: number, turn: number, fins: string, finShade: string) =>
  `<g transform="translate(${x} ${y}) rotate(${turn})">` +
  p("M-4 11h8c.5 5-1.7 8.5-4 12-2.3-3.5-4.5-7-4-12Z", "#ff9d2e") +
  p("M-2 11h4c.2 3-.8 5-2 7-1.2-2-2.2-4-2-7Z", "#ffe07a", "t") +
  p("M-7 0c-4 2.5-6 6.5-6 12.5l7-2.5Z", fins) +
  p("M7 0c4 2.5 6 6.5 6 12.5l-7-2.5Z", finShade) +
  p("M0-21c7 5 9.5 14 8.5 23-.4 3.7-1.3 7-2.5 10H-6c-1.2-3-2.1-6.3-2.5-10-1-9 1.5-18 8.5-23Z", "#f6f8ff") +
  p("M0-21c7 5 9.5 14 8.5 23-.4 3.7-1.3 7-2.5 10H1.5C4 2 4.5-11 0-21Z", "#c9d2ec", "t") +
  p("M0-21c3.3 2.4 5.6 5.7 7 9.5H-7c1.4-3.8 3.7-7.1 7-9.5Z", fins) +
  circle(0, -3.5, 4.3, "#5a6a94") +
  circle(0, -3.5, 2.8, "#6fd0ff", "t") +
  "</g>";
/** A sprig of lavender: buds in pairs up a stem, smaller towards the tip. */
function sprig(x: number, y: number, turn: number): string {
  let out = "";
  for (let i = 0; i < 6; i++) {
    const s = 1 - i * 0.075;
    const h = -i * 4.4;
    out += ellipse(n(-2.7 * s), n(h), n(2.3 * s), n(3.5 * s), -28, "#9b7bea") + ellipse(n(2.7 * s), n(h), n(2.3 * s), n(3.5 * s), 28, "#7450cf");
  }
  return `<g transform="translate(${x} ${y}) rotate(${turn})">${out}${ellipse(0, -26.5, 1.9, 3.2, 0, "#9b7bea")}</g>`;
}

/**
 * A drawing made of squares, for TV-spel: each letter in `rows` is one
 * pixel, a full stop is none.
 *
 * A line round each square would be a grid, so on the ink-saving sheet each
 * colour says instead whether it is one of the dark ones: those print black
 * and the rest as paper, and every sprite is drawn with a dark outline or in
 * a dark colour so that its shape is still all there.
 */
const PIXEL: Record<string, { fill: string; dark?: boolean }> = {
  X: { fill: "#1c2340", dark: true },
  N: { fill: "#2f9e5b", dark: true },
  R: { fill: "#e8505b" },
  M: { fill: "#c23645" },
  Y: { fill: "#ffd23f" },
  O: { fill: "#f2a11f" },
  W: { fill: "#ffffff" },
  G: { fill: "#d5deee" },
  S: { fill: "#a9b7d3" },
  B: { fill: "#3f86e6" },
};
function sprite(rows: string[], x: number, y: number, size: number): string {
  let out = "";
  rows.forEach((row, r) => {
    [...row].forEach((ch, c) => {
      const px = PIXEL[ch];
      if (!px) return;
      out += `<rect class="${px.dark ? "px d" : "px"}" fill="${px.fill}" shape-rendering="crispEdges" x="${
        x + c * size
      }" y="${y + r * size}" width="${size}" height="${size}"/>`;
    });
  });
  return out;
}
const HEART = [".XX.XX.", "XRRXRRX", "XRWRRMX", "XRRRRMX", ".XRRMX.", "..XMX..", "...X..."];
const COIN = ["..XXXX..", ".XYYYYX.", "XYYWOYOX", "XYYWOYOX", "XYYWOYOX", "XYYWOYOX", ".XYYOOX.", "..XXXX.."];
const INVADER = [
  "..N.....N..",
  "...N...N...",
  "..NNNNNNN..",
  ".NNWNNNWNN.",
  "NNNNNNNNNNN",
  "N.NNNNNNN.N",
  "N.N.....N.N",
  "...NN.NN...",
];
const GAMEPAD = [
  ".XXXXXXXXXXXXX.",
  "XGGGGGGGGGGGGGX",
  "XGGXGGGGGGGRGGX",
  "XGXXXGGGGGBGYGX",
  "XGGXGGGGGGGNGGX",
  "XSSSSXXXXXSSSSX",
  "XSSSX.....XSSSX",
  ".XXX.......XXX.",
];

// ── The drawings ─────────────────────────────────────────────────────────────

/** The football's patches, for a ball of radius 16 at (24, 36). */
const PATCHES =
  "M24 29 30.66 33.84 28.11 41.66H19.89L17.34 33.84ZM21.6 24.75L18.7 21.5A15.4 15.4 0 0 1 29.3 21.5L26.4 24.75ZM33.96 30.25L36.14 26.52A15.4 15.4 0 0 1 39.39 36.54L35.44 34.8ZM32.55 43.7L36.77 44.61A15.4 15.4 0 0 1 28.24 50.8L28.68 46.5ZM19.32 46.5L19.76 50.8A15.4 15.4 0 0 1 11.23 44.61L15.45 43.7ZM12.56 34.8L8.61 36.54A15.4 15.4 0 0 1 11.86 26.52L14.04 30.25Z";

const petals = (count: number, first: number, fill: string, more: string) =>
  Array.from(
    { length: count },
    (_, i) => `<ellipse${more} cx="27" cy="10.5" rx="4.3" ry="9" transform="rotate(${n(first + (i * 360) / count)} 27 23)" fill="${fill}"/>`,
  ).join("");

/** Bands of a lollipop, turning as they go out. */
function swirl(x: number, y: number, r: number, fill: string): string {
  let d = "";
  for (let i = 0; i < 6; i++) {
    const a = i * 60;
    d += `M${x} ${y}Q${at(x, y, r * 0.62, a - 48)} ${at(x, y, r, a)}A${r} ${r} 0 0 1 ${at(x, y, r, a + 28)}Q${at(x, y, r * 0.62, a - 14)} ${x} ${y}Z`;
  }
  return p(d, fill);
}

const DRAWINGS: Record<string, Drawing> = {
  // Papper — a paper plane with its flight trail.
  "": {
    svg:
      l("M5 57c9 3.5 17 0 19.5-7", "#9db4f5", 2, "", ' stroke-dasharray="3 4.5"') +
      p("M60 5 3 26l18 9Z", "#8dabfb") +
      p("M60 5 29 39.5 48 52Z", "#5b80f0") +
      p("M60 5 21 35l3.5 18L29 39.5Z", "#3350bf") +
      p("M24.5 53 29 39.5l6.5 4.3Z", "#243b94") +
      spark(12, 11, 5, "#ffc238") +
      spark(56, 34, 3.4, "#ffc238"),
  },
  // Krita — a chalkboard on an easel: a heart and three lines in chalk, and
  // what they were written with on the ledge.
  chalk: {
    svg:
      l("M18 44l-6 15M46 44l6 15M32 46v10", "#8f5a34", 3.2) +
      rect(5, 5, 54, 39, 3.5, "#c98d57") +
      rect(9, 9, 46, 31, 1.5, "#2f6b57") +
      p("M39 9h14.5A1.5 1.5 0 0 1 55 10.5v28a1.5 1.5 0 0 1-1.5 1.5H22Z", "#3a7c66", "t") +
      l("M20 19.5c-1.9-2.9-6.6-1-4.9 2.9 1.1 2.1 4.9 5 4.9 5s3.8-2.9 4.9-5c1.7-3.9-3-5.8-4.9-2.9Z", "#ffffff", 1.9) +
      l("M31 18.5h17M31 24.5h11M31 30.5h14", "#ffffff", 1.9) +
      rect(35, 38.4, 8, 3.2, 1.4, "#ffffff") +
      rect(45, 38.4, 5, 3.2, 1.4, "#f7a8bd") +
      rect(8, 41, 48, 5, 2, "#a86c3c"),
  },
  // Skymning — a crescent moon, a cloud across its foot, and stars.
  dusk: {
    svg:
      p("M37 4A25 25 0 1 0 58 41 20 20 0 0 1 37 4Z", "#ffdf8e") +
      circle(16, 26, 3.2, "#f2c25c", "t") +
      circle(26, 42, 4, "#f2c25c", "t") +
      circle(24, 15, 1.9, "#f2c25c", "t") +
      circle(15, 37, 1.7, "#f2c25c", "t") +
      cloud(35, 60, "#8d9bff", "#6675e0") +
      spark(49, 14, 6, "#ffe9ae") +
      spark(58, 29, 3, "#aab4ff") +
      circle(39, 26, 1.4, "#ffe9ae") +
      circle(60, 6, 1.3, "#aab4ff"),
  },
  // Äng — a daisy and a tulip in the grass.
  meadow: {
    svg:
      l("M27 34c1 9-.5 16 .5 25", "#2f8a4c", 2.8) +
      l("M51 42c.5 6-1.5 11-1.5 17", "#2f8a4c", 2.6) +
      p("M27.5 55c-9.5.5-16-4.5-17-13 9 0 16 4 17 13Z", "#57b974") +
      p("M27.5 55C23 50 17 45 10.5 42c9 0 16 4 17 13Z", "#3c9b5a", "t") +
      p("M27.5 50c.5-7 5.5-11.5 13.5-11.5 0 7.5-5 12-13.5 11.5Z", "#57b974") +
      p("M27.5 50c3.5-5 8-8.5 13.5-11.5 0 7.5-5 12-13.5 11.5Z", "#3c9b5a", "t") +
      petals(9, 20, "#c9d8ec", ' class="t"') +
      petals(9, 0, "#ffffff", ' stroke="#c3d2e6" stroke-width=".9"') +
      circle(27, 23, 6.6, "#ffc238") +
      p("M31 17.75A6.6 6.6 0 0 1 22.5 27.85 9 9 0 0 0 31 17.75Z", "#eba21c", "t") +
      p("M43 29.5c-.5 9 2.5 14.5 8 14.5s8.5-5.5 8-14.5l-4.3 3.5-3.7-5.5-3.7 5.5Z", "#ec5f8d") +
      p("M51 27.5l3.7 5.5 4.3-3.5c.5 9-2.5 14.5-8 14.5 2.5-4.5 2.5-11 0-16.5Z", "#cb3e70", "t") +
      p("M2 60c1.5-4 1-7-.5-10 3 1.5 5 4.5 5.5 7.5.5-3 2-5.5 4.5-7-1 3.5-.5 6.5 1 9.5ZM34 60c1-3 .7-5.5-.5-8 2.5 1.2 4 3.5 4.5 6 .5-2.5 1.8-4.5 4-6-1 3-.5 5.5.5 8ZM54 60c1-2.5.7-4.5 0-6.5 2 1 3.2 2.8 3.5 4.8.5-2 1.5-3.8 3.5-4.8-.7 2.5-.3 4.5.5 6.5Z", "#43a062"),
  },
  // Godis — a lollipop, and a wrapped sweet in front of it.
  candy: {
    svg:
      l("M29 38l6 22", "#d8b49a", 3.4) +
      circle(24, 21, 18.5, "#ee4f87") +
      swirl(24, 21, 18.5, "#ffd3e2") +
      p("M37 7.85A18.5 18.5 0 0 1 11 34.15 23 23 0 0 0 37 7.85Z", "#d63a72", "t") +
      '<g transform="rotate(-16 48 47)">' +
      p("M41 47l-8-5.5 1.5 5.5-1.5 5.5ZM55 47l8-5.5-1.5 5.5 1.5 5.5Z", "#a58af0") +
      rect(39, 40.5, 18, 13, 6, "#7a5bd6") +
      l("M45.5 41.5l-2.5 11M50.5 41.5l-2.5 11M55 43l-2 9", "#cdbdfa", 2) +
      "</g>",
  },
  // Skolbok — two books, an apple on top of them.
  schoolbook: {
    svg:
      rect(5, 46, 53, 14, 4, "#2f74ad") +
      p("M58 49H13.5a4 4 0 0 0 0 8H58Z", "#fff6e2") +
      l("M16 53h41", "#d9c9a6", 1.2, "t") +
      p("M5 53h5.5c0 2.5 1 4 3 4H58v1a2 2 0 0 1-2 2H9a4 4 0 0 1-4-4Z", "#205a8c", "t") +
      rect(9, 33, 48, 13, 4, "#f2a93b") +
      p("M9 36h40a3.5 3.5 0 0 1 0 7H9Z", "#fff6e2") +
      l("M10 39.5h37", "#d9c9a6", 1.2, "t") +
      p("M57 39.5h-4.5c0 2.3-1 3.5-3 3.5H9v1a2 2 0 0 0 2 2h42a4 4 0 0 0 4-4Z", "#d4871d", "t") +
      p("M31 13c-4.5-3.2-13-.5-13 8 0 6.5 5 12 9 12 1.7 0 2.5-.8 4-.8s2.3.8 4 .8c4 0 9-5.5 9-12 0-8.5-8.5-11.2-13-8Z", "#e8505b") +
      p("M38 11.5c3.3.9 6 4 6 9.5 0 6.5-5 12-9 12-1.2 0-2-.4-2.9-.6C39 29 41 19 38 11.5Z", "#c23645", "t") +
      l("M22.5 19c-.7 1.5-.9 3-.6 4.7", "#ffb3b3", 1.9, "t") +
      l("M31 14c0-3.5.8-6 3-8.5", "#7a4a28", 2.2) +
      p("M35 9.5c2.5-4.5 7-5.5 11.5-4-2 4.5-6.5 6.3-11.5 4Z", "#43b06a"),
  },
  // Klassisk — a quill and its ink pot.
  classic: {
    svg:
      p("M56 3C37 4 20 18 16 44c5.5-.3 10.5-2.3 14.7-5.5l.3-5.5 5 1.5C46 27 54.5 16 56 3Z", "#c9935a") +
      p("M56 3C42 15 27 31 16 44c5.5-.3 10.5-2.3 14.7-5.5l.3-5.5 5 1.5C46 27 54.5 16 56 3Z", "#a06c3a", "t") +
      l("M18 42.5 11.5 51.5", "#a06c3a", 2) +
      l("M50 9C38.5 19 26 32.5 17.5 43.5", "#fff3dc", 1.5) +
      p("M11.3 48.8 7.5 59l8.2-7.2Z", "#2b3550", "d") +
      l("M5 60.5c5-1.5 9 .8 14-.5", "#2b3550", 1.8) +
      rect(41, 38, 14, 5, 1.8, "#d9a441") +
      p("M43 43h10v4H43Z", "#4a5675") +
      p("M41 46.5h14c3 1.5 5 4 5 7V56a4 4 0 0 1-4 4H40a4 4 0 0 1-4-4v-2.5c0-3 2-5.5 5-7Z", "#36425f") +
      p("M52 46.5h3c3 1.5 5 4 5 7V56a4 4 0 0 1-4 4h-4.5c2-4 2.5-9 .5-13.5Z", "#232c45", "t") +
      rect(41, 51, 11, 5.5, 1.2, "#f6e6c6"),
  },
  // Hav — a sailing boat on two waves, and gulls.
  ocean: {
    svg:
      l("M31 4v40", "#8a5a36", 2.4) +
      p("M32 4l8 2.7-8 2.8Z", "#ffc238") +
      p("M34 11c11 6.5 17.5 17 18.5 28H34Z", "#f2785c") +
      p("M34 11c11 6.5 17.5 17 18.5 28h-7C45 29 41 19 34 11Z", "#d65a40", "t") +
      l("M34 25.5h13.3", "#fff1ea", 2.4) +
      p("M28 13.5V39H9.5C11 29 18 19 28 13.5Z", "#ffcf7d") +
      p("M4 43h55l-5.5 10.5a4 4 0 0 1-3.5 2H14.5a4 4 0 0 1-3.5-2Z", "#0f6f7c") +
      p("M4 43h55l-1.6 3H5.6Z", "#f2785c") +
      p("M1 56c5.2-4.5 10.3-4.5 15.5 0s10.3 4.5 15.5 0 10.3-4.5 15.5 0 10.3 4.5 15.5 0v3.5a4 4 0 0 1-4 4H5a4 4 0 0 1-4-4Z", "#41b9c4") +
      l("M8 60.5c3-1.5 5.5-1.5 8.5 0M38 60.5c3-1.5 5.5-1.5 8.5 0", "#a9e4e8", 1.6, "t") +
      l("M46 9c1.6-2.2 3.6-2.2 5 0 1.4-2.2 3.4-2.2 5 0M8 15c1.2-1.7 2.7-1.7 3.8 0 1.1-1.7 2.6-1.7 3.8 0", "#5c8f99", 1.7),
  },
  // Lavendel — three sprigs of lavender, tied together.
  lavender: {
    svg:
      l("M17 32c4 10 9 16 18.5 28M32 28v32M47 32c-4 10-9 16-18.5 28", "#5f9a6c", 2.2) +
      p("M23 45c-6-.5-9.5-3.5-11-8 6-.5 10 2.5 11 8ZM41 45c6-.5 9.5-3.5 11-8-6-.5-10 2.5-11 8Z", "#7fbb8a") +
      sprig(16.5, 31, -20) +
      sprig(47.5, 31, 20) +
      sprig(32, 30.5, 0) +
      p("M32 50.5c-4.5-5-10-4-10 0s5.5 5 10 0ZM32 50.5c4.5-5 10-4 10 0s-5.5 5-10 0Z", "#f08cb4") +
      circle(32, 50.5, 2.3, "#cf5f8e"),
  },
  // Grafit — a pencil, and the line it has just drawn.
  graphite: {
    svg:
      l("M10 57c7-4.5 10 3.5 17 0s10 2.5 17-.5", "#5a5a61", 2.2) +
      '<g transform="rotate(-45 12 53)">' +
      p("M12 53l13-6.5v13Z", "#f3d3a4") +
      p("M12 53l13 1.5v5Z", "#dcb27a", "t") +
      p("M12 53l5-2.5v5Z", "#2e2e33", "d") +
      rect(24, 46.5, 33, 13, 0, "#f58a2c") +
      rect(24, 46.5, 33, 4, 0, "#ffae66", "t") +
      rect(24, 55.5, 33, 4, 0, "#d9661a", "t") +
      rect(56, 46.5, 6, 13, 0, "#a9afba") +
      l("M58 47v12M60 47v12", "#7f8693", 0.9, "t") +
      p("M62 46.5h4a4 4 0 0 1 4 4v5a4 4 0 0 1-4 4h-4Z", "#f07f92") +
      p("M62 55.5h8a4 4 0 0 1-4 4h-4Z", "#d15d72", "t") +
      "</g>",
  },
  // Regnbåge — a rainbow between two clouds on the right; a sun, a star and
  // a heart on the left.
  rainbow: {
    wide: true,
    svg:
      l("M11 57A33 33 0 0 1 77 57", "#f0566a", 5.4, "b") +
      l("M16 57A28 28 0 0 1 72 57", "#ff9d3c", 5.4, "b") +
      l("M21 57A23 23 0 0 1 67 57", "#ffd23f", 5.4, "b") +
      l("M26 57A18 18 0 0 1 62 57", "#56c077", 5.4, "b") +
      l("M31 57A13 13 0 0 1 57 57", "#4b93f0", 5.4, "b") +
      l("M8.5 57A35.5 35.5 0 0 1 79.5 57M13.5 57A30.5 30.5 0 0 1 74.5 57M18.5 57A25.5 25.5 0 0 1 69.5 57M23.5 57A20.5 20.5 0 0 1 64.5 57M28.5 57A15.5 15.5 0 0 1 59.5 57M33.5 57A10.5 10.5 0 0 1 54.5 57", "#000", 1, "k") +
      cloud(3, 63, "#dce8fd", "#bed2f7") +
      cloud(60, 63, "#dce8fd", "#bed2f7") +
      heart(13, 13, 6, "#f0669a", "#d2457c") +
      spark(77, 11, 6, "#9b7be8"),
    left:
      sun(29, 35, 14) + star(68, 15, 9, "#ffc93c") + heart(70, 46, 7.5, "#f0669a", "#d2457c"),
  },
  // Retro — a sun going down in bands over two waves, the way a poster drew
  // it.
  retro: {
    svg:
      l("M7.5 38A24.5 24.5 0 0 1 56.5 38", "#7d3f22", 6.2, "b") +
      l("M13.5 38A18.5 18.5 0 0 1 50.5 38", "#d9581e", 6.2, "b") +
      l("M19.5 38A12.5 12.5 0 0 1 44.5 38", "#f29a2e", 6.2, "b") +
      p("M22.5 38A9.5 9.5 0 0 1 41.5 38Z", "#f8d47c") +
      l("M4.5 38A27.5 27.5 0 0 1 59.5 38M10.5 38A21.5 21.5 0 0 1 53.5 38M16.5 38A15.5 15.5 0 0 1 47.5 38", "#000", 1, "k") +
      l("M3 43c4.8-3.5 9.7-3.5 14.5 0s9.7 3.5 14.5 0 9.7-3.5 14.5 0 9.7 3.5 14.5 0", "#7d3f22", 3) +
      l("M7 50.5c4.2-3 8.3-3 12.5 0s8.3 3 12.5 0 8.3-3 12.5 0 8.3 3 12.5 0", "#d9581e", 3) +
      l("M15 57.5c2.8-2 5.7-2 8.5 0s5.7 2 8.5 0 5.7-2 8.5 0 5.7 2 8.5 0", "#f29a2e", 3),
  },
  // Klippbok — things stuck to the page. A photograph under a strip of tape
  // and a heart on the right; a star, a heart and a paper clip on the left.
  scrapbook: {
    wide: true,
    svg:
      '<g transform="rotate(7 52 34)">' +
      rect(33, 12, 42, 49, 1.5, "#dccdb2", "t") +
      rect(31, 10, 42, 49, 1.5, "#ffffff") +
      rect(35.5, 14.5, 33, 31, 0.5, "#8fd2f2") +
      circle(59.5, 23, 4, "#ffd24d") +
      p("M35.5 45.5V38l9.5-10 9.5 10 5-4.5 9 8v4Z", "#4fae74") +
      p("M45 28l9.5 10 4 4-3 3.5H50Z", "#37905b", "t") +
      l("M42 52h20", "#c9b48f", 1.8) +
      "</g>" +
      '<g transform="rotate(-22 37 14)">' + rect(26, 10, 22, 8, 0.6, "#f4a892") + l("M29.5 10.5v7M44.5 10.5v7", "#e08a72", 1.1, "t") + "</g>" +
      heart(14, 46, 9, "#e8607f", "#c94464"),
    left:
      star(25, 34, 17, "#ffc93c") +
      circle(20.5, 33.5, 1.5, "#7a4a18", "d") +
      circle(29.5, 33.5, 1.5, "#7a4a18", "d") +
      l("M21.5 37.5c2 2.5 5 2.5 7 0", "#7a4a18", 1.7) +
      heart(64, 48, 8, "#5fae9a", "#438c79") +
      l("M57 13v14.5a6 6 0 0 0 12 0V11.5a4 4 0 0 0-8 0v14.5", "#c2553b", 2.3),
  },
  // Sport — a cup and a medal on the right; a football and a stopwatch on
  // the left.
  sport: {
    wide: true,
    svg:
      l("M35 13h-8.5c0 9.5 4 14.5 11 15.5M65 13h8.5c0 9.5-4 14.5-11 15.5", "#e79f16", 3) +
      p("M47 34h6v14h-6Z", "#e79f16") +
      p("M34 7h32v13.5c0 9.5-7 16.5-16 16.5s-16-7-16-16.5Z", "#ffc93c") +
      p("M57 7h9v13.5c0 9.5-7 16.5-16 16.5C55.5 30 57.5 19 57 7Z", "#eba21c", "t") +
      star(48.5, 19.5, 7, "#fff6d6") +
      p("M41 46h18a2 2 0 0 1 2 2v3H39v-3a2 2 0 0 1 2-2Z", "#2a3f63") +
      rect(35, 50.5, 30, 7.5, 1.8, "#16294a") +
      p("M5 22h7l5 13-5 4Z", "#e8432e") +
      p("M23 22h-7l-5 13 5 4Z", "#3f86e6") +
      circle(14, 46, 9.5, "#ffc93c") +
      circle(14, 46, 6, "#eba21c") +
      spark(81, 7, 5, "#ffc93c"),
    left:
      circle(24, 36, 17, "#16294a") +
      circle(24, 36, 15.6, "#ffffff", "t") +
      p(PATCHES, "#16294a", "d") +
      l("M24 29v-4.5M30.66 33.84l4.28-1.39M28.11 41.66l2.65 3.64M19.89 41.66l-2.65 3.64M17.34 33.84l-4.28-1.39", "#16294a", 1.5) +
      rect(64.5, 12, 7, 6, 1, "#8493ad") +
      rect(62, 9, 12, 4.5, 1.8, "#16294a") +
      l("M79 21l2.5-2.5", "#8493ad", 3.4) +
      circle(68, 32, 15, "#e8432e") +
      circle(68, 32, 11, "#ffffff") +
      l("M68 23.5v1.5M68 39v1.5M59.5 32H61M75 32h1.5", "#8493ad", 1.6) +
      l("M68 32l4.5-5", "#16294a", 2.2) +
      circle(68, 32, 1.9, "#16294a", "d"),
  },
  // TV-spel — a gamepad, a heart and a coin on the right; an invader and two
  // coins on the left. All squares; see sprite().
  arcade: {
    wide: true,
    svg: sprite(GAMEPAD, 20, 30, 4) + sprite(HEART, 4, 4, 3) + sprite(COIN, 60, 2, 3),
    left: sprite(INVADER, 4, 24, 4) + sprite(COIN, 58, 8, 3) + sprite(COIN, 60, 36, 3),
  },
  // Robot — a robot and two glints on the right; a ringed planet and a
  // rocket on the left.
  robot: {
    wide: true,
    svg:
      l("M44 14V7", "#8fa3c7", 2.6) +
      circle(44, 6, 3.6, "#ff6ad5") +
      p("M24 63.5c0-7 4.5-11 11-11h18c6.5 0 11 4 11 11Z", "#7c5ce0") +
      p("M54 52.5c6 .3 10 4.2 10 11H51c3-3 4-7 3-11Z", "#5f41bd", "t") +
      rect(38, 46, 12, 8, 1, "#8fa3c7") +
      rect(19, 25, 8, 13, 3, "#2bbfae") +
      rect(61, 25, 8, 13, 3, "#2bbfae") +
      rect(24, 13, 40, 36, 9, "#dfe8f7") +
      p("M55 13a9 9 0 0 1 9 9v18a9 9 0 0 1-9 9h-5c5.5-9 7.5-24 5-36Z", "#b4c3de", "t") +
      rect(29, 20, 30, 15, 6.5, "#17233e") +
      circle(37, 27.5, 4, "#2de2c8") +
      circle(51, 27.5, 4, "#2de2c8") +
      circle(38.2, 26.2, 1.2, "#ffffff", "t") +
      circle(52.2, 26.2, 1.2, "#ffffff", "t") +
      l("M38 41c3.5 2.5 8.5 2.5 12 0", "#17233e", 2.2) +
      circle(44, 59, 2.2, "#2de2c8") +
      spark(78, 14, 6, "#2de2c8") +
      spark(9, 20, 4.5, "#b98cff"),
    left:
      planet(28, 37, 13, "#a06bf5", "#7a45d0", "#2de2c8") +
      rocket(68, 32, 12, "#ff6ad5", "#d043a8") +
      spark(10, 12, 4.5, "#2de2c8") +
      circle(46, 12, 1.4, "#8fa6bd") +
      circle(46, 56, 1.4, "#8fa6bd"),
  },
  // Rymd — a ringed planet, a rocket on its way up and to the right, and
  // stars. One wide drawing, on the right.
  space: {
    wide: true,
    svg:
      planet(25, 40, 14, "#ff9a5c", "#e2703c", "#ffd98a") +
      rocket(69, 27, 30, "#ff5f7e", "#d43f60") +
      spark(10, 11, 5, "#ffd166") +
      spark(80, 53, 4.5, "#ffd166") +
      spark(38, 11, 3, "#b9b2ff") +
      circle(56, 8, 1.4, "#ffffff") +
      circle(48, 56, 1.4, "#ffffff") +
      circle(5, 57, 1.3, "#b9b2ff"),
  },
  // Dino — a long-necked one, smiling, with plates down its back, and a fern.
  dino: {
    wide: true,
    svg:
      p("M36 44h7.5v13.5H36ZM45.5 44H53v13.5h-7.5Z", "#5b9433") +
      p("M14 43l1-7.5 6.5 3.5ZM22 37.5l3-8.5 6 5ZM31.5 32l4.5-8.5 5 6.5ZM42 29.5l5.5-7.5 3.5 6ZM51 26.5l2-8.5 5 4ZM55.5 17l-.5-8 6 2.5Z", "#f58a2c") +
      p("M3 47c11 1.5 15.5-10 27-15 8-3.5 15-2 20.5-5.5C56 23 55 15 57.5 10.5 60.3 5.5 67 4 72.5 6.5 77.5 8.7 79 13 77 15.5c-1.8 2.2-5.5 2-9.5 1.8C65.5 25 67 32 63.5 39.5c-.9 2-1.9 3.7-3 5.2v12.8H51V50c-5 1.3-11 1.3-16 0v7.5h-9.5V48C18.5 52 9 52 3 47Z", "#86c04a") +
      p("M3 47c9 2.5 17 0 24-1.5 10 2 20 1 26-3.5 6-4.5 8-13 8.5-26.5 1.8 1.3 3.8 1.7 6 1.8C65.5 25 67 32 63.5 39.5c-.9 2-1.9 3.7-3 5.2v12.8H51V50c-5 1.3-11 1.3-16 0v7.5h-9.5V48C18.5 52 9 52 3 47Z", "#6aa739", "t") +
      circle(33, 38, 2.6, "#a9d873", "t") +
      circle(41, 35, 2, "#a9d873", "t") +
      circle(42.5, 41, 1.7, "#a9d873", "t") +
      circle(69, 10.5, 1.5, "#263219", "d") +
      l("M70.5 14.3c1.7.4 3.5.2 5-.7", "#263219", 1.4) +
      p("M75 57.5c-1.5-8-5-12-9.5-13.5 6.5-.5 10 3.5 11 8.5 0-7 1.5-12.5 6.5-16.5-1.5 5.5-2 9.5-2.5 14.5 1.5-3 3.5-4.5 6.5-5-4 3.5-5.5 7-6.5 12Z", "#3f8f4f") +
      rect(3, 56.5, 83, 4, 2, "#c9a56a"),
  },
  // Saga — a castle of three towers with pointed roofs and flags, on a hill,
  // with stars round it.
  fairytale: {
    wide: true,
    svg:
      l("M44 8V1.5M20.5 17v-6M67.5 17v-6", "#8d62d9", 1.6) +
      p("M44 1l8 2.6-8 2.6ZM20.5 10.5l6.5 2.2-6.5 2.2ZM67.5 10.5l6.5 2.2-6.5 2.2Z", "#ffc93c") +
      p("M2 62c8-8 24-11.5 42-11.5S78 54 86 62Z", "#8fd0a4") +
      rect(14, 28, 13, 30, 0, "#efd3f3") +
      rect(22, 28, 5, 30, 0, "#d9b1e2", "t") +
      rect(61, 28, 13, 30, 0, "#efd3f3") +
      rect(69, 28, 5, 30, 0, "#d9b1e2", "t") +
      rect(36, 20, 16, 20, 0, "#efd3f3") +
      rect(46.5, 20, 5.5, 20, 0, "#d9b1e2", "t") +
      p("M27 58V34h5v3.5h5V34h4.7v3.5h4.6V34H51v3.5h5V34h5v24Z", "#e2bfea") +
      p("M53 37.5h3V34h5v24h-8Z", "#cd9fd9", "t") +
      p("M11.5 29.5 20.5 14l9 15.5Z", "#ec5f98") +
      p("M20.5 14l9 15.5H23Z", "#c93f79", "t") +
      p("M58.5 29.5 67.5 14l9 15.5Z", "#ec5f98") +
      p("M67.5 14l9 15.5H70Z", "#c93f79", "t") +
      p("M33 21.5 44 5l11 16.5Z", "#8d62d9") +
      p("M44 5l11 16.5h-8Z", "#6c43b8", "t") +
      p("M38.5 58v-7.5a5.5 5.5 0 0 1 11 0V58Z", "#7a45a8") +
      p("M18.5 42v-4.5a2 2 0 0 1 4 0V42ZM65.5 42v-4.5a2 2 0 0 1 4 0V42ZM42 30v-3a2 2 0 0 1 4 0v3Z", "#7a45a8") +
      spark(6, 21, 4.5, "#ffc93c") +
      spark(81, 36, 4, "#ec5f98") +
      circle(82, 8, 1.5, "#8d62d9") +
      circle(5, 40, 1.4, "#ec5f98"),
  },
  // The five for work. Things on a desk and outside a window, not in a toy
  // box: each is one object, in few colours.
  // Kontor — a desk calendar, one day marked.
  office: {
    svg:
      rect(7, 11, 50, 48, 5, "#c3d0e0") +
      rect(7, 9, 50, 47, 5, "#eaf0f7") +
      p("M7 25V14a5 5 0 0 1 5-5h40a5 5 0 0 1 5 5v11Z", "#1e3a5f") +
      p("M44 9h8a5 5 0 0 1 5 5v11H37Z", "#2b5080", "t") +
      rect(18, 4, 4.5, 11, 2.2, "#8fa5c0") +
      rect(41.5, 4, 4.5, 11, 2.2, "#8fa5c0") +
      rect(14, 31, 8, 7, 1.6, "#b3c3d7") +
      rect(28, 31, 8, 7, 1.6, "#b3c3d7") +
      rect(42, 31, 8, 7, 1.6, "#b3c3d7") +
      rect(14, 43, 8, 7, 1.6, "#b3c3d7") +
      rect(28, 43, 8, 7, 1.6, "#b3c3d7") +
      rect(41, 42, 10, 9, 2, "#f2a22e") +
      l("M43.7 46.7l1.8 1.7 3-3.5", "#ffffff", 1.6),
  },
  // Business — a briefcase.
  business: {
    svg:
      l("M22 18v-4.5a5 5 0 0 1 5-5h10a5 5 0 0 1 5 5V18", "#2a2f3b", 3.6) +
      rect(4, 18, 56, 39, 5.5, "#3a4152") +
      p("M4 40c8.5 3.5 18 5.5 28 5.5S51.5 43.5 60 40v11.5a5.5 5.5 0 0 1-5.5 5.5h-45A5.5 5.5 0 0 1 4 51.5Z", "#2a2f3b", "t") +
      l("M5 38c8.5 4 17.5 6 27 6s18.5-2 27-6", "#c99a3e", 1.8) +
      rect(26.5, 38, 11, 11, 2.2, "#dcae4f") +
      rect(30.8, 42, 2.4, 4, 1.2, "#6b4d14", "d"),
  },
  // Vård — a heart, and a pulse across it.
  care: {
    svg:
      heart(32, 31, 27, "#ec6470", "#d2465a") +
      l("M9 31h12.5l4.5-10 7 19 5-13 3 4H55", "#ffffff", 3.2),
  },
  // Kommun — a town hall: a pediment on four columns, and a pennant.
  civic: {
    svg:
      l("M32 13V3", "#7b2d3b", 1.8) +
      p("M32.5 2.5l10 3.3-10 3.4Z", "#d9a441") +
      p("M31 11.3a2 2 0 0 1 2 0L58 23a1.5 1.5 0 0 1-.7 2.8H6.7A1.5 1.5 0 0 1 6 23Z", "#8c3445") +
      p("M32 11a2 2 0 0 1 1 .3L58 23a1.5 1.5 0 0 1-.7 2.8H45Z", "#6d2333", "t") +
      circle(32, 19.3, 2.9, "#f3e3d2") +
      rect(9, 25.5, 46, 4.5, 0.8, "#e3cbb6") +
      [12, 23, 34, 45].map((x) => rect(x, 30, 7, 19, 0, "#f0dfce") + rect(x + 4.2, 30, 2.8, 19, 0, "#d3b59c", "t")).join("") +
      rect(8, 49, 48, 4.7, 0.8, "#c99f84") +
      rect(4, 53.7, 56, 5.3, 0.8, "#8c3445"),
  },
  // Minimal — a clock, at ten past ten.
  minimal: {
    svg:
      circle(32, 32, 27, "#111111") +
      circle(32, 32, 23.4, "#ffffff") +
      l("M32 12.5V16M32 48v3.5M12.5 32H16M48 32h3.5", "#9a9a9a", 1.8) +
      l("M32 32l-8.5-7.5", "#111111", 3) +
      l("M32 32l12.5-9.5", "#111111", 2.2) +
      circle(32, 32, 2.6, "#111111", "d"),
  },
  // Lekfull — a smiling sun.
  playful: { svg: sun(32, 32, 16) },
};

export default function ThemeIllustration({ theme }: { theme: string }) {
  const drawing = DRAWINGS[theme];
  // A style added later without a drawing gets none, rather than another
  // style's — a paper plane on a meadow is a mistake, not a default.
  if (!drawing) return null;
  const box = drawing.wide ? "0 0 88 64" : "0 0 64 64";
  return (
    <>
      <svg
        className={drawing.wide ? "sheet-illo wide" : "sheet-illo"}
        viewBox={box}
        aria-hidden
        focusable="false"
        dangerouslySetInnerHTML={{ __html: drawing.svg }}
      />
      {drawing.left && (
        <svg
          className="sheet-illo wide left"
          viewBox={box}
          aria-hidden
          focusable="false"
          dangerouslySetInnerHTML={{ __html: drawing.left }}
        />
      )}
    </>
  );
}
