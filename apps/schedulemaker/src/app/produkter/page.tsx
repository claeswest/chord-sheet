import type { Metadata } from "next";
import Link from "next/link";
import { ProductGrid } from "@/components/ProductShowcase";
import { storefront } from "@/lib/storefront";

const title = "Produkter med eget skolschema – Fixa schemat";
const description = "Beställ ditt skolschema som affisch, med ram, på kläder, tygkasse eller anteckningsbok. Jämför priser och se exempel på personliga tryck.";
export const metadata: Metadata = {
  title, description, alternates: { canonical: "/produkter" },
  openGraph: { title, description, url: "/produkter", images: [storefront[0].image] },
};

export default function Products() {
  return <>
    <header className="shop-intro">
      <h1>Produkter med ditt skolschema</h1>
      <p className="lead">Välj vad du vill trycka på. Anpassa sedan schemat och granska tryckeriets bild innan du betalar. Moms och frakt inom Sverige ingår.</p>
    </header>
    <ProductGrid items={storefront} catalogue />
    <section className="shop-help">
      <h2>Så går det till</h2>
      <ol>
        <li>Välj en produkt. Ladda upp ett foto eller en PDF, klistra in text eller använd ditt befintliga schema.</li>
        <li>Kontrollera tiderna och välj stil, färger och symboler. Alla stilar ingår i trycket.</li>
        <li>Välj storlek och antal, lägg i varukorgen och godkänn förhandsbilderna före betalning.</li>
      </ol>
      <p>Leverans inom cirka 2–3 veckor. <Link href="/affisch">Läs om leverans och villkor</Link></p>
      <Link href="/">Vill du bara skriva ut själv? Skapa ditt schema gratis →</Link>
    </section>
  </>;
}
