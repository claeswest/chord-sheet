import type { Metadata } from "next";
import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { accountsEnabled } from "@/lib/auth";
import { CONTACT } from "@/lib/site";

// The privacy page. It describes what the code does, so it goes out of date
// when the code changes. Look at it again when you:
//
// - send a schedule or a photo anywhere new, or keep one anywhere new
//   (app/api/read, app/api/pdf, lib/share.ts, lib/scheduleDb.ts)
// - send an uploaded PDF anywhere at all: today lib/pdfPage.ts draws the page
//   to a picture in the browser and only the picture is sent, and section 2
//   says the file never leaves the device
// - show a stored schedule to anyone but its owner: one way exists, the link
//   in lib/linkDb.ts, and section 4 describes exactly that one
// - add a column to User or Account, or a sign-in method (prisma/schema.prisma,
//   lib/auth.ts) — the list of what an account holds is spelled out below
// - log anything new, or put more than counts in the activity log
//   (lib/activity.ts and every logActivity call) — "plus_interest" is one, and
//   it is the row that is kept so someone can be written to; "schedule_read"
//   is another, the one row written without an account, and section 2 says
//   exactly what is in it
// - change what is kept about a payment or what Stripe is sent
//   (lib/subscription.ts, app/api/stripe/*) — sections 5, 7 and 8 describe it
// - change what a poster order sends, keeps or deletes (lib/posterOrders.ts,
//   lib/gelato.ts, app/api/poster/*, app/api/gelato/webhook) — section 6
// - load a script for every visitor: there is none today, and section 7 says so
// - move the database or the hosting: section 8 says both are in Frankfurt,
//   which for the server is the one line in apps/schedulemaker/vercel.json
// - turn PRINT_ON_SERVER off in components/SchedulerApp.tsx: section 3 is only true while it is on
//
// Every sentence here was checked against the code on the date below. Change
// UPDATED with the text.
//
// Written as one parent to another, like the rest of the app. It is not a
// lawyer's document and does not try to sound like one; what it must be is
// true and complete.

const UPDATED = "18 december 2026";

export const metadata: Metadata = {
  title: "Integritet – Fixa schemat",
  description:
    "Vad Fixa schemat gör med ert schema: vad som stannar i webbläsaren, vad som skickas, vad som sparas om du skapar ett konto, och hur du tar bort det.",
};

export default function PrivacyPage() {
  return (
    <>
      <SiteHeader current="other" />
      <main className="legal">

      <h1>Integritet</h1>
      <p className="legal-updated">Senast ändrad {UPDATED}</p>

      <p className="legal-lead">
        Ett skolschema säger vad ett barn heter, vilken klass det går i och var det är varje timme.
        Därför är appen byggd så att vi har så lite av det som möjligt. Här står vad som händer med
        ert schema, steg för steg.
      </p>

      <section>
        <h2>Kort sagt</h2>
        <ul>
          <li>
            Du behöver inget konto. Utan konto sparar vi schemat tillfälligt om du förhandsgranskar eller beställer ett tryck. Det enda vi annars noterar är att ett schema lästes av, inte vems.
          </li>
          <li>
            Schemat ligger i din egen webbläsare. Det skickas till oss bara när du ber om något som
            kräver det: att läsa av en bild, skapa en PDF eller förhandsgranska ett tryck.
          </li>
          <li>
            Skapar du ett konto och trycker på Spara lagras schemat hos oss tills du tar bort det.
            Du kan ta bort hela kontot själv, när du vill.
          </li>
          <li>
            Gelato får schemat när du förhandsgranskar. Först efter betalning får de ditt namn och din adress. Schemat
            tar vi bort när varan har skickats.
          </li>
          <li>Vi har ingen reklam och ingen besöksmätning, och säljer inga uppgifter.</li>
        </ul>
      </section>

      <section>
        <h2>1. Vem som ansvarar</h2>
        <p>
          HB Clavos, Sverige, driver Fixa schemat och ansvarar för de personuppgifter som beskrivs
          här. Frågor om något på den här sidan: <a href={`mailto:${CONTACT}`}>{CONTACT}</a>.
        </p>
      </section>

      <section>
        <h2>2. När du läser av ett schema</h2>
        <p>
          Bilden eller texten du laddar upp skickas till vår server och vidare till Googles
          AI-tjänst Gemini, som läser av den och skickar tillbaka schemat. Vi sparar varken bilden,
          texten eller det avlästa schemat. Vi använder Googles betaltjänst, där Google enligt sina
          villkor inte använder innehållet för att förbättra sina produkter.
        </p>
        <p>
          Laddar du upp en PDF görs sidan med schemat om till en bild i din webbläsare, och det är
          den bilden som skickas. Själva PDF-filen lämnar aldrig din enhet.
        </p>
        <p>
          Det avlästa schemat sparas i din webbläsare, så att det finns kvar om du laddar om sidan.
          Det ligger på din enhet och ingen annanstans. Rensar du webbläsarens data försvinner det.
          Originalbilden visas bredvid schemat medan du redigerar, men den sparas inte ens i
          webbläsaren.
        </p>
        <p>
          Varukorgen sparar en kopia av schemat för varje vara i den aktuella fliken.
          Kopian finns kvar när du byter schema. Du kan ta bort den genom att ta bort varan ur varukorgen.
        </p>
        <p>
          Vi räknar hur många scheman som läses av. För varje avläsning sparas en rad med
          tidpunkten, om det var en bild eller en text, och hur många lektioner schemat hade.
          Raden säger ingenting om vem du är och innehåller ingenting av det som står på schemat.
        </p>
        <p>
          För att ingen ska kunna överbelasta tjänsten räknar servern hur många avläsningar och
          PDF:er som kommer från samma internetadress under en kvart. Den räkningen ligger bara i
          serverns minne och sparas inte.
        </p>
      </section>

      <section>
        <h2>3. När du skapar en PDF</h2>
        <p>
          När du trycker på Skapa PDF skickas schemat till vår server, som gör filen och skickar
          tillbaka den. Schemat finns där i några sekunder medan filen görs. Det sparas inte och
          skrivs inte i någon logg.
        </p>
        <p>
          Skriv ut fungerar annorlunda: det sköter din egen webbläsare, och då skickas ingenting.
        </p>
      </section>

      <section>
        <h2>4. När du delar med klassen</h2>
        <p>
          Länken du får innehåller själva schemat: klass, skola, dagar, tider, ämnen, lärare, salar
          och anteckningar. Rubriken, till exempel ”Annas schema”, följer inte med. Schemat ligger
          i länken och skickas aldrig till oss.
        </p>
        <p>
          Alla som får länken kan läsa schemat, och den tjänst du skickar länken genom ser den
          också. Skicka den bara dit den ska.
        </p>
        <p>
          Har du Plus kan du i stället ge schemat en egen webbsida. Den fungerar annorlunda:
          schemat ligger sparat hos oss, och alla som har länken till sidan ser det som det är
          sparat, med rubriken, utan att logga in. De kan också skriva ut det och ladda ner det som
          PDF; filen görs då av vår server från det sparade schemat och sparas inte. Sidan finns
          tills du stänger av den eller tar bort schemat eller kontot.
        </p>
      </section>

      <section>
        <h2>5. Om du skapar ett konto</h2>
        <p>Ett konto är frivilligt. Har du ett sparar vi det här:</p>
        <ul>
          <li>
            <strong>Kontot.</strong> Din e-postadress, och det namn och den profilbild som Google
            lämnar när du loggar in. Vi sparar också att du loggade in med Google och de uppgifter
            Google skickar för att visa att inloggningen är giltig. Vi får aldrig ditt lösenord.
          </li>
          <li>
            <strong>De scheman du sparar.</strong> Hela schemat som det ser ut när du trycker på
            Spara: rubrik, klass, skola, dagar, tider, ämnen, lärare, salar, anteckningar, de namn
            och färger du har valt, och stilen. Står ett barns namn i rubriken sparas det också.
          </li>
          <li>
            <strong>Att du är inloggad.</strong> En rad som säger att din webbläsare är inloggad.
            Den gäller i högst 30 dagar åt gången.
          </li>
          <li>
            <strong>Vilken plan du har.</strong> Gratis eller Plus. Betalar du för Plus sparar vi
            också ditt kundnummer hos betaltjänsten Stripe, om abonnemanget är betalt, när
            perioden går ut och om det är uppsagt. Kortuppgifter har vi aldrig; de finns bara hos
            Stripe.
          </li>
          <li>
            <strong>En räkning av vad som händer.</strong> En rad när ett konto skapas, när du
            loggar in, när ett schema sparas, kopieras eller tas bort, när en länk skapas eller
            stängs av, om du säger till att du vill ha Plus, och när ett abonnemang påbörjas,
            ändras eller tar slut. Raden har tidpunkten och
            ibland hur många lektioner schemat hade. Den innehåller aldrig något av det som står
            på schemat.
          </li>
        </ul>
        <p>
          Vi sparar det för att du ska kunna hitta dina scheman igen, och räkningen för att vi ska
          kunna se om tjänsten används. Har du sagt till att du vill ha Plus hör vi av oss en gång,
          när det finns. Vi använder inte uppgifterna till något annat, och vi skickar ingen
          reklam.
        </p>
        <p>
          <strong>När du loggar ut.</strong> Är schemat du har öppet sparat i kontot tas det bort
          ur webbläsaren; det finns kvar i kontot. Ett schema som du aldrig har sparat ligger kvar
          i webbläsaren, eftersom det inte finns någon annanstans.
        </p>
        <p>
          <strong>Så tar du bort det.</strong> Under Mina scheman kan du ta bort ett schema i taget,
          eller trycka på Ta bort mitt konto. Då försvinner kontot, alla sparade scheman och
          inloggningen direkt. Räkningen blir kvar, men utan koppling till dig. Ett schema som du
          inte tar bort ligger kvar tills du gör det.
        </p>
        <p>
          Betalar du för Plus avslutas abonnemanget samtidigt, och vi tar bort dig som kund hos
          Stripe. Kvitton på det du redan har betalat måste sparas så länge bokföringslagen
          kräver, sju år.
        </p>
      </section>

      <section id="affisch">
        <h2>6. Om du förhandsgranskar eller beställer ett tryck</h2>
        <p>
          När du väljer Förhandsgranska trycket sparar vi schemat och ger Gelato en tillfällig länk
          till varje tryckfil. Gelato skapar ett utkast med en bild per produkt som du får granska. Ingen betalning
          eller tryckning sker då. Vi sparar även uppgifter om
          beställningen: produkt, färg, antal, storlek, pris och hur det går med den. Är du inloggad noterar vi också
          vilket konto som beställde.
        </p>
        <p>
          Du betalar på Stripes sida och skriver där in namn, adress och e-postadress. När
          betalningen är klar hämtar vi dem från Stripe och skickar dem till Gelato, som trycker
          varan och skickar den till dig. Adressen sparar vi inte själva.
        </p>
        <p>
          Om du väljer Tillbaka eller Avbryt vid granskningen begär vi att utkastet raderas.
          Förhandsgranskningen gäller i 30 minuter. Vi rensar övergivna utkast när
          förhandsgranskningen eller den obetalda kassan har gått ut.
          Vid köp tar vi bort schemat när varan har skickats, senast efter 30 dagar. Kvar blir vad som beställdes, i vilken storlek, färg och mängd
          och till vilket pris – utan schemat och utan adressen. Kvittot finns hos Stripe så länge
          bokföringslagen kräver, sju år.
        </p>
      </section>

      <section>
        <h2>7. Kakor och mätning</h2>
        <p>
          Utan konto sätter vi inga kakor alls. Loggar du in sätts en kaka som håller dig inloggad,
          och ett par kortlivade kakor under själva inloggningen. De behövs för att inloggningen
          ska fungera och används inte till något annat.
        </p>
        <p>
          Köper du Plus eller ett tryck betalar du på Stripes egen sida, och Stripe sätter sina
          egna kakor där.
        </p>
        <p>
          Vi har ingen besöksstatistik, inga annonser och inga spårningsskript från andra företag.
          Det enda vi räknar utan konto är hur många scheman som läses av, som det står i punkt 2.
        </p>
      </section>

      <section>
        <h2>8. Vilka som hjälper oss</h2>
        <p>De här företagen behandlar uppgifter åt oss, var och en för en sak:</p>
        <ul>
          <li>
            <strong>Vercel</strong> driver webbplatsen och servern. Servern står i Frankfurt. Som
            alla webbhotell ser de internetadressen för varje anrop.
          </li>
          <li>
            <strong>Neon</strong> driver databasen där konton, sparade scheman,
            tryckbeställningar och räkningen ligger. Databasen finns i Frankfurt.
          </li>
          <li>
            <strong>Google</strong> läser av bilder och text med Gemini, och loggar in dig om du
            skapar ett konto. Då får Google veta att du loggade in på Fixa schemat.
          </li>
          <li>
            <strong>Stripe</strong> tar emot betalningen om du köper Plus. Stripe får din
            e-postadress från oss, och kortuppgifterna och landet du bor i från dig. Av det får vi
            veta att du har betalat, inte med vilket kort. Beställer du ett tryck får Stripe namn, adress och e-postadress av dig.
          </li>
          <li>
            <strong>Gelato</strong>, ett norskt företag, trycker och skickar affischer, canvastavlor, kläder, tygkassar och anteckningsböcker. Gelato får
            schemat som bild, och namn, adress och e-postadress för att kunna skicka varan.
            Gelato låter ett av sina tryckerier trycka den, så nära dig som möjligt.
          </li>
        </ul>
        <p>
          Servern och databasen står alltså i Frankfurt. Var Google läser av en bild styr vi inte
          över, och Vercel, Neon, Google och Stripe är amerikanska företag, så uppgifter kan ändå
          behandlas utanför EU.
        </p>
      </section>

      <section>
        <h2>9. Dina rättigheter</h2>
        <p>
          Du kan be oss om en kopia av det vi har sparat om dig, be oss rätta det eller ta bort
          det. Mejla <a href={`mailto:${CONTACT}`}>{CONTACT}</a>. Det mesta kan du göra själv under
          Mina scheman.
        </p>
        <p>
          Är du inte nöjd med hur vi hanterar dina uppgifter kan du klaga hos
          Integritetsskyddsmyndigheten, <a href="https://www.imy.se">imy.se</a>.
        </p>
      </section>

      <section>
        <h2>10. Om något ändras</h2>
        <p>
          När det vi sparar eller vilka som hjälper oss ändras, ändrar vi den här sidan och datumet
          överst.
        </p>
      </section>

      <p className="legal-back">
        <Link href="/">← Till startsidan</Link>
      </p>
      </main>
      <SiteFooter accounts={accountsEnabled} />
    </>
  );
}
