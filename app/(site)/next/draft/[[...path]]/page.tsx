import type { Metadata } from "next";
import { draftMode } from "next/headers";
import { redirect } from "next/navigation";
import { BlogPostView, buildBlogPostMetadata } from "@/components/blog/BlogPostView";
import { getRelatedPosts, type BlogPost } from "@/lib/blog";
import { BLOG_IS_PUBLIC } from "@/lib/blog-visibility";
import { getPayloadDraftPost } from "@/lib/cms/posts";
import { getPublishedSitePosts } from "@/lib/ranked/to-site-post";

export const dynamic = "force-dynamic";

type Params = Promise<{ path?: string[] }>;

const NOINDEX: Metadata["robots"] = { index: false, follow: false };

function publicHref(path: string[]): string {
  return path.length ? `/${path.map(encodeURIComponent).join("/")}/` : "/";
}

async function draftBlogPost(path: string[]): Promise<BlogPost | null> {
  const [section, slug, ...rest] = path;
  if (!BLOG_IS_PUBLIC || section !== "blog" || !slug || rest.length > 0) return null;
  return getPayloadDraftPost(slug);
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { path = [] } = await params;
  const post = (await draftMode()).isEnabled ? await draftBlogPost(path) : null;
  if (!post) return { robots: NOINDEX };
  return { ...buildBlogPostMetadata(post), robots: NOINDEX };
}

export default async function DraftPreviewPage({ params }: { params: Params }) {
  const { path = [] } = await params;
  const { isEnabled } = await draftMode();
  const post = isEnabled ? await draftBlogPost(path) : null;
  if (!post) redirect(`${publicHref(path)}?cms_draft=off`);

  const published = await getPublishedSitePosts();
  return <BlogPostView post={post} related={getRelatedPosts(post, 3, published)} />;
}
