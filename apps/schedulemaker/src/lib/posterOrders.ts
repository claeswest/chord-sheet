import { Prisma } from "@/generated/prisma";
import { createHmac, randomBytes } from "node:crypto";
import type Stripe from "stripe";
import { prisma } from "@/lib/prisma";
import { getStripe } from "@/lib/stripe";
import { logActivity } from "@/lib/activity";
import { SITE_URL } from "@/lib/site";
import { placeOrder, splitName, deleteDraft, inspectPrint, submitDraft } from "@/lib/gelato";
import { cleanState, type SheetState } from "@/lib/sheetState";
import { NOTEBOOK_PAGES, KEEP_DAYS, readCart, selection, POSTER_COUNTRIES, kronor, orientationOf, posterPaper, productPaper, type Kind, type Product, type priceCart } from "@/lib/posters";
import { isTextile } from "@/lib/textile";

// A preview is a Gelato draft. Only a verified, approved file can open Stripe.
// The paid webhook and the thank-you page race to submit that same draft.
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

/** Gelato fetches the print file to render the draft. */
export function fileUrl(token: string): string {
  return `${SITE_URL}/api/poster/file/${token}`;
}

type Cart = NonNullable<ReturnType<typeof priceCart>>;
const PREVIEW_MS = 30 * 60_000;

function printSpec(reference: string, paper: string, cart: Cart, token: string) {
  return {
    reference,
    lines: cart.items.map(({ product, quantity, orientation }, index) => ({
      quantity,
      productUid: product.productUid[orientation ?? orientationOf(paper)],
      back: product.back,
      fit: isTextile(product.kind),
      pageCount: product.kind === "notebook" ? NOTEBOOK_PAGES : undefined,
      fileUrl: fileUrl(index === 0 ? token : token + "." + index),
    })),
  };
}

function itemPaper(size: string, paper: string) {
  const product = selection(size)?.product;
  return product ? productPaper(product, paper) : posterPaper("a4", paper);
}

/** What Stripe's checkout says under each line. */
function lineDescription(product: Product, paper: string) {
  const way = orientationOf(paper) === "portrait" ? "stående" : "liggande";
  if (product.kind === "notebook") return "Schemat på omslaget, linjerade sidor. Frakt ingår.";
  if (product.kind === "hanger") return `Affisch med upphängare i trä, ${way}. Frakt ingår.`;
  if (product.kind === "canvas") return `Canvas på träram, ${way}. Frakt ingår.`;
  if (product.kind !== "poster") return `Schemat trycks på ${product.back ? "ryggen" : "framsidan"}. Frakt ingår.`;
  return `${product.frame ? "Inramad affisch" : "Tryckt på affischpapper"}, ${way}. Frakt ingår.`;
}

export async function beginPreview(input: SheetState | SheetState[], cart: Cart, userId: string | null) {
  const { key, total } = cart;
  if (Array.isArray(input) && input.length !== cart.items.length) throw new Error("Missing print data");
  const first = Array.isArray(input) ? input[0] : input;
  const paper = itemPaper(cart.items[0].product.size, cart.items[0].orientation ?? first.paper);
  // An unguessable preview handle, separate from the private print-file token.
  const id = randomBytes(24).toString("hex");
  const token = randomBytes(24).toString("base64url");
  await prisma.posterOrder.create({
    data: { id, token, userId, status: "preview", size: key, paper, amount: total, state: (Array.isArray(input) ? input : { ...input, paper }) as object },
  });
  const draft = await placeOrder({
    ...printSpec(id, paper, cart, token), draft: true,
    // Gelato requires a Swedish destination even before Stripe collects one.
    // Use the seller's address for previews. submitDraft replaces it before production.
    address: { firstName: "Fixa", lastName: "Schemat", addressLine1: "Safjällsgatan 31",
      city: "Mölndal", postCode: "43139", country: "SE", email: "preview@example.com" },
  });
  try {
    await prisma.posterOrder.update({ where: { id }, data: { gelatoOrderId: draft.id } });
  } catch (e) {
    await deleteDraft(draft.id).catch(() => {});
    throw e;
  }
  return id;
}

export async function review(id: string) {
  const order = await prisma.posterOrder.findUnique({ where: { id } });
  if (!order?.gelatoOrderId || order.status !== "preview" || !order.state ||
      Date.now() - order.createdAt.getTime() > PREVIEW_MS) return null;
  const item = readCart(order.size);
  if (!item || item.total !== order.amount) return null;
  const result = await inspectPrint(order.gelatoOrderId, printSpec(id, order.paper, item, order.token));
  if (result.type !== "draft") return null;
  const approval = result.images.every(Boolean) && result.fileId ? createHmac("sha256", order.token)
    .update(JSON.stringify([id, order.gelatoOrderId, result.fileId, order.size, order.amount]))
    .digest("hex") : null;
  return { order, item, approval, images: result.images, fileId: result.fileId };
}

export async function discardPreview(id: string) {
  if (!await move(id, "preview", { status: "discarding", state: Prisma.DbNull })) return;
  await removeDraft(id);
}

async function removeDraft(id: string) {
  const order = await prisma.posterOrder.findUnique({ where: { id } });
  if (order?.status !== "discarding") return;
  if (order.gelatoOrderId) await deleteDraft(order.gelatoOrderId);
  await prisma.posterOrder.delete({ where: { id, status: "discarding" } });
}

export async function start(id: string, approval: string, email: string | null, base: string) {
  const ready = await review(id);
  if (!ready?.approval || ready.approval !== approval) return null;
  const { order, fileId } = ready;
  const { items, total, key } = ready.item;
  const { paper } = order;
  const stripe = getStripe();
  if (!await move(id, "preview", { status: "unpaid" })) return null;
  const checkout = await stripe.checkout.sessions.create({
    mode: "payment",
    expires_at: Math.floor(order.createdAt.getTime() / 1000) + 7200,
    locale: "sv",
    line_items: items.map(({ product, quantity, orientation }) => ({
      quantity,
      price_data: {
        currency: "sek",
        unit_amount: product.price,
        // The price is what the buyer pays: VAT and delivery are in it.
        tax_behavior: "inclusive",
        product_data: {
          name: `Schemat – ${product.label}`,
          description: lineDescription(product, orientation ?? paper),
        },
      },
    })),
    automatic_tax: { enabled: true },
    shipping_address_collection: { allowed_countries: [...POSTER_COUNTRIES] },
    phone_number_collection: { enabled: false },
    ...(email ? { customer_email: email } : {}),
    client_reference_id: order.id,
    metadata: { app: "schedulemaker", posterOrderId: order.id, fileId },
    payment_intent_data: { metadata: { app: "schedulemaker", posterOrderId: order.id } },
    success_url: `${base}/affisch?klart={CHECKOUT_SESSION_ID}`,
    cancel_url: `${base}/schema`,
  }, { idempotencyKey: "print-" + id }).catch(async e => {
    await move(id, "unpaid", { status: "preview" });
    throw e;
  });
  if (!checkout.url) throw new Error("Stripe returned no address");
  await prisma.posterOrder.update({ where: { id: order.id }, data: { stripeSessionId: checkout.id } });
  await logActivity("poster_checkout", order.userId, { size: key, amount: kronor(total) });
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
  const item = readCart(size);
  if (!item) return { ok: false, reason: "failed" };

  if (session.payment_status !== "paid" && session.payment_status !== "no_payment_required") {
    return { ok: false, reason: "unpaid" };
  }
  if (order.gelatoOrderId && order.status === "unpaid" && (session.payment_status !== "paid" ||
      session.amount_total !== order.amount || session.currency !== "sek" || !session.metadata?.fileId)) {
    return { ok: false, reason: "failed" };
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
    const spec = printSpec(id, order.paper, item, order.token);
    const address = {
      ...splitName(shipping.name || session.customer_details?.name || ""),
      addressLine1: (a.line1 ?? "").slice(0, 35),
      ...(a.line2 ? { addressLine2: a.line2.slice(0, 35) } : {}),
      city: (a.city ?? "").slice(0, 30),
      postCode: (a.postal_code ?? "").slice(0, 15),
      country: a.country ?? "SE",
      email,
    };
    // Sessions started before the preview feature have no draft.
    if (!order.gelatoOrderId && session.metadata?.fileId) throw new Error("Missing approved draft");
    const placed = order.gelatoOrderId
      ? await submitDraft(order.gelatoOrderId, spec, session.metadata?.fileId ?? "", address)
      : await placeOrder({ ...spec, address });
    if ("canceled" in placed && placed.canceled) {
      // Cancelled by hand at Gelato after an earlier try: nothing more to send.
      await prisma.posterOrder.update({ where: { id }, data: { status: "canceled", error: null } });
      return { ok: true, size, status: "canceled" };
    }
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
  const match = /^([A-Za-z0-9_-]{20,64})(?:\.([1-9]\d?))?$/.exec(token);
  if (!match) return null;
  const index = Number(match[2] ?? 0);
  const order = await prisma.posterOrder.findUnique({
    where: { token: match[1] },
    select: { size: true, state: true, status: true, createdAt: true },
  });
  if (!order || order.state === null) return null;
  // Only Gelato gets this capability, never the customer.
  if (order.status === "preview" && Date.now() - order.createdAt.getTime() > PREVIEW_MS) return null;
  if (order.status === "unpaid") return null;
  if (Date.now() - order.createdAt.getTime() > KEEP_DAYS * 86_400_000) return null;
  const state = cleanState(Array.isArray(order.state) ? order.state[index] : order.state);
  const product = readCart(order.size)?.items[index]?.product;
  return state && product ? {
    state: { ...state, paper: itemPaper(product.size, product.cover ?? state.paper) }, kind: product.kind,
  } : null;
}

/**
 * Forget the schedules of orders older than KEEP_DAYS, and of unpaid orders
 * older than a day — a checkout that was left open is not going anywhere.
 * Run from the webhooks, which come often enough; nothing depends on it
 * running at any particular time.
 */
export async function forgetOld(): Promise<void> {
  const abandoned = await prisma.posterOrder.findMany({
    where: { OR: [
      { status: "preview", createdAt: { lt: new Date(Date.now() - PREVIEW_MS) } },
      { status: "discarding" },
      { status: "unpaid", gelatoOrderId: { not: null }, createdAt: { lt: new Date(Date.now() - 3 * 3600_000) } },
    ] },
    select: { id: true, status: true, stripeSessionId: true },
    take: 10,
  });
  await Promise.allSettled(abandoned.map(async row => {
    if (row.status === "preview") return discardPreview(row.id);
    if (row.status === "unpaid") {
      if (row.stripeSessionId) {
        const session = await getStripe().checkout.sessions.retrieve(row.stripeSessionId);
        if (session.status !== "expired" || session.payment_status !== "unpaid") return;
      }
      if (!await move(row.id, "unpaid", { status: "discarding", state: Prisma.DbNull })) return;
    }
    await removeDraft(row.id);
  }));
  const keep = new Date(Date.now() - KEEP_DAYS * 86_400_000);
  const day = new Date(Date.now() - 86_400_000);
  await prisma.$executeRaw`
    UPDATE "PosterOrder" SET "state" = NULL, "updatedAt" = now()
    WHERE "state" IS NOT NULL
      AND ("createdAt" < ${keep} OR ("status" = 'unpaid' AND "gelatoOrderId" IS NULL AND "createdAt" < ${day}))`;
}
