import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import ts from "typescript";
import * as products from "../src/lib/posters.ts";
import * as gelato from "../src/lib/gelato.ts";
import * as textile from "../src/lib/textile.ts";

// Run the actual order flow with in-memory storage and no network or credentials.
function fixture(t, lines = [{ size: "hoodie-kids-black-xs", quantity: 2 }], orientations) {
  const calls = [];
  let wrongAddress = false;
  let row, draft, session;
  const posterOrder = {
    create: async ({ data }) => row = { ...data, createdAt: new Date() },
    findUnique: async () => row && { ...row },
    update: async ({ where, data }) => {
      if (where.status && row.status !== where.status) throw { code: "P2025" };
      return Object.assign(row, data);
    },
    delete: async () => { row = undefined; },
  };
  const sessions = {
    create: async data => {
      calls.push("stripe");
      session = { ...data, id: "session", url: "https://example.test/checkout", payment_status: "unpaid" };
      return session;
    },
    retrieve: async () => session,
  };
  process.env.GELATO_API_KEY = "test";
  process.env.GELATO_ORDER_TYPE = "";
  t.mock.method(globalThis, "fetch", async (url, opts) => {
    const data = opts.body && JSON.parse(opts.body);
    calls.push(opts.method);
    if (opts.method === "POST") {
      assert.equal(data.orderType, "draft");
      draft = { ...data, id: "draft-id" };
      draft.items.forEach((line, i) => { line.files[0].id = "original-" + i; });
    } else {
      assert.ok(url.includes("/orders/draft-id"));
    }
    if (opts.method === "PUT") {
      assert.ok(url.endsWith("/shipping-address"));
      assert.equal(data.email, "customer@example.com");
      return Response.json({ ...data, orderId: draft.id, postCode: wrongAddress ? "00000" : data.postCode });
    }
    if (opts.method === "PATCH") {
      assert.deepEqual(data, { orderType: "order" });
      draft.orderType = "order";
    }
    return Response.json(draft);
  });
  const mocks = {
    "@/generated/prisma": { Prisma: { DbNull: null } },
    "@/lib/prisma": { prisma: { posterOrder } },
    "@/lib/activity": { logActivity: async () => {} },
    "@/lib/site": { SITE_URL: "https://example.test" },
    "@/lib/stripe": { getStripe: () => ({ checkout: { sessions } }) },
    "@/lib/sheetState": { cleanState: state => state },
    "@/lib/gelato": gelato,
    "@/lib/posters": products,
    "@/lib/textile": textile,
  };
  const source = readFileSync(new URL("../src/lib/posterOrders.ts", import.meta.url), "utf8");
  const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
  const api = {};
  const require = createRequire(import.meta.url);
  new Function("exports", "require", js.outputText)(api, key => mocks[key] ?? require(key));
  const item = products.priceCart(lines, orientations);
  return {
    api, calls, item,
    wrongAddress: () => { wrongAddress = true; },
    expire: () => { row.createdAt = new Date(0); },
    reprice: () => { row.amount += 100; },
    begin: (paper = "a3-landscape") => api.beginPreview({ paper }, item, null),
    draft: () => draft,
    checkout: () => session,
    show: (i = 0) => { draft.items[i].previews = [{ type: "preview_default", url: "https://example.test/art" + i }]; },
    change: () => { draft.items[0].files[0].id = "changed"; },
    pay: () => Object.assign(session, {
      payment_status: "paid", amount_total: item.total, currency: "sek",
      collected_information: { shipping_details: { name: "Test Person", address: { country: "SE", postal_code: "12345" } } },
      customer_details: { email: "customer@example.com" },
    }),
  };
}

test("no checkout without a current approval, then submit that draft exactly once", async t => {
  const f = fixture(t);
  const id = await f.begin();
  assert.equal((await f.api.review(id)).approval, null);
  assert.equal(await f.api.start(id, "forged"), null);
  f.show();
  const proof = await f.api.review(id);
  assert.ok(proof.approval);
  assert.equal(await f.api.start(id, "forged"), null);
  assert.ok(!f.calls.includes("stripe"));
  assert.equal(await f.api.start(id, proof.approval), "https://example.test/checkout");
  assert.equal(await f.api.start(id, proof.approval), null);
  assert.equal((await f.api.fulfil("session")).reason, "unpaid");
  assert.ok(!f.calls.includes("PATCH"));
  f.pay();
  assert.equal((await f.api.fulfil("session")).status, "sent");
  await f.api.fulfil("session");
  assert.deepEqual(f.calls.filter(c => c !== "GET"), ["POST", "stripe", "PUT", "PATCH"]);
});

test("replaced artwork invalidates approval and cancellation deletes only a preview", async t => {
  const f = fixture(t);
  const id = await f.begin();
  f.show();
  const proof = await f.api.review(id);
  f.change();
  assert.equal(await f.api.start(id, proof.approval), null);
  await f.api.discardPreview(id);
  assert.deepEqual(f.calls.filter(c => c !== "GET"), ["POST", "DELETE"]);
});

test("an artwork change after checkout blocks submission", async t => {
  const f = fixture(t);
  const id = await f.begin();
  f.show();
  await f.api.start(id, (await f.api.review(id)).approval);
  f.pay();
  f.change();
  t.mock.method(console, "error", () => {});
  assert.equal((await f.api.fulfil("session")).reason, "failed");
  assert.ok(!f.calls.includes("PATCH"));
});

for (const action of ["expire", "reprice"]) {
  test(action + " invalidates an existing approval", async t => {
    const f = fixture(t);
    const id = await f.begin();
    f.show();
    const proof = await f.api.review(id);
    f[action]();
    assert.equal(await f.api.start(id, proof.approval), null);
    assert.ok(!f.calls.includes("stripe"));
  });
}

test("unconfirmed delivery address never reaches production", async t => {
  const f = fixture(t);
  const id = await f.begin();
  f.show();
  await f.api.start(id, (await f.api.review(id)).approval);
  f.pay();
  f.wrongAddress();
  t.mock.method(console, "error", () => {});
  assert.equal((await f.api.fulfil("session")).reason, "failed");
  assert.ok(!f.calls.includes("PATCH"));
});

test("A2, mounted A4 and both print sides keep distinct files through checkout", async t => {
  const f = fixture(t, ["a2", "a4-frame-dark-wood", "sweatshirt-unisex-red-xl",
    "sweatshirt-unisex-red-xl-back", "shirt-kids-black-xs-back", "hoodie-unisex-navy-m-back"]
    .map(size => ({ size, quantity: 1 })));
  const id = await f.begin();
  const items = f.draft().items;
  assert.match(items[0].productUid, /_pf_a2_.*_hor$/);
  assert.match(items[1].productUid, /mounted_product_.*_dark-wood_.*_pf_a4_.*_hor$/);
  assert.deepEqual(items.map(i => i.files[0].type), ["default", "default", "default", "back", "back", "back"]);
  const files = await Promise.all(items.map(i => f.api.printable(i.files[0].url.split("/").pop())));
  assert.equal(files[0].state.paper, "a2-landscape");
  assert.equal(files[1].state.paper, "a4-landscape");
  for (const [index, item] of items.entries()) {
    f.show(index);
    if (index >= 3) assert.match(item.productUid, /_gpr_0-4$/);
  }
  items[3].previews.push({ type: "preview_back", url: "https://example.test/back" });
  const proof = await f.api.review(id);
  assert.equal(proof.images[3], "https://example.test/back");
  assert.equal(proof.images[4], "https://example.test/art4");
  items[3].files[0].type = "default";
  await assert.rejects(f.api.review(id), /Unexpected Gelato print/);
  items[3].files[0].type = "back";
  await f.api.start(id, proof.approval);
  const lines = f.checkout().line_items;
  assert.deepEqual(lines.slice(0, 4).map(l => l.price_data.unit_amount), [32900, 49900, 44900, 44900]);
  assert.match(lines[3].price_data.product_data.description, /ryggen/);
});

for (const orientation of ["landscape", "portrait"]) {
  test(`notebook covers keep their own layout beside a ${orientation} poster`, async t => {
    const sizes = ["notebook-a5-portrait", "a3", "notebook-a5-landscape"];
    const f = fixture(t, sizes.map(size => ({ size, quantity: 1 })));
    const id = await f.begin("a4-" + orientation);
    const items = f.draft().items;
    const files = await Promise.all(items.map(i => f.api.printable(i.files[0].url.split("/").pop())));
    assert.deepEqual(files.map(p => p.state.paper), ["a4-portrait", "a3-" + orientation, "a4-landscape"]);
    assert.equal(items[0].productUid, items[2].productUid);
    assert.equal(items[0].pageCount, 32);
    assert.ok(items[1].productUid.endsWith(orientation === "portrait" ? "_ver" : "_hor"));
    items.forEach((_, i) => f.show(i));
    const proof = await f.api.review(id);
    await f.api.start(id, proof.approval);
    const lines = f.checkout().line_items;
    assert.match(lines[0].price_data.product_data.name, /stående schema/);
    assert.match(lines[2].price_data.product_data.name, /liggande schema/);
  });
}

test("previous notebook orders still use the original sheet orientation", async t => {
  const f = fixture(t, [{ size: "notebook-a5", quantity: 1 }]);
  await f.begin();
  const file = await f.api.printable(f.draft().items[0].files[0].url.split("/").pop());
  assert.equal(file.state.paper, "a4-landscape");
});

test("one checkout covers shirt, tote and poster with their own approved files", async t => {
  const lines = [
    { size: "shirt-unisex-white-m", quantity: 1 },
    { size: "bag-natural", quantity: 2 },
    { size: "a3", quantity: 1 },
  ];
  const f = fixture(t, lines);
  const id = await f.begin();
  const draft = f.draft();
  const tokens = draft.items.map(i => i.files[0].url.split("/").pop());
  assert.equal(new Set(tokens).size, 3);
  assert.deepEqual(draft.items.map(i => i.quantity), [1,2,1]);
  const files = await Promise.all(tokens.map(token => f.api.printable(token)));
  assert.deepEqual(files.map(file => file.kind), ["shirt", "bag", "poster"]);
  assert.equal(files[2].state.paper, "a3-landscape");
  assert.equal(await f.api.printable(tokens[0] + ".3"), null);
  f.show(0);
  f.show(1);
  assert.equal((await f.api.review(id)).approval, null);
  f.show(2);
  draft.items.reverse();
  const proof = await f.api.review(id);
  assert.deepEqual(proof.images.map(url => url.at(-1)), ["0","1","2"]);
  await f.api.start(id, proof.approval);
  const checkout = f.checkout().line_items;
  assert.deepEqual(checkout.map(i => i.quantity), [1,2,1]);
  assert.equal(checkout.reduce((sum,i) => sum + i.quantity * i.price_data.unit_amount, 0), 119600);
  f.pay();
  assert.equal((await f.api.fulfil("session")).status, "sent");
  assert.deepEqual(f.calls.filter(c => c !== "GET"), ["POST", "stripe", "PUT", "PATCH"]);
});

test("different schedules stay paired with their files, including repeated variants", async t => {
  const layouts = ["portrait", "landscape", "portrait", "landscape"];
  const lines = ["shirt-unisex-white-m", "bag-natural", "a3", "a3"].map((size, index) => ({
    size, quantity: index === 2 ? 2 : 1,
  }));
  const f = fixture(t, lines, layouts);
  const sheets = layouts.map((layout, index) => ({
    paper: "a4-" + layout, schedule: { title: "Klass " + index }, theme: "style-" + index,
  }));
  const id = await f.api.beginPreview(sheets, f.item, null);
  const items = f.draft().items;
  assert.match(items[2].productUid, /_ver$/);
  assert.match(items[3].productUid, /_hor$/);
  for (const [index, item] of items.entries()) {
    const file = await f.api.printable(item.files[0].url.split("/").pop());
    assert.deepEqual(file.state, { ...sheets[index], paper: (index < 2 ? "a4-" : "a3-") + layouts[index] });
    f.show(index);
  }
  items.reverse();
  const proof = await f.api.review(id);
  assert.deepEqual(proof.images.map(url => url.at(-1)), ["0","1","2","3"]);
  await f.api.start(id, proof.approval);
  const checkout = f.checkout().line_items;
  assert.deepEqual(checkout.map(i => i.quantity), [1,1,2,1]);
  assert.match(checkout[2].price_data.product_data.description, /stående/);
  assert.match(checkout[3].price_data.product_data.description, /liggande/);
  assert.doesNotMatch(JSON.stringify(checkout), /Klass/);
  f.pay();
  assert.equal((await f.api.fulfil("session")).status, "sent");
  assert.equal(products.readCart("a3@p,a3"), null);
});

test("cart validation rejects duplicate, invalid and empty lines and reads old orders", () => {
  const line = { size: "a4", quantity: 1 };
  for (const lines of [[], [line, line], [null], [line, { size: "fake", quantity: 1 }], [{size:"a4"}]]) {
    assert.equal(products.priceCart(lines), null);
  }
  assert.equal(products.readCart("a3:2").total, 47800);
  assert.equal(products.readCart("a3,bag-natural:2").total, 89700);
});

test("replacing just the second file invalidates the whole cart", async t => {
  const f = fixture(t, [{ size: "bag-natural", quantity: 1 }, { size: "a4", quantity: 1 }]);
  const id = await f.begin();
  f.show(0);
  f.show(1);
  const proof = await f.api.review(id);
  assert.ok(proof.approval);
  f.draft().items[1].files[0].id = "replacement";
  assert.equal(await f.api.start(id, proof.approval), null);
  assert.ok(!f.calls.includes("stripe"));
});
