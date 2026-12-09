import type { MetadataRoute } from "next";
import { fetchBlogPosts, type BlogPostSummary } from "@/lib/api";
import { getPublicCourses } from "@/lib/courses";
import { CRAWL_SITE_URL } from "@/lib/seo";

export const revalidate = 300;

const STATIC_PATHS = ["/", "/courses", "/faq", "/contact", "/enroll", "/book-free-trial", "/privacy-policy"];
const BLOG_PAGE_SIZE = 50;

async function getPublishedPosts(): Promise<BlogPostSummary[]> {
  const posts: BlogPostSummary[] = [];
  let offset = 0;

  while (true) {
    const result = await fetchBlogPosts({ limit: BLOG_PAGE_SIZE, offset });
    if (!result.ok) throw new Error("Could not load the published blog list");

    const { items, total } = result.data;
    posts.push(...items);
    offset += items.length;
    if (items.length === 0 || offset >= total) return posts;
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticEntries = STATIC_PATHS.map((path) => ({ url: `${CRAWL_SITE_URL}${path}` }));

  try {
    const [courses, posts] = await Promise.all([getPublicCourses(), getPublishedPosts()]);
    const entries = new Map<string, MetadataRoute.Sitemap[number]>(
      staticEntries.map((entry) => [entry.url, entry]),
    );

    if (posts.length > 0) {
      const url = `${CRAWL_SITE_URL}/blog`;
      entries.set(url, { url });
    }

    for (const { slug } of courses) {
      const url = `${CRAWL_SITE_URL}/courses/${slug}`;
      entries.set(url, { url });
    }

    for (const { slug, updated_at, published_at } of posts) {
      const url = `${CRAWL_SITE_URL}/blog/${slug}`;
      const lastModified = updated_at || published_at;
      entries.set(url, lastModified ? { url, lastModified } : { url });
    }

    return [...entries.values()];
  } catch {
    console.warn("[sitemap] Could not load course or blog data. Returning static URLs only.");
    return staticEntries;
  }
}
