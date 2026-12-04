import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// What crawlers are asked to stay out of, and where the list of pages is.
//
// Short on purpose. /api and /print are machinery, /s/ is somebody's own
// timetable behind a link, and /admin does not exist for anyone not on its
// list. The editor and the account pages are NOT listed here: they carry
// "noindex" themselves, and a crawler has to be allowed to fetch a page to
// read that. Listing "/schema" here would also have shut out any page whose
// address merely begins with those letters.

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/", disallow: ["/api/", "/print", "/s/", "/admin"] },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
