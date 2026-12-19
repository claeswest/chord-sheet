import type { Metadata } from "next";
import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { ProductPhoto } from "@/components/ProductShowcase";
import { accountsEnabled } from "@/lib/auth";
import { stories } from "@/lib/inspiration";
import { productById } from "@/lib/storefront";

const title = "Inspiration och presenter med skolschema | Fixa schemat";
const description = "Hitta personliga presenter till skolstarten, jämför väggtryck och se hur du gör egna skolprylar med barnets schema.";

export const metadata: Metadata = {
  title, description, alternates: { canonical: "/inspiration" },
  openGraph: { title, description, url: "/inspiration", images: [productById(stories[0].products[0]).image] },
};

export default function InspirationPage() {
  return <>
    <SiteHeader current="other" />
    <main className="app shop">
      <header className="shop-intro">
        <h1>Inspiration till skolveckan</h1>
        <p className="lead">Från kylskåpsdörren till gympapåsen. Här hittar du presenter till skolstarten och tips på hur du gör barnets schema lätt att använda varje dag.</p>
        <Link className="shop-more" href="/produkter">Se alla produkter och priser →</Link>
      </header>
      <div className="story-grid">
        {stories.map((story, i) => (
          <Link className="story-card" href={"/" + story.slug} key={story.slug}>
            <ProductPhoto item={productById(story.products[0])} eager={i < 2} />
            <div>
              <span className="story-topic">{story.topic}</span>
              <h2>{story.title}</h2>
              <p>{story.description}</p>
            </div>
          </Link>
        ))}
      </div>
    </main>
    <SiteFooter accounts={accountsEnabled} />
  </>;
}
