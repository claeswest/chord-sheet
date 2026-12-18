import { randomBytes } from "node:crypto";
import type Stripe from "stripe";
import { prisma } from "@/lib/prisma";
import { getStripe } from "@/lib/stripe";
import { logActivity } from "@/lib/activity";
import { SITE_URL } from "@/lib/site";
import { placeOrder, splitName } from "@/lib/gelato";
import { cleanState, type SheetState } from "@/lib/sheetState";
import { NOTEBOOK_PAGES, KEEP_DAYS, readSelection, isPosterSize, POSTER_COUNTRIES, kronor, orientationOf, posterPaper, type Kind, type selection } from "@/lib/posters";

// A poster order, from the press on "Till betalning" to Gelato's printer.
//
//   start()  — a row with the schedule in it, and a Stripe Checkout to pay.
//   fulfil() — when Stripe says it is paid: the address is read from Stripe
//              and the order placed at Gelato. Called by the Stripe webhook
//              and by the thank-you page, whichever comes first; it is safe
//              to call twice and only ever places one order.
//
// What is kept: the schedule, until the poster has been sent (then deleted
// by the Gelato webhook, or after KEEP_DAYS by `forgetOld`). The buyer's name
// and address are not kept here at all — they are at Stripe, which needs them
// for the receipt, and at Gelato, which needs them to post the poster.

/**
 * Move an order from one status to the next, if it is still in the first.
 * True for the one caller that moved it.
 *
 * update() with the status in `where`, not updateMany(): the Neon HTTP driver
 * cannot run transactions and Prisma makes updateMany one (see the note in
 * lib/scheduleDb.ts). Finding nothing is Prisma's P2025, which here means
 * somebody else moved it first.
 */
async function move(id: string, from: string, data: Record<string, unknown>): Promise<boolean> {
  try {
    await prisma.posterOrder.update({ where: { id, status: from }, data });
    return true;
  } catch (e) {
    if (typeof e === "object" && e !== null && (e as { code?: string }).code === "P2025") return false;
    throw e;
  }
}

/** The print file's address. Gelato fetches it once the order is placed. */
export function fileUrl(token: string): string {
  return `${SITE_URL}/api/poster/file/${token}`;
}

export async function start(opts: {
  state: SheetState;
  item: NonNullable<ReturnType<typeof selection>>;
  userId: string | null;
  email: string | null;
  base: string;
}): Promise<string> {
  const { product, quantity, total, key } = opts.item;
  const paper = posterPaper(isPosterSize(product.size) ? product.size : "a4", opts.state.paper);
  const state: SheetState = { ...opts.state, paper };
  const order = await prisma.posterOrder.create({
    data: {
      token: randomBytes(24).toString("base64url"),
      userId: opts.userId,
      size: key,
      paper,
      amount: total,
      state: state as object,
    },
    select: { id: true },
  });

  const stripe = getStripe();
  const checkout = await stripe.checkout.sessions.create({
    mode: "payment",
    locale: "sv",
    line_items: [
      {
        quantity,
        price_data: {
          currency: "sek",
          unit_amount: product.price,
          // The price is what the buyer pays: VAT and delivery are in it.
          tax_behavior: "inclusive",
          product_data: {
            name: `Schemat – ${product.label}`,
            description: product.kind === "notebook" ? "Schemat på omslaget, linjerade sidor. Frakt ingår." : product.kind !== "poster" ? "Schemat trycks på framsidan. Frakt ingår." : `Tryckt på affischpapper, ${orientationOf(paper) === "portrait" ? "stående" : "liggande"}. Frakt ingår.`,
          },
        },
      },
    ],
    automatic_tax: { enabled: true },
    shipping_address_collection: { allowed_countries: [...POSTER_COUNTRIES] },
    phone_number_collection: { enabled: false },
    ...(opts.email ? { customer_email: opts.email } : {}),
    client_reference_id: order.id,
    metadata: { app: "schedulemaker", posterOrderId: order.id },
    payment_intent_data: { metadata: { app: "schedulemaker", posterOrderId: order.id } },
    success_url: `${opts.base}/affisch?klart={CHECKOUT_SESSION_ID}`,
    cancel_url: `${opts.base}/schema`,
  });
  if (!checkout.url) throw new Error("Stripe returned no address");
  await prisma.posterOrder.update({ where: { id: order.id }, data: { stripeSessionId: checkout.id } });
  await logActivity("poster_checkout", opts.userId, { size: key, amount: kronor(total) });
  return checkout.url;
}

export type Fulfilled =
  | { ok: true; size: string; status: string }
  | { ok: false; reason: "not-ours" | "unpaid" | "failed" };

/**
 * Turn a paid Checkout into an order at Gelato. Safe to call any number of
 * times, from anywhere: the row's status is the lock.
 *
 *   unpaid  → paid      once Stripe says the money is there
 *   paid    → sending   claimed by exactly one caller
 *   sending → sent      Gelato took the order
 *   sending → paid      it did not; the next call tries again
 *
 * Answers `failed` when Gelato would not take the order, so that the Stripe
 * webhook can answer with an error and Stripe sends it again later.
 */
export async function fulfil(sessionId: string): Promise<Fulfilled> {
  const stripe = getStripe();
  let session: Stripe.Checkout.Session;
  try {
    session = await stripe.checkout.sessions.retrieve(sessionId);
  } catch {
    return { ok: false, reason: "not-ours" };
  }
  const id = session.metadata?.posterOrderId;
  if (session.metadata?.app !== "schedulemaker" || !id) return { ok: false, reason: "not-ours" };
  const order = await prisma.posterOrder.findUnique({ where: { id } });
  if (!order || order.stripeSessionId !== session.id) return { ok: false, reason: "not-ours" };
  const size = order.size;
  const item = readSelection(size);
  if (!item) return { ok: false, reason: "failed" };

  if (session.payment_status !== "paid" && session.payment_status !== "no_payment_required") {
    return { ok: false, reason: "unpaid" };
  }
  if (order.status === "unpaid") {
    if (await move(id, "unpaid", { status: "paid", paidAt: new Date() })) await logActivity("poster_paid", order.userId, { size, amount: kronor(order.amount) });
  }

  // Only one caller gets past this.
  if (!(await move(id, "paid", { status: "sending" }))) {
    const now = await prisma.posterOrder.findUnique({ where: { id }, select: { status: true } });
    return { ok: true, size, status: now?.status ?? order.status };
  }

  try {
    const shipping = session.collected_information?.shipping_details;
    const email = session.customer_details?.email;
    if (!shipping?.address || !email) throw new Error("Stripe has no shipping address or email for the order");
    const a = shipping.address;
    const { product, quantity } = item;
    const placed = await placeOrder({
      reference: id,
      quantity,
      fit: product.kind !== "poster" && product.kind !== "notebook",
      pageCount: product.kind === "notebook" ? NOTEBOOK_PAGES : undefined,
      productUid: product.productUid[orientationOf(order.paper)],
      fileUrl: fileUrl(order.token),
      address: {
        ...splitName(shipping.name || session.customer_details?.name || ""),
        addressLine1: (a.line1 ?? "").slice(0, 35),
        ...(a.line2 ? { addressLine2: a.line2.slice(0, 35) } : {}),
        city: (a.city ?? "").slice(0, 30),
        postCode: (a.postal_code ?? "").slice(0, 15),
        country: a.country ?? "SE",
        email,
      },
    });
    await prisma.posterOrder.update({
      where: { id },
      data: { status: "sent", gelatoOrderId: placed.id, sentAt: new Date(), error: null },
    });
    await logActivity("poster_sent", order.userId, { size });
    return { ok: true, size, status: "sent" };
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    console.error(`[poster] order ${id} could not be placed: ${message}`);
    await prisma.posterOrder.update({
      where: { id },
      data: { status: "paid", error: message.slice(0, 300) },
    });
    return { ok: false, reason: "failed" };
  }
}

/** The schedule to print, while there is one to print. */
export async function printable(token: string): Promise<{ state: SheetState; kind: Kind } | null> {
  if (!/^[A-Za-z0-9_-]{20,64}$/.test(token)) return null;
  const order = await prisma.posterOrder.findUnique({
    where: { token },
    select: { size: true, state: true, status: true, createdAt: true },
  });
  if (!order || order.state === null) return null;
  // Not before it is paid for, and not after it is over.
  if (order.status === "unpaid") return null;
  if (Date.now() - order.createdAt.getTime() > KEEP_DAYS * 86_400_000) return null;
  const state = cleanState(order.state);
  const item = readSelection(order.size);
  return state && item ? { state, kind: item.product.kind } : null;
}

/**
 * Forget the schedules of orders older than KEEP_DAYS, and of unpaid orders
 * older than a day — a checkout that was left open is not going anywhere.
 * Run from the webhooks, which come often enough; nothing depends on it
 * running at any particular time.
 */
export async function forgetOld(): Promise<void> {
  // One statement, for the same reason as move().
  const keep = new Date(Date.now() - KEEP_DAYS * 86_400_000);
  const day = new Date(Date.now() - 86_400_000);
  await prisma.$executeRaw`
    UPDATE "PosterOrder" SET "state" = NULL, "updatedAt" = now()
    WHERE "state" IS NOT NULL
      AND ("createdAt" < ${keep} OR ("status" = 'unpaid' AND "createdAt" < ${day}))`;
}
