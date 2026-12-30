import type { MetadataRoute } from "next";

export const revalidate = 3600;
import { CITIES, SERVICES } from "@/lib/areas";
import { BLOG_IS_PUBLIC } from "@/lib/blog-visibility";
import { getLocalBlogPosts } from "@/lib/ranked/local-posts";
import { readPublishedSitePosts, toSiteBlogPost } from "@/lib/ranked/to-site-post";
import type { BlogPost } from "@/lib/blog";

const ROUTES = [
  "/",
  "/about/",
  "/accessibility/",
  "/appointments/",
  "/areas/",
  "/auto-accident-chiropractor-eugene-or/",
  "/auto-injury/",
  "/back-pain/",
  "/bioidentical-hormones/",
  "/chiropractic-care/",
  "/conditions/",
  "/contact/",
  "/hormonal-imbalance/",
  "/joint-injections/",
  "/joint-pain/",
  "/knee-pain/",
  "/medical-weight-loss/",
  "/neck-pain/",
  "/neuropathy/",
  "/new-patients/",
  "/nutritional-ivs/",
  "/pain-relief/",
  "/physical-therapy/",
  "/privacy-policy/",
  "/reviews/",
  "/services/",
  "/shoulder-pain/",
  "/sitemap/",
  "/spinal-decompression/",
  "/trigger-point-injections/",
  "/whiplash/",
];

const PRIMARY_PAGES = new Set([
  "/about/",
  "/services/",
  "/conditions/",
  "/contact/",
  "/appointments/",
  "/new-patients/",
  "/areas/",
  ...(BLOG_IS_PUBLIC ? ["/blog/"] : []),
  "/chiropractic-care/",
  "/nutritional-ivs/",
  "/medical-weight-loss/",
]);

function localSitemapPosts(): BlogPost[] {
  return getLocalBlogPosts()
    .map(toSiteBlogPost)
    .filter((post) => !post.noIndex && !post.excludeFromSitemap);
}

async function publishedSitemapPosts(): Promise<BlogPost[]> {
  if (!BLOG_IS_PUBLIC) return [];
  try {
    return (await readPublishedSitePosts()).filter(
      (post) => !post.noIndex && !post.excludeFromSitemap,
    );
  } catch (error) {
    if (process.env.NEXT_PHASE === "phase-production-build") {
      console.error("[sitemap] CMS unavailable during build, using local posts", error);
      return localSitemapPosts();
    }
    throw error;
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = "https://awceugene.com";
  const now = new Date();
  const publishedPosts = await publishedSitemapPosts();

  const core = [
    ...ROUTES,
    ...(BLOG_IS_PUBLIC ? ["/blog/"] : []),
  ].map((path) => ({
    url: `${base}${path}`,
    lastModified: now,
    changeFrequency: "monthly" as const,
    priority: path === "/" ? 1.0 : PRIMARY_PAGES.has(path) ? 0.8 : 0.7,
  }));

  const cityHubs = CITIES.map((c) => ({
    url: `${base}/areas/${c.slug}/`,
    lastModified: now,
    changeFrequency: "monthly" as const,
    priority: 0.6,
  }));

  const cityServices = CITIES.flatMap((c) =>
    SERVICES.map((s) => ({
      url: `${base}/areas/${c.slug}/${s.slug}/`,
      lastModified: now,
      changeFrequency: "monthly" as const,
      priority: 0.5,
    }))
  );

  const blogPosts = publishedPosts.map((p) => ({
    url: `${base}/blog/${p.slug}/`,
    lastModified: p.updatedAt ? new Date(p.updatedAt) : new Date(p.publishedAt),
    changeFrequency: "monthly" as const,
    priority: 0.6,
  }));

  return [...core, ...cityHubs, ...cityServices, ...blogPosts];
}
