import type { MetadataRoute } from "next";
import { CRAWL_SITE_URL } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/admin", "/enroll/confirmation/"],
    },
    sitemap: `${CRAWL_SITE_URL}/sitemap.xml`,
  };
}
