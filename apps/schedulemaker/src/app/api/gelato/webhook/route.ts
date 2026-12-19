import { NextRequest, NextResponse } from "next/server";
import { Prisma } from "@/generated/prisma";
import { prisma } from "@/lib/prisma";
import { OVER, SHIPPED, signedByGelato } from "@/lib/gelato";
import { forgetOld } from "@/lib/posterOrders";
import { logActivity } from "@/lib/activity";

// POST /api/gelato/webhook — Gelato telling us how a poster order is going.
//
// Signed with HMAC-SHA256 and a secret set on both sides (GELATO_WEBHOOK_SECRET);
// anything without a good signature is refused. Only `order_status_updated`
// is read, and from it only the order's reference, its status and a tracking
// link.
//
// Once the poster has shipped, the schedule it was printed from is deleted:
// Gelato has printed it, and nothing here needs it again.
//
// Gelato sends again on a 5xx and not on other 4xx, so an order we do not
// know (one placed by hand in their dashboard) is answered 200 and ignored.

type Event = {
  event?: string;
  orderReferenceId?: string;
  fulfillmentStatus?: string;
  items?: { fulfillments?: { trackingUrl?: string }[] }[];
};

export async function POST(req: NextRequest) {
  const raw = await req.text();
  if (!signedByGelato(raw, req.headers.get("x-gelato-signature"))) {
    return NextResponse.json({ error: "Invalid signature" }, { status: 401 });
  }
  let event: Event;
  try {
    event = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Not JSON" }, { status: 400 });
  }
  if (event.event !== "order_status_updated" || !event.orderReferenceId || !event.fulfillmentStatus) {
    return NextResponse.json({ received: true });
  }

  const order = await prisma.posterOrder.findUnique({
    where: { id: event.orderReferenceId },
    select: { id: true, status: true, userId: true, size: true },
  });
  if (!order || event.fulfillmentStatus === "draft") return NextResponse.json({ received: true });
  // Before the order is ours to follow, only an end is news: a paid order
  // Gelato failed or someone cancelled there must not wait as paid for ever.
  if (["preview", "discarding", "unpaid"].includes(order.status)) return NextResponse.json({ received: true });
  if (["paid", "sending"].includes(order.status) && !["canceled", "failed"].includes(event.fulfillmentStatus)) {
    return NextResponse.json({ received: true });
  }

  const status = event.fulfillmentStatus;
  // A retry can arrive after a newer event. Once an order is over, an older
  // status does not bring it back.
  if (OVER.has(order.status) && !OVER.has(status)) return NextResponse.json({ received: true });

  const tracking = event.items
    ?.flatMap((i) => i.fulfillments ?? [])
    .map((f) => f.trackingUrl)
    .find((u): u is string => typeof u === "string" && /^https?:\/\//.test(u));

  await prisma.posterOrder.update({
    where: { id: order.id },
    data: {
      status,
      ...(tracking ? { trackingUrl: tracking.slice(0, 500) } : {}),
      ...(SHIPPED.has(status) || OVER.has(status) ? { state: Prisma.DbNull } : {}),
      ...(status === "failed" ? { error: "Gelato says the order failed; see their dashboard." } : {}),
    },
  });
  if (status !== order.status && (status === "shipped" || status === "failed" || status === "canceled")) {
    await logActivity(`poster_${status}`, order.userId, { size: order.size });
  }
  await forgetOld().catch(() => {});
  return NextResponse.json({ received: true });
}
