import { after, NextRequest, NextResponse } from "next/server";
import { rateLimit, clientIp } from "@clavos/core/rate-limit";
import { cleanState } from "@/lib/sheetState";
import { currentAccount } from "@/lib/auth";
import { MAX_CART_LINES, orientationOf, priceCart, postersEnabled } from "@/lib/posters";
import { beginPreview, discardPreview, forgetOld, review, start } from "@/lib/posterOrders";

export const maxDuration = 60;

function fail(status: number, error: string) {
  return NextResponse.json({ error }, { status });
}

export async function POST(req: NextRequest) {
  if (!postersEnabled()) return fail(503, "Det går inte att beställa tryck just nu.");
  if (!req.headers.get("content-type")?.startsWith("application/json")) return fail(415, "Fel format.");
  const raw = await req.text().catch(() => "");
  if (!raw || raw.length > 3_000_000) return fail(400, "Ogiltig förfrågan.");
  let body: Record<string, unknown>;
  try {
    body = JSON.parse(raw);
  } catch {
    return fail(400, "Ogiltig förfrågan.");
  }
  const action = body?.action;
  if (typeof action !== "string" || !["preview", "poll", "cancel", "approve"].includes(action)) return fail(400, "Förhandsgranska först.");
  const limit = action === "poll" ? 240 : 12;
  if (!rateLimit(`poster:${action}:${clientIp(req)}`, limit, 900_000)) {
    return fail(429, "För många försök. Vänta en stund och försök igen.");
  }
  try {
    if (action === "preview") {
      const lines = body.items ?? [{ size: body.size, quantity: body.quantity }];
      if (!Array.isArray(lines) || !lines.length || lines.length > MAX_CART_LINES) return fail(400, "Ogiltig varukorg.");
      // Older clients send one shared state. Never substitute it for a missing snapshot.
      const separate = lines.some(line => line && typeof line === "object" && "state" in line);
      const states = [];
      const seen = new Set<string>();
      for (const line of lines) {
        const input = separate ? line?.state : body.state;
        const sheet = input && JSON.stringify(input).length <= 300_000 ? cleanState(input) : null;
        if (!sheet) return fail(400, "Kontrollera schemat för varje vara.");
        const key = JSON.stringify([line?.size, sheet]);
        if (seen.has(key)) return fail(400, "Ändra antalet för samma vara och schema.");
        seen.add(key);
        states.push(sheet);
      }
      const item = priceCart(lines, separate ? states.map(s => orientationOf(s.paper)) : undefined);
      if (!item) return fail(400, "Kontrollera schemat, produkten och antalet.");
      if (body.total !== item.total) return fail(409, "Priset har ändrats. Ladda om sidan och kontrollera priset.");
      const account = await currentAccount();
      after(() => forgetOld().catch(() => {}));
      const id = await beginPreview(separate ? states : states[0], item, account?.id ?? null);
      return NextResponse.json({ id });
    }
    const { id } = body;
    if (typeof id !== "string" || !/^[a-f0-9]{48}$/.test(id)) return fail(400, "Ogiltigt utkast.");
    if (action === "cancel") {
      await discardPreview(id);
      return NextResponse.json({ ok: true });
    }
    if (action === "poll") {
      const result = await review(id);
      if (result) return NextResponse.json({ images: result.images, image: result.images[0], approval: result.approval },
        { headers: { "Cache-Control": "no-store" } });
    }
    if (action === "approve" && body.approved === true && typeof body.approval === "string") {
      const account = await currentAccount();
      const url = await start(id, body.approval, account?.email ?? null, process.env.AUTH_URL ?? req.nextUrl.origin);
      if (url) return NextResponse.json({ url });
    }
    return fail(409, "Förhandsvisningen har ändrats eller gått ut. Skapa en ny.");
  } catch {
    return fail(502, action === "approve" ? "Det gick inte att öppna betalningen. Försök igen." :
      "Gelato kunde inte visa trycket just nu. Försök igen om en stund.");
  }
}
