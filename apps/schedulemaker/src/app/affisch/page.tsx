import { ClearPaidCart } from "@/components/PrintCart";
import type { Metadata } from "next";
import Image from "next/image";
import { storefront, sceneFile } from "@/lib/storefront";
import styles from "./page.module.css";
import Link from "next/link";
import { redirect } from "next/navigation";
import { accountsEnabled } from "@/lib/auth";
import { CONTACT } from "@/lib/site";
import { POSTERS, isPosterSize, kronor, readCart, selection, postersEnabled } from "@/lib/posters";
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
      <main className={tack || vantar ? "legal poster-page" : styles.page}>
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
          <header className={styles.hero}>
            <div>
              <h1>Ditt schema i tryck</h1>
              <p>Välj en produkt och gör klart ditt schema. I sista steget väljer du <strong>Beställ tryck</strong> och lägger produkterna i varukorgen. Du får se och godkänna Gelatos förhandsbilder innan du betalar.</p>
              <nav aria-label="Beställ tryck">
                <Link href="/produkter">Välj produkt →</Link>
                <a href="#priser">Se priser</a>
                <a href="#villkor">Köpvillkor</a>
              </nav>
            {!postersEnabled() && (
              <p>
                <strong>Det går inte att beställa tryck än.</strong> Det kommer snart.
              </p>
            )}
            </div>
            <Image src={"/miljo/" + sceneFile("hanger", "wall")} width={400} height={400}
              alt="Skolschema med trälister ovanför skrivbordet" unoptimized />
          </header>
        )}

        {tack ? (
          // After paying the terms are for looking up, not for reading.
          <details id="villkor" className="thanks-terms">
            <summary>Villkor för tryck</summary>
            {terms}
          </details>
        ) : !vantar ? (
          <>
            <section id="villkor" className={styles.terms}>
              <div>
                <h2>Köpvillkor</h2>
                <p>Frågor om din beställning?</p>
                <a href={`mailto:${CONTACT}`}>{CONTACT}</a>
              </div>
              {terms}
            </section>
            <section id="priser" className={styles.prices}>
              <h2>Priser för tryck</h2>
              <p>Moms och frakt inom Sverige ingår. På alla plagg kostar framtryck och ryggtryck lika mycket.</p>
              <div className={styles.list}>
                {storefront.map(item => (
                  <Link key={item.id} href={item.href}>
                    <Image src={item.image} alt="" width={68} height={68} />
                    <div>
                      <h3>{item.name}</h3>
                      {item.sizes.map(size => {
                        const v = selection(size)!.product;
                        const label = isPosterSize(size) ? v.name + " (" + POSTERS[size].w + " × " + POSTERS[size].h + " mm)"
                          : v.cut ? v.cut === "kids" ? "Barn XS–XL" : "Vuxen unisex S–3XL"
                          : v.kind === "bag" ? "Natur" : v.name;
                        return <span key={size}>{label}<b>{kronor(v.price)}</b></span>;
                      })}
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          </>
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
