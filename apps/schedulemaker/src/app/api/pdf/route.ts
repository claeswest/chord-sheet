import { NextRequest, NextResponse } from "next/server";
import type { Browser } from "puppeteer-core";
import { rateLimit, clientIp } from "@clavos/core/rate-limit";
import { cleanState, type SheetState } from "@/lib/sheetState";
import { currentAccount, withinPlan } from "@/lib/auth";
import { sheetBehind } from "@/lib/linkDb";
import { closeBrowser, launch, openSheet, ownOrigin } from "@/lib/printBrowser";

// POST /api/pdf — a finished schedule in, a printed PDF out.
//
// "Printed" literally: a headless Chromium on the server opens this app's own
// /print page with the schedule, and saves it the way "Skriv ut" followed by
// "Spara som PDF" does on a parent's computer. So the PDF is vector — text is
// text, sharp at any size — and it is laid out by the same code as the sheet
// on screen, because it is the same code, running in a browser.
//
// This is the second thing this app sends to its server, after the photograph
// in /api/read, and it is handled the same way: used and gone. The schedule
// lives in this function's memory and in a browser tab that exists for a few
// seconds. It is not written anywhere, and nothing about it is logged — the
// error lines below say what failed, never what was on the sheet.
//
// One other way in, since 12 Dec 2026: `{ "link": "<token>" }` from the page
// behind a Plus link. Then nothing is sent at all — the schedule printed is
// the one stored behind that token, the one the page is showing.

/** Starting a browser from cold, loading the page and printing takes 5–10 s. */
export const maxDuration = 60;
/** Give up with our own answer while the platform still lets us send one. */
const BUDGET_MS = 45_000;

/** A whole upper-secondary week with its glossary is about 15 kB. */
const MAX_BODY_CHARS = 300_000;

// The browser itself — starting it, which address it may open, and opening
// /print with a schedule in it — is in lib/printBrowser.ts, shared with the
// poster's print file since 17 Dec 2026.

function fail(status: number, error: string) {
  return NextResponse.json({ error }, { status });
}

/**
 * The token, if the body is `{ "link": "<token>" }` and nothing else.
 *
 * Null for anything that is not that, a schedule included — a schedule has no
 * `link` of its own, so the two cannot be mistaken for each other.
 */
function linkIn(body: unknown): string | null {
  if (!body || typeof body !== "object" || Array.isArray(body)) return null;
  const keys = Object.keys(body);
  const link = (body as { link?: unknown }).link;
  return keys.length === 1 && typeof link === "string" ? link : null;
}

export async function POST(req: NextRequest) {
  // A browser per request is the expensive thing here. Twenty a quarter-hour
  // is a parent trying every style on three children's schedules; it is not a
  // PDF service for whoever finds the address.
  if (!rateLimit(`pdf:${clientIp(req)}`, 20, 900_000)) {
    return fail(429, "Oj, det blev många PDF:er på kort tid! Vänta en stund och försök igen.");
  }

  const raw = await req.text().catch(() => "");
  if (raw.length === 0 || raw.length > MAX_BODY_CHARS) return fail(400, "Det där gick inte att läsa som ett schema.");
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return fail(400, "Det där gick inte att läsa som ett schema.");
  }
  let state: SheetState;
  const link = linkIn(parsed);
  if (link !== null) {
    // Asked for by the page behind a link (/s/<token>): the schedule is the
    // stored one, read here, not one the visitor sent. It prints as that page
    // shows it — in the style its owner chose, whoever is asking. The owner's
    // plan decided what could be saved; the visitor's has no say, or a parent
    // would get the teacher's schedule in another style than the one on screen.
    let found: Awaited<ReturnType<typeof sheetBehind>> = null;
    try {
      found = await sheetBehind(link);
    } catch (e) {
      console.error(`[api/pdf] link lookup failed: ${e instanceof Error ? e.message : String(e)}`);
      return fail(502, "Det gick inte att skapa PDF:en just nu. Försök igen om en stund.");
    }
    const stored = found ? cleanState(found.state) : null;
    if (!stored) return fail(404, "Länken visar inget schema längre.");
    state = stored;
  } else {
    const checked = cleanState(parsed);
    if (!checked) return fail(400, "Det där gick inte att läsa som ett schema.");
    // Printing needs no account, and still does not. An account only matters
    // for what it unlocks: without one, or on Gratis, a Plus style prints as the
    // default one.
    state = withinPlan(checked, (await currentAccount())?.plan ?? "free");
  }

  const origin = ownOrigin(req.url);
  if (!origin) return fail(400, "Okänd adress.");

  let browser: Browser | null = null;
  const deadline = Date.now() + BUDGET_MS;
  const left = () => Math.max(1_000, deadline - Date.now());
  let step = "starting the browser";
  try {
    browser = await launch();
    const page = await openSheet(browser, origin, state, left, (what) => (step = what));

    step = "printing";
    const pdf = await page.pdf({
      // The page says what paper it is (@page, written by /print); margins are
      // the sheet's own. Backgrounds on, or every style prints as plain paper.
      preferCSSPageSize: true,
      printBackground: true,
      timeout: left(),
    });

    return new NextResponse(Buffer.from(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Length": String(pdf.byteLength),
        // A child's timetable. Not for any cache between here and the parent.
        "Cache-Control": "no-store",
      },
    });
  } catch (e) {
    // What failed and at which step — never the schedule.
    console.error(`[api/pdf] failed while ${step}: ${e instanceof Error ? e.message : String(e)}`);
    const timedOut = Date.now() >= deadline - 1_500 || (e instanceof Error && e.name === "TimeoutError");
    return timedOut
      ? fail(504, "Det tog för lång tid att skapa PDF:en. Försök igen.")
      : fail(502, "Det gick inte att skapa PDF:en just nu. Försök igen om en stund.");
  } finally {
    // Always, and not awaited past the answer's needs: a browser left running
    // is a schedule left in memory.
    await closeBrowser(browser);
  }
}
