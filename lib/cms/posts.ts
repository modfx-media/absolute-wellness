import type { BlogPost } from "@/lib/blog";
import { DEFAULT_COVER, DEFAULT_COVER_ALT } from "@/lib/ranked/config";
import config from "@payload-config";
import { unstable_cache } from "next/cache";
import { getPayload } from "payload";
import { CMS_REVALIDATE_SECONDS, CMS_TAG, cmsCollectionTag } from "./cache";
import { blockPlainText, lexicalToBlocks } from "./lexical-to-blocks";
import { readCMS, withCMS } from "./with-cms";

type SeoFields = {
  metaTitle?: string | null;
  metaDescription?: string | null;
  canonicalUrl?: string | null;
  noIndex?: boolean | null;
  excludeFromSitemap?: boolean | null;
};

type MediaValue = {
  url?: string | null;
  alt?: string | null;
};

type PostDoc = {
  title?: string | null;
  slug?: string | null;
  datePublished?: string | null;
  featuredImage?: number | MediaValue | null;
  content?: unknown;
  seo?: SeoFields | null;
  updatedAt?: string | null;
};

function dateOnly(value: string): string {
  const match = value.match(/^(\d{4}-\d{2}-\d{2})/);
  return match ? match[1] : value.slice(0, 10);
}

function isFuture(iso: string, now = Date.now()): boolean {
  const time = Date.parse(iso);
  return !Number.isNaN(time) && time > now;
}

function readMinutes(text: string): number {
  const words = text.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

export function payloadPostToBlogPost(doc: PostDoc, opts?: { allowFuture?: boolean }): BlogPost | null {
  const slug = typeof doc.slug === "string" ? doc.slug.trim() : "";
  const title = typeof doc.title === "string" ? doc.title.trim() : "";
  const publishedRaw = typeof doc.datePublished === "string" ? doc.datePublished : "";
  if (!slug || !title || !publishedRaw) return null;
  if (!opts?.allowFuture && isFuture(publishedRaw)) return null;

  const seo = doc.seo ?? {};
  const blocks = lexicalToBlocks(doc.content);
  const plain = blockPlainText(blocks);
  const firstParagraph = blocks.find((block) => block.type === "paragraph");
  const excerptSource =
    (firstParagraph && firstParagraph.type === "paragraph" ? firstParagraph.text : "") ||
    (typeof seo.metaDescription === "string" ? seo.metaDescription : "") ||
    title;
  const excerpt = excerptSource.length > 320 ? `${excerptSource.slice(0, 317).trimEnd()}...` : excerptSource;
  const description =
    typeof seo.metaDescription === "string" && seo.metaDescription.trim()
      ? seo.metaDescription.trim()
      : excerpt;

  const image = doc.featuredImage && typeof doc.featuredImage === "object" ? doc.featuredImage : null;
  const cover = image?.url || DEFAULT_COVER;
  const coverAlt = image?.alt || title || DEFAULT_COVER_ALT;

  return {
    slug,
    title,
    metaTitle: typeof seo.metaTitle === "string" && seo.metaTitle.trim() ? seo.metaTitle.trim() : undefined,
    description,
    category: "Wellness",
    author: "Absolute Wellness Center",
    authorRole: "Care Team",
    publishedAt: dateOnly(publishedRaw),
    updatedAt: typeof doc.updatedAt === "string" ? dateOnly(doc.updatedAt) : undefined,
    readMinutes: readMinutes(plain || title),
    cover,
    coverAlt,
    excerpt,
    content: blocks,
    canonicalUrl: typeof seo.canonicalUrl === "string" && seo.canonicalUrl.trim() ? seo.canonicalUrl.trim() : undefined,
    noIndex: Boolean(seo.noIndex),
    excludeFromSitemap: Boolean(seo.excludeFromSitemap),
  };
}

async function loadPublishedPostDocs(): Promise<PostDoc[]> {
  const payload = await getPayload({ config });
  const result = await payload.find({
    collection: "posts",
    depth: 2,
    draft: false,
    limit: 200,
    overrideAccess: false,
    pagination: false,
    where: { _status: { equals: "published" } },
  });
  return result.docs as PostDoc[];
}

const cachedPublishedPostDocs = unstable_cache(loadPublishedPostDocs, ["cms-posts-published"], {
  tags: [CMS_TAG, cmsCollectionTag("posts")],
  revalidate: CMS_REVALIDATE_SECONDS,
});

function mapPublishedPosts(docs: PostDoc[]): BlogPost[] {
  return docs.flatMap((doc) => {
    const post = payloadPostToBlogPost(doc);
    return post ? [post] : [];
  });
}

/** Throws when the database read fails. Sitemap and slug lookups use this. */
export async function readPublishedPayloadPosts(): Promise<BlogPost[]> {
  return readCMS(async () => mapPublishedPosts(await cachedPublishedPostDocs()));
}

export async function getPublishedPayloadPosts(): Promise<BlogPost[]> {
  return withCMS(async () => mapPublishedPosts(await cachedPublishedPostDocs()), []);
}

async function findDraftPostDocs(slug: string): Promise<PostDoc[]> {
  const payload = await getPayload({ config });
  const result = await payload.find({
    collection: "posts",
    depth: 2,
    draft: true,
    limit: 1,
    overrideAccess: true,
    where: { slug: { equals: slug } },
  });
  return result.docs as PostDoc[];
}

/** Uncached. Only the draft preview route reads this. */
export async function getPayloadDraftPost(slug: string): Promise<BlogPost | null> {
  return withCMS(async () => {
    const [doc] = await findDraftPostDocs(slug);
    return doc ? payloadPostToBlogPost(doc, { allowFuture: true }) : null;
  }, null);
}
