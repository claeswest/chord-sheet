import { clearTextileBackground, isTextile, textileLayout } from "../src/lib/textile.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { notebookPdf } from "../src/lib/notebook.ts";
import { NOTEBOOK_PAGES, selection, readSelection, posterOffer } from "../src/lib/posters.ts";
import { placeOrder } from "../src/lib/gelato.ts";

test("catalogue, totals and stored order selections", () => {
  for (const key of ["STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET", "GELATO_API_KEY", "GELATO_WEBHOOK_SECRET", "DATABASE_URL"]) {
    process.env[key] = "test";
  }
  const offer = posterOffer();
  assert.equal(offer.length, 96);
  assert.equal(new Set(offer.map(o => o.size)).size, 96);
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

test("A5 notebook has 32 pages and safe cover margins in both orientations", async () => {
  const { default: sharp } = await import("sharp");
  const { getDocument, OPS } = await import("pdfjs-dist/legacy/build/pdf.mjs");
  for (const [width, height] of [[297, 210], [210, 297]]) {
    const jpeg = await sharp({ create: { width, height, channels: 3, background: "white" } }).jpeg().toBuffer();
    const data = new Uint8Array(notebookPdf(jpeg, NOTEBOOK_PAGES));
    const task = getDocument({ data });
    const doc = await task.promise;
    assert.equal(doc.numPages, 32);
    const page = await doc.getPage(1);
    const mm = 25.4 / 72;
    assert.equal(Math.round(page.view[2] * mm), 156);
    assert.equal(Math.round(page.view[3] * mm), 218);
    const ops = await page.getOperatorList();
    const matrix = new DOMMatrix();
    ops.fnArray.forEach((op, i) => {
      if (op === OPS.transform) matrix.multiplySelf(new DOMMatrix(ops.argsArray[i]));
    });
    for (const x of [0, 1]) for (const y of [0, 1]) {
      const px = (matrix.a * x + matrix.c * y + matrix.e) * mm;
      const py = (matrix.b * x + matrix.d * y + matrix.f) * mm;
      assert.ok(px >= 15.99 && px <= 146.01 && py >= 9.99 && py <= 208.01);
    }
    await task.destroy();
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
  for (const kind of ["shirt", "hoodie", "bag"]) {
    assert.ok(isTextile(kind));
    for (const size of ["a3", "a4"]) {
      const portrait = textileLayout(kind, size + "-portrait");
      const landscape = textileLayout(kind, size + "-landscape");
      assert.ok(portrait.hMm > portrait.wMm);
      assert.ok(landscape.wMm > landscape.hMm);
    }
  }
});
