// Five pages for people who arrive from a search rather than from a friend.
//
// The owner asked for pages "loaded with good SEO terms" (4 Dec 2026). What
// is here instead is five pages that each answer one thing somebody actually
// types into a search box — "skolschema att skriva ut", "vad betyder IDH" —
// in the words they type it in. That is the part of search optimisation that
// works: a page stuffed with terms is one a search engine recognises and a
// parent closes, and this site has a start page that converts the ones who
// stay.
//
// Three rules for anything added here:
//
// - Every claim about the app is one the app keeps. These pages are read by
//   people who have not seen it yet, and a page that promises what the editor
//   does not do is how a visitor becomes an ex-visitor. Each one was checked
//   against the code on the date above; look again when the thing it
//   describes changes (the styles, the symbols, the paper sizes, what is free).
// - Where the app is *not* what a search was for, the page says so. "Schema
//   med bilder" is searched by parents who need picture support for a whole
//   day's routines, and this is not that.
// - The voice is the start page's: one parent to another, short sentences,
//   and never "koder" on its own (see the note in components/Landing.tsx).
//
// The addresses are part of what is being optimised, so they are Swedish
// words without å, ä and ö, and none begins with "schema": /schema and
// /scheman are the app's own pages.

import Link from "next/link";
import type { ReactNode } from "react";
import { GUIDE_LINKS, type GuideSlug } from "./guideLinks";

export type Guide = {
  /** One of the addresses in guideLinks.ts, which also has the page's name. */
  slug: GuideSlug;
  /** For the browser tab and the search result: about sixty characters. */
  metaTitle: string;
  /** For the search result: about 150 characters. */
  description: string;
  h1: string;
  lead: string;
  sections: { heading: string; body: ReactNode }[];
};

const PAGES: Guide[] = [
  {
    slug: "skolschema-att-skriva-ut",
    metaTitle: "Skolschema att skriva ut – gratis och utan mall | Fixa schemat",
    description:
      "Slipp fylla i en tom mall. Fota schemat från skolan och få ett tydligt, färgglatt skolschema att skriva ut på A4 eller A3. Gratis och utan konto.",
    h1: "Skolschema att skriva ut – utan att fylla i en mall",
    lead: "De flesta mallar för skolscheman är tomma rutnät som du själv ska fylla i, lektion för lektion. Här gör du tvärtom: du fotar schemat som kom hem från skolan och får tillbaka ett färdigt schema att skriva ut.",
    sections: [
      {
        heading: "Varför inte en vanlig mall?",
        body: (
          <>
            <p>
              En tom mall i Word eller Excel ser enkel ut. Men en skolvecka har ofta trettio lektioner,
              var och en med sin tid, sin lärare och sin sal. Det tar en kväll att skriva av, och nästa
              termin får du göra om det.
            </p>
            <p>
              I en mall blir dessutom alla rutor lika stora. Då syns det inte att idrotten är dubbelt så
              lång som engelskan, eller när på dagen det är rast.
            </p>
          </>
        ),
      },
      {
        heading: "Så gör du",
        body: (
          <>
            <ol>
              <li>Fota schemat med mobilen, ta en skärmbild eller klistra in texten.</li>
              <li>Kolla att tiderna stämmer och skriv in lärarnas namn.</li>
              <li>Välj stil och skriv ut.</li>
            </ol>
            <p>
              Det tar några minuter. Bilden läses av med AI, som läser bra men inte felfritt – därför
              finns steg två.
            </p>
          </>
        ),
      },
      {
        heading: "Det här står på pappret",
        body: (
          <ul>
            <li>
              <strong>Namn i stället för förkortningar.</strong> MA blir Matematik och KRN blir Karin.
            </li>
            <li>
              <strong>En färg per ämne.</strong> Matten har samma färg hela veckan och är lätt att
              hitta.
            </li>
            <li>
              <strong>Rutor som visar tiden.</strong> En lång lektion blir en stor ruta, en kort blir
              liten.
            </li>
            <li>
              <strong>Rast och lunch för sig.</strong> De får ett eget utseende, så att dagens pauser
              syns direkt.
            </li>
            <li>
              <strong>Barnets namn överst.</strong> Bra när det sitter tre scheman på samma kylskåp.
            </li>
          </ul>
        ),
      },
      {
        heading: "Välj stil och papper",
        body: (
          <p>
            Det finns nio stilar att välja mellan utan kostnad, från det enkla Papper till färgglada
            Regnbåge. Skriv ut på A4 eller A3, liggande eller stående, eller spara schemat som PDF. Vill
            du spara på färgen finns bläcksnål utskrift: svart på vitt, utan färgade rutor.
          </p>
        ),
      },
      {
        heading: "Vad kostar det?",
        body: (
          <p>
            Ingenting. Du behöver inget konto, och schemat stannar i din webbläsare. Vill du hitta det
            igen nästa termin kan du skapa ett konto och spara det – det är också gratis.
          </p>
        ),
      },
    ],
  },
  {
    slug: "forkortningar-pa-skolschemat",
    metaTitle: "Förkortningar på skolschemat: IDH, HKK, SVA, SO | Fixa schemat",
    description:
      "Vad betyder IDH, HKK, SVA och TK på schemat? Här är de vanliga ämnesförkortningarna i grundskolan – och ett sätt att slippa tyda dem.",
    h1: "Förkortningar på skolschemat – vad betyder IDH, HKK och SVA?",
    lead: "Schemat från skolan är ofta fullt av förkortningar: ämnen på två eller tre bokstäver, lärare som KRN och MTP och salar som bara är ett nummer. Här är de vanligaste ämnesförkortningarna i grundskolan.",
    sections: [
      {
        heading: "Ämnen",
        body: (
          <>
            <table>
              <thead>
                <tr>
                  <th>Står det</th>
                  <th>Betyder det</th>
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>BL, ibland BD</td>
                  <td>Bild</td>
                </tr>
                <tr>
                  <td>EN, ibland ENG</td>
                  <td>Engelska</td>
                </tr>
                <tr>
                  <td>HKK</td>
                  <td>Hem- och konsumentkunskap</td>
                </tr>
                <tr>
                  <td>IDH, ibland ID</td>
                  <td>Idrott och hälsa</td>
                </tr>
                <tr>
                  <td>MA</td>
                  <td>Matematik</td>
                </tr>
                <tr>
                  <td>ML, ibland MO</td>
                  <td>Modersmål</td>
                </tr>
                <tr>
                  <td>M1, M2</td>
                  <td>Moderna språk: franska (FR), spanska (SP) eller tyska (TY)</td>
                </tr>
                <tr>
                  <td>MU</td>
                  <td>Musik</td>
                </tr>
                <tr>
                  <td>NO</td>
                  <td>Naturorienterande ämnen: biologi (BI), fysik (FY) och kemi (KE)</td>
                </tr>
                <tr>
                  <td>SO</td>
                  <td>
                    Samhällsorienterande ämnen: geografi (GE), historia (HI), religionskunskap (RE) och
                    samhällskunskap (SH)
                  </td>
                </tr>
                <tr>
                  <td>SL</td>
                  <td>Slöjd – ibland SL TR för trä och metall och SL TX för textil</td>
                </tr>
                <tr>
                  <td>SV</td>
                  <td>Svenska</td>
                </tr>
                <tr>
                  <td>SVA</td>
                  <td>Svenska som andraspråk</td>
                </tr>
                <tr>
                  <td>TK, ibland TE</td>
                  <td>Teknik</td>
                </tr>
              </tbody>
            </table>
            <p>
              Skolor skriver lite olika, och schemaprogrammen också. Hittar du en förkortning som inte
              finns här är den oftast skolans egen – fråga barnet eller mentorn.
            </p>
          </>
        ),
      },
      {
        heading: "Lärare och salar",
        body: (
          <p>
            Bokstäverna efter ämnet är oftast läraren: tre eller fyra bokstäver ur för- och efternamnet,
            som KRN eller MaAr. Siffran är salen. Vem som döljer sig bakom en förkortning står sällan
            på schemat, men barnet vet – och skolan har ofta en lista.
          </p>
        ),
      },
      {
        heading: "Flera ämnen i samma ruta",
        body: (
          <p>
            Står det flera språk i samma ruta läser klassen olika språk samtidigt, och bara ett av dem
            gäller ditt barn. Samma sak när klassen är delad i slöjd eller hemkunskap: halva klassen
            har det ena, halva det andra.
          </p>
        ),
      },
      {
        heading: "Slipp tyda dem",
        body: (
          <>
            <p>
              Fixa schemat byter ut de vanliga ämnesförkortningarna åt dig: MA blir Matematik och HKK
              blir Hemkunskap. Lärarnas namn skriver du in en gång, och sedan står de i hela schemat.
              Där klassen har flera språk väljer du det ditt barn läser, så försvinner resten.
            </p>
            <p>SO och NO står kvar som de är, men du kan skriva in vad du vill i stället.</p>
          </>
        ),
      },
    ],
  },
  {
    slug: "veckoschema-for-barn",
    metaTitle: "Veckoschema för barn att skriva ut – skola och fritids | Fixa schemat",
    description:
      "Gör ett veckoschema för barn med skoldagen, fritids och träningen på samma papper. Fota skolans schema, lägg till resten och skriv ut. Gratis.",
    h1: "Veckoschema för barn – skola, fritids och träning på samma papper",
    lead: "Skolans schema slutar med sista lektionen. Men barnets dag fortsätter: fritids, läxhjälp, fotbollsträning. Med ett veckoschema på kylskåpet ser hela familjen vad som händer – och när dagen faktiskt är slut.",
    sections: [
      {
        heading: "Börja med skolans schema",
        body: (
          <p>
            Fota schemat som kom hem från skolan, eller ta en skärmbild av det. Lektioner, raster och
            tider läses av, så att du slipper skriva av dem. Sedan kollar du att tiderna stämmer och
            skriver in vad lärarna heter.
          </p>
        ),
      },
      {
        heading: "Lägg till det skolan inte skriver",
        body: (
          <p>
            Under varje dag finns en knapp för att lägga till en egen tid. Skriv Fritids, Läxhjälp eller
            Fotboll och när det börjar och slutar. Rutan hamnar på rätt plats på dagen och får en egen
            färg, precis som lektionerna.
          </p>
        ),
      },
      {
        heading: "Lätt att läsa för den som är liten",
        body: (
          <ul>
            <li>
              <strong>Små symboler</strong> vid ämnena: en boll för idrott, noter för musik, kniv och
              gaffel för lunch.
            </li>
            <li>
              <strong>En färg per ämne</strong>, samma hela veckan.
            </li>
            <li>
              <strong>Stora rutor för långa lektioner</strong>, så att barnet ser hur lång dagen är.
            </li>
            <li>
              <strong>Stora bokstäver</strong> om du vill – bra för den som nyss har börjat läsa.
            </li>
          </ul>
        ),
      },
      {
        heading: "Flera barn?",
        body: (
          <p>
            Gör ett schema i taget. När det första är utskrivet trycker du på Börja om och gör nästa.
            Med ett konto kan du spara vart och ett och hämta dem igen nästa termin.
          </p>
        ),
      },
      {
        heading: "Bra att veta",
        body: (
          <p>
            Det här är ett schema över veckans tider, med en kolumn per dag, så som skolans schema ser
            ut. Det är ingen sysslolista och ingen kalender. Men på frågan ”vad har jag i dag?” svarar
            det direkt.
          </p>
        ),
      },
    ],
  },
  {
    slug: "skolschema-med-symboler",
    metaTitle: "Schema med bilder för barn som inte läser än | Fixa schemat",
    description:
      "Ett skolschema med små symboler, en färg per ämne och stora bokstäver. Lätt att följa för barn i förskoleklass och lågstadiet. Gratis att skriva ut.",
    h1: "Schema med bilder – för barn som inte läser än",
    lead: "En sexåring kan inte läsa ”Idrott 13.05–13.40”, men känner igen en boll. Här får skolans schema små symboler, färger och stora bokstäver, så att barnet själv kan se vad som händer i dag.",
    sections: [
      {
        heading: "En symbol vid varje ämne",
        body: (
          <>
            <p>
              Nio ämnen har en egen liten bild: en boll för idrott, noter för musik, en penna för bild,
              en bok för svenska, pratbubblor för engelska och andra språk, en kolv för NO, en jordglob
              för SO, räknetecken för matte och en gryta för hemkunskap. Lunchen har kniv och gaffel.
            </p>
            <p>Symbolerna går att stänga av den dag barnet inte behöver dem längre.</p>
          </>
        ),
      },
      {
        heading: "Samma färg hela veckan",
        body: (
          <p>
            Varje ämne får en egen färg, och den är densamma måndag till fredag. ”Den gröna är matte”
            går att lära sig långt innan man kan läsa ordet. Gillar ni inte färgerna kan ni byta dem,
            en i taget eller alla på en gång.
          </p>
        ),
      },
      {
        heading: "Stora bokstäver",
        body: (
          <p>
            Många barn lär sig de stora bokstäverna först. Med valet Versaler skrivs ämnena med stora
            bokstäver: MATEMATIK i stället för Matematik.
          </p>
        ),
      },
      {
        heading: "Rutor som visar hur lång dagen är",
        body: (
          <p>
            En lång lektion blir en stor ruta och en kort blir liten. Lunch och rast har ett eget
            utseende. Då ser även den som inte kan klockan att det är två saker kvar före lunch.
          </p>
        ),
      },
      {
        heading: "Låt barnet välja stil",
        body: (
          <p>
            Det finns nio stilar utan kostnad, bland dem Regnbåge, Godis och Lekfull. Ett schema man
            själv har valt utseende på tittar man oftare på.
          </p>
        ),
      },
      {
        heading: "Vad det här inte är",
        body: (
          <p>
            Det här är inget bildstödsprogram med bilder för allt som händer under en dag. Det är
            skolans schema, gjort lätt att läsa. Behöver ditt barn bildstöd för rutiner hemma finns det
            verktyg som är gjorda just för det.
          </p>
        ),
      },
    ],
  },
  {
    slug: "hogstadiet-schema",
    metaTitle: "Schema för högstadiet – tydligt, utan förkortningar | Fixa schemat",
    description:
      "Högstadieschemat har långa dagar, språkval och lektioner varannan vecka. Fota det och få ett tydligt schema med bara det som gäller ditt barn.",
    h1: "Schema för högstadiet – bara det som gäller ditt barn",
    lead: "På högstadiet blir schemat svårare: fler ämnen, fler lärare, längre dagar och rutor där fem språk står i samma lilla text. Här gör du om det till ett schema som går att läsa på en sekund.",
    sections: [
      {
        heading: "Välj rätt språk",
        body: (
          <p>
            Skolans schema visar ofta alla klassens språkval i samma ruta. Välj det ditt barn läser, så
            försvinner resten. Det fungerar likadant med slöjden och andra lektioner där klassen
            delas, och du kan ändra dig när du vill.
          </p>
        ),
      },
      {
        heading: "Lektioner varannan vecka",
        body: (
          <p>
            En lektion som bara är varannan vecka får det utskrivet i rutan. Det blir ett schema att
            titta på, inte två att hålla isär.
          </p>
        ),
      },
      {
        heading: "Långa dagar får plats",
        body: (
          <p>
            Är schemat för långt för ett papper krymps det vid utskrift så att allt får plats på ett
            ark, och du får veta hur mycket. Vill du ha större text skriver du ut på A3 – samma schema,
            större papper.
          </p>
        ),
      },
      {
        heading: "Namn i stället för förkortningar",
        body: (
          <p>
            Vanliga ämnen får sina riktiga namn direkt, och lärarnas namn skriver du in en gång. Vill
            du veta vad förkortningarna betyder finns en lista:{" "}
            <Link href="/forkortningar-pa-skolschemat">förkortningar på skolschemat</Link>.
          </p>
        ),
      },
      {
        heading: "För hela klassen",
        body: (
          <p>
            Är du mentor eller klassförälder? Med Dela med klassen får du en länk till schemat. Varje
            familj öppnar den, skriver sitt barns namn överst, gör sina egna val och skriver ut.
          </p>
        ),
      },
      {
        heading: "Stilar som inte är barnsliga",
        body: (
          <p>
            En fjortonåring vill inte ha moln och regnbågar. Papper, Klassisk och Skolbok är lugna och
            rena, och Skymning är mörk. Alla fyra är gratis.
          </p>
        ),
      },
    ],
  },
];

/**
 * The pages, in the order guideLinks.ts lists them, each with its name.
 *
 * Built so that the two files cannot disagree: a page with no entry there, or
 * an entry with no page, stops the build instead of printing a link to
 * nothing.
 */
export const GUIDES: (Guide & { linkText: string })[] = GUIDE_LINKS.map((link) => {
  const page = PAGES.find((p) => p.slug === link.slug);
  if (!page) throw new Error(`lib/guides.tsx has no page for /${link.slug}`);
  return { ...page, linkText: link.linkText };
});
if (PAGES.length !== GUIDE_LINKS.length) {
  throw new Error("lib/guides.tsx and lib/guideLinks.ts list different pages");
}

export const guideBySlug = (slug: string) => GUIDES.find((g) => g.slug === slug);
