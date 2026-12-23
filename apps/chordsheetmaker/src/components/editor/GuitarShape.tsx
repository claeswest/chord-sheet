import type { Shape } from "@/lib/chordTheory";

const LEFT = 16, TOP = 16, STRING = 12, FRET = 17, ROWS = 4;

/** Where the fingers go, drawn as in any songbook. Takes the colour of the text around it. */
export default function GuitarShape({ shape, label, className = "" }: { shape: Shape | null; label?: string; className?: string }) {
  const pressed = (shape ?? []).filter((f): f is number => !!f);
  const top = Math.max(0, ...pressed);
  // From the nut when it all fits there, else from the lowest finger.
  const from = top <= ROWS ? 1 : Math.min(...pressed);
  const x = (string: number) => LEFT + string * STRING;
  const right = x(5);
  return (
    <svg viewBox="0 0 88 90" className={className} role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true}>
      <g stroke="currentColor" strokeOpacity="0.45" strokeWidth="1">
        {[0, 1, 2, 3, 4, 5].map((s) => <line key={s} x1={x(s)} x2={x(s)} y1={TOP} y2={TOP + ROWS * FRET} />)}
        {[0, 1, 2, 3, 4].map((r) => <line key={r} x1={LEFT} x2={right} y1={TOP + r * FRET} y2={TOP + r * FRET} />)}
      </g>
      {from === 1
        ? <line x1={LEFT - 0.5} x2={right + 0.5} y1={TOP - 1} y2={TOP - 1} stroke="currentColor" strokeWidth="3" />
        : <text x={LEFT - 6} y={TOP + FRET / 2 + 3.5} textAnchor="end" fontSize="10" fontWeight="600" fill="currentColor">{from}</text>}
      {shape?.map((f, s) => f ? (
        <circle key={s} cx={x(s)} cy={TOP + (f - from + 0.5) * FRET} r="4.6" fill="currentColor" />
      ) : f === 0 ? (
        <circle key={s} cx={x(s)} cy={TOP - 8} r="2.7" fill="none" stroke="currentColor" strokeWidth="1.2" />
      ) : (
        <path key={s} d={`M${x(s) - 2.5} ${TOP - 10.5}l5 5m0-5l-5 5`} stroke="currentColor" strokeWidth="1.2" strokeOpacity="0.75" />
      ))}
    </svg>
  );
}
