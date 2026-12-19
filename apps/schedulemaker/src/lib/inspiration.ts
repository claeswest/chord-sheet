import type { ShopItem } from "./storefront";
import type { GuideSlug } from "./guideLinks";

export type Story = {
  slug: string;
  title: string;
  topic: string;
  description: string;
  lead: string;
  products: ShopItem["id"][];
  guide: GuideSlug;
  sections: [heading: string, text: string][];
  questions: [question: string, answer: string][];
};

export const stories: Story[] = [
  {
    slug: "present-till-skolstart",
    title: "Personliga presenter till skolstarten",
    topic: "Skolstart",
    description: "Välj en skolstartspresent efter barnets vardag. Jämför en tygkasse till gympan, en bok med schemat på omslaget och en affisch för hallen.",
    lead: "Vad brukar bli kvar hemma på morgonen? Svaret kan ge en bättre presentidé än en lång önskelista.",
    products: ["bag", "notebook", "poster"],
    guide: "skolschema-med-symboler",
    sections: [
      ["Till den som glömmer gympapåsen", "Låt barnet leta upp idrotten på schemat. Välj en tydlig färg för just den lektionen och slå på ämnessymbolerna. Lägg ett par nya gympastrumpor i en tygkasse med schemat på framsidan och häng den vid ytterdörren kvällen före första idrottslektionen."],
      ["Till den som gärna skriver själv", "En anteckningsbok med schemat på omslaget passar den som har börjat hålla reda på sina egna läxor. Skriv en hälsning på första sidan och lämna nästa uppslag till barnets egna planer. Vilken dag blir bäst för ett biblioteksbesök efter skolan?"],
      ["Till den som vill veta när dagen slutar", "En affisch i hallen gör det lätt att jämföra dagarna. Låt barnet välja stil och peka ut den kortaste dagen. Om ni vill slå in presenten innan skolan har delat ut schemat kan ni ge bort en stund tillsammans då ni väljer färger och motiv."],
    ],
    questions: [
      ["När behöver jag beställa?", "Räkna med ungefär två till tre veckors leverans inom Sverige. Om schemat fortfarande ändras kan ni börja med en egen utskrift och beställa när tiderna är klara."],
      ["Behöver jag köpa Plus för att ge bort en tryckt produkt?", "Nej. Alla stilar ingår när du beställer tryck. Du får se en förhandsbild innan du betalar."],
    ],
  },
  {
    slug: "skolschema-pa-vaggen",
    title: "Skolschema på väggen i barnrummet",
    topic: "Hemma",
    description: "Hitta rätt plats och höjd för ett skolschema i barnrummet. Prova läsavstånd, färger och format med ett vanligt papper innan du väljer tryck.",
    lead: "Ett schema ovanför skrivbordet är lätt att läsa när man sitter där. Men var står barnet när det är dags att packa väskan?",
    products: ["hanger", "canvas", "frame"],
    guide: "fargkoda-skolschemat",
    sections: [
      ["Prova platsen med en pappersmall", "Sätt upp ett vanligt A4 där schemat är tänkt att hänga. Be barnet hitta morgondagens första lektion från platsen där väskan brukar stå. Om barnet behöver gå fram till pappret kan ni flytta det närmare eller lägga två A4 bredvid varandra för att se hur mycket plats A3 tar."],
      ["Låt den som läser bestämma höjden", "Håll upp schemat medan barnet står framför väggen. Går det att följa en dag med fingret ända ner till sista lektionen? Titta också på platsen när skrivbordslampan är tänd. En ljusreflex mitt i onsdagen märks sällan i dagsljus."],
      ["Gör plats för det som ändras", "Prova att hänga en liten skrivtavla bredvid schemat. Då kan utflykter och tillfälliga tider få en egen plats. En A3-affisch mellan trälister är lätt att byta till nästa termin. En canvas passar när ni vill att hela schemat ska se ut som en tavla."],
    ],
    questions: [
      ["Passar ett stående schema på en smal vägg?", "Ja. Mät bredden mellan exempelvis en bokhylla och en dörr. En stående canvas är 30 cm bred. Kontrollera också att långa ämnesnamn får plats i de smalare dagarna."],
      ["Hur får jag en lugnare bild ovanför skrivbordet?", "Använd få färger och behåll samma färg för ett ämne hela veckan. Prova att dölja salar och lärare om barnet mest tittar efter start- och sluttider."],
    ],
  },
  {
    slug: "skolschema-pa-klader",
    title: "T-shirt eller hoodie med eget skolschema?",
    topic: "Kläder",
    description: "Jämför T-shirt, hoodie och sweatshirt med skolschemat på bröstet eller ryggen. Se vilka storlekar som finns och hur du granskar trycket.",
    lead: "En kompis som går bakom dig kan läsa nästa lektion på din rygg. Med framtryck syns veckans färger även när du har ryggsäcken på.",
    products: ["shirt", "hoodie", "sweatshirt"],
    guide: "hogstadiet-schema",
    sections: [
      ["Välj först vem som ska bära tröjan", "T-shirt och hoodie finns i barnstorlek XS–XL och vuxenstorlek S–3XL. En sweatshirt är ett alternativ för den som vill ha långa ärmar utan huva. Den finns i vuxenstorlekar. Alla tre plaggen finns i vitt, svart, marinblått och rött."],
      ["Titta på trycket med ryggsäcken i åtanke", "Med en ryggsäck försvinner mycket av ett ryggtryck. För den som ofta har en öppen jacka passar ett tryck på bröstet. Väljer du hoodie kan du öppna den stora förhandsbilden och se hur schemat sitter i förhållande till fickan och huvan."],
      ["Välj vad andra får läsa", "En tröja syns också på bussen och ute på stan. Ta bort elevens namn och skolans namn om de står i rubriken. Dölj salar och lärare, granska alla tider och fundera tillsammans på vilka uppgifter ni vill visa offentligt innan ni beställer."],
    ],
    questions: [
      ["Kan jag ha tryck på både fram- och baksidan?", "Du väljer en sida per plagg. Du kan lägga till en tröja med framtryck och en annan med ryggtryck i samma varukorg."],
      ["Hur ser jag om schemat blir stående eller liggande?", "Välj pappersformat i steget Skriv ut. Öppna sedan tryckeriets förhandsbild i större format och kontrollera att texten är rättvänd och att alla dagar syns."],
    ],
  },
  {
    slug: "personliga-skolprylar",
    title: "Personliga skolprylar med eget tryck",
    topic: "I skolväskan",
    description: "Gör ett eget omslag till en spiralbunden anteckningsbok eller tryck skolschemat på en tygkasse. Så anpassar du samma schema till två olika ytor.",
    lead: "På en bok läser du schemat på nära håll. På en kasse som hänger i hallen vill du snabbt känna igen rätt dag. Samma skolvecka kan behöva två olika utseenden.",
    products: ["notebook", "bag"],
    guide: "skolschema-i-mobilen",
    sections: [
      ["Ett omslag som går att läsa direkt", "Anteckningsboken är i A5 med spiral och 28 linjerade sidor. Välj ett stående schema om du vill kunna läsa omslaget med spiralen till vänster. Har du långa ämnesnamn kan du prova ett liggande schema och vrida boken ett kvarts varv."],
      ["En kasse att känna igen på kroken", "Välj en färg som är lätt att hitta bland alla väskor. Ge till exempel idrott och musik var sin tydlig färg, så att det syns vilken dag kläderna eller noterna ska med. Kontrollera hur bakgrunden bakom lektionerna ser ut mot tyget."],
      ["Gör två versioner av samma vecka", "Lägg först boken i varukorgen med de detaljer du vill läsa i skolan. Stäng varukorgen, dölj lärarnamn och salar i redigeraren och välj sedan tygkassen. Boken behåller den första versionen. Öppna båda förhandsbilderna och jämför innan du godkänner."],
    ],
    questions: [
      ["Får jag schemat på varje sida i boken?", "Schemat trycks på framsidan. Inuti finns linjerade sidor för egna anteckningar."],
      ["Kan jag bara skriva ut schemat till en bok jag redan har?", "Ja. Du kan skriva ut ett schema själv och lägga det i ett genomskinligt bokomslag. Anpassa storleken i skrivarens dialogruta."],
    ],
  },
  {
    slug: "skolschema-for-flera-barn",
    title: "Skolschema för flera barn i familjen",
    topic: "Familjeliv",
    description: "Gör ett schema per barn och samla syskonens tryck i samma varukorg. Så håller du isär namn, färger, storlekar och antal när du beställer.",
    lead: "Ett barn vill ha veckan på en T-shirt. Ett annat vill ha en affisch över skrivbordet. Du kan göra båda i samma flik och betala tillsammans.",
    products: ["hoodie", "shirt", "poster"],
    guide: "veckoschema-for-barn",
    sections: [
      ["1. Ge första veckan ett kännetecken", "Börja med ett barns schema. Använd en rubrik som ni känner igen, till exempel klass 6A. Välj en stil och ett format, gå till Skriv ut och välj Beställ tryck. När du lägger varan i varukorgen sparas en kopia av just det schemat."],
      ["2. Byt schema i samma flik", "Välj Lägg till ett annat schema i varukorgen och läs in nästa barns vecka. Har du sparat båda på ditt konto kan du i stället stänga dialogen och öppna nästa under Mina scheman. Gå till Skriv ut, öppna varukorgen och välj Fortsätt handla för att lägga till nästa vara."],
      ["3. Kontrollera en lektion på varje bild", "Jämför raderna i varukorgen. Kontrollera storlek och antal, öppna sedan varje förhandsbild och leta efter något som skiljer veckorna åt. Har 6A matematik på måndag och 8B musik? Då kan ni se direkt om rätt schema hamnat på rätt plagg."],
    ],
    questions: [
      ["Vad händer om båda barnen vill ha likadana tröjor?", "Två olika scheman ger två rader även om tröjorna har samma färg och storlek. Samma tröja med exakt samma schema får i stället ett högre antal på en rad."],
      ["Kan jag fortsätta med varukorgen på en annan enhet?", "Varukorgen hör till fliken där du började. Ett sparat schema går att öppna på andra enheter, men varorna följer inte med. Gör klart beställningen i samma flik."],
    ],
  },
  {
    slug: "skolschema-pa-kylskapet",
    title: "Skolschema på kylskåpet som hela familjen kan läsa",
    topic: "Hemma",
    description: "Mät kylskåpsdörren, välj A4 eller A3 och ge syskonens scheman var sin plats. Tips för en tydlig skolvecka mitt i morgonrusningen.",
    lead: "Klockan är tio i åtta. På kylskåpet sitter två scheman, en matsedel och tre inbjudningar. Hur snabbt hittar ni dagens första lektion?",
    products: ["poster", "bag"],
    guide: "skriva-ut-skolschema",
    sections: [
      ["Mät den fria ytan på dörren", "Utgå från ytan som är kvar när handtag, display och dörrskarvar räknats bort. Ett stående A4 behöver 21 × 29,7 cm, ett liggande A3 ungefär 42 × 30 cm. Prova med vanligt papper och se om det finns plats för magneter ovanför rubriken."],
      ["Ge varje barn en fast plats", "Två stående A4 bredvid varandra tar ungefär lika mycket plats som ett liggande A3. Häng dem i samma ordning varje termin. Välj gärna samma färg för idrott på båda, så ser ni snabbt om två gympapåsar ska packas samma kväll."],
      ["Flytta en magnet varje morgon", "Sätt en liten magnet ovanför dagens namn och låt barnet flytta den efter frukosten. Lämna en plats bredvid schemat för sådant som bara gäller en dag, som ett ändrat klockslag eller en påminnelse om matsäck."],
    ],
    questions: [
      ["Fäster affischen direkt på kylskåpet?", "Affischen är av matt papper. Du behöver egna magneter eller en annan hållare. Testa först om magneter fungerar på just din dörr."],
      ["Behöver jag beställa ett tryck?", "Nej. Prova gärna med en utskrift hemma. Vill du ha tjockare papper eller ett större format kan du beställa en affisch i A4, A3 eller A2."],
    ],
  },
  {
    slug: "present-till-barnbarn-skolstart",
    title: "En skolstartspresent till barnbarnet",
    topic: "Skolstart",
    description: "Ge barnbarnet en stund tillsammans när skolan börjar. Gör ett personligt skolschema från en delad länk och låt barnet välja färger och symboler.",
    lead: "Be om en bild av skolveckan och boka en fikastund med barnbarnet. Tillsammans kan ni göra en tavla där barnet själv hittar sin första skoldag.",
    products: ["frame", "notebook"],
    guide: "dela-klassens-schema",
    sections: [
      ["Be om en bild eller en länk", "Om familjen redan har gjort ett schema i Fixa schemat kan de dela en länk med dig. Öppna den i din egen webbläsare. Du kan prova olika stilar utan att ändra familjens original. Har du fått ett foto i stället kan du ladda upp det och jämföra tiderna med bilden."],
      ["Låt barnbarnet visa vägen", "Fråga vilken lektion barnet ser fram emot. Leta upp den tillsammans och låt barnet välja färg. Prova symboler om barnet ännu inte läser obehindrat. Be sedan barnet hitta samma ämne en annan dag. Då ser ni om det är lätt att känna igen."],
      ["Gör en present av er stund", "Välj en inramad A4 till barnets rum eller en bok där ni skriver ner ett minne från första skolveckan. Om schemat kommer sent kan du skriva ett kort för hand med en inbjudan till fikastunden och låta barnet välja presenten när ni ses."],
    ],
    questions: [
      ["Kan vi göra schemat även om vi bor långt ifrån varandra?", "Ja. Öppna den delade länken och prata i telefon medan ni väljer färger. Dela den nya versionen med familjen så att de kan kontrollera den innan du beställer."],
      ["Kan jag få en egen kopia inför hämtning?", "Ja. Skriv ut en extra kopia hemma eller välj två exemplar av samma affisch. Kontrollera aktuella hämtningstider med familjen om skoldagarna ändras."],
    ],
  },
  {
    slug: "valj-skolschema-till-vaggen",
    title: "Affisch, ram eller canvas till skolschemat?",
    topic: "Jämförelse",
    description: "Jämför papper, träram, upphängare och canvas för skolschemat. Se mått, priser och vilka tryck som passar när schemat byts varje termin.",
    lead: "Behöver ni största möjliga text, en färdig ram eller ett enkelt sätt att byta ut veckans tider? Här är skillnaderna mellan fyra väggtryck.",
    products: ["canvas", "poster", "frame", "hanger"],
    guide: "skolschema-att-skriva-ut",
    sections: [
      ["Mest plats för texten – affisch i A2", "En affisch utan ram finns i A4, A3 och A2. A2 mäter 42 × 59,4 cm. Kort- och långsidan är dubbelt så långa som på ett A4. Det ger gott om utrymme för ett fulltecknat högstadieschema med salar och långa ämnesnamn."],
      ["Färdigt att hänga upp – ram eller lister", "Den inramade affischen har ett A4-motiv bakom plexiglas. Tänk på att ramen tar lite extra plats runt pappret. Vill du kunna byta motiv väljer du en A3-affisch mellan två trälister. Den hänger i ett snöre, så lämna plats ovanför för fästet."],
      ["En tavla med färg runt kanten – canvas", "Canvasduken är spänd över en 2 cm djup träram. Framsidan mäter 30 × 45 cm, ungefär lika bred som ett stående A3 men lite högre. Bakgrundsfärgen går runt kanterna medan dagarna och tiderna ligger kvar på framsidan."],
    ],
    questions: [
      ["Vilka format kan jag få liggande?", "Alla fyra väggtrycken kan vara stående eller liggande. Välj riktning i Skriv ut och kontrollera den i förhandsbilden, särskilt om tavlan ska passa mellan två hyllor."],
      ["Vad ingår i priserna?", "Priserna nedan inkluderar moms och frakt inom Sverige. För affischen utan ram visas priset för den billigaste storleken. Öppna produkten för alla format och priser."],
    ],
  },
];

export const storyBySlug = (slug: string) => stories.find(story => story.slug === slug);
