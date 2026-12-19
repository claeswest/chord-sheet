import Link from "next/link";
import { ProductGrid, ProductPhoto } from "./ProductShowcase";
import { GUIDE_LINKS } from "@/lib/guideLinks";
import { type Story, stories } from "@/lib/inspiration";
import { productById } from "@/lib/storefront";
import { SITE_URL } from "@/lib/site";

export function StoryArticle({ story }: { story: Story }) {
  const items = story.products.map(productById);
  const guide = GUIDE_LINKS.find(link => link.slug === story.guide)!;
  const related = stories.find(other => other !== story &&
    (other.topic === story.topic || other.products.includes(items[0].id)));
  const article = {
    "@context": "https://schema.org", "@type": "Article",
    headline: story.title, description: story.description, inLanguage: "sv-SE",
    mainEntityOfPage: SITE_URL + "/" + story.slug,
    image: items.map(item => SITE_URL + item.image),
    publisher: { "@type": "Organization", name: "Fixa schemat", url: SITE_URL },
  };
  return (
    <main className="app shop story">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(article).replace(/</g, "\\u003c") }} />
      <Link href="/inspiration" className="shop-more">← All inspiration</Link>
      <article>
        <header className="story-hero">
          <div>
            <span className="story-topic">{story.topic}</span>
            <h1>{story.title}</h1>
            <p>{story.lead}</p>
            <Link href="/#skapa" className="shop-cta">Skapa ditt schema gratis →</Link>
          </div>
          <Link href={items[0].href} aria-label={items[0].title}>
            <ProductPhoto item={items[0]} large eager />
          </Link>
        </header>
        <div className="story-copy">
          {story.sections.map(([heading, text]) => (
            <section key={heading}>
              <h2>{heading}</h2>
              <p>{text}</p>
            </section>
          ))}
          <section className="shop-help">
            <h2>Vanliga frågor</h2>
            {story.questions.map(([question, answer]) => (
              <details key={question}><summary>{question}</summary><p>{answer}</p></details>
            ))}
          </section>
        </div>
        <section className="story-products">
          <h2>Produkter med ditt skolschema</h2>
          <p>Alla stilar ingår. Du ser en förhandsbild av varje tryck innan du betalar.</p>
          <ProductGrid items={items} />
          <Link className="shop-more" href="/produkter">Se alla produkter och priser →</Link>
        </section>
      </article>
      <nav className="shop-links" aria-label="Läs också">
        <Link className="shop-more" href={"/" + guide.slug}>{guide.linkText} →</Link>
        {related && <Link className="shop-more" href={"/" + related.slug}>{related.title} →</Link>}
      </nav>
    </main>
  );
}
