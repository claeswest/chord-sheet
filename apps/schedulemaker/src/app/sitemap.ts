import type { MetadataRoute } from "next";
import { GUIDES } from "@/lib/guides";
import { SITE_URL } from "@/lib/site";
import { storefront, productById } from "@/lib/storefront";

import { stories } from "@/lib/inspiration";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: `${SITE_URL}/`, changeFrequency: "weekly", priority: 1 },
    { url: `${SITE_URL}/produkter`, changeFrequency: "weekly", priority: 0.9 },
    ...storefront.map(item => ({
      url: SITE_URL + item.href, images: [SITE_URL + item.image],
      changeFrequency: "monthly" as const, priority: 0.8,
    })),
    { url: SITE_URL + "/inspiration", changeFrequency: "monthly", priority: 0.8 },
    ...stories.map(story => ({
      url: SITE_URL + "/" + story.slug,
      images: story.products.map(id => SITE_URL + productById(id).image),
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
