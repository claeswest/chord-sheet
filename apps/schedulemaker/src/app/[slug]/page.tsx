import { StoryArticle } from "@/components/StoryArticle";
import { stories, storyBySlug } from "@/lib/inspiration";
import { productById, type ShopItem } from "@/lib/storefront";
import ProductShowcase, { ProductPhoto } from "@/components/ProductShowcase";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { accountsEnabled } from "@/lib/auth";
import { GUIDES, guideBySlug } from "@/lib/guides";

// Guides and inspiration share the same top-level URLs.
export const dynamicParams = false;

export function generateStaticParams() {
  return [...GUIDES, ...stories].map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const story = storyBySlug(slug);
  if (story) {
    const item = productById(story.products[0]);
    return {
      title: story.title + " | Fixa schemat",
      description: story.description,
      alternates: { canonical: "/" + slug },
      openGraph: {
        type: "article", locale: "sv_SE", siteName: "Fixa schemat",
        title: story.title, description: story.description, url: "/" + slug,
        images: [{ url: item.image, alt: item.alt }],
      },
    };
  }
  const guide = guideBySlug(slug);
  if (!guide) return {};
  return {
    title: guide.metaTitle,
    description: guide.description,
    // One address per page, said out loud: the same page reached with a
    // trailing slash or a tracking parameter is not a second page.
    alternates: { canonical: `/${guide.slug}` },
    openGraph: {
      type: "article",
      locale: "sv_SE",
      siteName: "Fixa schemat",
      title: guide.h1,
      description: guide.description,
      url: `/${guide.slug}`,
    },
  };
}

function GuideTip({ id, text }: { id: ShopItem["id"]; text: string }) {
  const item = productById(id);
  return (
    <aside className="guide-tip">
      <ProductPhoto item={item} />
      <div>
        <p>{text}</p>
        <Link href={item.href}>{item.title} · {item.priceLabel} →</Link>
      </div>
    </aside>
  );
}

export default async function GuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const story = storyBySlug(slug);
  if (story) return <>
    <SiteHeader current="other" />
    <StoryArticle story={story} />
    <SiteFooter accounts={accountsEnabled} />
  </>;
  const guide = guideBySlug(slug);
  if (!guide) notFound();

  return (
    <>
      <SiteHeader current="other" />
      <main className="legal guide">

      <h1>{guide.h1}</h1>
      <p className="legal-lead">{guide.lead}</p>

      {/* Asked for early, for the reader who already knows what they came
          for, and again at the end for the one who read the page first. */}
      <p className="guide-go">
        <Link href="/" className="btn primary">
          Gör ert schema – gratis
        </Link>
        <span>Inget konto behövs.</span>
      </p>

      {guide.sections.map((s) => (
        <section key={s.heading}>
          <h2>{s.heading}</h2>
          {s.body}
          {s.tip && <GuideTip {...s.tip} />}
        </section>
      ))}

      <section className="guide-end">
        <h2>Prova med ert eget schema</h2>
        <p>
          Fota schemat som kom hem från skolan, så har du ett tydligt schema att skriva ut om några
          minuter.
        </p>
        <p className="guide-go">
          <Link href="/" className="btn primary">
            Gör ert schema – gratis
          </Link>
        </p>
      </section>

      <ProductShowcase guide={guide.slug} />
      <nav className="guide-more" aria-label="Läs också">
        <h2>Läs också</h2>
        <ul>
          {GUIDES.filter((g) => g.slug !== guide.slug).map((g) => (
            <li key={g.slug}>
              <Link href={`/${g.slug}`}>{g.linkText}</Link>
            </li>
          ))}
        </ul>
      </nav>
      </main>
      <SiteFooter accounts={accountsEnabled} />
    </>
  );
}
