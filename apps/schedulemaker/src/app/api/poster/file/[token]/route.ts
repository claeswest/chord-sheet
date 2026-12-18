import { NextRequest, NextResponse } from "next/server";
import { printable } from "@/lib/posterOrders";
import { notebookPdf } from "@/lib/notebook";
import { NOTEBOOK_PAGES } from "@/lib/posters";
import { posterImage } from "@/lib/posterFile";
import { ownOrigin } from "@/lib/printBrowser";

// GET /api/poster/file/<token> — the print file of a paid poster order, for
// Gelato to fetch (lib/posterFile.ts makes it).
//
// The token is the whole of the access, as with a shared link: 192 random
// bits, given to Gelato in the order and to nobody else. It answers only for
// an order that is paid and whose schedule is still kept — the schedule is
// deleted once the poster has shipped, and after that this answers 404.
//
// Made on every request rather than stored: there is nowhere to keep a file
// here, and Gelato fetches it once.

export const maxDuration = 60;

export async function GET(req: NextRequest, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  let print;
  try {
    print = await printable(token);
  } catch (e) {
    console.error(`[poster] file lookup failed: ${e instanceof Error ? e.message : String(e)}`);
    return new NextResponse("Unavailable", { status: 503 });
  }
  if (!print) return new NextResponse("Not found", { status: 404 });

  const origin = ownOrigin(req.url);
  if (!origin) return new NextResponse("Unknown host", { status: 400 });

  try {
    const jpeg = await posterImage(print.state, origin, print.kind !== "poster");
    const book = print.kind === "notebook";
    const file = book ? notebookPdf(jpeg, NOTEBOOK_PAGES) : jpeg;
    return new NextResponse(new Uint8Array(file), {
      headers: {
        "Content-Type": book ? "application/pdf" : "image/jpeg",
        "Content-Length": String(file.byteLength),
        "Cache-Control": "no-store",
        "X-Robots-Tag": "noindex",
      },
    });
  } catch (e) {
    // What failed, never the schedule.
    console.error(`[poster] ${e instanceof Error ? e.message : String(e)}`);
    return new NextResponse("Could not make the file", { status: 503 });
  }
}
