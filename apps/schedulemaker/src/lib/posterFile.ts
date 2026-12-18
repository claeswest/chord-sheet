import sharp from "sharp";
import { clearTextileBackground, isTextile, textileLayout } from "@/lib/textile";
import type { Kind } from "@/lib/posters";
import type { Browser } from "puppeteer-core";
import { paperOf, type SheetState } from "@/lib/sheetState";
import { BLEED_MM, POSTER_DPI } from "@/lib/posters";
import { closeBrowser, launch, openSheet } from "@/lib/printBrowser";

// The poster's print file: a picture of the sheet at 300 dpi, with Gelato's
// 4 mm of bleed on every side in the sheet's own paper colour.
//
// A picture and not the PDF that /api/pdf makes. Gelato asks for PDF/X
// with a stated colour profile, and a browser's PDF is neither; a picture in
// sRGB is what Gelato itself recommends for posters, and at 300 dpi the text
// is as sharp on paper as the eye can tell. JPEG at high quality rather than
// PNG, for the same reason as lib/sheetPdf.ts gives, and because an A3 at
// 300 dpi as a PNG can be larger than a response from this host may be.
//
// The sheet is laid out by /print at the poster's paper, exactly as the PDF
// is, in print media so that what is on screen only (the sheet's shadow and
// rounded corners) is not in it. Around it, the page is painted the sheet's
// own colour, which is what fills the bleed: a dark style runs to the edge
// of the paper instead of ending 4 mm short of it in a white line.

const PX_PER_MM = 96 / 25.4;
const SCALE = POSTER_DPI / 96;
/** Starting a browser from cold, laying out and taking a picture this size. */
const BUDGET_MS = 50_000;
const JPEG_QUALITY = 92;

export async function posterImage(state: SheetState, origin: string, kind: Kind): Promise<{ bytes: Buffer; mime: string }> {
  const paper = paperOf(state.paper);
  const textile = isTextile(kind) ? kind : undefined;
  const { wMm, hMm } = textile ? textileLayout(textile, state.paper) : { wMm: parseInt(paper.w, 10), hMm: parseInt(paper.h, 10) };
  const bleed = kind === "poster" ? BLEED_MM : 0;
  const pad = bleed * PX_PER_MM;
  // The page's own box: the sheet plus the bleed, and room to spare.
  const viewport = {
    width: Math.ceil((wMm + 2 * bleed) * PX_PER_MM) + 40,
    height: Math.ceil((hMm + 2 * bleed) * PX_PER_MM) + 40,
    deviceScaleFactor: SCALE,
  };

  let browser: Browser | null = null;
  const deadline = Date.now() + BUDGET_MS;
  const left = () => Math.max(1_000, deadline - Date.now());
  let step = "starting the browser";
  try {
    browser = await launch();
    const page = await openSheet(browser, origin, state, left, (what) => (step = what), {
      media: "print",
      textile,
      viewport,
    });

    step = "painting the bleed";
    const at = await page.evaluate((padPx) => {
      const sheet = document.querySelector(".sheet") as HTMLElement | null;
      if (!sheet) return null;
      const paperColour = getComputedStyle(sheet).backgroundColor;
      for (const el of [document.documentElement, document.body]) {
        el.style.background = paperColour;
        el.style.margin = "0";
      }
      document.body.style.padding = `${padPx}px`;
      const app = document.querySelector(".app") as HTMLElement | null;
      if (app) {
        app.style.padding = "0";
        app.style.margin = "0";
      }
      const r = sheet.getBoundingClientRect();
      return { paperColour, x: r.left + window.scrollX, y: r.top + window.scrollY };
    }, pad);
    if (!at) throw new Error("the print page has no sheet");

    step = "taking the picture";
    const transparent = textile && at.paperColour === "rgb(255, 255, 255)";
    const shot = await page.screenshot({
      ...(transparent ? { type: "png" } : { type: "jpeg", quality: JPEG_QUALITY }),
      captureBeyondViewport: true,
      // Exactly the trim size plus the bleed, whatever the sheet's own box
      // measures: a sheet that runs a hair long must not change the format.
      clip: {
        x: at.x - pad,
        y: at.y - pad,
        width: (wMm + 2 * bleed) * PX_PER_MM,
        height: (hMm + 2 * bleed) * PX_PER_MM,
      },
    });
    if (!transparent) return { bytes: Buffer.from(shot), mime: "image/jpeg" };
    step = "preparing transparent textile artwork";
    const { data, info } = await sharp(shot).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    clearTextileBackground(data, info.width, info.height);
    const bytes = await sharp(data, { raw: info }).png().toBuffer();
    return { bytes, mime: "image/png" };
  } catch (e) {
    throw new Error(`poster file failed while ${step}: ${e instanceof Error ? e.message : String(e)}`);
  } finally {
    await closeBrowser(browser);
  }
}
