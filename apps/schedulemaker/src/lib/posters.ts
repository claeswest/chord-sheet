// Printed schedules on posters and shirts. The single
// source of truth for what is sold, at what price, and which product at the
// print partner each one is.
//
// Asked for by the owner on 17 Dec 2026, A4 and A3 first. The print partner is
// Gelato (gelato.com), which prints in Sweden and takes orders by API; see
// lib/gelato.ts. Payment is a one-off Stripe Checkout (api/poster/checkout),
// and a paid order is sent to Gelato from one place, lib/posterOrders.ts.
//
// Nothing here is for sale until every setting it needs is present — see
// `postersEnabled`. Without them the editor shows no offer and the routes
// answer 503, which is how this can be deployed before the account at Gelato
// exists.
//
// A paid poster includes all styles. PDF export still follows the user plan.

export type PosterSize = "a4" | "a3";

export type PosterProduct = {
  size: PosterSize;
  /** What the buyer sees: "A3". */
  name: string;
  /** What it costs the buyer, VAT and delivery in it, in öre. */
  price: number;
  /** The trim size, portrait, in millimetres. */
  w: number;
  h: number;
  /**
   * The products at Gelato, by the sheet's orientation. Filled in from
   * Gelato's catalogue (scripts/gelato-posters.mjs prints the candidates);
   * empty until then, which keeps the poster off sale. Matt 200 g paper
   * ("200-gsm-uncoated"): Gelato's ordinary poster paper, printed in Sweden,
   * and no glare on a fridge door.
   */
  productUid: { portrait: string; landscape: string };
};

export const POSTERS: Record<PosterSize, PosterProduct> = {
  a4: {
    size: "a4",
    name: "A4",
    price: 18900,
    w: 210,
    h: 297,
    productUid: {
      portrait: "flat_product_pf_a4_pt_200-gsm-uncoated_cl_4-0_ct_none_prt_none_sft_none_set_none_ver",
      landscape: "flat_product_pf_a4_pt_200-gsm-uncoated_cl_4-0_ct_none_prt_none_sft_none_set_none_hor",
    },
  },
  a3: {
    size: "a3",
    name: "A3",
    price: 23900,
    w: 297,
    h: 420,
    productUid: {
      portrait: "flat_product_pf_a3_pt_200-gsm-uncoated_cl_4-0_ct_none_prt_none_sft_none_set_none_ver",
      landscape: "flat_product_pf_a3_pt_200-gsm-uncoated_cl_4-0_ct_none_prt_none_sft_none_set_none_hor",
    },
  },
};

export const POSTER_SIZES: PosterSize[] = ["a4", "a3"];

/** Where a poster can be sent. Sweden only, to begin with. */
export const POSTER_COUNTRIES = ["SE"] as const;

/** The bleed Gelato asks for on every side, in millimetres. */
export const BLEED_MM = 4;

/** How fine the print file is: Gelato's own figure for posters. */
export const POSTER_DPI = 300;

/**
 * How long the schedule behind an order is kept, at most, if nothing comes to
 * say it has been printed and sent. It is the file Gelato prints from, and is
 * deleted as soon as the order ships (api/gelato/webhook).
 */
export const KEEP_DAYS = 30;

export function isPosterSize(v: unknown): v is PosterSize {
  return v === "a4" || v === "a3";
}

/** The sheet's paper for a poster of this size, keeping its orientation. */
export function posterPaper(size: PosterSize, paper: string): string {
  return `${size}-${paper.endsWith("portrait") ? "portrait" : "landscape"}`;
}

export function orientationOf(paper: string): "portrait" | "landscape" {
  return paper.endsWith("portrait") ? "portrait" : "landscape";
}

/**
 * Whether posters can be bought here.
 *
 * Everything or nothing, for the same reason as Plus (lib/stripe.ts): a
 * payment that cannot become a printed poster is worse than no button. The
 * Stripe webhook secret is how a payment is heard of when the buyer closes
 * the tab; Gelato's key is how the order is placed; its webhook secret is how
 * the order is heard of again, and the schedule deleted once it has shipped.
 */
export function postersEnabled(): boolean {
  return Boolean(
    process.env.STRIPE_SECRET_KEY &&
      process.env.STRIPE_WEBHOOK_SECRET &&
      process.env.GELATO_API_KEY &&
      process.env.GELATO_WEBHOOK_SECRET &&
      process.env.DATABASE_URL &&
      POSTER_SIZES.every((s) => POSTERS[s].productUid.portrait && POSTERS[s].productUid.landscape),
  );
}

export const MAX_QUANTITY = 10;
const measurements = {
  kids: { xs: [406,521], s: [432,559], m: [457,597], l: [483,635], xl: [508,673] },
  unisex: { s: [460,710], m: [510,740], l: [560,760], xl: [610,790], "2xl": [660,810], "3xl": [710,850] },
};
export const kinds = { poster: "Affisch", shirt: "T-shirt", hoodie: "Hoodie", bag: "Tygkasse", notebook: "Anteckningsbok" };
export type Kind = keyof typeof kinds;
export const colors = { white: "Vit", black: "Svart", navy: "Marinblå", red: "Röd", natural: "Natur" };
export type Color = keyof typeof colors;
export type Cut = keyof typeof measurements;
export const NOTEBOOK_PAGES = 32;
export type Product = {
  kind: Kind;
  size: string;
  name: string;
  label: string;
  price: number;
  w?: number;
  h?: number;
  cut?: Cut;
  color?: Color;
  productUid: { portrait: string; landscape: string };
};

const products = new Map<string, Product>();
function add(product: Omit<Product, "productUid">, uid: string) {
  products.set(product.size, { ...product, productUid: { portrait: uid, landscape: uid } });
}
for (const size of POSTER_SIZES) {
  const p = POSTERS[size];
  products.set(size, { ...p, kind: "poster", label: "Affisch " + p.name });
}
const hoodie = {
  kids: { xs: [406,502], s: [432,540], m: [457,572], l: [483,610], xl: [508,648] },
  unisex: { s: [508,686], m: [559,711], l: [610,737], xl: [660,762], "2xl": [711,787], "3xl": [762,813] },
};
for (const color of Object.keys(colors) as Color[]) {
  add({ kind: "bag", size: "bag-" + color, color, name: "Tygkasse", label: "Tygkasse, " + colors[color], price: 32900 },
    `bag_product_bsc_tote-bag_bqa_clc_bsi_std-t_bco_${color}_bpr_4-0`);
  if (color === "natural") continue;
  for (const kind of ["shirt", "hoodie"] as const) {
    const model = kind === "shirt" ? "t-shirt_gsc_crewneck" : "hoodie_gsc_pullover";
    const sizes = kind === "shirt" ? measurements : hoodie;
    for (const cut of ["kids", "unisex"] as const) {
      const price = kind === "shirt" ? (cut === "kids" ? 24900 : 29900) : (cut === "kids" ? 49900 : 54900);
      for (const [id, [w, h]] of Object.entries(sizes[cut])) {
        const size = `${kind}-${cut}-${color}-${id}`;
        const name = id.toUpperCase();
        const label = `${colors[color]} ${kinds[kind].toLowerCase()}, ${cut === "kids" ? "barn" : "vuxen (unisex)"} ${name}`;
        add({ kind, size, cut, color, name, label, w, h, price },
          `apparel_product_gca_${model}_gcu_${cut}_gqa_classic_gsi_${id}_gco_${color}_gpr_4-0`);
      }
    }
  }
}
add({ kind: "notebook", size: "notebook-a5", name: "A5", label: "Spiralbunden anteckningsbok A5", price: 34900 },
  "wire-o-multi-page-brochures_pf_a5_pt_90-gsm-uncoated_cl_4-4_bt_wire-o-left_cpt_300-gsm-uncoated_ver");

export function selection(size: unknown, quantity: unknown = 1) {
  const product = typeof size === "string" && products.get(size);
  if (!product || typeof quantity !== "number" || !Number.isInteger(quantity) || quantity < 1 || quantity > MAX_QUANTITY) return null;
  return { product, quantity, total: product.price * quantity,
    key: quantity === 1 ? product.size : product.size + ":" + quantity };
}

// Existing single-copy orders use just the size. Keep the variant and count
// together in that same column, independent of future price changes.
export function readSelection(key: string) {
  const [size, count = "1"] = key.split(":");
  const item = selection(size, Number(count));
  return item?.key === key ? item : null;
}

export type CartLine = { size: string; quantity: number };
export type PrintItem = NonNullable<ReturnType<typeof selection>>;

// Store a comma-separated list of the existing variant keys. A previous
// single-product order is already a valid one-line cart.
export function priceCart(lines: unknown) {
  if (!Array.isArray(lines) || !lines.length || lines.length > products.size) return null;
  const items: PrintItem[] = [];
  const seen = new Set<string>();
  for (const line of lines) {
    const item = selection(line?.size, line?.quantity);
    if (!item || line.quantity === undefined || seen.has(item.product.size)) return null;
    seen.add(item.product.size);
    items.push(item);
  }
  return {
    items,
    key: items.map(i => i.key).join(","),
    total: items.reduce((sum, i) => sum + i.total, 0),
  };
}

export function readCart(key: string) {
  const lines = key.split(",").map(part => {
    const item = readSelection(part);
    return item && { size: item.product.size, quantity: item.quantity };
  });
  return priceCart(lines);
}

export type PosterOffer = Omit<Product, "productUid">[];

export function posterOffer(): PosterOffer | null {
  if (!postersEnabled()) return null;
  return Array.from(products.values(), ({ kind, size, name, label, price, w, h, cut, color }) =>
    ({ kind, size, name, label, price, w, h, cut, color }));
}

/** "149 kr". */
export function kronor(ore: number): string {
  return new Intl.NumberFormat("sv-SE", {
    style: "currency",
    currency: "SEK",
    minimumFractionDigits: ore % 100 === 0 ? 0 : 2,
  }).format(ore / 100);
}
