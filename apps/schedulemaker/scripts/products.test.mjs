import { clearTextileBackground, isTextile, textileLayout } from "../src/lib/textile.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { printPdf } from "../src/lib/printPdf.ts";
import { PDFDocument, PDFName } from "pdf-lib";
import { NOTEBOOK_PAGES, selection, readSelection, posterOffer, productPaper, printMargins } from "../src/lib/posters.ts";
import { placeOrder } from "../src/lib/gelato.ts";

test("catalogue, totals and stored order selections", () => {
  for (const key of ["STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET", "GELATO_API_KEY", "GELATO_WEBHOOK_SECRET", "DATABASE_URL"]) {
    process.env[key] = "test";
  }
  const offer = posterOffer();
  assert.equal(offer.length, 242);
  assert.deepEqual(offer.filter(p => p.kind === "notebook").map(p => p.cover), ["portrait", "landscape"]);
  assert.equal(new Set(offer.map(o => o.size)).size, offer.length);
  for (const variant of offer) {
    for (const n of [1, 3, 10]) {
      const item = selection(variant.size, n);
      assert.equal(item.total, variant.price * n);
      assert.deepEqual(readSelection(item.key), item);
    }
  }
  assert.equal(readSelection("a3").quantity, 1);
  assert.equal(readSelection("a4:2:3"), null);
  assert.equal(selection("shirt-kids-red-3xl"), null);
  for (const n of [0, -1, 11, 1.5, "2", null, true]) assert.equal(selection("a4", n), null);
});

test("Gelato gets the selected quantity and fits textiles to the print area", async t => {
  process.env.GELATO_API_KEY = "test";
  const mock = t.mock.method(globalThis, "fetch", async () => Response.json({ id: "fake" }));
  for (const size of ["shirt-unisex-navy-3xl", "hoodie-kids-black-xs", "bag-natural", "notebook-a5", "a4"]) {
    const { product, quantity } = selection(size, 4);
    await placeOrder({ reference: "test", lines: [{ productUid: product.productUid.landscape,
      fileUrl: "https://example.com/test", quantity, fit: !!product.color, pageCount: product.kind === "notebook" ? NOTEBOOK_PAGES : undefined }], address: {} });
    const [item] = JSON.parse(mock.mock.calls.at(-1).arguments[1].body).items;
    assert.equal(item.quantity, 4);
    assert.equal(item.files[0].fitMethod, product.color ? "meet" : undefined);
    assert.equal(item.pageCount, size === "notebook-a5" ? 32 : undefined);
    if (product.kind === "shirt") assert.match(item.productUid, /unisex_gqa_classic_gsi_3xl_gco_navy_gpr_4-0$/);
  }
});

test("vector print files preserve the artwork, trim, profiles and notebook binding", async () => {
  const { getDocument, OPS } = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const mm = 25.4 / 72;
  for (const [width, height] of [[297, 210], [210, 297]]) {
    const input = await PDFDocument.create();
    const sheet = input.addPage([width / mm, height / mm]);
    sheet.drawRectangle({ width: sheet.getWidth(), height: sheet.getHeight() });
    const vector = await input.save();
    await assert.rejects(printPdf(vector, { width: height, height: width, bleed: 0 }), /dimensions/);
    for (const bookPages of [undefined, NOTEBOOK_PAGES]) {
      const file = await printPdf(vector, { width, height, bleed: 4, bookPages });
      const pdf = await PDFDocument.load(file);
      assert.equal(file.subarray(0, 8).toString(), "%PDF-1.6");
      assert.equal(pdf.getPageCount(), bookPages ?? 1);
      assert.ok(pdf.catalog.has(PDFName.of("OutputIntents")));
      const cover = pdf.getPage(0);
      assert.equal(Math.round(cover.getTrimBox().width * mm), bookPages ? 148 : width - 8);
      assert.equal(Math.round(cover.getTrimBox().height * mm), bookPages ? 210 : height - 8);
      assert.deepEqual(cover.getBleedBox(), cover.getMediaBox());
      const task = getDocument({ data: new Uint8Array(file) });
      const page = await (await task.promise).getPage(1);
      const ops = await page.getOperatorList();
      assert.ok(ops.fnArray.includes(OPS.paintFormXObjectBegin));
      assert.ok(!ops.fnArray.includes(OPS.paintImageXObject));
      const matrix = new DOMMatrix();
      ops.fnArray.forEach((op, i) => {
        if (op === OPS.transform) matrix.multiplySelf(new DOMMatrix(ops.argsArray[i]));
      });
      const corners = [0, width].flatMap(x => [0, height].map(y =>
        matrix.transformPoint({ x: x / mm, y: y / mm })));
      for (const { x, y } of corners) {
        assert.ok(x * mm >= (bookPages ? 16 : 0) - 0.01 && x * mm <= (bookPages ? 146 : width) + 0.01);
        assert.ok(y * mm >= (bookPages ? 10 : 0) - 0.01 && y * mm <= (bookPages ? 208 : height) + 0.01);
      }
      await task.destroy();
    }
  }
});

test("textile art keeps a rectangular backing beside the title and between sections", () => {
  const width = 115;
  const pixels = new Uint8ClampedArray(width * 100 * 4).fill(255);
  const at = (x, y) => 4 * (width * y + x);
  pixels[at(50, 10)] = 0;
  pixels[at(10, 30)] = 0;
  pixels[at(90, 30)] = 0;
  clearTextileBackground(pixels, width, 100);
  for (let y = 0; y < 100; y++) {
    for (let x = 0; x < width; x++) {
      const inside = x >= 9 && x <= 91 && y >= 9 && y <= 31;
      assert.equal(pixels[at(x, y) + 3], inside ? 255 : 0);
    }
  }
  assert.equal(pixels[at(50, 30) + 3], 255);
  assert.equal(pixels[at(50, 10) + 3], 255);
  assert.equal(pixels[at(90, 30)], 0);
});

test("tinted paper and artwork extending to the edges stay intact", () => {
  const pixels = Buffer.alloc(40 * 60 * 4, 254);
  const original = Buffer.from(pixels);
  clearTextileBackground(pixels, 40, 60);
  assert.deepEqual(pixels, original);
});

test("every textile respects the selected orientation for A3 and A4", () => {
  for (const kind of ["poster", "notebook"]) assert.equal(isTextile(kind), false);
  for (const kind of ["shirt", "hoodie", "sweatshirt", "bag"]) {
    assert.ok(isTextile(kind));
    for (const size of ["a3", "a4"]) {
      const portrait = textileLayout(kind, size + "-portrait");
      const landscape = textileLayout(kind, size + "-landscape");
      assert.ok(portrait.hMm > portrait.wMm);
      assert.ok(landscape.wMm > landscape.hMm);
    }
  }
});

test("hangers and canvases get their own print layout and Gelato product", () => {
  const hanger = selection("hanger-a3-dark-wood").product;
  assert.equal(hanger.productUid.portrait, "wall_hanging_poster_310-mm_dark-wood_wood_w14xt20-mm_a3_200-gsm-80lb-uncoated_4-0_ver");
  assert.equal(hanger.productUid.landscape, "wall_hanging_poster_450-mm_dark-wood_wood_w14xt20-mm_a3_200-gsm-80lb-uncoated_4-0_hor");
  const canvas = selection("canvas-30x45").product;
  assert.match(canvas.productUid.landscape, /^canvas_300x450-mm-12x18-inch_canvas_wood-fsc-slim_4-0_hor$/);
  // The sheet is laid out on these papers (lib/sheetState.ts), and the file is
  // the paper plus its margins: an A3 with bleed, a canvas front with Gelato's wrap.
  assert.equal(productPaper(hanger, "a4-portrait"), "hanger-a3-portrait");
  assert.equal(productPaper(canvas, "a3-landscape"), "canvas-landscape");
  assert.equal(productPaper(selection("a2").product, "a4-landscape"), "a2-landscape");
  assert.deepEqual(printMargins("hanger"), { x: 4, y: 19, trim: 4 });
  assert.deepEqual(printMargins("canvas"), { x: 49, y: 49, trim: 49 });
  assert.deepEqual(printMargins("poster"), { x: 4, y: 4, trim: 4 });
  assert.deepEqual(printMargins("shirt"), { x: 0, y: 0, trim: 0 });
  assert.equal(productPaper(selection("shirt-kids-red-m").product, "a3-portrait"), "a4-portrait");
});
