import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import PageHero from "@/components/PageHero";
import { BlogCategoryChips, BlogPostsSection, type BlogListItem } from "@/components/blog/BlogIndexFilter";
import Reveal from "@/components/home/Reveal";
import { Icons, SectionPill } from "@/components/home/ui";
import { type BlogPost } from "@/lib/blog";
import { BLOG_IS_PUBLIC } from "@/lib/blog-visibility";
import { coverAbsoluteUrl, getPublishedSitePosts } from "@/lib/ranked/to-site-post";
import { buildPageGraph, SITE_URL } from "@/lib/site-schema";

export const revalidate = 3600;

const BRAND = "#7E9146";

const TITLE = "Blog | Absolute Wellness Center — Eugene, OR";
const DESCRIPTION =
  "Health, wellness, and pain-relief guidance from Absolute Wellness Center in Eugene, OR. Read practical articles on chiropractic care, hormone therapy, medical weight loss, neuropathy, and more.";
const URL = "https://awceugene.com/blog/";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: URL },
  openGraph: {
    title: TITLE,
    description: DESCRIPTION,
    url: URL,
    siteName: "Absolute Wellness Center",
    locale: "en_US",
    type: "website",
  },
  robots: BLOG_IS_PUBLIC
    ? {
        index: true,
        follow: true,
        googleBot: {
          index: true,
          follow: true,
          "max-image-preview": "large",
          "max-snippet": -1,
          "max-video-preview": -1,
        },
      }
    : { index: false, follow: false },
};

const pageSchema = buildPageGraph({
  url: URL,
  name: TITLE,
  description: DESCRIPTION,
  breadcrumb: [
    { name: "Home", item: "https://awceugene.com/" },
    { name: "Blog" },
  ],
});

function blogSchema(posts: BlogPost[]) {
  return {
    "@context": "https://schema.org",
    "@type": "Blog",
    "@id": `${URL}#blog`,
    url: URL,
    name: "Absolute Wellness Center Blog",
    description: DESCRIPTION,
    publisher: { "@id": `${SITE_URL}/#medicalbusiness` },
    blogPost: posts.map((p) => ({
      "@type": "BlogPosting",
      headline: p.title,
      description: p.description,
      url: `${SITE_URL}/blog/${p.slug}/`,
      datePublished: p.publishedAt,
      dateModified: p.updatedAt ?? p.publishedAt,
      author: { "@type": "Organization", name: p.author },
      image: coverAbsoluteUrl(p.cover, SITE_URL),
    })),
  };
}

export default async function BlogIndexPage() {
  if (!BLOG_IS_PUBLIC) notFound();

  const posts = [...(await getPublishedSitePosts())].sort((a, b) =>
    b.publishedAt.localeCompare(a.publishedAt),
  );
  const listItems: BlogListItem[] = posts.map((p) => ({
    slug: p.slug,
    title: p.title,
    excerpt: p.excerpt,
    category: p.category,
    readMinutes: p.readMinutes,
    cover: p.cover,
    coverAlt: p.coverAlt,
  }));

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(pageSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(blogSchema(posts)) }}
      />

      <PageHero
        title="Wellness Blog"
        subtitle="Practical, clinician-written guidance on pain relief, hormone balance, weight loss, and whole-body wellness — from the team at Absolute Wellness Center in Eugene, OR."
        badge="From Our Clinic"
        image="/images/walking-women-1920-web-2.jpg"
        breadcrumbs={[{ label: "Home", href: "/" }, { label: "Blog" }]}
      />

      {/* Intro strip */}
      <section className="relative overflow-hidden bg-white">
        <div className="mx-auto max-w-7xl px-6 py-14 sm:py-20">
          <div className="grid gap-10 lg:grid-cols-[1.2fr_1fr] lg:items-end">
            <Reveal>
              <SectionPill icon={<span className="inline-block h-1.5 w-1.5 rounded-full" style={{ backgroundColor: BRAND }} />}>
                Latest Articles
              </SectionPill>
              <h2 className="mt-4 font-[family-name:var(--font-raleway)] text-3xl font-black tracking-tight text-gray-900 sm:text-4xl">
                Insights from the treatment room.
              </h2>
            </Reveal>
            <Reveal delay={0.08}>
              <p className="text-base leading-7 text-gray-600">
                Every article is written and reviewed by our clinical team so
                you get answers you can actually use — no fluff, no scare
                tactics. Have a topic you'd like us to cover?{" "}
                <Link href="/contact/" className="font-semibold text-[#7E9146] underline underline-offset-2 hover:text-[#5a6a30]">
                  Let us know.
                </Link>
              </p>
            </Reveal>
          </div>

          <BlogCategoryChips posts={listItems} />
        </div>
      </section>

      <BlogPostsSection posts={listItems} />

      {/* CTA */}
      <section className="relative overflow-hidden bg-[#0a0a0a] py-20 text-white">
        <div
          aria-hidden
          className="pointer-events-none absolute -right-24 -top-24 h-[420px] w-[420px] rounded-full opacity-30 blur-3xl"
          style={{ background: `radial-gradient(circle, ${BRAND} 0%, transparent 70%)` }}
        />
        <div className="relative mx-auto max-w-4xl px-6 text-center">
          <Reveal>
            <h2 className="font-[family-name:var(--font-raleway)] text-3xl font-black tracking-tight sm:text-4xl">
              Ready to feel better?
            </h2>
            <p className="mx-auto mt-4 max-w-2xl text-gray-300">
              Articles are helpful — but nothing beats an evaluation with our
              team. New patients welcome.
            </p>
            <div className="mt-8 flex flex-wrap justify-center gap-3">
              <Link
                href="/appointments/"
                className="inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold text-white shadow-md transition-all hover:shadow-lg"
                style={{ backgroundColor: BRAND }}
              >
                Request Appointment
                {Icons.arrow("h-4 w-4")}
              </Link>
              <a
                href="tel:+15414845777"
                className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/5 px-6 py-3 text-sm font-semibold text-white hover:bg-white/10"
              >
                {Icons.phone("h-4 w-4")}
                (541) 484-5777
              </a>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}
