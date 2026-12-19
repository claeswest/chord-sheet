// How /admin words things: dates, billing, and the events in the activity log.
//
// In one file because the same event is described on three pages — the feed,
// a person's timeline, and the overview — and three wordings for one event is
// how an admin panel starts to lie.
//
// In English, like the other two apps' admin pages and unlike the rest of
// this app: it is read by whoever runs the three products, not by a parent.

import { cancellationPending } from "@clavos/core/billing";

/** The owner's clock, not the server's: Vercel runs on UTC. */
const TZ = "Europe/Stockholm";

export const day = (d: Date) =>
  d.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: TZ });

export const when = (d: Date) =>
  d.toLocaleString("en-GB", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: TZ,
  });

/** "3 days ago". Past a month the date itself says more than a count does. */
export function ago(d: Date, now = new Date()): string {
  const minutes = Math.floor((now.getTime() - d.getTime()) / 60_000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.floor(hours / 24);
  if (days < 31) return `${days} day${days === 1 ? "" : "s"} ago`;
  return day(d);
}

/**
 * What a row's billing means, in words rather than four columns.
 *
 * `granted` is Plus through the PLUS_EMAILS setting: nobody pays for it, and
 * a list that called it "Paying" would count the owner as a customer.
 */
export function billingLabel(u: {
  plan: string;
  status: string | null;
  cancelAt: Date | null;
  periodEnd: Date | null;
  granted?: boolean;
}): string {
  if (u.plan !== "plus") return u.granted ? "Plus, given" : "Free";
  if (cancellationPending(u.cancelAt)) return `Plus · leaving ${day(u.cancelAt!)}`;
  if (u.status === "active" || u.status === "trialing") {
    return `Plus · renews ${u.periodEnd ? day(u.periodEnd) : "?"}`;
  }
  if (u.status === "past_due" || u.status === "unpaid") return "Plus · payment failed";
  return `Plus · ${u.status ?? "?"}`;
}

/** Reads better than the raw event name. */
export const EVENT_LABELS: Record<string, string> = {
  account_created: "Signed up",
  login: "Signed in",
  schedule_read: "Read a schedule",
  schedule_saved: "Saved a schedule",
  schedule_copied: "Copied a schedule",
  schedule_deleted: "Deleted a schedule",
  link_created: "Made a live link",
  link_removed: "Withdrew a live link",
  plus_interest: "Asked about Plus",
  checkout_started: "Went to checkout",
  sub_started: "Subscribed",
  sub_changed: "Subscription changed",
  sub_ended: "Subscription ended",
  poster_checkout: "Went to pay for a poster",
  poster_paid: "Paid for a poster",
  poster_sent: "Poster sent to Gelato",
  poster_shipped: "Poster shipped",
  poster_failed: "Poster order failed",
  poster_canceled: "Poster order canceled",
};

export const eventLabel = (type: string) => EVENT_LABELS[type] ?? type;

/** The one-line summary worth showing beside an event. Numbers and labels only. */
export function eventDetail(type: string, meta: unknown): string {
  const m = (meta ?? {}) as Record<string, unknown>;
  if (type === "schedule_saved") {
    const lessons = typeof m.lessons === "number" ? `${m.lessons} lessons` : "";
    return [m.new === true ? "new" : m.new === false ? "again" : "", lessons].filter(Boolean).join(" · ");
  }
  if (type === "schedule_read") {
    const lessons = typeof m.lessons === "number" ? `${m.lessons} lessons` : "";
    return [m.from === "text" ? "from text" : m.from === "picture" ? "from a picture" : "", lessons].filter(Boolean).join(" · ");
  }
  if (type.startsWith("poster_")) {
    return [typeof m.size === "string" ? m.size.toUpperCase() : "", typeof m.amount === "string" ? m.amount : ""].filter(Boolean).join(" · ");
  }
  if (type.startsWith("sub_")) {
    return [m.event, m.status, m.reason].filter((v) => typeof v === "string" && v).join(" · ");
  }
  return "";
}
