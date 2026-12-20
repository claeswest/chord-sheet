import test from "node:test";
import assert from "node:assert/strict";
import { registerHooks } from "node:module";
import { existsSync } from "node:fs";

const hooks = registerHooks({
  resolve(specifier, context, next) {
    return next(["./posters", "./site", "./storefront"].includes(specifier) ? specifier + ".ts" : specifier, context);
  },
});
const { shoppingFeed } = await import("../src/lib/merchant.ts");
const { storefront, shoppingSizes, shopItem, productQuery } = await import("../src/lib/storefront.ts");
const { selection, kronor } = await import("../src/lib/posters.ts");
hooks.deregister();

test("Shopping links keep the pictured variant and exact price through the editor", () => {
  const feed = shoppingFeed(true);
  const items = feed.split("<item>").slice(1).map(s => s.split("</item>")[0]);
  const ids = new Set();
  assert.equal(storefront.length, 9);
  for (const product of storefront) {
    assert.ok(existsSync(new URL("../public" + product.image, import.meta.url)));
    const sizes = shoppingSizes(product);
    assert.ok(sizes.length);
    for (const size of sizes) {
      assert.ok(!ids.has(size));
      ids.add(size);
      const entry = items.find(row => row.includes("<g:id>" + size + "</g:id>"));
      const v = selection(size).product;
      assert.ok(!v.back);
      assert.ok(entry.includes("<g:price>" + (v.price / 100).toFixed(2) + " SEK</g:price>"));
      assert.ok(entry.includes("<g:image_link>https://fixaschemat.se" + product.image + "</g:image_link>"));
      const extras = [...entry.matchAll(/<g:additional_image_link>([^<]+)<\/g:additional_image_link>/g)].map(m => m[1]);
      const views = { poster: ["wall", "fridge"], bag: ["hall", "desk"], notebook: ["desk"] }[product.id]
        ?? (v.cut ? ["rail", "desk"] : ["wall"]);
      assert.deepEqual(extras, views.map(view => "https://fixaschemat.se/miljo/" + product.id + "-" + view + ".jpg"));
      if (v.cut) assert.ok(entry.includes("<g:size>" + v.name + "</g:size>") && entry.includes("<g:age_group>"));
      const url = new URL(entry.match(/<g:link>([^<]+)/)[1]);
      assert.equal(url.pathname, product.href);
      const page = shopItem(product.slug, url.searchParams.get("variant"));
      assert.equal(page.priceLabel, kronor(v.price));
      const query = new URLSearchParams(productQuery(page));
      assert.equal(shopItem(query.get("produkt"), query.get("variant")).sizes[0], size);
    }
  }
  assert.equal(ids.size, items.length);
  assert.ok(ids.has("hoodie-unisex-navy-xl"));
  assert.equal(shopItem("skolschema-tshirt", "a3"), undefined);
  assert.equal(shopItem("skolschema-tshirt", "shirt-kids-red-m"), undefined);
  assert.equal(shopItem("skolschema-affisch").sizes.length, 3);
  assert.equal(shoppingFeed(false).match(/>out_of_stock</g).length, items.length);
});
