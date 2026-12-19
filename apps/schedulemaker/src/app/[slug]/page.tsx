import ProductShowcase from "@/components/ProductShowcase";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import SiteHeader from "@/components/SiteHeader";
import SiteFooter from "@/components/SiteFooter";
import { accountsEnabled } from "@/lib/auth";
import { GUIDES, guideBySlug } from "@/lib/guides";

// The five pages in lib/guides.tsx, each at an address of its own straight
// under the site's name: /skolschema-att-skriva-ut and so on.
//
// A fixed list, written out when the site is built. dynamicParams is off, so
// any other address that lands here is a 404, as it was before this folder
// existed; the app's own pages (/schema, /plus, /admin …) are folders of their
// own and are matched before this one.

export const dynamicParams = false;

export function generateStaticParams() {
  return GUIDES.map((g) => ({ slug: g.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const guide = guideBySlug((await params).slug);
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

export default async function GuidePage({ params }: { params: Promise<{ slug: string }> }) {
  const guide = guideBySlug((await params).slug);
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
