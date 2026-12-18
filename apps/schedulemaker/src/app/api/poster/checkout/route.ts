import { NextRequest, NextResponse } from "next/server";
import { rateLimit, clientIp } from "@clavos/core/rate-limit";
import { cleanState } from "@/lib/sheetState";
import { currentAccount } from "@/lib/auth";
import { selection, MAX_QUANTITY, postersEnabled } from "@/lib/posters";
import { start } from "@/lib/posterOrders";

// POST /api/poster/checkout — `{ state, size }` in, an address at Stripe out.
//
// The schedule is stored now, with the order (lib/posterOrders.ts), because
// it is what will be printed and the buyer may close the tab on the way back
// from paying. It is checked the same way /api/pdf checks it, and all styles are included.
//
// No account is needed. Someone signed in has their address put in Stripe's
// form for them, and the order notes who they are; that is all.

const MAX_BODY_CHARS = 300_000;

function fail(status: number, error: string) {
  return NextResponse.json({ error }, { status });
}

export async function POST(req: NextRequest) {
  if (!postersEnabled()) return fail(503, "Det går inte att beställa tryck just nu.");
  // Each press stores a schedule and opens a checkout. Ten a quarter-hour is
  // more than anyone choosing between A4 and A3 needs.
  if (!rateLimit(`poster:${clientIp(req)}`, 10, 900_000)) {
    return fail(429, "Oj, det blev många försök på kort tid. Vänta en stund och försök igen.");
  }

  const raw = await req.text().catch(() => "");
  if (raw.length === 0 || raw.length > MAX_BODY_CHARS) return fail(400, "Det där gick inte att läsa som ett schema.");
  let body: { state?: unknown; size?: unknown; quantity?: unknown };
  try {
    body = JSON.parse(raw);
  } catch {
    return fail(400, "Det där gick inte att läsa som ett schema.");
  }
  const item = selection(body?.size, body?.quantity);
  if (!item) return fail(400, `Välj en produkt och mellan 1 och ${MAX_QUANTITY} exemplar.`);
  const checked = cleanState(body.state);
  if (!checked) return fail(400, "Det där gick inte att läsa som ett schema.");

  const account = await currentAccount();
  // Every style, Plus or not: the poster is paid for, and the style with it
  // (lib/plans.ts). Printing and the PDF still go by the plan.
  const state = checked;
  const base = process.env.AUTH_URL ?? req.nextUrl.origin;

  try {
    const url = await start({
      state,
      item,
      userId: account?.id ?? null,
      email: account?.email ?? null,
      base,
    });
    return NextResponse.json({ url });
  } catch (e) {
    console.error(`[poster] checkout failed: ${e instanceof Error ? e.message : String(e)}`);
    return fail(502, "Det gick inte att öppna betalningen. Försök igen om en stund.");
  }
}
