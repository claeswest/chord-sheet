import { prisma } from "./prisma";
import { getStripe } from "./stripe";

// Print orders for /admin: what was sold, where each order is, and which ones
// need the owner. Read-only, like the rest of the admin section.
//
// Two facts live outside the database. Whether a payment was refunded is
// Stripe's, and refunds are made in Stripe's dashboard, so it is asked of
// Stripe when the page is drawn: two list calls cover the last hundred
// checkouts and refunds, which is every order for a long while yet. Where an
// order is at the printer is Gelato's, and arrives by its webhook.

export type PosterRow = {
  id: string;
  size: string;
  paper: string;
  amount: number;
  status: string;
  trackingUrl: string | null;
  error: string | null;
  gelatoOrderId: string | null;
  createdAt: Date;
  paidAt: Date | null;
  sentAt: Date | null;
  /** From Stripe: the payment, for a link to it, and how much went back. */
  paymentIntent: string | null;
  refunded: number;
};

export type Stage = "waiting" | "printer" | "shipped" | "delivered" | "canceled" | "problem";

/**
 * Where an order is, in the few stages the owner cares about. Paid back in
 * full before it shipped, it is over, whatever was last heard from Gelato: a
 * draft deleted there sends no webhook, so the database still says sent.
 */
export function stageOf(o: { status: string; amount: number; refunded: number }): Stage {
  const stage = statusStage(o.status);
  if (o.amount > 0 && o.refunded >= o.amount && (stage === "waiting" || stage === "printer")) return "canceled";
  return stage;
}

function statusStage(status: string): Stage {
  if (status === "paid" || status === "sending") return "waiting";
  if (status === "shipped" || status === "in_transit") return "shipped";
  if (status === "delivered") return "delivered";
  if (status === "canceled") return "canceled";
  if (status === "failed" || status === "returned" || status === "on_hold") return "problem";
  return "printer";
}

export const STAGE_LABELS: Record<Stage, string> = {
  waiting: "Waiting for Gelato",
  printer: "At the printer",
  shipped: "On its way",
  delivered: "Delivered",
  canceled: "Cancelled",
  problem: "Problem",
};

/** Why an order needs the owner, or null if it does not. */
export function attentionFor(o: PosterRow, now = Date.now()): string | null {
  const stage = stageOf(o);
  if (stage === "waiting" && (o.paidAt?.getTime() ?? now) < now - 15 * 60_000) {
    return "Paid, but Gelato has not taken it. Stripe retries for three days; the error is Gelato's answer.";
  }
  if (stage === "problem") return `Gelato says ${o.status.replace("_", " ")}. Look in Gelato's dashboard.`;
  if (stage === "canceled" && o.refunded < o.amount) {
    return o.refunded > 0 ? "Cancelled, and only partly refunded." : "Cancelled, but the buyer has not been refunded. Refund in Stripe.";
  }
  return null;
}

const FIELDS = {
  id: true, size: true, paper: true, amount: true, status: true, trackingUrl: true, error: true,
  gelatoOrderId: true, createdAt: true, paidAt: true, sentAt: true,
} as const;

/** Payment and refunded amount per order id, or null without Stripe. */
async function payments(): Promise<Map<string, { paymentIntent: string | null; refunded: number }> | null> {
  if (!process.env.STRIPE_SECRET_KEY) return null;
  try {
    const stripe = getStripe();
    const [sessions, refunds] = await Promise.all([
      stripe.checkout.sessions.list({ limit: 100 }),
      stripe.refunds.list({ limit: 100 }),
    ]);
    const refunded = new Map<string, number>();
    for (const r of refunds.data) {
      const pi = typeof r.payment_intent === "string" ? r.payment_intent : r.payment_intent?.id;
      if (pi && (r.status === "succeeded" || r.status === "pending")) refunded.set(pi, (refunded.get(pi) ?? 0) + r.amount);
    }
    const byOrder = new Map<string, { paymentIntent: string | null; refunded: number }>();
    for (const s of sessions.data) {
      const id = s.metadata?.posterOrderId;
      if (!id) continue;
      const pi = typeof s.payment_intent === "string" ? s.payment_intent : s.payment_intent?.id ?? null;
      byOrder.set(id, { paymentIntent: pi, refunded: pi ? refunded.get(pi) ?? 0 : 0 });
    }
    return byOrder;
  } catch (e) {
    console.error(`[admin] stripe payments: ${e instanceof Error ? e.message : String(e)}`);
    return null;
  }
}

export type PosterSales = {
  orders: PosterRow[];
  /** Paid orders, whatever happened next, and in the last 7 days. */
  paid: number;
  paid7: number;
  /** What was taken, less what went back, with VAT, in öre. */
  sales: number;
  refunded: number;
  /** False when Stripe could not be asked: refunds are then unknown. */
  stripe: boolean;
  open: number;
  delivered: number;
  canceled: number;
};

/** The last `take` paid orders, with the figures over all of them. */
export async function getPosterSales(take = 100): Promise<PosterSales | null> {
  try {
    const [rows, paid, paid7, money] = await Promise.all([
      prisma.posterOrder.findMany({
        where: { paidAt: { not: null } },
        orderBy: { paidAt: "desc" },
        take,
        select: FIELDS,
      }),
      prisma.posterOrder.count({ where: { paidAt: { not: null } } }),
      prisma.posterOrder.count({ where: { paidAt: { gte: new Date(Date.now() - 7 * 86_400_000) } } }),
      prisma.posterOrder.aggregate({ where: { paidAt: { not: null } }, _sum: { amount: true } }),
    ]);
    const pay = await payments();
    const orders: PosterRow[] = rows.map(r => ({
      ...r,
      paymentIntent: pay?.get(r.id)?.paymentIntent ?? null,
      refunded: pay?.get(r.id)?.refunded ?? 0,
    }));
    const refunded = orders.reduce((sum, o) => sum + o.refunded, 0);
    const count = (stages: Stage[]) => orders.filter(o => stages.includes(stageOf(o))).length;
    return {
      orders, paid, paid7,
      sales: (money._sum.amount ?? 0) - refunded,
      refunded,
      stripe: pay !== null,
      open: count(["waiting", "printer", "shipped"]),
      delivered: count(["delivered"]),
      canceled: count(["canceled"]),
    };
  } catch (e) {
    console.error(`[admin] posters: ${e instanceof Error ? e.message : String(e)}`);
    return null;
  }
}
