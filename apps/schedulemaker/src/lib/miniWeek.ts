// A saved schedule's week as a picture the size of a card: which boxes there
// are, how high up and how tall, and in what colour. No names, no subjects and
// no times in the answer — a box is four percentages and a colour.
//
// Drawn from the times, as the sheet is, so a long lesson is a tall box and a
// day that ends early ends early. Worked out on the server (scheduleDb.ts), so
// that the list does not have to be sent every schedule in it.

/** A lesson as stored: what it says, and whether it has been set aside. */
export type MiniLesson = { start: string; end: string; subject: string; hidden?: boolean };

/** One box. Percentages of its day's column. `color` null: a break, or a slot with a choice in it. */
export type MiniBox = { top: number; height: number; left: number; width: number; color: string | null };

const MAX_DAYS = 7;
const MAX_LESSONS = 30;

/** Minutes since midnight. Only to place a box: what the sheet prints is never worked out. */
function minutes(time: string): number | null {
  const m = /^\s*(\d{1,2})[:.]?(\d{2})\s*$/.exec(time);
  if (!m) return null;
  const n = Number(m[1]) * 60 + Number(m[2]);
  return n < 24 * 60 ? n : null;
}

const round = (n: number) => Math.round(n * 10) / 10;

export function miniWeek(
  days: MiniLesson[][],
  colorOf: (subject: string) => string | null,
): MiniBox[][] {
  // One box for each slot. Several lessons with the same times are a choice
  // ("Bild" and "Svenska" side by side), which the sheet draws as one pale box.
  const slots = days.slice(0, MAX_DAYS).map((lessons) => {
    const seen = new Map<string, { from: number; to: number; color: string | null }>();
    for (const l of lessons.filter((x) => !x.hidden).slice(0, MAX_LESSONS)) {
      const from = minutes(l.start);
      const to = minutes(l.end);
      if (from === null || to === null || to <= from) continue;
      const key = `${from}-${to}`;
      const color = colorOf(l.subject);
      const same = seen.get(key);
      if (!same) seen.set(key, { from, to, color });
      else if (same.color !== color) same.color = null;
    }
    return [...seen.values()].sort((a, b) => a.from - b.from || b.to - a.to);
  });

  const all = slots.flat();
  // A sheet without clock times ("Pass 1") still has an order to show.
  if (all.length === 0) {
    const most = Math.max(1, ...days.map((d) => Math.min(d.length, 8)));
    return days.slice(0, MAX_DAYS).map((lessons) =>
      lessons
        .filter((l) => !l.hidden)
        .slice(0, 8)
        .map((l, i) => ({
          top: round((i * 100) / most),
          height: round(100 / most),
          left: 0,
          width: 100,
          color: colorOf(l.subject),
        })),
    );
  }

  const start = Math.min(...all.map((s) => s.from));
  const span = Math.max(...all.map((s) => s.to)) - start;

  return slots.map((day) => {
    const boxes: MiniBox[] = [];
    // Lessons that overlap without being the same slot stand side by side.
    let group: { from: number; to: number; color: string | null; lane: number }[] = [];
    let until = -1;
    const flush = () => {
      const lanes = Math.max(1, ...group.map((g) => g.lane + 1));
      for (const g of group) {
        boxes.push({
          top: round(((g.from - start) * 100) / span),
          height: round(((g.to - g.from) * 100) / span),
          left: round((g.lane * 100) / lanes),
          width: round(100 / lanes),
          color: g.color,
        });
      }
      group = [];
    };
    for (const s of day) {
      if (s.from >= until) flush();
      const taken = new Set(group.filter((g) => g.to > s.from).map((g) => g.lane));
      let lane = 0;
      while (taken.has(lane)) lane++;
      group.push({ ...s, lane });
      until = Math.max(until, s.to);
    }
    flush();
    return boxes;
  });
}
