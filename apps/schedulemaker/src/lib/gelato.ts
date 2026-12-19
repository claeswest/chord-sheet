import { createHash, createHmac, timingSafeEqual } from "node:crypto";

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

type PrintLine = {
  back?: boolean;
  productUid: string;
  quantity: number;
  fit: boolean;
  pageCount?: number;
  fileUrl: string;
};

export async function placeOrder(order: {
  draft?: boolean;
  reference: string;
  lines: PrintLine[];
  address: GelatoAddress;
}): Promise<{ id: string; status: string }> {
  const key = process.env.GELATO_API_KEY;
  if (!key) throw new Error("GELATO_API_KEY is not set");
  const res = await fetch(ordersUrl(), {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-API-KEY": key },
    body: JSON.stringify({
      orderType: order.draft || process.env.GELATO_ORDER_TYPE === "draft" ? "draft" : "order",
      orderReferenceId: order.reference,
      // No customer register at Gelato: every buyer is the same "customer"
      // there, this site, and the order's own reference is what ties it back.
      customerReferenceId: "fixaschemat",
      currency: "SEK",
      items: order.lines.map((line, i) => ({
        itemReferenceId: `${order.reference}-${i + 1}`,
        productUid: line.productUid,
        files: [{ type: line.back ? "back" : "default", url: line.fileUrl, ...(line.fit ? { fitMethod: "meet" } : {}) }],
        quantity: line.quantity,
        pageCount: line.pageCount,
      })),
      shippingAddress: order.address,
      metadata: [{ key: "app", value: "schedulemaker" }],
    }),
    signal: AbortSignal.timeout(25_000),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`Gelato create failed (${res.status})${await reason(res)}`);
  const body = JSON.parse(text) as GelatoOrder;
  if (order.draft && body.orderType !== "draft") throw new Error("Expected draft");
  if (!body.id) throw new Error("Gelato returned no order id");
  return { id: body.id, status: body.fulfillmentStatus ?? "created" };
}

type GelatoOrder = {
  id: string;
  orderType: "draft" | "order";
  orderReferenceId: string;
  fulfillmentStatus: string;
  items: {
    itemReferenceId: string;
    productUid: string;
    quantity: number;
    files: { id: string; type: string; fitMethod?: string }[];
    previews?: { type: string; url: string }[];
    refusalReason?: string;
  }[];
};

async function request<T>(id: string, method = "GET", data?: object, suffix = ""): Promise<T> {
  const key = process.env.GELATO_API_KEY;
  if (!key || !/^[a-zA-Z0-9-]+$/.test(id)) throw new Error("Missing Gelato configuration");
  const res = await fetch(ordersUrl() + "/" + id + suffix, {
    method, redirect: "error", cache: "no-store",
    headers: { "Content-Type": "application/json", "X-API-KEY": key },
    body: data && JSON.stringify(data),
    signal: AbortSignal.timeout(12_000),
  });
  if (method === "DELETE" && (res.ok || res.status === 404)) return undefined as T;
  if (!res.ok) throw new Error(`Gelato ${method} failed (${res.status})${await reason(res)}`);
  return res.json();
}

/**
 * Gelato's own explanation, for /admin: a refused draft says what to fix in
 * the Gelato account ("complete the company information in the portal").
 */
async function reason(res: Response): Promise<string> {
  const body = await res.json().catch(() => null) as { message?: unknown } | null;
  const message = typeof body?.message === "string" ? body.message.replace(/\s+/g, " ").trim() : "";
  return message ? ": " + message.slice(0, 200) : "";
}

export function deleteDraft(id: string) {
  return request<void>(id, "DELETE");
}

export type ExpectedPrint = {
  reference: string;
  lines: Omit<PrintLine, "fileUrl">[];
};

export async function inspectPrint(id: string, expected: ExpectedPrint) {
  const order = await request<GelatoOrder>(id);
  if (order.id !== id || order.orderReferenceId !== expected.reference || order.items.length !== expected.lines.length) {
    throw new Error("Unexpected Gelato order");
  }
  // Gelato can return items in a different order. Match by our reference.
  const proofs = expected.lines.map((line, index) => {
    const item = order.items.find(i => i.itemReferenceId === expected.reference + "-" + (index + 1));
    const file = item?.files?.[0];
    if (!item || item.productUid !== line.productUid || item.quantity !== line.quantity ||
        item.files.length !== 1 || !file || (line.back ? file.type !== "back" : file.type === "back") ||
        (line.fit && file.fitMethod !== "meet") || item.refusalReason) {
      throw new Error("Unexpected Gelato print");
    }
    const rear = line.back && item.previews?.find(p => p.type === "preview_back");
    const image = (rear || item.previews?.find(p => p.type === "preview_default"))?.url;
    if (image && new URL(image).protocol !== "https:") throw new Error("Invalid preview URL");
    return { image, fileId: file.id };
  });
  const ids = proofs.map(p => p.fileId);
  // One fixed-length fingerprint in Stripe, while keeping legacy approvals valid.
  const fileId = !ids.every(Boolean) ? "" : ids.length === 1 ? ids[0] :
    createHash("sha256").update(JSON.stringify(ids)).digest("hex");
  return { type: order.orderType, status: order.fulfillmentStatus, images: proofs.map(p => p.image), fileId };
}

// Update only the address. Omitting items in PATCH keeps the approved print file.
export async function submitDraft(id: string, expected: ExpectedPrint, fileId: string, address: GelatoAddress) {
  const current = await inspectPrint(id, expected);
  if (!fileId || fileId !== current.fileId) throw new Error("Gelato artwork changed");
  // A prior PATCH may have succeeded even if its response was lost. It may
  // also have been cancelled at Gelato since, and then it is not on its way.
  if (current.type === "order") return { id, canceled: current.status === "canceled" };
  if (current.type !== "draft" || address.country !== "SE") throw new Error("Invalid draft");
  const updated = await request<{ orderId: string; postCode: string; country: string }>(
    id, "PUT", address, "/shipping-address",
  );
  if (updated.orderId !== id || updated.country !== address.country ||
      updated.postCode.replace(/\s/g, "") !== address.postCode.replace(/\s/g, "")) {
    throw new Error("Gelato address not updated");
  }
  if (process.env.GELATO_ORDER_TYPE === "draft") return { id };
  const result = await request<GelatoOrder>(id, "PATCH", { orderType: "order" });
  if (result.orderType !== "order" || result.id !== id) throw new Error("Gelato did not accept the draft");
  return { id };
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
