import { kronor, matchingSizes, selection } from "./posters";

const entries = [
  {
    id: "poster", slug: "skolschema-affisch", name: "Affisch", title: "Skolschema som affisch",
    sizes: ["a4", "a3", "a2"], alt: "Elins färgkodade skolschema på en liggande affisch",
    intro: "Sätt upp veckan där ni packar väskan. Välj en liten affisch för kylskåpet eller ett stort schema som hela familjen kan läsa på håll.",
    detail: "Matt papper på 200 g/m². Välj A4 (21 × 29,7 cm), A3 (29,7 × 42 cm) eller A2 (42 × 59,4 cm).",
    question: "Vilken storlek passar ett fullspäckat schema?",
    answer: "A3 och A2 ger mer plats åt små detaljer som salar och lärarnamn. Du kan också dölja detaljerna i redigeraren och bara visa ämnen och tider.",
  },
  {
    id: "frame", slug: "inramat-skolschema", name: "Inramad affisch", title: "Inramat skolschema i A4",
    sizes: ["a4-frame-black"], alt: "Exempelschema i svart träram i liggande A4",
    intro: "Ge skolveckan en egen plats i hallen. Affischen kommer monterad i en träram med plexiglas, så du slipper passa in pappret själv.",
    detail: "Matt affischpapper i A4. Välj mellan svart, vit och mörk träfinish. Motivet kan vara stående eller liggande.",
    question: "Kan jag beställa en större affisch med ram?",
    answer: "Ramen finns för A4. Vill du ha ett större schema kan du välja en affisch utan ram i A3 eller A2.",
  },
  {
    id: "hanger", slug: "skolschema-affisch-upphangare", name: "Affisch med upphängare", title: "Skolschema på affisch med upphängare",
    sizes: ["hanger-a3-natural-wood"], alt: "Elins skolschema på en A3-affisch mellan två trälister med ett snöre",
    intro: "Häng upp veckan i barnrummet utan ram och glas. Affischen sitter mellan två trälister med ett snöre, så den är lätt att byta när terminen är slut.",
    detail: "Matt affischpapper i A3 (30 × 42 cm), stående eller liggande. Listerna finns i natur, vitt, svart och mörkt trä.",
    question: "Täcker trälisterna något av schemat?",
    answer: "Listerna täcker en smal remsa upptill och nedtill. Vi lämnar extra luft där, så att rubriken och den sista lektionen syns. Kontrollera gärna i förhandsbilden från tryckeriet.",
  },
  {
    id: "canvas", slug: "skolschema-canvastavla", name: "Canvastavla", title: "Skolschema som canvastavla",
    sizes: ["canvas-30x45"], alt: "Elins stående skolschema på en canvastavla",
    intro: "Ett schema som tål att hänga framme hela läsåret. Duken är spänd på en träram och kommer klar att sätta upp.",
    detail: "Canvasduk på träram, 30 × 45 cm och 2 cm djup. Stående eller liggande. Kanterna får schemats bakgrundsfärg.",
    question: "Viks schemat runt kanterna?",
    answer: "Nej. Hela schemat hamnar på framsidan. Kanterna runt ramen får samma färg som schemats bakgrund.",
  },
  {
    id: "shirt", slug: "skolschema-tshirt", name: "T-shirt", title: "T-shirt med eget skolschema",
    sizes: ["shirt-kids-white-m", "shirt-unisex-white-m"], alt: "Vit T-shirt med ett liggande skolschema på bröstet",
    intro: "Ha veckans lektioner på tröjan. Sätt schemat på bröstet eller välj ryggtryck så att en kompis kan läsa vad som står på tur.",
    detail: "Barn XS–XL och vuxen unisex S–3XL. Välj vit, svart, marinblå eller röd.",
    question: "Kostar ryggtryck extra?",
    answer: "Nej. Du väljer en sida per T-shirt och priset är detsamma för framtryck och ryggtryck.",
  },
  {
    id: "bag", slug: "skolschema-tygkasse", name: "Tygkasse", title: "Tygkasse med skolschema",
    sizes: ["bag-natural"], alt: "Naturfärgad tygkasse med skolveckan tryckt på framsidan",
    intro: "Packa biblioteksböcker eller gympakläder i en kasse som visar när de behövs. Ämnessymbolerna gör det lätt att hitta rätt dag.",
    detail: "Tryck på framsidan. Kassen finns i natur, vitt, svart, marinblått och rött.",
    question: "Hur gör jag schemat lättare att läsa på kassen?",
    answer: "Välj en stil med tydlig kontrast och prova att dölja salar och lärare. Granska sedan placeringen på den färg du har valt.",
  },
  {
    id: "hoodie", slug: "skolschema-hoodie", name: "Hoodie", title: "Hoodie med eget skolschema",
    sizes: ["hoodie-kids-navy-m", "hoodie-unisex-navy-m"], alt: "Marinblå hoodie med ett personligt schema på framsidan",
    intro: "En huvtröja med skolveckan som motiv. Välj dina ämnesfärger och placera schemat på framsidan eller ryggen.",
    detail: "Barn XS–XL och vuxen unisex S–3XL. Finns i vitt, svart, marinblått och rött.",
    question: "Hur ser jag var schemat hamnar på hoodien?",
    answer: "I varukorgen kan du hämta en förhandsbild från tryckeriet. Öppna den i större format och kontrollera placeringen innan du godkänner trycket.",
  },
  {
    id: "sweatshirt", slug: "skolschema-sweatshirt", name: "Sweatshirt", title: "Sweatshirt med skolschema",
    sizes: ["sweatshirt-unisex-red-m"], alt: "Röd rundhalsad sweatshirt med skolschema i färg",
    intro: "En rundhalsad tröja utan huva med ditt eget veckoschema. Välj ryggtryck om du vill ha framsidan helt fri.",
    detail: "Vuxen unisex S–3XL i vitt, svart, marinblått eller rött. Välj framtryck eller ryggtryck.",
    question: "Finns sweatshirten i barnstorlek?",
    answer: "Sweatshirten finns i vuxenstorlekar. För barn finns T-shirt och hoodie från XS till XL.",
  },
  {
    id: "notebook", slug: "personlig-anteckningsbok", name: "Anteckningsbok", title: "Personlig anteckningsbok med skolschema",
    sizes: ["notebook-a5-portrait"], alt: "Elins stående skolschema på omslaget till en anteckningsbok i A5",
    intro: "Samla läxor, provdatum och kom ihåg-listor i en bok med schemat på omslaget. Du ser nästa lektion utan att öppna boken.",
    detail: "Spiralbunden A5 med 28 linjerade sidor för anteckningar. Schemat trycks på framsidan.",
    question: "Kan jag välja ett liggande schema?",
    answer: "Ja. Stående är förvalt så att du kan läsa schemat med spiralen till vänster. Välj Liggande under Beställ tryck om du hellre vill vrida boken ett kvarts varv för att läsa schemat.",
  },
] as const;

export const storefront = entries.map(entry => {
  const variants = entry.sizes.map(size => selection(size)!.product);
  const price = Math.min(...variants.map(v => v.price));
  return { ...entry, href: "/produkter/" + entry.slug, image: "/produkter/" + entry.id + ".png",
    priceLabel: (variants.length > 1 ? "Från " : "") + kronor(price) };
});
export type ShopItem = Omit<typeof storefront[number], "sizes" | "name"> & {
  sizes: readonly string[];
  name: string;
  variant?: string;
};

export const galleryViews = {
  poster: ["wall", "fridge"],
  frame: ["wall"],
  canvas: ["wall"],
  hanger: ["wall"],
  shirt: ["rail", "desk"],
  hoodie: ["rail", "desk"],
  sweatshirt: ["rail", "desk"],
  notebook: ["desk"],
  bag: ["hall", "desk"],
} as const satisfies Record<ShopItem["id"], readonly string[]>;

export function sceneFile(id: ShopItem["id"], view: string) {
  return id + "-" + view + ".jpg";
}

export function shoppingSizes(item: ShopItem) {
  return item.sizes.flatMap(matchingSizes);
}

export function productQuery(item: ShopItem) {
  return "?produkt=" + item.slug + (item.variant ? "&variant=" + item.variant : "");
}

export function variantPath(item: ShopItem, size: string) {
  return item.href + "?variant=" + size;
}
export const productById = (id: ShopItem["id"]) => storefront.find(item => item.id === id)!;
export function shopItem(slug: string | null, variant?: unknown): ShopItem | undefined {
  const item = storefront.find(p => p.slug === slug);
  if (!item || variant == null) return item;
  if (typeof variant !== "string" || !shoppingSizes(item).includes(variant)) return undefined;
  const v = selection(variant)!.product;
  return { ...item, variant, sizes: [variant], name: v.label, priceLabel: kronor(v.price) };
}
