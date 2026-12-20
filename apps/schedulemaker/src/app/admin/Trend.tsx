// A small bar chart of one figure over the last days, for a stat card. One
// series in one colour, so no legend; each bar names its day and value when
// hovered, and the card's own text says what is counted.

const W = 140;
const H = 36;
const GAP = 2;

export function Trend({
  days,
  values,
  label,
  format = String,
}: {
  days: string[];
  values: number[];
  /** What a bar counts, for the hover text and screen readers. */
  label: string;
  format?: (n: number) => string;
}) {
  const max = Math.max(...values, 1);
  const bar = (W - GAP * (values.length - 1)) / values.length;
  const total = values.reduce((a, b) => a + b, 0);
  const short = (d: string) =>
    new Date(d + "T12:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
  return (
    <svg
      className="admin-trend"
      viewBox={`0 0 ${W} ${H}`}
      preserveAspectRatio="none"
      role="img"
      aria-label={`${label}, last ${values.length} days: ${format(total)} in all`}
    >
      {values.map((v, i) => {
        const h = v === 0 ? 2 : Math.max(4, (v / max) * H);
        return (
          <g key={days[i]}>
            {/* The whole column answers the hover, not just a short bar. */}
            <rect x={i * (bar + GAP)} y={0} width={bar} height={H} fill="transparent">
              <title>{`${short(days[i])}: ${format(v)} ${label}`}</title>
            </rect>
            <rect
              x={i * (bar + GAP)}
              y={H - h}
              width={bar}
              height={h}
              rx={Math.min(2, bar / 2)}
              className={v === 0 ? "admin-trend-zero" : i === values.length - 1 ? "admin-trend-today" : "admin-trend-bar"}
              pointerEvents="none"
            />
          </g>
        );
      })}
    </svg>
  );
}
