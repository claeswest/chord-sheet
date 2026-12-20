import { prisma } from "./prisma";

// Day by day, for the small charts on /admin: the last DAYS days in Swedish
// time, today last, with a zero for a day nothing happened. Counted by the
// database, one grouped query each, so a busy day costs no more than a quiet
// one. Null when it cannot be read: the overview then draws its figures
// without the charts rather than failing.

export const DAYS = 14;

export type Trends = {
  /** "2026-12-20", oldest first. */
  days: string[];
  people: number[];
  reads: number[];
  saved: number[];
  /** Print orders paid, in öre, by the day they were paid. */
  sales: number[];
};

type Row = { d: string; n: number };

/** DAYS whole days back: earlier than the first shown day began, so that day is whole. */
function start(): Date {
  return new Date(Date.now() - DAYS * 86_400_000);
}

function series(days: string[], rows: Row[]): number[] {
  const by = new Map(rows.map((r) => [r.d, Number(r.n)]));
  return days.map((d) => by.get(d) ?? 0);
}

export async function getTrends(): Promise<Trends | null> {
  const fmt = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/Stockholm" });
  const days = Array.from({ length: DAYS }, (_, i) => fmt.format(new Date(Date.now() - (DAYS - 1 - i) * 86_400_000)));
  const since = start();
  try {
    // createdAt is stored as UTC without a zone; read it as UTC, then as
    // Stockholm time, before cutting it into days.
    const [people, reads, saved, sales] = await Promise.all([
      prisma.$queryRaw<Row[]>`
        SELECT to_char(("createdAt" AT TIME ZONE 'UTC') AT TIME ZONE 'Europe/Stockholm', 'YYYY-MM-DD') AS d, count(*)::int AS n
        FROM "User" WHERE "createdAt" >= ${since} GROUP BY 1`,
      prisma.$queryRaw<Row[]>`
        SELECT to_char(("createdAt" AT TIME ZONE 'UTC') AT TIME ZONE 'Europe/Stockholm', 'YYYY-MM-DD') AS d, count(*)::int AS n
        FROM "ActivityLog" WHERE type = 'schedule_read' AND "createdAt" >= ${since} GROUP BY 1`,
      prisma.$queryRaw<Row[]>`
        SELECT to_char(("createdAt" AT TIME ZONE 'UTC') AT TIME ZONE 'Europe/Stockholm', 'YYYY-MM-DD') AS d, count(*)::int AS n
        FROM "Schedule" WHERE "createdAt" >= ${since} GROUP BY 1`,
      prisma.$queryRaw<Row[]>`
        SELECT to_char(("paidAt" AT TIME ZONE 'UTC') AT TIME ZONE 'Europe/Stockholm', 'YYYY-MM-DD') AS d, sum(amount)::int AS n
        FROM "PosterOrder" WHERE "paidAt" >= ${since} GROUP BY 1`,
    ]);
    return {
      days,
      people: series(days, people),
      reads: series(days, reads),
      saved: series(days, saved),
      sales: series(days, sales),
    };
  } catch (e) {
    console.error(`[admin] trends: ${e instanceof Error ? e.message : String(e)}`);
    return null;
  }
}
