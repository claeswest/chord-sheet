// The numbers behind /admin.
//
// Separate counts rather than one clever aggregate: the Neon HTTP driver
// cannot run transactions, and a pile of independent COUNTs is both safe under
// it and readable. At this size the query count is not the problem worth
// solving.
//
// Everything here reads across all accounts, which is exactly why every page
// that calls it starts with requireAdmin() (lib/admin.ts). Nothing in this
// file checks permissions itself — keep it that way, so there is one check to
// get right rather than one per query.
//
// ── What this file must not read ─────────────────────────────────────────────
// A schedule's `state`, `title` and `detail`. Those are the schedule: a
// child's name, a class, a school, the teachers. The privacy page says a
// stored schedule is shown to nobody but its owner, with one exception the
// owner makes themself (the live link, lib/linkDb.ts), and an admin page that
// listed "Annas schema, 3B, Solgläntanskolan" would be a second exception
// nobody was told about. So schedules appear here as counts and dates only.
// The recipe app's admin opens people's recipes; this one deliberately has no
// equivalent. If that ever changes, app/integritet/page.tsx changes first.
// ─────────────────────────────────────────────────────────────────────────────

import { prisma } from "./prisma";
import type { Prisma } from "@/generated/prisma";

const DAY = 86_400_000;

/** The addresses given Plus through the PLUS_EMAILS setting (see lib/plans.ts). */
function grantedEmails(): string[] {
  return (process.env.PLUS_EMAILS ?? "")
    .split(",")
    .map((s) => s.trim().toLowerCase())
    .filter(Boolean);
}
const isGranted = (email: string) => grantedEmails().includes(email.trim().toLowerCase());

export type Overview = {
  users: { total: number; last7: number; last30: number; withSchedule: number };
  schedules: { total: number; last7: number; linked: number };
  /** Subscriptions, as the User table has them. `given` is Plus nobody pays for. */
  plus: { paying: number; leaving: number; failing: number; given: number };
  /** Different people who pressed the button asking to be told about Plus. */
  interested: number;
  /** Schedules read from a picture or a text, by anyone, signed in or not. */
  reads: { total: number; last7: number };
};

export async function getOverview(): Promise<Overview> {
  const since = (days: number) => ({ gte: new Date(Date.now() - days * DAY) });
  const now = new Date();

  const [users, last7, last30, withSchedule, schedules, schedules7, linked, paying, leaving, failing, asked, everyone, reads, reads7] =
    await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { createdAt: since(7) } }),
      prisma.user.count({ where: { createdAt: since(30) } }),
      prisma.user.count({ where: { schedules: { some: {} } } }),
      prisma.schedule.count(),
      prisma.schedule.count({ where: { createdAt: since(7) } }),
      prisma.sharedLink.count(),
      prisma.user.count({
        where: { plan: "plus", stripeSubscriptionStatus: { in: ["active", "trialing"] } },
      }),
      // A date still ahead. One that has passed belongs to a subscription that
      // already ended.
      prisma.user.count({ where: { stripeCancelAt: { gt: now } } }),
      prisma.user.count({ where: { stripeSubscriptionStatus: { in: ["past_due", "unpaid"] } } }),
      prisma.activityLog.groupBy({ by: ["userId"], where: { type: "plus_interest" } }),
      // Only when there is a list to match against, and then only addresses.
      grantedEmails().length ? prisma.user.findMany({ select: { email: true } }) : Promise.resolve([]),
      prisma.activityLog.count({ where: { type: "schedule_read" } }),
      prisma.activityLog.count({ where: { type: "schedule_read", createdAt: since(7) } }),
    ]);

  return {
    users: { total: users, last7, last30, withSchedule },
    schedules: { total: schedules, last7: schedules7, linked },
    plus: { paying, leaving, failing, given: everyone.filter((u) => isGranted(u.email)).length },
    interested: asked.filter((r) => r.userId).length,
    reads: { total: reads, last7: reads7 },
  };
}

// ── When someone was last here ───────────────────────────────────────────────
//
// Nothing stores it, so it is read from three things that move when a person
// uses the product, and the latest one wins:
//
//   - their newest session. A session lasts SESSION_DAYS and is pushed forward
//     as it is used, so its expiry minus that is roughly the last visit;
//   - the newest thing they did that the activity log records;
//   - the newest save of a schedule.

/** NextAuth's default session lifetime; lib/auth.ts doesn't set another. */
const SESSION_DAYS = 30;

/** Rows the person did not cause: Stripe's webhook writes to someone's log on its own. */
const NOT_THEIR_OWN = [{ type: { startsWith: "sub_" } }];

function latest(...dates: (Date | null | undefined)[]): Date | null {
  const times = dates.filter((d): d is Date => d instanceof Date).map((d) => d.getTime());
  // Never in the future: a session's expiry is an estimate, not a timestamp.
  return times.length ? new Date(Math.min(Math.max(...times), Date.now())) : null;
}

const sessionSeen = (expires: Date | undefined) =>
  expires ? new Date(expires.getTime() - SESSION_DAYS * DAY) : null;

/** The newest logged action of each person the filter matches, in one query. */
async function lastOwnAction(where: Prisma.ActivityLogWhereInput): Promise<Map<string, Date>> {
  const rows = await prisma.activityLog.groupBy({
    by: ["userId"],
    where: { AND: [where, { NOT: NOT_THEIR_OWN }] },
    _max: { createdAt: true },
  });
  const map = new Map<string, Date>();
  for (const r of rows) if (r.userId && r._max.createdAt) map.set(r.userId, r._max.createdAt);
  return map;
}

// ── The list of people ───────────────────────────────────────────────────────

export const SORTS = ["joined", "active", "schedules"] as const;
export type Sort = (typeof SORTS)[number];

export const SHOWS = ["all", "plus", "interested", "empty"] as const;
export type Show = (typeof SHOWS)[number];

/** Each filter as a question the User table can answer. */
function showing(show: Show): Prisma.UserWhereInput {
  switch (show) {
    case "plus":
      return { plan: "plus" };
    case "interested":
      return { activities: { some: { type: "plus_interest" } } };
    case "empty":
      return { schedules: { none: {} } };
    default:
      return {};
  }
}

const LIST_SELECT = {
  id: true,
  email: true,
  name: true,
  plan: true,
  stripeSubscriptionStatus: true,
  stripeCancelAt: true,
  stripeCurrentPeriodEnd: true,
  createdAt: true,
  _count: { select: { schedules: true } },
  schedules: { orderBy: { updatedAt: "desc" }, take: 1, select: { updatedAt: true } },
  sessions: { orderBy: { expires: "desc" }, take: 1, select: { expires: true } },
} satisfies Prisma.UserSelect;

type ListRow = Prisma.UserGetPayload<{ select: typeof LIST_SELECT }>;

export type AdminUser = {
  id: string;
  email: string;
  name: string | null;
  plan: string;
  status: string | null;
  cancelAt: Date | null;
  periodEnd: Date | null;
  /** On Plus through PLUS_EMAILS, not through a subscription. */
  granted: boolean;
  createdAt: Date;
  schedules: number;
  lastActive: Date | null;
};

export type UserPage = { users: AdminUser[]; total: number; page: number; pages: number };

const asAdminUser = (u: ListRow, lastActive: Date | null): AdminUser => ({
  id: u.id,
  email: u.email,
  name: u.name,
  plan: u.plan,
  status: u.stripeSubscriptionStatus,
  cancelAt: u.stripeCancelAt,
  periodEnd: u.stripeCurrentPeriodEnd,
  granted: isGranted(u.email),
  createdAt: u.createdAt,
  schedules: u._count.schedules,
  lastActive,
});

/** The people: searchable, filtered, sorted and paged. */
export async function findUsers(opts: {
  query?: string;
  page?: number;
  sort?: Sort;
  show?: Show;
  perPage?: number;
}): Promise<UserPage> {
  const { sort = "joined", show = "all", perPage = 25 } = opts;
  const q = (opts.query ?? "").trim();
  const where: Prisma.UserWhereInput = {
    AND: [
      showing(show),
      q
        ? {
            OR: [
              { email: { contains: q, mode: "insensitive" } },
              { name: { contains: q, mode: "insensitive" } },
            ],
          }
        : {},
    ],
  };

  const total = await prisma.user.count({ where });
  const pages = Math.max(1, Math.ceil(total / perPage));
  const current = Math.min(Math.max(1, opts.page ?? 1), pages);
  const skip = (current - 1) * perPage;

  const acted = await lastOwnAction({ user: where });
  const seen = (u: ListRow) =>
    latest(sessionSeen(u.sessions[0]?.expires), acted.get(u.id), u.schedules[0]?.updatedAt);

  // Joined and schedules are things the database can sort by. Last active is
  // not — it is worked out from three tables — so for that order everyone
  // matching is dated first and the page is cut afterwards. Fine for
  // thousands of people; the day it isn't, store a lastSeenAt on User.
  let rows: ListRow[];
  if (sort === "active") {
    const everyone = await prisma.user.findMany({ where, select: LIST_SELECT });
    const at = (u: ListRow) => seen(u)?.getTime() ?? 0;
    rows = everyone
      .sort((a, b) => at(b) - at(a) || b.createdAt.getTime() - a.createdAt.getTime())
      .slice(skip, skip + perPage);
  } else {
    rows = await prisma.user.findMany({
      where,
      orderBy:
        sort === "schedules"
          ? [{ schedules: { _count: "desc" } }, { createdAt: "desc" }]
          : { createdAt: "desc" },
      skip,
      take: perPage,
      select: LIST_SELECT,
    });
  }

  return { total, page: current, pages, users: rows.map((u) => asAdminUser(u, seen(u))) };
}

/** The newest accounts, for the overview. */
export async function recentUsers(take: number): Promise<AdminUser[]> {
  return (await findUsers({ perPage: take })).users;
}

// ── Who needs attention ──────────────────────────────────────────────────────
//
// The overview's short lists: the handful of people for whom today is a better
// day to do something than next week.

export type Person = { id: string; name: string | null; email: string };

export type Attention = {
  /** The last payment did not go through. */
  paymentProblems: (Person & { status: string })[];
  /** Cancelled, access still running. Soonest first. */
  leaving: (Person & { at: Date })[];
  /** Pressed "tell me about Plus" and is not on Plus. Newest first. */
  interested: (Person & { at: Date })[];
  /** Signed up between a day and QUIET_DAYS ago and has saved nothing. */
  neverStarted: (Person & { joined: Date })[];
};

const QUIET_DAYS = 14;
const PERSON = { id: true, name: true, email: true } as const;

export async function getAttention(): Promise<Attention> {
  const now = new Date();

  const [problems, leaving, asked, neverStarted] = await Promise.all([
    prisma.user.findMany({
      where: { stripeSubscriptionStatus: { in: ["past_due", "unpaid", "incomplete"] } },
      select: { ...PERSON, stripeSubscriptionStatus: true },
    }),
    prisma.user.findMany({
      where: { stripeCancelAt: { gt: now } },
      orderBy: { stripeCancelAt: "asc" },
      select: { ...PERSON, stripeCancelAt: true },
    }),
    // The row that is kept so that someone can be written to (see the privacy
    // page). One per person: the route logs it once.
    prisma.activityLog.findMany({
      where: { type: "plus_interest", user: { plan: { not: "plus" } } },
      orderBy: { createdAt: "desc" },
      take: 50,
      select: { createdAt: true, user: { select: PERSON } },
    }),
    prisma.user.findMany({
      where: {
        // Not the last day: someone who signed up an hour ago has not failed
        // to start, they have not had the evening yet.
        createdAt: { gt: new Date(now.getTime() - QUIET_DAYS * DAY), lt: new Date(now.getTime() - DAY) },
        schedules: { none: {} },
      },
      orderBy: { createdAt: "desc" },
      select: { ...PERSON, createdAt: true },
    }),
  ]);

  const seen = new Set<string>();
  return {
    paymentProblems: problems.map((u) => ({ ...u, status: u.stripeSubscriptionStatus ?? "" })),
    leaving: leaving.map((u) => ({ ...u, at: u.stripeCancelAt! })),
    interested: asked
      .filter((r) => r.user && !isGranted(r.user.email) && !seen.has(r.user.id) && seen.add(r.user.id))
      .map((r) => ({ ...r.user!, at: r.createdAt })),
    neverStarted: neverStarted.map((u) => ({ ...u, joined: u.createdAt })),
  };
}

// ── One person ───────────────────────────────────────────────────────────────

export type ActivityRow = { id: string; type: string; meta: unknown; createdAt: Date };

export type AdminUserDetail = AdminUser & {
  /** How they sign in: "google", or nothing for an address-and-link account. */
  providers: string[];
  links: number;
  hasStripeCustomer: boolean;
  /**
   * Their saved schedules as dates and a flag — see the note at the top of
   * this file for why there is no name, class or school here.
   */
  scheduleList: { createdAt: Date; updatedAt: Date; linked: boolean }[];
  timeline: ActivityRow[];
};

export async function getAdminUser(id: string): Promise<AdminUserDetail | null> {
  const user = await prisma.user.findUnique({
    where: { id },
    select: {
      ...LIST_SELECT,
      stripeCustomerId: true,
      accounts: { select: { provider: true } },
    },
  });
  if (!user) return null;

  const [scheduleList, timeline, acted] = await Promise.all([
    prisma.schedule.findMany({
      where: { userId: id },
      orderBy: { updatedAt: "desc" },
      // Deliberately nothing else. See the note at the top of this file.
      select: { createdAt: true, updatedAt: true, link: { select: { createdAt: true } } },
    }),
    prisma.activityLog.findMany({
      where: { userId: id },
      orderBy: { createdAt: "desc" },
      take: 100,
      select: { id: true, type: true, meta: true, createdAt: true },
    }),
    lastOwnAction({ userId: id }),
  ]);

  const lastActive = latest(
    sessionSeen(user.sessions[0]?.expires),
    acted.get(id),
    user.schedules[0]?.updatedAt,
  );

  return {
    ...asAdminUser(user, lastActive),
    providers: user.accounts.map((a) => a.provider),
    links: scheduleList.filter((s) => s.link).length,
    hasStripeCustomer: Boolean(user.stripeCustomerId),
    scheduleList: scheduleList.map((s) => ({
      createdAt: s.createdAt,
      updatedAt: s.updatedAt,
      linked: Boolean(s.link),
    })),
    timeline,
  };
}

// ── The activity log ─────────────────────────────────────────────────────────

/** How many times each kind of thing has happened, most first. */
export async function activityTotals(): Promise<{ type: string; count: number }[]> {
  const rows = await prisma.activityLog.groupBy({ by: ["type"], _count: { _all: true } });
  return rows.map((r) => ({ type: r.type, count: r._count._all })).sort((a, b) => b.count - a.count);
}

export async function recentActivity(
  take: number,
  type?: string,
): Promise<(ActivityRow & { userId: string | null; email: string | null })[]> {
  const rows = await prisma.activityLog.findMany({
    where: type ? { type } : undefined,
    orderBy: { createdAt: "desc" },
    take,
    select: {
      id: true,
      type: true,
      meta: true,
      createdAt: true,
      userId: true,
      user: { select: { email: true } },
    },
  });
  return rows.map(({ user, ...r }) => ({ ...r, email: user?.email ?? null }));
}

// ── Posters ──────────────────────────────────────────────────────────────────
//
// The poster orders (lib/posterOrders.ts), newest first, with what each one is
// doing. Null when the table is not there yet: it is created by hand in each
// database (prisma db push), and the admin page must not break before it is.

export type PosterRow = {
  id: string;
  size: string;
  paper: string;
  amount: number;
  status: string;
  trackingUrl: string | null;
  error: string | null;
  createdAt: Date;
  paidAt: Date | null;
  sentAt: Date | null;
};

export type Posters = {
  /** Paid for, whatever happened next. */
  paid: number;
  paid7: number;
  /** Paid, and not taken by Gelato a quarter of an hour later: needs a look. */
  stuck: PosterRow[];
  recent: PosterRow[];
};

const POSTER_FIELDS = {
  id: true,
  size: true,
  paper: true,
  amount: true,
  status: true,
  trackingUrl: true,
  error: true,
  createdAt: true,
  paidAt: true,
  sentAt: true,
} as const;

export async function getPosters(): Promise<Posters | null> {
  const since = (days: number) => ({ gte: new Date(Date.now() - days * DAY) });
  try {
    const [paid, paid7, stuck, recent] = await Promise.all([
      prisma.posterOrder.count({ where: { paidAt: { not: null } } }),
      prisma.posterOrder.count({ where: { paidAt: since(7) } }),
      prisma.posterOrder.findMany({
        where: {
          OR: [
            { status: { in: ["paid", "sending"] }, paidAt: { lt: new Date(Date.now() - 15 * 60_000) } },
            { status: { in: ["failed", "returned", "on_hold"] } },
          ],
        },
        orderBy: { createdAt: "desc" },
        take: 20,
        select: POSTER_FIELDS,
      }),
      prisma.posterOrder.findMany({
        where: { status: { notIn: ["unpaid", "preview", "discarding"] } },
        orderBy: { createdAt: "desc" },
        take: 15,
        select: POSTER_FIELDS,
      }),
    ]);
    return { paid, paid7, stuck, recent };
  } catch (e) {
    console.error(`[admin] posters: ${e instanceof Error ? e.message : String(e)}`);
    return null;
  }
}
