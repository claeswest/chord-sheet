import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { accountsEnabled } from "@/lib/auth";
import { CONTACT } from "@/lib/site";
import { POSTERS, POSTER_SIZES, kronor, isPosterSize, postersEnabled } from "@/lib/posters";
import { fulfil } from "@/lib/posterOrders";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";

// The poster: what it is and the terms it is sold on, and where the buyer
// lands after paying.
//
// Back from Stripe with `?klart=<session>`, the order is sent to Gelato now
// rather than when Stripe's webhook gets here, which can be a few seconds
// behind (lib/posterOrders.ts, `fulfil`, is safe to call from both). Then on
// to an address without the session, so that a reload asks nothing again.

export const metadata: Metadata = {
  title: "Schemat som affisch – Fixa schemat",
  description: "Få schemat tryckt på affischpapper i A4 eller A3 och hemskickat.",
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
        if (done.ok) to = `/affisch?tack=${done.size}`;
        else if (done.reason === "failed") to = "/affisch?tack=1";
      } catch (e) {
        console.error(`[poster] thank-you page: ${e instanceof Error ? e.message : String(e)}`);
      }
    }
    redirect(to);
  }

  const bought = tack ? (isPosterSize(tack) ? POSTERS[tack] : null) : undefined;

  return (
    <>
      <SiteHeader current="other" />
      <main className="legal poster-page">
        {tack ? (
          <section className="poster-thanks">
            <h1>Tack för din beställning!</h1>
            <p className="lead">
              {bought ? `Din affisch i ${bought.name} ` : "Din affisch "}
              trycks nu och skickas till adressen du angav. Den kommer fram inom cirka 2–3 veckor. Kvittot har mejlats till dig.
            </p>
            <p>
              Har du frågor om beställningen? Mejla <a href={`mailto:${CONTACT}`}>{CONTACT}</a>.
            </p>
            <p>
              <Link href="/schema" className="btn primary">
                Tillbaka till schemat
              </Link>
            </p>
          </section>
        ) : vantar ? (
          <section className="poster-thanks">
            <h1>Betalningen är inte klar än</h1>
            <p className="lead">
              Vi har inte fått något besked om betalningen ännu. Har du betalat kommer ett kvitto
              med mejlet, och affischen skickas så fort betalningen är klar.
            </p>
            <p>
              Frågor? Mejla <a href={`mailto:${CONTACT}`}>{CONTACT}</a>.
            </p>
          </section>
        ) : (
          <section>
            <h1>Schemat som affisch</h1>
            <p className="lead">
              Gör schemat färdigt här på sidan och välj sedan <strong>Beställ affisch</strong> i sista
              steget. Vi trycker det på affischpapper och skickar hem det.
            </p>
            <ul className="poster-sizes">
              {POSTER_SIZES.map((s) => (
                <li key={s}>
                  <strong>{POSTERS[s].name}</strong> ({POSTERS[s].w} × {POSTERS[s].h} mm) –{" "}
                  {kronor(POSTERS[s].price)}
                </li>
              ))}
            </ul>
            <p>Priset gäller med moms och frakt inom Sverige. Affischen kommer fram inom cirka 2–3 veckor.</p>
            {!postersEnabled() && (
              <p>
                <strong>Det går inte att beställa affischer än.</strong> Det kommer snart.
              </p>
            )}
          </section>
        )}

        <section id="villkor">
          <h2>Villkor för affischer</h2>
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
              <strong>Tryck och leverans.</strong> Affischen trycks av vår tryckpartner Gelato, så nära
              dig som möjligt, och skickas till adressen du anger. Den kommer fram inom cirka 2–3 veckor
              från beställningen, och senast inom 30 dagar. Vi skickar bara inom Sverige.
            </li>
            <li>
              <strong>Ingen ångerrätt.</strong> Affischen trycks efter ditt schema, och för varor som
              tillverkas efter köparens anvisningar gäller inte ångerrätten.
            </li>
            <li>
              <strong>Blev något fel?</strong> Är affischen skadad eller felaktigt tryckt trycker vi en
              ny eller betalar tillbaka. Mejla oss inom 30 dagar, gärna med en bild.
            </li>
            <li>
              <strong>Dina uppgifter.</strong> Hur schemat och adressen hanteras står i{" "}
              <Link href="/integritet#affisch">integritetspolicyn</Link>.
            </li>
          </ul>
        </section>
      </main>
      <SiteFooter accounts={accountsEnabled} />
    </>
  );
}
