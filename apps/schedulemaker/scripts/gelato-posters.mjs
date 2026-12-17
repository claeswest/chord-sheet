// node scripts/gelato-posters.mjs [quote]
//
// Lists Gelato's unframed posters in A4 and A3, portrait and landscape, for
// filling in `productUid` in src/lib/posters.ts. With `quote`, also asks what
// one of each costs delivered to Sweden, in SEK — product and the cheapest
// shipping — so the prices in posters.ts can be set above it.
//
// Reads GELATO_API_KEY from the environment or this app's .env. Places no
// order: the quote endpoint only answers what an order would cost.

import { existsSync } from "node:fs";

if (!process.env.GELATO_API_KEY && existsSync(".env")) process.loadEnvFile(".env");
const KEY = process.env.GELATO_API_KEY;
if (!KEY) {
  console.error("GELATO_API_KEY is not set (in the environment or .env).");
  process.exit(1);
}
const headers = { "Content-Type": "application/json", "X-API-KEY": KEY };

async function call(url, body) {
  const res = await fetch(url, { method: body ? "POST" : "GET", headers, body: body && JSON.stringify(body) });
  const text = await res.text();
  if (!res.ok) throw new Error(`${res.status} ${url}: ${text.slice(0, 300)}`);
  return JSON.parse(text);
}

const catalog = await call("https://product.gelatoapis.com/v3/catalogs/posters");
console.log("Attributes in the poster catalogue:");
for (const a of catalog.productAttributes ?? []) {
  const values = Array.isArray(a.values) ? a.values : Object.values(a.values ?? {});
  const names = values.map((v) => (typeof v === "object" ? v.productAttributeValueUid : v));
  if (["Orientation", "PaperType", "UnifiedPaperType", "CoatingType"].includes(a.productAttributeUid)) {
    console.log(`  ${a.productAttributeUid}: ${names.join(", ")}`);
  }
}

const found = [];
for (const format of ["A4", "A3"]) {
  for (const orientation of ["ver", "hor"]) {
    const out = await call("https://product.gelatoapis.com/v3/catalogs/posters/products:search", {
      attributeFilters: { PaperFormat: [format], Orientation: [orientation] },
      limit: 100,
    });
    console.log(`\n${format} ${orientation === "ver" ? "portrait" : "landscape"}: ${out.products.length} products`);
    for (const p of out.products) {
      const se = (p.supportedCountries ?? []).includes("SE") ? "SE" : "  ";
      console.log(`  ${se} ${p.productUid}  [${p.attributes.PaperType ?? "?"}]`);
      found.push({ format, orientation, uid: p.productUid, paper: p.attributes.PaperType, se: se === "SE" });
    }
  }
}

if (process.argv.includes("quote")) {
  console.log("\nWhat one costs delivered to Sweden (SEK, VAT as Gelato states it):");
  // An address only to ask the price with; nothing is ordered.
  const recipient = {
    country: "SE", firstName: "Prov", lastName: "Pris", addressLine1: "Drottninggatan 1",
    city: "Stockholm", postCode: "11151", email: "prov@example.com",
  };
  // Poster papers Gelato prints in or near Sweden; cards and flyers left out.
  const papers = ["200-gsm-uncoated", "200-gsm-coated-silk", "250-gsm-uncoated-offwhite-archival", "170-gsm-coated-silk", "170-gsm-uncoated"];
  for (const p of found.filter((f) => f.se && /^(flat_product|posters)_/.test(f.uid) && papers.includes(f.paper))) {
    try {
      const q = await call("https://order.gelatoapis.com/v4/orders:quote", {
        orderReferenceId: "price-check",
        customerReferenceId: "fixaschemat",
        currency: "SEK",
        allowMultipleQuotes: false,
        recipient,
        products: [{ itemReferenceId: "1", productUid: p.uid, quantity: 1 }],
      });
      const quote = q.quotes?.[0];
      const product = quote?.products?.[0]?.price;
      const ship = (quote?.shipmentMethods ?? []).sort((a, b) => a.price - b.price)[0];
      console.log(
        `  ${p.format} ${p.orientation} ${p.paper}: product ${product}, shipping ${ship?.price} (${ship?.name}, ${ship?.minDeliveryDays}–${ship?.maxDeliveryDays} days, from ${quote?.fulfillmentCountry})`,
      );
    } catch (e) {
      console.log(`  ${p.uid}: ${e.message}`);
    }
  }
}
