"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import Reveal from "@/components/home/Reveal";
import { Icons } from "@/components/home/ui";

const BRAND = "#7E9146";

export type BlogListItem = {
  slug: string;
  title: string;
  excerpt: string;
  category: string;
  readMinutes: number;
  cover: string;
  coverAlt?: string;
};

function categoriesOf(posts: BlogListItem[]): string[] {
  return Array.from(new Set(posts.map((p) => p.category)));
}

function useSelectedCategory(categories: string[]): string | undefined {
  const raw = useSearchParams().get("category");
  return categories.find((c) => c === raw);
}

function CategoryChips({
  categories,
  selectedCategory,
}: {
  categories: string[];
  selectedCategory?: string;
}) {
  if (categories.length === 0) return null;
  return (
    <Reveal delay={0.12} className="mt-8 flex flex-wrap gap-2">
      <Link
        href="/blog/"
        className={
          !selectedCategory
            ? "inline-flex items-center rounded-full bg-[#f0f4e8] px-3 py-1 text-xs font-semibold text-[#5a6a30]"
            : "inline-flex items-center rounded-full border border-gray-200 bg-white px-3 py-1 text-xs font-semibold text-gray-700 transition-colors hover:border-[#7E9146]/40 hover:text-[#5a6a30]"
        }
      >
        All Topics
      </Link>
      {categories.map((c) => (
        <Link
          key={c}
          href={`/blog/?category=${encodeURIComponent(c)}`}
          className={
            selectedCategory === c
              ? "inline-flex items-center rounded-full bg-[#f0f4e8] px-3 py-1 text-xs font-semibold text-[#5a6a30]"
              : "inline-flex items-center rounded-full border border-gray-200 bg-white px-3 py-1 text-xs font-semibold text-gray-700 transition-colors hover:border-[#7E9146]/40 hover:text-[#5a6a30]"
          }
        >
          {c}
        </Link>
      ))}
    </Reveal>
  );
}

function LiveCategoryChips({ categories }: { categories: string[] }) {
  const selectedCategory = useSelectedCategory(categories);
  return <CategoryChips categories={categories} selectedCategory={selectedCategory} />;
}

export function BlogCategoryChips({ posts }: { posts: BlogListItem[] }) {
  const categories = categoriesOf(posts);
  return (
    <Suspense fallback={<CategoryChips categories={categories} />}>
      <LiveCategoryChips categories={categories} />
    </Suspense>
  );
}

function PostsSection({
  posts,
  selectedCategory,
}: {
  posts: BlogListItem[];
  selectedCategory?: string;
}) {
  const filteredPosts = selectedCategory
    ? posts.filter((p) => p.category === selectedCategory)
    : posts;
  const featured = selectedCategory ? undefined : filteredPosts[0];
  const remaining = featured
    ? filteredPosts.filter((p) => p.slug !== featured.slug)
    : filteredPosts;

  return (
    <>
      {featured && (
        <section className="relative bg-gradient-to-br from-[#f7f9f2] via-white to-[#f0f4e8] py-16 sm:py-20">
          <div className="mx-auto max-w-7xl px-6">
            <Reveal>
              <span className="inline-flex items-center gap-2 rounded-full border border-[#7E9146]/25 bg-[#7E9146]/10 px-4 py-1.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-[#5a6a30]">
                <span className="inline-block h-1.5 w-1.5 rounded-full" style={{ backgroundColor: BRAND }} />
                Featured
              </span>
            </Reveal>

            <Reveal delay={0.06}>
              <Link
                href={`/blog/${featured.slug}/`}
                className="group mt-6 grid overflow-hidden rounded-3xl bg-white shadow-xl ring-1 ring-black/5 transition-all hover:-translate-y-1 hover:shadow-2xl lg:grid-cols-2"
              >
                <div className="relative aspect-[16/10] lg:aspect-auto">
                  <Image
                    src={featured.cover}
                    alt={featured.coverAlt ?? featured.title}
                    fill
                    priority
                    sizes="(min-width: 1024px) 50vw, 100vw"
                    className="object-cover transition-transform duration-700 group-hover:scale-105"
                  />
                  <span
                    className="absolute left-5 top-5 inline-flex items-center rounded-full px-3 py-1 text-[11px] font-bold uppercase tracking-[0.16em] text-white"
                    style={{ backgroundColor: BRAND }}
                  >
                    {featured.category}
                  </span>
                </div>

                <div className="flex flex-col justify-center gap-5 p-8 sm:p-12">
                  <div className="flex flex-wrap items-center gap-3 text-xs font-semibold uppercase tracking-[0.14em] text-gray-500">
                    <span className="inline-flex items-center gap-1.5">
                      {Icons.clock("h-3.5 w-3.5")}
                      {featured.readMinutes} min read
                    </span>
                  </div>
                  <h3 className="font-[family-name:var(--font-raleway)] text-2xl font-black tracking-tight text-gray-900 sm:text-3xl">
                    {featured.title}
                  </h3>
                  <p className="text-base leading-7 text-gray-600">
                    {featured.excerpt}
                  </p>
                  <span
                    className="inline-flex w-fit items-center gap-2 rounded-full px-5 py-2 text-sm font-semibold text-white shadow-md transition-transform group-hover:translate-x-1"
                    style={{ backgroundColor: BRAND }}
                  >
                    Read Article
                    {Icons.arrow("h-4 w-4")}
                  </span>
                </div>
              </Link>
            </Reveal>
          </div>
        </section>
      )}

      {remaining.length > 0 ? (
        <section className="relative bg-white py-20 sm:py-24">
          <div className="mx-auto max-w-7xl px-6">
            <Reveal>
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h2 className="font-[family-name:var(--font-raleway)] text-3xl font-black tracking-tight text-gray-900 sm:text-4xl">
                  {selectedCategory ? `${selectedCategory} Articles` : "More Articles"}
                </h2>
                {selectedCategory && (
                  <Link
                    href="/blog/"
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#7E9146] hover:text-[#5a6a30]"
                  >
                    Clear filter
                  </Link>
                )}
              </div>
            </Reveal>

            <ul className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-3">
              {remaining.map((p, i) => (
                <li key={p.slug}>
                  <Reveal delay={(i % 3) * 0.06}>
                    <Link
                      href={`/blog/${p.slug}/`}
                      className="group flex h-full flex-col overflow-hidden rounded-2xl bg-white shadow-md ring-1 ring-black/5 transition-all hover:-translate-y-1 hover:shadow-xl"
                    >
                      <div className="relative aspect-[16/10] overflow-hidden">
                        <Image
                          src={p.cover}
                          alt={p.coverAlt ?? p.title}
                          fill
                          sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                          className="object-cover transition-transform duration-700 group-hover:scale-105"
                        />
                        <span
                          className="absolute left-4 top-4 inline-flex items-center rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-[0.16em] text-white"
                          style={{ backgroundColor: BRAND }}
                        >
                          {p.category}
                        </span>
                      </div>

                      <div className="flex flex-1 flex-col gap-4 p-6">
                        <div className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-gray-500">
                          <span>{p.readMinutes} min read</span>
                        </div>
                        <h3 className="font-[family-name:var(--font-raleway)] text-xl font-bold leading-tight text-gray-900 group-hover:text-[#5a6a30]">
                          {p.title}
                        </h3>
                        <p className="text-sm leading-6 text-gray-600 line-clamp-3">
                          {p.excerpt}
                        </p>
                        <span className="mt-auto inline-flex items-center gap-1.5 text-sm font-bold text-[#7E9146] transition-transform group-hover:translate-x-1">
                          Read more
                          {Icons.arrow("h-4 w-4")}
                        </span>
                      </div>
                    </Link>
                  </Reveal>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : (
        <section className="relative bg-white py-20 sm:py-24">
          <div className="mx-auto max-w-7xl px-6 text-center">
            <p className="text-base text-gray-600">
              No articles found in this category yet.{" "}
              <Link href="/blog/" className="font-semibold text-[#7E9146] underline underline-offset-2 hover:text-[#5a6a30]">
                View all articles
              </Link>
            </p>
          </div>
        </section>
      )}
    </>
  );
}

function LivePostsSection({ posts }: { posts: BlogListItem[] }) {
  const categories = categoriesOf(posts);
  const selectedCategory = useSelectedCategory(categories);
  return <PostsSection posts={posts} selectedCategory={selectedCategory} />;
}

export function BlogPostsSection({ posts }: { posts: BlogListItem[] }) {
  return (
    <Suspense fallback={<PostsSection posts={posts} />}>
      <LivePostsSection posts={posts} />
    </Suspense>
  );
}
