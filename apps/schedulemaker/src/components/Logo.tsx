// The mark: a school day, drawn the way the sheet draws one.
//
// Three columns of lessons. The morning ones start together and end at
// different times; a band across for lunch; the afternoon ones start together
// again and end at different times. That is the proportional grid this app
// prints, reduced to eight shapes — which is why it is this and not a tick or
// a calendar page, both of which say "some app with dates in it".
//
// The tile is the site's own colour (--brand in globals.css, here as the two
// ends of a slant from light to dark), the lessons are white with one each in
// yellow, pink and green, and the band is white let through. Until 5 Dec 2026
// the tile was the black of the page's button and the lessons were the sheet's
// pale tints; the owner found it dull, beside a name set in black Segoe UI.
// Kept in step with src/app/icon.svg, which is the same drawing as a file so
// Next can serve it as the favicon, and with apple-icon.png, which is the same
// again with square corners.

import { useId } from "react";

const COLS = [6, 13.33, 20.67];
const COL_W = 5.33;
const MORNING: [number, number][] = [[6, 13], [6, 10.5], [6, 14]];
const AFTERNOON: [number, number][] = [[18, 26], [18, 23], [18, 21]];
const TINTS = ["#ffffff", "#ffd84d", "#ffffff", "#ff9ec2", "#ffffff", "#8ef0c0"];

export function LogoMark({ size = 28 }: { size?: number }) {
  // Two marks can be on one page, and a gradient is found by its id.
  const tile = useId();
  return (
    <svg
      className="logo-mark"
      width={size}
      height={size}
      viewBox="0 0 32 32"
      aria-hidden
      focusable="false"
    >
      <defs>
        <linearGradient id={tile} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#6657f5" />
          <stop offset="1" stopColor="#3b2fc4" />
        </linearGradient>
      </defs>
      <rect width="32" height="32" rx="8" fill={`url(#${tile})`} />
      <rect x="6" y="15" width="20" height="2" rx="1" fill="#ffffff" fillOpacity="0.4" />
      {COLS.map((x, i) => (
        <g key={x}>
          <rect x={x} y={MORNING[i][0]} width={COL_W} height={MORNING[i][1] - MORNING[i][0]} rx="1.4" fill={TINTS[i]} />
          <rect x={x} y={AFTERNOON[i][0]} width={COL_W} height={AFTERNOON[i][1] - AFTERNOON[i][0]} rx="1.4" fill={TINTS[i + 3]} />
        </g>
      ))}
    </svg>
  );
}

/** The name, as a word to say or to put in a label. */
export const SITE_NAME = "Fixa schemat";

/** The name, set as a name: two words, the second in the site's colour. */
export function Wordmark() {
  return (
    <span className="wordmark">
      Fixa <span className="wordmark-2">schemat</span>
    </span>
  );
}
