import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ProductPhoto } from "@/components/ProductShowcase";
import { shopItem, storefront } from "@/lib/storefront";
import { kronor, selection, postersEnabled } from "@/lib/posters";
import { SITE_URL } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };
export const generateStaticParams = () => storefront.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const item = shopItem((await params).slug);
  if (!item) notFound();
  const title = item.title + " – Fixa schemat";
  const description = item.intro + " " + item.priceLabel + " med frakt inom Sverige.";
  return { title, description, alternates: { canonical: item.href },
    openGraph: { title, description, url: item.href, images: [{ url: item.image, alt: item.alt }] } };
}

export default async function ProductPage({ params }: Props) {
  const item = shopItem((await params).slug);
  if (!item) notFound();
  const available = postersEnabled();
  const url = SITE_URL + item.href;
  const variants = item.sizes.map(size => selection(size)!.product);
  const schema = {
    "@context": "https://schema.org", "@type": "Product", name: item.title,
    image: SITE_URL + item.image, description: item.intro, url,
    brand: { "@type": "Brand", name: "Fixa schemat" },
    offers: variants.map(v => ({
      "@type": "Offer", url, name: v.cut ? (v.cut === "kids" ? "Barn" : "Vuxen") : v.label,
      priceCurrency: "SEK", price: v.price / 100,
      availability: available ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
    })),
  };
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema).replace(/</g, "\\u003c") }} />
    <Link href="/produkter" className="shop-more">← Alla produkter</Link>
    <article className="shop-detail">
      <ProductPhoto item={item} large />
      <div>
        <h1>{item.title}</h1>
        <p className="lead">{item.intro}</p>
        <p>{item.detail}</p>
        <div className="shop-prices">{variants.map(v => (
          <strong key={v.size}>{variants.length > 1 && (v.cut ? v.cut === "kids" ? "Barn " : "Vuxen " : v.name + " ")}{kronor(v.price)}</strong>
        ))}</div>
        <p className="hint">Moms och frakt inom Sverige ingår. Leverans inom cirka 2–3 veckor.</p>
        {available ? <Link className="shop-cta" href={"/?produkt=" + item.slug + "#skapa"}>Skapa ditt schema →</Link>
          : <p>Beställning är tillfälligt stängd. <Link href="/">Skapa ett schema gratis</Link></p>}
        <p>Alla stilar ingår. Du granskar trycket innan du betalar.</p>
      </div>
    </article>
    <section className="shop-help">
      <h2>Vanliga frågor om {item.name.toLowerCase()}</h2>
      <details open><summary>{item.question}</summary><p>{item.answer}</p></details>
      <details><summary>Hur beställer jag med mitt eget schema?</summary><p>Ladda upp schemat, kontrollera lektionerna och välj stil. I steget Skriv ut väljer du Beställ tryck. Produkten är redan förvald och du kan lägga till fler produkter i samma varukorg.</p></details>
      <details><summary>Vilka uppgifter syns på trycket?</summary><p>Det du ser på schemat följer med. Ta bort namn du vill hålla privata och dölj salar och lärare vid behov. Granska den större förhandsbilden från Gelato innan du godkänner.</p></details>
      <p><Link href="/affisch">Leverans och köpvillkor</Link> · <Link href="/produkter">Se hela sortimentet</Link></p>
    </section>
  </>;
}
