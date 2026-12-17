// Posters: the schedule printed on good paper and sent home. The single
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
// Printing a Plus style on a poster follows the plan, as the PDF does: on
// Gratis it prints in the default style. plans.ts decides that, not this file.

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

/** What the editor is told: the sizes and prices, or null when nothing is for sale. */
export type PosterOffer = { size: PosterSize; name: string; price: number }[];

export function posterOffer(): PosterOffer | null {
  if (!postersEnabled()) return null;
  return POSTER_SIZES.map((s) => ({ size: s, name: POSTERS[s].name, price: POSTERS[s].price }));
}

/** "149 kr". */
export function kronor(ore: number): string {
  return new Intl.NumberFormat("sv-SE", {
    style: "currency",
    currency: "SEK",
    minimumFractionDigits: ore % 100 === 0 ? 0 : 2,
  }).format(ore / 100);
}
