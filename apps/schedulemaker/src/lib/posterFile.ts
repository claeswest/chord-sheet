import sharp from "sharp";
import { clearTextileBackground, textileBounds, isTextile, textileLayout } from "@/lib/textile";
import type { Kind } from "@/lib/posters";
import type { Browser } from "puppeteer-core";
import { paperOf, type SheetState } from "@/lib/sheetState";
import { BLEED_MM, NOTEBOOK_PAGES, POSTER_DPI, printMargins } from "@/lib/posters";
import { closeBrowser, launch, openSheet } from "@/lib/printBrowser";
import { printPdf } from "@/lib/printPdf";

const PX_PER_MM = 96 / 25.4;
const SCALE = POSTER_DPI / 96;
/** Starting a browser from cold, laying out and taking a picture this size. */
const BUDGET_MS = 50_000;
const MAX_FILE_BYTES = 4_500_000;

export async function printFile(state: SheetState, origin: string, kind: Kind): Promise<{ bytes: Buffer; mime: string }> {
  const paper = paperOf(state.paper);
  const textile = isTextile(kind) ? kind : undefined;
  const { wMm, hMm } = textile ? textileLayout(textile, state.paper) : { wMm: parseInt(paper.w, 10), hMm: parseInt(paper.h, 10) };
  // Bleed round a poster; more above and below on a hanger, clear of its
  // rails; a canvas's wrap. All of it in the sheet's paper colour.
  const margin = printMargins(kind);
  const pad = { x: margin.x * PX_PER_MM, y: margin.y * PX_PER_MM };
  // The page's own box: the sheet plus the margins, and room to spare.
  const viewport = {
    width: Math.ceil((wMm + 2 * margin.x) * PX_PER_MM) + 40,
    height: Math.ceil((hMm + 2 * margin.y) * PX_PER_MM) + 40,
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
    const at = await page.evaluate((padPx: { x: number; y: number }) => {
      const sheet = document.querySelector(".sheet") as HTMLElement | null;
      if (!sheet) return null;
      const paperColour = getComputedStyle(sheet).backgroundColor;
      for (const el of [document.documentElement, document.body]) {
        el.style.background = paperColour;
        el.style.margin = "0";
      }
      document.body.style.padding = `${padPx.y}px ${padPx.x}px`;
      const app = document.querySelector(".app") as HTMLElement | null;
      if (app) {
        app.style.padding = "0";
        app.style.margin = "0";
      }
      const r = sheet.getBoundingClientRect();
      return { paperColour, x: r.left + window.scrollX, y: r.top + window.scrollY };
    }, pad);
    if (!at) throw new Error("the print page has no sheet");

    const width = wMm + 2 * margin.x;
    const height = hMm + 2 * margin.y;
    const clip = { x: at.x - pad.x, y: at.y - pad.y, width: width * PX_PER_MM, height: height * PX_PER_MM };
    const screenshot = () => page.screenshot({ type: "png", captureBeyondViewport: true, clip });
    const transparent = textile && at.paperColour === "rgb(255, 255, 255)";
    // Measure the white border with the same algorithm as the product picker.
    // The screenshot is never embedded in the vector file.
    step = "measuring the textile";
    const pixels = transparent
      ? await sharp(await screenshot()).ensureAlpha().raw().toBuffer({ resolveWithObject: true })
      : undefined;
    const box = pixels && textileBounds(pixels.data, pixels.info.width, pixels.info.height);
    const bounds = pixels && box ? {
      left: box.left / pixels.info.width, right: box.right / pixels.info.width,
      top: box.top / pixels.info.height, bottom: box.bottom / pixels.info.height,
    } : undefined;

    step = "printing the schedule";
    // Keep Chromium from paginating the grid separately from its heading.
    // PrintFit has already fitted the complete sheet to this rectangle.
    // /print owns a later @page rule in the body. Append after it, otherwise
    // a portrait textile gets clipped to A4 before the PDF is embedded.
    await page.evaluate(css => {
      const style = document.createElement("style");
      style.textContent = css;
      document.body.appendChild(style);
    }, `
      @page { size: ${width}mm ${height}mm; margin: 0; }
      .app { position: fixed; top: ${margin.y}mm; left: ${margin.x}mm; width: ${wMm}mm; }
      body { padding: 0 !important; }
    `);
    const source = await page.pdf({ preferCSSPageSize: true, printBackground: true,
      tagged: false, timeout: left() });
    step = "assembling the print PDF";
    const book = kind === "notebook";
    const bytes = await printPdf(source, { width, height, bounds, bleed: book ? BLEED_MM : margin.trim,
      bookPages: book ? NOTEBOOK_PAGES : undefined });
    if (bytes.length <= MAX_FILE_BYTES || book) return { bytes, mime: "application/pdf" };

    // Single-area products can also take a lossless 300 dpi PNG if the
    // vector file exceeds the host response limit. A book needs all 32 pages.
    step = "preparing high-resolution PNG";
    if (pixels) clearTextileBackground(pixels.data, pixels.info.width, pixels.info.height);
    const image = pixels ? sharp(pixels.data, { raw: pixels.info }) : sharp(await screenshot());
    const png = await image.withMetadata({ density: POSTER_DPI }).png({ compressionLevel: 9 }).toBuffer();
    return { bytes: png, mime: "image/png" };
  } catch (e) {
    throw new Error(`poster file failed while ${step}: ${e instanceof Error ? e.message : String(e)}`);
  } finally {
    await closeBrowser(browser);
  }
}
