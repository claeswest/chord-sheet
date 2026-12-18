import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import ts from "typescript";
import * as products from "../src/lib/posters.ts";
import * as gelato from "../src/lib/gelato.ts";

// Run the actual order flow with in-memory storage and no network or credentials.
function fixture(t) {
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
      draft.items[0].files[0].id = "original";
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
  };
  const source = readFileSync(new URL("../src/lib/posterOrders.ts", import.meta.url), "utf8");
  const js = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } });
  const api = {};
  const require = createRequire(import.meta.url);
  new Function("exports", "require", js.outputText)(api, key => mocks[key] ?? require(key));
  const item = products.selection("hoodie-kids-black-xs", 2);
  return {
    api, calls,
    wrongAddress: () => { wrongAddress = true; },
    expire: () => { row.createdAt = new Date(0); },
    reprice: () => { row.amount += 100; },
    begin: () => api.beginPreview({ paper: "a3-landscape" }, item, null),
    show: () => { draft.items[0].previews = [{ type: "preview_default", url: "https://example.test/art" }]; },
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
