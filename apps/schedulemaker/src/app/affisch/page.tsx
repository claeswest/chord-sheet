import { ClearPaidCart } from "@/components/PrintCart";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { accountsEnabled } from "@/lib/auth";
import { CONTACT } from "@/lib/site";
import { POSTERS, POSTER_SIZES, kronor, readCart, selection, postersEnabled } from "@/lib/posters";
import { fulfil } from "@/lib/posterOrders";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";

// The poster: what it is and the terms it is sold on, and where the buyer
// lands after paying.
//
// Back from Stripe with `?klart=<session>`, the order is sent to Gelato now
// rather than when Stripe's webhook gets here, which can be a few seconds
// behind (lib/posterOrders.ts, `fulfil`, is safe to call from both). Then on
// to an address without the session, so that a reload asks nothing again:
// `?tack=<cart>` once Gelato has the order, `?tack=1` while the webhook is
// still trying.

export const metadata: Metadata = {
  title: "Beställ ditt schema i tryck – Fixa schemat",
  description: "Få schemat tryckt på affisch, kläder, tygkasse eller anteckningsbok och hemskickat.",
  // Not for search engines until posters are on sale.
  robots: { index: false, follow: true },
};

export default async function PosterPage({
  searchParams,
}: {
  searchParams: Promise<{ klart?: string; tack?: string; vantar?: string }>;
}) {
  const { klart, tack, vantar } = await searchParams;

  if (klart) {
    let to = "/affisch?vantar=1";
    if (postersEnabled()) {
      try {
        const done = await fulfil(klart);
        // Paid is paid, whether Gelato has the order yet or not: the webhook
        // keeps trying, and the buyer has nothing left to do.
        if (done.ok) to = `/affisch?tack=${encodeURIComponent(done.size)}`;
        else if (done.reason === "failed") to = "/affisch?tack=1";
      } catch (e) {
        console.error(`[poster] thank-you page: ${e instanceof Error ? e.message : String(e)}`);
      }
    }
    redirect(to);
  }

  const bought = tack ? readCart(tack) : null;

  const terms = (
    <ul>
      <li>
        <strong>Säljare.</strong> HB Clavos (org.nr 969717-0646), Safjällsgatan 31, 431 39
        Mölndal, som driver Fixa schemat. Kontakt:{" "}
        <a href={`mailto:${CONTACT}`}>{CONTACT}</a>.
      </li>
      <li>
        <strong>Priset</strong> är det som visas när du beställer, med moms och frakt. Du betalar
        med kort via Stripe.
      </li>
      <li>
        <strong>Tryck och leverans.</strong> Varan trycks av vår tryckpartner Gelato, så nära
        dig som möjligt, och skickas till adressen du anger. Den kommer fram inom cirka 2–3 veckor
        från beställningen, och senast inom 30 dagar. Vi skickar bara inom Sverige.
      </li>
      <li>
        <strong>Ingen ångerrätt.</strong> Varan trycks efter ditt schema, och för varor som
        tillverkas efter köparens anvisningar gäller inte ångerrätten.
      </li>
      <li>
        <strong>Blev något fel?</strong> Är varan skadad eller felaktigt tryckt trycker vi en
        ny eller betalar tillbaka. Mejla oss inom 30 dagar, gärna med en bild.
      </li>
      <li>
        <strong>Dina uppgifter.</strong> Hur schemat och adressen hanteras står i{" "}
        <Link href="/integritet#affisch">integritetspolicyn</Link>.
      </li>
    </ul>
  );

  return (
    <>
      <SiteHeader current="other" />
      {tack && <ClearPaidCart receipt={tack} />}
      <main className="legal poster-page">
        {tack ? (
          <section className="poster-thanks">
            <div className="thanks-card">
              <span className="thanks-check" aria-hidden>
                <svg viewBox="0 0 24 24" width="30" height="30">
                  <path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" strokeWidth="2.6"
                    strokeLinecap="round" strokeLinejoin="round" />
                </svg>
              </span>
              <h1>Tack för din beställning!</h1>
              <p className="lead">
                {bought
                  ? "Betalningen är klar och beställningen har gått till tryckeriet. Kvittot har mejlats till dig."
                  : "Betalningen är klar, och vi skickar beställningen till tryckeriet inom kort. Kvittot har mejlats till dig."}
              </p>

              {bought && (
                <div className="thanks-order">
                  <h2>Din beställning</h2>
                  <ul>
                    {bought.items.map((i, index) => (
                      <li key={index}>
                        <span>{i.quantity} × {i.product.label}</span>
                        <span>{kronor(i.total)}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="thanks-total">
                    <span>Totalt med moms och frakt</span>
                    <strong>{kronor(bought.total)}</strong>
                  </p>
                </div>
              )}

              <ol className="thanks-steps" aria-label="Så går det till nu">
                <li className="done"><strong>Betalt</strong><span>Klart</span></li>
                <li><strong>Trycks</strong><span>Inom några dagar</span></li>
                <li><strong>Skickas</strong><span>Till adressen du angav</span></li>
                <li><strong>Hemma</strong><span>Inom cirka 2–3 veckor</span></li>
              </ol>

              <div className="thanks-actions">
                <Link href="/schema" className="btn primary">Tillbaka till schemat</Link>
                <Link href="/produkter" className="btn">Se fler produkter</Link>
              </div>
              <p className="thanks-help">
                Frågor om beställningen? Mejla <a href={`mailto:${CONTACT}`}>{CONTACT}</a>.
              </p>
            </div>
          </section>
        ) : vantar ? (
          <section className="poster-thanks">
            <h1>Betalningen är inte klar än</h1>
            <p className="lead">
              Vi har inte fått något besked om betalningen ännu. Har du betalat kommer ett kvitto
              med mejlet, och beställningen skickas så fort betalningen är klar.
            </p>
            <p>
              Frågor? Mejla <a href={`mailto:${CONTACT}`}>{CONTACT}</a>.
            </p>
          </section>
        ) : (
          <section>
            <h1>Beställ ditt schema i tryck</h1>
            <p><Link href="/produkter">Se bilder och välj produkt →</Link></p>
            <p className="lead">
              Gör schemat färdigt här på sidan och välj sedan <strong>Beställ tryck</strong> i sista
              steget. Lägg en eller flera produkter i varukorgen. När du har godkänt förhandsbilderna från Gelato går du vidare till betalning.
            </p>
            <ul className="poster-sizes">
              {POSTER_SIZES.map((s) => (
                <li key={s}>
                  <strong>{POSTERS[s].name}</strong> ({POSTERS[s].w} × {POSTERS[s].h} mm) –{" "}
                  {kronor(POSTERS[s].price)}
                </li>
              ))}
              <li>A4 med färdigmonterad träram – {kronor(selection("a4-frame-black")!.product.price)}</li>
              <li>A3 med upphängare i trä – {kronor(selection("hanger-a3-natural-wood")!.product.price)}</li>
              <li>Canvastavla 30 × 45 cm – {kronor(selection("canvas-30x45")!.product.price)}</li>
              <li>T-shirt för barn (XS–XL) – {kronor(selection("shirt-kids-white-m")!.product.price)}</li>
              <li>T-shirt för vuxna (unisex S–3XL) – {kronor(selection("shirt-unisex-white-m")!.product.price)}</li>
              <li>Hoodie för barn (XS–XL) – {kronor(selection("hoodie-kids-white-m")!.product.price)}</li>
              <li>Hoodie för vuxna (unisex S–3XL) – {kronor(selection("hoodie-unisex-white-m")!.product.price)}</li>
              <li>Sweatshirt för vuxna (unisex S–3XL) – {kronor(selection("sweatshirt-unisex-white-m")!.product.price)}</li>
              <li>Tygkasse – {kronor(selection("bag-natural")!.product.price)}</li>
              <li>Anteckningsbok A5 – {kronor(selection("notebook-a5")!.product.price)}</li>
            </ul>
            <p>På T-shirt, hoodie och sweatshirt kan du välja tryck på framsidan eller ryggen till samma pris.</p>
            <p>Priset gäller med moms och frakt inom Sverige. Varan kommer fram inom cirka 2–3 veckor.</p>
            {!postersEnabled() && (
              <p>
                <strong>Det går inte att beställa tryck än.</strong> Det kommer snart.
              </p>
            )}
          </section>
        )}

        {tack ? (
          // After paying the terms are for looking up, not for reading.
          <details id="villkor" className="thanks-terms">
            <summary>Villkor för tryck</summary>
            {terms}
          </details>
        ) : (
          <section id="villkor">
            <h2>Villkor för tryck</h2>
            {terms}
          </section>
        )}
      </main>
      <SiteFooter accounts={accountsEnabled} />
    </>
  );
}
