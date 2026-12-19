import type { MetadataRoute } from "next";
import { GUIDES } from "@/lib/guides";
import { SITE_URL } from "@/lib/site";
import { storefront } from "@/lib/storefront";

// The pages a search engine should know about, and no others: the start page,
// the five in lib/guides.tsx, and the two that explain the site. The editor,
// sign-in, saved schedules, shared links and the admin are left out on
// purpose — each of those also says "noindex" for itself, or answers 404.

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE_URL}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/produkter`, changeFrequency: "weekly", priority: 0.9 },
    ...storefront.map(item => ({
      url: SITE_URL + item.href, images: [SITE_URL + item.image],
      changeFrequency: "monthly" as const, priority: 0.8,
    })),
    ...GUIDES.map((g) => ({
      url: `${SITE_URL}/${g.slug}`,
      changeFrequency: "monthly" as const,
      priority: 0.8,
    })),
    { url: `${SITE_URL}/plus`, changeFrequency: "monthly", priority: 0.4 },
    { url: `${SITE_URL}/integritet`, changeFrequency: "monthly", priority: 0.3 },
  ];
}
