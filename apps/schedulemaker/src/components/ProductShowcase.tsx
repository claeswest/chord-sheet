import Link from "next/link";
import Image from "next/image";
import { storefront, type ShopItem } from "@/lib/storefront";

export function ProductPhoto({ item, large = false, eager = false }: { item: ShopItem; large?: boolean; eager?: boolean }) {
  return (
    <span className={"shop-photo shop-" + item.id}>
      <Image src={item.image} alt={item.alt} fill loading={large || eager ? "eager" : "lazy"}
        sizes={large ? "(max-width: 720px) 94vw, 520px" : "(max-width: 720px) 46vw, 340px"} />
    </span>
  );
}

export function ProductGrid({ items, catalogue = false }: { items: ShopItem[]; catalogue?: boolean }) {
  return <div className="shop-grid">
    {items.map((item, index) => (
      <Link key={item.id} className="shop-card" href={item.href}>
        <ProductPhoto item={item} eager={catalogue && index < 3} />
        <span className="shop-name">{item.name}</span>
        <span className="shop-price">{item.priceLabel}</span>
      </Link>
    ))}
  </div>;
}

export default function ProductShowcase({ guide }: { guide?: string }) {
  const ids = !guide ? ["poster", "shirt", "bag", "notebook"]
    : /skriva-ut|ut-skolschema|fargkoda/.test(guide) ? ["poster", "frame"]
    : /hogstadiet|mobilen|klassens/.test(guide) ? ["hoodie", "notebook"] : ["shirt", "bag"];
  return (
    <section className="shop-showcase no-print" aria-label="Produkter med eget skolschema">
      <h2>{guide ? "Ta med schemat i vardagen" : "Ditt schema på väggen eller i skolväskan"}</h2>
      <p>Välj en produkt och gör schemat till ditt. Alla stilar ingår när du beställer tryck.</p>
      <ProductGrid items={storefront.filter(item => ids.includes(item.id))} />
      <div className="shop-links">
        <Link className="shop-more" href="/produkter">Se alla produkter och priser →</Link>
        <Link className="shop-more" href="/inspiration">Inspiration och presenttips →</Link>
      </div>
    </section>
  );
}
