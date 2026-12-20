import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import ProductGallery from "@/components/ProductGallery";
import { stories } from "@/lib/inspiration";
import { ProductGrid, ProductPhoto } from "@/components/ProductShowcase";
import { productById, shopItem, productQuery, variantPath, type ShopItem } from "@/lib/storefront";
import { colors, kronor, selection, postersEnabled, POSTER_COUNTRIES } from "@/lib/posters";
import { SITE_URL } from "@/lib/site";

type ProductId = ShopItem["id"];
const related: Record<ProductId, ProductId[]> = {
  poster: ["frame", "hanger", "canvas"],
  hanger: ["poster", "frame", "canvas"],
  canvas: ["frame", "hanger", "poster"],
  frame: ["poster", "hanger", "canvas"],
  shirt: ["hoodie", "sweatshirt", "bag"],
  hoodie: ["shirt", "sweatshirt", "bag"],
  sweatshirt: ["hoodie", "shirt", "bag"],
  notebook: ["bag", "poster", "shirt"],
  bag: ["notebook", "shirt", "hoodie"],
};

const delivery = "Leverans inom cirka 2–3 veckor.";
const shippingDetails = POSTER_COUNTRIES.map(addressCountry => ({
  "@type": "OfferShippingDetails",
  shippingDestination: { "@type": "DefinedRegion", addressCountry },
  shippingRate: { "@type": "MonetaryAmount", value: 0, currency: "SEK" },
  // Our estimate covers the entire order. No separate production or transit estimates.
  deliveryTime: { "@type": "ShippingDeliveryTime", description: delivery },
  shippingSettingsLink: SITE_URL + "/affisch#villkor",
}));

type Props = { params: Promise<{ slug: string }>; searchParams: Promise<{ variant?: string | string[] }> };

async function resolveItem({ params, searchParams }: Props) {
  const item = shopItem((await params).slug, (await searchParams).variant);
  if (!item) notFound();
  return item;
}

export async function generateMetadata(props: Props): Promise<Metadata> {
  const item = await resolveItem(props);
  const title = item.title + (item.variant ? " – " + item.name : "") + " – Fixa schemat";
  const description = item.intro + " " + item.priceLabel + " med frakt inom Sverige.";
  return { title, description, alternates: { canonical: item.href },
    openGraph: { title, description, url: item.href, images: [{ url: item.image, alt: item.alt }] } };
}

export default async function ProductPage(props: Props) {
  const item = await resolveItem(props);
  const available = postersEnabled();
  const url = SITE_URL + (item.variant ? variantPath(item, item.variant) : item.href);
  const variants = item.sizes.map(size => selection(size)!.product);
  const selected = item.variant ? variants[0] : undefined;
  const reading = stories.filter(story => story.products.includes(item.id));
  const crumbs = [
    { name: "Start", href: "/" },
    { name: "Produkter", href: "/produkter" },
    { name: item.name, href: item.href },
  ];
  const breadcrumb = {
    "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: crumbs.map(({ name, href }, index) => ({
      "@type": "ListItem", position: index + 1, name, item: SITE_URL + href,
    })),
  };
  const schema = {
    "@context": "https://schema.org", "@type": "Product", name: selected ? item.title + " – " + selected.label : item.title,
    sku: selected?.size, size: selected && selected.kind !== "bag" ? selected.name : undefined,
    color: selected?.color && colors[selected.color],
    image: SITE_URL + item.image, description: item.intro, url,
    brand: { "@type": "Brand", name: "Fixa schemat" },
    offers: variants.map(v => ({
      "@type": "Offer", url: SITE_URL + variantPath(item, v.size), name: v.label,
      itemCondition: "https://schema.org/NewCondition",
      priceCurrency: "SEK", price: v.price / 100, shippingDetails,
      availability: available ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    })),
  };
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumb).replace(/</g, "\\u003c") }} />
    <nav aria-label="Brödsmulor">
      <ol className="shop-crumbs">
        {crumbs.map(({ name, href }, index) => (
          <li key={href}>
            {index === crumbs.length - 1 ? <span aria-current="page">{name}</span> : <Link href={href}>{name}</Link>}
          </li>
        ))}
      </ol>
    </nav>
    <article className="shop-detail">
      <ProductGallery key={item.id} item={item}>
        <ProductPhoto item={item} large eager />
      </ProductGallery>
      <div>
        <h1>{item.title}</h1>
        <p className="lead">{item.intro}</p>
        <p>{item.detail}</p>
        {selected && <p>Vald variant: <strong>{selected.label}</strong> · <Link href={item.href}>Visa produkten utan förval</Link></p>}
        <div className="shop-prices">{variants.map(v => (
          <strong key={v.size}>{variants.length > 1 && (v.cut ? v.cut === "kids" ? "Barn " : "Vuxen " : v.name + " ")}{kronor(v.price)}</strong>
        ))}</div>
        <p className="hint">Moms och frakt inom Sverige ingår. {delivery}</p>
        {available ? <Link className="shop-cta" href={"/" + productQuery(item) + "#skapa"}>{selected ? "Anpassa och beställ →" : "Skapa ditt schema →"}</Link>
          : <p>Beställning är tillfälligt stängd. <Link href="/">Skapa ett schema gratis</Link></p>}
        <p>Alla stilar ingår. Du granskar trycket innan du betalar.</p>
      </div>
    </article>
    <section className="shop-related">
      <h2>Fler produkter med ditt schema</h2>
      <ProductGrid items={related[item.id].map(productById)} />
    </section>
    <section className="shop-help">
      <h2>Vanliga frågor om {item.name.toLowerCase()}</h2>
      <details open><summary>{item.question}</summary><p>{item.answer}</p></details>
      <details><summary>Hur beställer jag med mitt eget schema?</summary><p>Ladda upp schemat, kontrollera lektionerna och välj stil. Välj Beställ tryck direkt i redigeraren eller i steget Skriv ut &amp; beställ. Produkten är redan förvald och du kan lägga till fler produkter i samma varukorg.</p></details>
      <details><summary>Vilka uppgifter syns på trycket?</summary><p>Det du ser på schemat följer med. Ta bort namn du vill hålla privata och dölj salar och lärare vid behov. Granska den större förhandsbilden från Gelato innan du godkänner.</p></details>
      <p><Link href="/affisch">Leverans och köpvillkor</Link> · <Link href="/produkter">Se hela sortimentet</Link></p>
    </section>
    {reading.length > 0 && (
      <section className="shop-help shop-reading">
        <h2>Inspiration och tips</h2>
        <ul>
          {reading.map(story => (
            <li key={story.slug}><Link href={"/" + story.slug}>{story.title} →</Link></li>
          ))}
        </ul>
        <Link href="/inspiration">All inspiration</Link>
      </section>
    )}
  </>;
}
