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
import type { ShopItem } from "./storefront";
import type { ReactNode } from "react";
import { GUIDE_LINKS, type GuideSlug } from "./guideLinks";
import { FREE_COUNT_IN_WORDS } from "./themes";

export type Guide = {
  /** One of the addresses in guideLinks.ts, which also has the page's name. */
  slug: GuideSlug;
  /** For the browser tab and the search result: about sixty characters. */
  metaTitle: string;
  /** For the search result: about 150 characters. */
  description: string;
  h1: string;
  lead: string;
  sections: { heading: string; body: ReactNode; tip?: { id: ShopItem["id"]; text: string } }[];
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
              <li>Fota schemat med mobilen, ta en skärmbild, ladda upp en PDF eller klistra in texten.</li>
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
        tip: { id: "hanger", text: "Vill du hänga upp schemat direkt? En A3-affisch med trälister ger plats för stora bokstäver och går att byta när terminen är slut." },
        body: (
          <p>
            Det finns {FREE_COUNT_IN_WORDS} stilar att välja mellan utan kostnad, från det enkla Papper
            till rosa Godis, och fler för den som har Plus. Skriv ut på A4 eller A3, liggande eller
            stående, eller spara schemat som PDF. Vill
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
        tip: { id: "notebook", text: "Vill du ha lärarnas namn nära till hands? Skriv ut förkortningarna i klartext och kontrollera att de ryms på bokens omslag." },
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
            Fota schemat som kom hem från skolan, eller ta en skärmbild av det. Har du det som PDF
            går det lika bra. Lektioner, raster och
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
        tip: { id: "shirt", text: "Syskonen kan välja samma tröja med var sitt schema. Lägg till ett barn i taget i samma flik och jämför förhandsbilderna." },
        body: (
          <p>
            Gör <Link href="/skolschema-for-flera-barn">ett schema för varje barn</Link> och välj gärna olika rubriker.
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
              Elva ämnen har en egen liten bild i färg: en fotboll för idrott, noter för musik, en
              palett för bild, en bok för svenska, pratbubblor för engelska och andra språk, en kolv för
              NO, en jordglob för SO, räknetecken för matte, en gryta för hemkunskap, en sax för slöjd
              och ett kugghjul för teknik. Lunchen har tallrik och bestick, och fritids en drake.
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
        tip: { id: "frame", text: "Låt barnet peka ut idrottssymbolen på en utskrift i A4. Om storleken fungerar kan ni få samma format i en färdig ram." },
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
            Det finns {FREE_COUNT_IN_WORDS} stilar utan kostnad, bland dem Godis och Äng, och fler med
            Plus – till exempel Regnbåge och Lekfull. Ett schema man själv har valt utseende på tittar
            man oftare på.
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
        tip: { id: "poster", text: "Många korta lektioner på samma dag? På en A2-affisch får både tider och salar mer plats än på en vanlig A4." },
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
            En fjortonåring vill inte ha moln och regnbågar. Papper och Krita är lugna och rena, och
            Skymning är mörk. Alla tre är gratis. Med Plus finns också Klassisk, Skolbok och Grafit.
          </p>
        ),
      },
    ],
  },

  // ── Five more, 4 Dec 2026, the same day and on the same rules ────────────
  // The first is the other page that is useful to someone who never uses the
  // app; the third is written for a mentor or a class parent, not for one
  // family.
  {
    slug: "sa-laser-du-skolschemat",
    metaTitle: "Så läser du skolschemat: veckor, grupper och tider | Fixa schemat",
    description:
      "Udda och jämna veckor, halvklass, grupper och små klockslag i hörnen. Så läser du ett skolschema, del för del – och gör det lättare att läsa.",
    h1: "Så läser du skolschemat – veckor, grupper och klockslag",
    lead: "Ett skolschema ska svara på en enda fråga: vad har jag nu? Ändå är det ofta svårt att läsa. Här går vi igenom delarna, en i taget.",
    sections: [
      {
        heading: "Dagar och klockslag",
        body: (
          <p>
            Veckans dagar står som kolumner, och tiden går uppifrån och ned. Klockslagen längs kanten
            visar oftast bara hela timmar. När en lektion börjar och slutar står i stället med små
            siffror i rutans hörn – det är dem du ska titta på.
          </p>
        ),
      },
      {
        heading: "Vad som står i en ruta",
        body: (
          <p>
            En ruta har oftast tre saker: ämnet, läraren och salen, alla förkortade. ”MA KRN 401”
            betyder matematik med läraren KRN i sal 401. Vad ämnena heter i klartext står i listan
            över <Link href="/forkortningar-pa-skolschemat">förkortningar på skolschemat</Link>.
          </p>
        ),
      },
      {
        heading: "Udda och jämna veckor",
        tip: { id: "canvas", text: "Om schemat ska sitta på väggen hela terminen, kontrollera först hur lektionerna för udda och jämna veckor syns i förhandsbilden." },
        body: (
          <p>
            En del lektioner är bara varannan vecka. Då står det i rutan, till exempel ”udda veckor”
            eller ”jämn v.”, eller så har skolan gjort två scheman, ett för varje. Vilket veckonummer
            det är just nu ser du i kalendern i mobilen.
          </p>
        ),
      },
      {
        heading: "Halvklass och grupper",
        body: (
          <p>
            Två rutor bredvid varandra på samma tid betyder oftast att klassen är delad: halva klassen
            har slöjd medan den andra har hemkunskap, och sedan byter de. Vilken grupp ditt barn hör
            till står sällan på schemat. Fråga barnet eller mentorn.
          </p>
        ),
      },
      {
        heading: "Flera språk i samma ruta",
        body: (
          <p>
            När klassen har börjat med moderna språk läser eleverna olika språk samtidigt, och schemat
            visar ofta alla i en och samma ruta. Bara ett av dem gäller ditt barn.
          </p>
        ),
      },
      {
        heading: "Gör det lättare att läsa",
        body: (
          <p>
            I Fixa schemat fotar du schemat och får det omgjort: ämnena utskrivna i klartext, tiden
            inne i varje ruta, en ruta som är lika hög som lektionen är lång, och bara den grupp och
            det språk som gäller ditt barn. En lektion som är varannan vecka får det utskrivet i
            rutan.
          </p>
        ),
      },
    ],
  },
  {
    slug: "skriva-ut-skolschema",
    metaTitle: "Skriv ut skolschemat på A4 eller A3 – eller som PDF | Fixa schemat",
    description:
      "Så får du ett skolschema som går att läsa på kylskåpet: liggande eller stående, A4 eller A3, färg eller bläcksnålt, utskrift eller PDF.",
    h1: "Skriv ut skolschemat – A4 eller A3, färg eller svartvitt",
    lead: "Ett schema som sitter på kylskåpet ska gå att läsa från andra sidan köket. Här är de val som avgör om det gör det – och hur du gör dem i Fixa schemat.",
    sections: [
      {
        heading: "Liggande eller stående?",
        body: (
          <p>
            Liggande passar de flesta. Fem dagar bredvid varandra får breda rutor, och ämne, lärare
            och sal ryms på en rad. Stående ger smalare kolumner men mer plats på höjden, vilket kan
            passa en lång skoldag. Du ser på skärmen hur det blir innan du skriver ut.
          </p>
        ),
      },
      {
        heading: "A4 eller A3?",
        tip: { id: "poster", text: "Saknar du en stor skrivare? Beställ schemat på matt affischpapper i A4, A3 eller A2 och få det hemskickat." },
        body: (
          <>
            <p>
              A4 räcker för en vanlig skolvecka. Är schemat för långt för ett ark krymps det så att
              allt får plats, och du får veta hur mycket. Blir texten liten är A3 svaret: samma
              schema på större papper.
            </p>
            <p>
              Ska schemat hänga uppe hela terminen? <Link href="/valj-skolschema-till-vaggen">Jämför storlekar, ram och canvas</Link> innan du väljer.
            </p>
          </>
        ),
      },
      {
        heading: "Färg eller svartvitt?",
        body: (
          <p>
            Färgerna är ljusa med flit, så att de inte drar mycket bläck och texten syns ovanpå. Vill
            du inte använda färg alls finns bläcksnål utskrift: svart på vitt med tunna ramar. Namn,
            tider och symboler är kvar.
          </p>
        ),
      },
      {
        heading: "Skriv ut eller spara som PDF",
        body: (
          <p>
            Skriv ut öppnar webbläsarens vanliga utskrift. Välj samma pappersformat där som du valde i
            schemat. Skapa PDF ger dig i stället en fil direkt – bra att skicka till den andra
            föräldern, eller att skriva ut någon annanstans.
          </p>
        ),
      },
      {
        heading: "Tre saker som gör det läsbart på håll",
        body: (
          <ul>
            <li>
              <strong>Större text när det finns plats.</strong> Är skoldagen kort görs texten större av
              sig själv, så att rutorna inte står halvtomma.
            </li>
            <li>
              <strong>Barnets namn överst.</strong> Det syns vems schema det är, också när det sitter
              tre bredvid varandra.
            </li>
            <li>
              <strong>Stora bokstäver</strong> för den som nyss har börjat läsa, om du vill.
            </li>
          </ul>
        ),
      },
    ],
  },
  {
    slug: "dela-klassens-schema",
    metaTitle: "Dela klassens schema med föräldrarna – med en länk | Fixa schemat",
    description:
      "Gör klassens schema en gång och skicka en länk i klasschatten. Varje familj sätter sitt barns namn överst, gör sina val och skriver ut.",
    h1: "Dela klassens schema – en gör jobbet, alla får schemat",
    lead: "Alla i klassen har samma schema. Ändå sitter trettio föräldrar och tyder samma förkortningar var för sig. Det räcker att en gör det.",
    sections: [
      {
        heading: "En gör schemat",
        body: (
          <p>
            Mentorn eller en förälder fotar klassens schema, kollar tiderna och skriver in vad lärarna
            heter. Det tar några minuter och görs en gång.
          </p>
        ),
      },
      {
        heading: "Skicka en länk",
        body: (
          <p>
            I sista steget finns Dela med klassen. Där får du en länk som du skickar i klasschatten
            eller veckobrevet. Den som öppnar länken får schemat direkt och behöver varken fota eller
            skapa något konto.
          </p>
        ),
      },
      {
        heading: "Vad som följer med – och inte",
        body: (
          <ul>
            <li>
              <strong>Följer med:</strong> dagar, tider, ämnen, lärarnas namn, salar och anteckningar.
            </li>
            <li>
              <strong>Följer inte med:</strong> rubriken med ditt barns namn, era val av språk och
              grupp och den stil ni valt.
            </li>
          </ul>
        ),
      },
      {
        heading: "Varje familj gör det till sitt",
        tip: { id: "hoodie", text: "Vill någon i klassen ha veckans ämnen på en tröja? Öppna den delade länken och ta bort personliga uppgifter innan ni väljer tryck." },
        body: (
          <p>
            Den som får länken skriver sitt eget barns namn överst, väljer barnets språk och grupp,
            väljer stil och skriver ut. Det de ändrar stannar hos dem.
          </p>
        ),
      },
      {
        heading: "Var ligger schemat?",
        body: (
          <p>
            I själva länken, inte hos oss. Den som har länken har schemat, och det finns ingenting att
            ta bort efteråt.
          </p>
        ),
      },
      {
        heading: "Om schemat ändras",
        body: (
          <p>
            Länken är en kopia av schemat som det såg ut när du skickade den. Byter en lektion sal får
            du skicka en ny. I <Link href="/plus">Plus</Link> får schemat en egen webbsida som alltid
            visar det du senast sparade, så att ingen behöver få en ny länk.
          </p>
        ),
      },
    ],
  },
  {
    slug: "fargkoda-skolschemat",
    metaTitle: "Färgkoda skolschemat – en färg per ämne | Fixa schemat",
    description:
      "Med en färg per ämne hittar barnet matten med en blick. Så färgkodar du ett skolschema, med färger som går att läsa och skriva ut.",
    h1: "Färgkoda skolschemat – en färg per ämne",
    lead: "Ögat hittar en färg långt innan det har läst ett ord. Därför fungerar ett färgkodat schema också för den som inte läser än: ”den gröna är matte” räcker.",
    sections: [
      {
        heading: "En färg per ämne, inte per dag",
        body: (
          <p>
            Det är ämnet som ska ha färgen. Då har matten samma färg på måndag som på torsdag, och det
            syns direkt hur veckan ser ut: mycket svenska i början, idrott två gånger. En färg per dag
            säger bara det som redan står överst i kolumnen.
          </p>
        ),
      },
      {
        heading: "Det som brukar gå fel",
        body: (
          <ul>
            <li>
              <strong>För starka färger.</strong> Texten blir svår att läsa ovanpå, och bläcket tar
              slut.
            </li>
            <li>
              <strong>För få färger.</strong> När tre ämnen delar på samma gröna säger färgen ingenting
              längre.
            </li>
            <li>
              <strong>Raster i färg.</strong> Då ser lunchen ut som en lektion bland de andra.
            </li>
          </ul>
        ),
      },
      {
        heading: "Så görs det här",
        body: (
          <p>
            När schemat är avläst får varje ämne en egen ljus färg, och färgerna sprids så att de går
            att skilja åt även när ämnena är många. Texten anpassar sig efter färgen så att den alltid
            syns. Rast och lunch får ett grått band i stället för en färg.
          </p>
        ),
      },
      {
        heading: "Byt till era egna färger",
        tip: { id: "bag", text: "Ge idrotten en färg som är lätt att känna igen. På en tygkasse med schemat ser ni direkt vilken dag gympakläderna ska med." },
        body: (
          <p>
            Vill barnet att idrotten ska vara blå? Byt färg på ett ämne i taget, eller låt Slumpa
            färger ge alla ämnen nya på en gång. Ångra tar dig tillbaka om det blev fel.
          </p>
        ),
      },
      {
        heading: "Utan färgskrivare",
        body: (
          <p>
            Skriver du ut i svartvitt finns bläcksnål utskrift, som tar bort färgerna helt. Då gör de
            små symbolerna vid ämnena samma jobb: en boll för idrott, noter för musik.
          </p>
        ),
      },
    ],
  },
  {
    slug: "skolschema-i-mobilen",
    metaTitle: "Skolschema i mobilen – utan att ladda ner en app | Fixa schemat",
    description:
      "Fota skolschemat med mobilen och gör om det direkt i webbläsaren. Ingen app att installera. Spara som PDF, dela med klassen eller skriv ut.",
    h1: "Skolschemat i mobilen – utan att ladda ner en app",
    lead: "Schemat kom hem på ett papper, och mobilen har du i handen. Mer behövs inte. Fixa schemat är en webbsida, så det finns ingen app att ladda ner.",
    sections: [
      {
        heading: "Fota direkt",
        body: (
          <p>
            Öppna sidan i mobilens webbläsare och tryck på Ladda upp schemat. Du kan fota schemat direkt
            eller välja en bild du redan har. Lite snett eller skrynkligt går bra.
          </p>
        ),
      },
      {
        heading: "Ändra med tummen",
        body: (
          <p>
            Tryck på det som behöver ändras: en rubrik, en dag eller en lektion. Ett veckoschema är
            bredare än en mobilskärm, så du sveper åt sidan för att se hela veckan.
          </p>
        ),
      },
      {
        heading: "Ha schemat med dig",
        tip: { id: "notebook", text: "När mobilen ligger i skåpet kan du läsa nästa lektion på anteckningsbokens omslag. Prova stående format för att ha spiralen till vänster." },
        body: (
          <p>
            Tryck på PDF, så får du schemat som en fil. Spara den i mobilen, eller skicka den till den
            andra föräldern. Med ett konto kan du också spara schemat och öppna det på en annan mobil
            eller dator.
          </p>
        ),
      },
      {
        heading: "Skriva ut från mobilen",
        body: (
          <p>
            Hittar mobilen din skrivare kan du skriva ut direkt. Annars sparar du PDF:en och skriver ut
            den från en dator, eller mejlar den dit det finns en skrivare.
          </p>
        ),
      },
      {
        heading: "Bra att veta",
        body: (
          <p>
            Schemat är gjort för att skrivas ut och sitta på väggen, och det är där det är som bäst. På
            mobilen fungerar allt, men själva redigeringen går fortare på en större skärm.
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
