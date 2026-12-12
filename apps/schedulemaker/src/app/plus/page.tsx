import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { cancellationPending } from "@clavos/core/billing";
import { accountsEnabled, currentAccount } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { THEMES } from "@/lib/themes";
import { CONTACT } from "@/lib/site";
import { plusPrice, priceInWords, sellingEnabled, type PlusPrice } from "@/lib/stripe";
import { confirmCheckout } from "@/lib/subscription";
import PlusBilling from "@/components/PlusBilling";
import PlusInterest from "@/components/PlusInterest";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";

// What Plus is, and the way to get it.
//
// Two pages in one, and which it is depends on the server's settings
// (lib/stripe.ts, `sellingEnabled`). Where Plus is for sale, this is where it
// is bought, and where someone who has it sees when it renews and finds the
// way to end it. Where it is not, the page says so more than once and asks
// who wants it instead — see components/PlusInterest.
//
// Either way it lists what exists and what does not yet, and keeps the two
// apart: a page that blurred that line would be selling something that is not
// there.
//
// What each tier includes is decided in lib/plans.ts, not here; this page
// describes that file and has to be kept in step with it by hand. What Plus
// costs is not written here at all: it is read from Stripe.

export const metadata: Metadata = {
  title: "Plus – Fixa schemat",
  description:
    "Plus är för dig som gör scheman åt andra: fler stilar och en egen webbsida för schemat, som alltid är uppdaterad.",
};

// What it shows depends on who is signed in.
export const dynamic = "force-dynamic";

const day = new Intl.DateTimeFormat("sv-SE", {
  day: "numeric",
  month: "long",
  year: "numeric",
  timeZone: "Europe/Stockholm",
});

/** "varje år", for the sentence about renewal. From the price, like the sum. */
function renewsEvery(price: PlusPrice): string {
  if (price.intervalCount !== 1) return "av sig självt";
  return { day: "varje dag", week: "varje vecka", month: "varje månad", year: "varje år" }[price.interval];
}

/**
 * The way to pay, where the page offers Plus. Twice on the page, above the
 * list and below the terms, so one definition.
 *
 * Signed out it is a link to the login page, which sends the buyer back here:
 * Plus belongs to an account, and there has to be one to put it on.
 */
function BuyButton({ signedIn }: { signedIn: boolean }) {
  return signedIn ? (
    <PlusBilling mode="checkout" label="Köp Plus" hint="Du betalar med kort hos Stripe." />
  ) : (
    <p className="plus-ask">
      <Link href="/login?next=plus" className="btn primary">
        Logga in för att köpa Plus
      </Link>
      <span className="hint">Plus hör till ett konto. Du kommer tillbaka hit när du har loggat in.</span>
    </p>
  );
}

export default async function PlusPage({
  searchParams,
}: {
  searchParams: Promise<{ klart?: string; tack?: string; avbrutet?: string }>;
}) {
  if (!accountsEnabled) redirect("/");
  const { klart, tack, avbrutet } = await searchParams;

  // Back from paying. Stripe will say so itself through the webhook, but that
  // can be a few seconds behind the buyer, who would then land on a page that
  // still offers to sell them what they just bought. So the session they came
  // back with is looked up now. Then on to an address without it, so that
  // reloading the page does not ask Stripe again.
  if (klart) {
    const buyer = await currentAccount();
    if (buyer && buyer.plan !== "plus") await confirmCheckout(buyer.id, klart);
    redirect("/plus?tack=1");
  }

  const account = await currentAccount();
  const user = account
    ? await prisma.user.findUnique({
        where: { id: account.id },
        select: {
          stripeSubscriptionId: true,
          stripeSubscriptionStatus: true,
          stripeCurrentPeriodEnd: true,
          stripeCancelAt: true,
        },
      })
    : null;

  const onPlus = account?.plan === "plus";
  /** A subscription at Stripe, paid or not. Without one, Plus was given, not bought. */
  const subscribed = Boolean(user?.stripeSubscriptionId);
  const selling = sellingEnabled();
  /** Nothing bought and nothing given, on a site that sells: the page is an offer. */
  // Not right after paying either: someone told "du behöver inte betala igen"
  // should not be looking at a buy button while Stripe catches up.
  const buying = !onPlus && !subscribed && selling && !tack;
  const price = buying ? await plusPrice() : null;

  const interested =
    account && !onPlus && !selling
      ? Boolean(
          await prisma.activityLog.findFirst({
            where: { userId: account.id, type: "plus_interest" },
            select: { id: true },
          }),
        )
      : false;

  const plusStyles = THEMES.filter((t) => t.plus);
  // In words, and counted, not typed: it went on saying "åtta" after a ninth
  // free style had been added.
  const free = THEMES.length - plusStyles.length;
  const freeCount =
    ["noll", "en", "två", "tre", "fyra", "fem", "sex", "sju", "åtta", "nio", "tio", "elva", "tolv"][free] ??
    String(free);

  return (
    <>
      <SiteHeader current="other" />
      <main className="legal plus-page">

      <h1>Plus</h1>
      <p className="legal-lead">
        För dig som gör scheman åt andra – en klass, ett lag, en fritidsgrupp. Allt som är gratis
        i dag förblir gratis: fota, redigera, skriv ut, dela och spara.
      </p>

      {avbrutet && !onPlus && !tack && (
        // Back from Stripe's checkout without paying. Said, because the page
        // looks the same as before and the question is whether anything was taken.
        <p className="plus-note" role="status">
          <strong>Köpet avbröts.</strong> Inget har dragits från ditt kort.
        </p>
      )}

      {tack && onPlus && (
        <div className="plus-thanks" role="status">
          <p>
            <strong>Tack! Nu har du Plus.</strong> De nya stilarna finns bland de andra i steg tre,
            och schemats egen webbsida skapar du under Dela med klassen.
          </p>
          <p className="plus-next">
            <Link href="/scheman" className="btn primary">
              Till mina scheman
            </Link>
            <Link href="/" className="btn">
              Gör ett nytt schema
            </Link>
          </p>
        </div>
      )}
      {tack && account && !onPlus && (
        // Paid, and Stripe has not confirmed it to us yet. Rare, and worth a
        // sentence: the alternative is a buyer looking at a buy button.
        <p className="plus-thanks" role="status">
          <strong>Tack! Betalningen är på väg.</strong> Plus slås på så fort den är bekräftad,
          oftast inom en minut. Ladda om sidan om en stund. Du behöver inte betala igen.
        </p>
      )}

      {onPlus && !tack && !subscribed && (
        <p className="plus-thanks" role="status">
          <strong>Du har Plus.</strong> Det är tilldelat ditt konto, så du betalar inget. De extra
          stilarna finns bland de andra i steg tre, och schemats egen webbsida skapar du under Dela
          med klassen.
        </p>
      )}

      {onPlus && subscribed && user && (
        <section className="plus-box">
          <h2>Ditt abonnemang</h2>
          {cancellationPending(user.stripeCancelAt) ? (
            <>
              <p>
                <strong>Abonnemanget är uppsagt.</strong> Du har Plus till och med{" "}
                <strong>{day.format(user.stripeCancelAt!)}</strong>. Sedan dras inget mer, och
                kontot blir Gratis.
              </p>
              <p className="hint">
                Dina sparade scheman finns kvar. Scheman i en Plus-stil visas då i standardstilen,
                och webbsidor du redan har skapat fortsätter att fungera.
              </p>
            </>
          ) : user.stripeSubscriptionStatus === "past_due" ? (
            <p>
              <strong>Den senaste betalningen gick inte igenom.</strong> Du har Plus kvar medan vi
              försöker dra den igen. Uppdatera eller byt kort under Hantera abonnemang, annars
              avslutas Plus.
            </p>
          ) : (
            <p>
              <strong>Du har Plus.</strong>
              {user.stripeCurrentPeriodEnd && (
                <>
                  {" "}
                  Abonnemanget förnyas automatiskt{" "}
                  <strong>{day.format(user.stripeCurrentPeriodEnd)}</strong>.
                </>
              )}
            </p>
          )}
          <PlusBilling
            mode="portal"
            label="Hantera abonnemang"
            hint={
              cancellationPending(user.stripeCancelAt)
                ? "Öppnar Stripes sida. Där kan du ta tillbaka uppsägningen fram till dess, och hämta kvitton."
                : user.stripeSubscriptionStatus === "past_due"
                  ? "Öppnar Stripes sida, där du byter kort, betalar eller säger upp."
                  : "Öppnar Stripes sida, där du säger upp, byter kort och hämtar kvitton."
            }
            quiet
          />
        </section>
      )}

      {!onPlus && subscribed && (
        <section className="plus-box">
          <h2>Ditt abonnemang</h2>
          <p>
            <strong>Abonnemanget är inte betalt, så Plus är avstängt.</strong> Betala det eller
            avsluta det under Hantera abonnemang. Dina sparade scheman finns kvar.
          </p>
          <PlusBilling
            mode="portal"
            label="Hantera abonnemang"
            hint="Öppnar Stripes sida, där du betalar, byter kort eller avslutar."
          />
        </section>
      )}

      {buying && price && (
        // The price and the way to pay come before the list of what is in it:
        // whoever arrives from a locked style already knows what they want,
        // and the first question is what it costs.
        <section className="plus-box plus-buy">
          <h2>Vad kostar det?</h2>
          <p className="plus-price">
            <strong>{priceInWords(price)}</strong>
            {price.taxIncluded && <span>inklusive moms</span>}
          </p>
          <p>
            Abonnemanget förnyas {renewsEvery(price)} tills du säger upp det. Det gör du själv här
            på sidan, när du vill.
          </p>
          <BuyButton signedIn={Boolean(account)} />
        </section>
      )}

      {buying && !price && (
        // For sale, but Stripe could not be asked what it costs. No price, no
        // buy button: nobody should be sent to pay a sum this page cannot name.
        <section className="plus-box">
          <h2>Vad kostar det?</h2>
          <p>Det går inte att köpa Plus just nu. Försök igen om en stund.</p>
        </section>
      )}

      <section>
        <h2>Det här ingår</h2>
        <ul className="plus-list">
          <li>
            <span className="plus-tag now">Finns nu</span>
            <strong>Fler stilar.</strong> {plusStyles.map((t) => t.name).join(", ")} – utöver de{" "}
            {freeCount} som alla har.
            <span className="plus-dots" aria-hidden>
              {plusStyles.map((t) => (
                <span key={t.id} style={{ background: t.dot }} />
              ))}
            </span>
          </li>
          <li>
            <span className="plus-tag now">Finns nu</span>
            <strong>Schemat får en egen webbsida.</strong> Skicka länken till klassen eller
            laget. Där kan de läsa schemat i mobilen, skriva ut det, ladda ner det som PDF eller
            göra ett eget av det. Ändrar du schemat ser alla det nya nästa gång de öppnar sidan.
            Du behöver inte skicka något nytt. Du skapar sidan under Dela i steg tre.
          </li>
          <li>
            <span className="plus-tag">Kommer</span>
            <strong>Skicka ut schemat.</strong> Spara en lista med mejladresser, till exempel
            klassens föräldrar, och skicka schemat till alla på en gång.
          </li>
        </ul>
      </section>

      {buying && price && (
        <section>
          <h2>Bra att veta innan du köper</h2>
          <ul className="plus-terms">
            <li>
              <strong>Förnyas automatiskt.</strong> Abonnemanget förnyas {renewsEvery(price)} tills
              du säger upp det.
            </li>
            <li>
              <strong>Säg upp när du vill.</strong> Det gör du själv här på sidan. Du har Plus kvar
              den tid du har betalat för, och sedan dras inget mer.
            </li>
            <li>
              <strong>14 dagars ångerrätt.</strong> Mejla{" "}
              <a href={`mailto:${CONTACT}`}>{CONTACT}</a> så betalar vi tillbaka.
            </li>
            <li>
              <strong>Du betalar med kort hos Stripe.</strong> Vi ser aldrig ditt kortnummer.
              Kvitton hämtar du här på sidan, under Hantera abonnemang.
            </li>
            <li>
              <strong>Du betalar för det som finns nu.</strong> Det som är märkt Kommer ingår när
              det är klart.
            </li>
            <li>
              <strong>Dina scheman finns kvar om du slutar.</strong> Scheman i en Plus-stil visas
              då i standardstilen, och webbsidor du har skapat fortsätter att fungera.
            </li>
          </ul>
          <BuyButton signedIn={Boolean(account)} />
        </section>
      )}

      {!onPlus && !selling && (
        <section>
          <h2>Går det att köpa?</h2>
          <p>
            Inte än, och vi vet inte vad det kommer att kosta. Först vill vi veta om någon vill ha
            det. Säg till här, så hör vi av oss när Plus finns.
          </p>
          <PlusInterest signedIn={Boolean(account)} email={account?.email ?? null} interested={interested} />
        </section>
      )}

      <p className="legal-back">
        <Link href="/">← Till startsidan</Link>
      </p>
      </main>
      <SiteFooter accounts={accountsEnabled} />
    </>
  );
}
