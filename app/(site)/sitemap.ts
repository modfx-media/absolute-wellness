import type { MetadataRoute } from "next";

export const revalidate = 3600;
import { CITIES, SERVICES } from "@/lib/areas";
import { BLOG_IS_PUBLIC } from "@/lib/blog-visibility";
import { getPublishedSitePosts } from "@/lib/ranked/to-site-post";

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

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = "https://awceugene.com";
  const now = new Date();
  const publishedPosts = BLOG_IS_PUBLIC
    ? (await getPublishedSitePosts().catch(() => [])).filter(
        (post) => !post.noIndex && !post.excludeFromSitemap,
      )
    : [];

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
