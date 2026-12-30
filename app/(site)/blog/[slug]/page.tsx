import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BlogPostView, buildBlogPostMetadata } from "@/components/blog/BlogPostView";
import { getRelatedPosts } from "@/lib/blog";
import { BLOG_IS_PUBLIC } from "@/lib/blog-visibility";
import { getLocalBlogPosts } from "@/lib/ranked/local-posts";
import {
  getPublishedSitePost,
  getPublishedSitePosts,
  readPublishedSitePost,
  readPublishedSitePosts,
  toSiteBlogPost,
} from "@/lib/ranked/to-site-post";

export const revalidate = 3600;
export const dynamicParams = true;

type Params = Promise<{ slug: string }>;

export async function generateStaticParams() {
  if (!BLOG_IS_PUBLIC) return [];
  try {
    const posts = await readPublishedSitePosts();
    return posts.map((post) => ({ slug: post.slug }));
  } catch {
    return getLocalBlogPosts().map((post) => ({ slug: toSiteBlogPost(post).slug }));
  }
}

export async function generateMetadata({
  params,
}: {
  params: Params;
}): Promise<Metadata> {
  const { slug } = await params;
  if (!BLOG_IS_PUBLIC) return { robots: { index: false, follow: false } };
  const post = await getPublishedSitePost(slug);
  if (!post) return {};
  return buildBlogPostMetadata(post);
}

export default async function BlogPostPage({ params }: { params: Params }) {
  const { slug } = await params;
  if (!BLOG_IS_PUBLIC) notFound();
  let post;
  try {
    post = await readPublishedSitePost(slug);
  } catch {
    // A failed read must not become a cached 404. The fallback path calls
    // connection() and only then serves a local post or notFound().
    post = await getPublishedSitePost(slug);
  }
  if (!post) notFound();
  const published = await getPublishedSitePosts();
  return <BlogPostView post={post} related={getRelatedPosts(post, 3, published)} />;
}
