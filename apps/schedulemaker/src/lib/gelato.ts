import { createHmac, timingSafeEqual } from "node:crypto";

// Gelato, the print partner for posters. Two things are done here: placing an
// order (Orders API v4) and checking that a webhook came from Gelato.
//
// From Gelato's documentation, read 17 Dec 2026:
//   POST https://order.gelatoapis.com/v4/orders, key in X-API-KEY.
//   An order with orderType "order" goes into production at once and is
//   charged to the account at Gelato; "draft" waits in their dashboard.
//   Files are fetched by Gelato from a URL. Webhooks are signed when set up
//   with HMAC-SHA256: X-Gelato-Signature is "sha256=" and the hex HMAC of the
//   raw body.
//
// GELATO_ORDER_TYPE=draft makes every order a draft — the way to try the
// whole flow once in production without anything being printed. Anything
// else, or nothing, is a real order.

/**
 * Where orders go. GELATO_API_BASE points it at a stand-in on a laptop, as
 * STRIPE_API_BASE does for Stripe (lib/stripe.ts); never read in production.
 */
function ordersUrl(): string {
  const base = process.env.NODE_ENV !== "production" ? process.env.GELATO_API_BASE : undefined;
  return `${base || "https://order.gelatoapis.com"}/v4/orders`;
}

export type GelatoAddress = {
  firstName: string;
  lastName: string;
  addressLine1: string;
  addressLine2?: string;
  city: string;
  postCode: string;
  country: string;
  email: string;
  phone?: string;
};

export async function placeOrder(order: {
  reference: string;
  productUid: string;
  quantity: number;
  fit: boolean;
  pageCount?: number;
  fileUrl: string;
  address: GelatoAddress;
}): Promise<{ id: string; status: string }> {
  const key = process.env.GELATO_API_KEY;
  if (!key) throw new Error("GELATO_API_KEY is not set");
  const res = await fetch(ordersUrl(), {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-API-KEY": key },
    body: JSON.stringify({
      orderType: process.env.GELATO_ORDER_TYPE === "draft" ? "draft" : "order",
      orderReferenceId: order.reference,
      // No customer register at Gelato: every buyer is the same "customer"
      // there, this site, and the order's own reference is what ties it back.
      customerReferenceId: "fixaschemat",
      currency: "SEK",
      items: [
        {
          itemReferenceId: `${order.reference}-1`,
          productUid: order.productUid,
          files: [{ type: "default", url: order.fileUrl, ...(order.fit ? { fitMethod: "meet" } : {}) }],
          quantity: order.quantity,
          pageCount: order.pageCount,
        },
      ],
      shippingAddress: order.address,
      metadata: [{ key: "app", value: "schedulemaker" }],
    }),
    signal: AbortSignal.timeout(25_000),
  });
  const text = await res.text();
  if (!res.ok) {
    // Gelato's answer says what was wrong with the order; it can quote the
    // address back, so only its first part is kept, and only in the log.
    throw new Error(`Gelato answered ${res.status}: ${text.slice(0, 200)}`);
  }
  const body = JSON.parse(text) as { id?: string; fulfillmentStatus?: string };
  if (!body.id) throw new Error("Gelato returned no order id");
  return { id: body.id, status: body.fulfillmentStatus ?? "created" };
}

/** Whether a webhook's body was signed with our secret. */
export function signedByGelato(rawBody: string, header: string | null): boolean {
  const secret = process.env.GELATO_WEBHOOK_SECRET;
  if (!secret || !header) return false;
  const expected = "sha256=" + createHmac("sha256", secret).update(rawBody).digest("hex");
  const a = Buffer.from(expected);
  const b = Buffer.from(header);
  return a.length === b.length && timingSafeEqual(a, b);
}

/**
 * Split a name as Stripe has it ("Anna Svensson") into Gelato's two fields,
 * each at most 25 characters. A single word is both: Gelato needs a last name.
 */
export function splitName(full: string): { firstName: string; lastName: string } {
  const parts = full.trim().split(/\s+/).filter(Boolean);
  const first = parts.length > 1 ? parts.slice(0, -1).join(" ") : (parts[0] ?? "");
  const last = parts.length > 1 ? parts[parts.length - 1] : (parts[0] ?? "");
  return { firstName: first.slice(0, 25), lastName: last.slice(0, 25) };
}

/** Statuses after which the poster has left the printer. */
export const SHIPPED = new Set(["shipped", "in_transit", "delivered"]);
/** Statuses after which nothing more will happen to the order. */
export const OVER = new Set(["delivered", "canceled", "returned"]);
