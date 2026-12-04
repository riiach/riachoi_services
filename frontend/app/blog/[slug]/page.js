export const revalidate = false;

// Production generates new articles on demand; Pages exports every published slug.
export async function generateStaticParams() {
  if (!process.env.NEXT_PUBLIC_PAGES_BASE_PATH) return [];
  const posts = await getPosts();
  return posts.filter(isBlogPost).map(post => ({ slug: post.slug }));
}

// app/blog/[slug]/page.jsx
import { notFound } from "next/navigation";
import { getPost, getPosts } from "../../../sanity/data";

import BlogContent from "../../../sections/content/BlogContent";
import Link from "next/link";
import styles from "../blog.module.css";
import { isBlogPost } from "../blogFilters";
import { urlFor } from "../../../sanity/image";

export async function generateMetadata({ params }) {
  const { slug } = await params;

  const post = await getPost(slug);

  if (!post) {
    return {
      title: "Post Not Found",
    };
  }

  const preview = Boolean(process.env.NEXT_PUBLIC_PAGES_BASE_PATH);
  const image = preview
    ? post.featuredImageUrl || (post.featuredImage?.asset?._ref ? urlFor(post.featuredImage).width(1200).height(630).url() : null)
    : `/api/embedded/${encodeURIComponent(slug)}?format=og`;
  return {
    title: post.seoTitle || post.title,
    description: post.seoDescription || post.summary || "",
    openGraph: {
      type: "article",
      title: post.seoTitle || post.title,
      description: post.seoDescription || post.summary || "",
      images: image ? [{ url: image, width: 1200, height: 630, alt: post.title }] : [],
    },
    twitter: {
      card: "summary_large_image",
      images: image ? [image] : [],
    },
  };
}

export default async function BlogPostPage({ params }) {
  const { slug } = await params;

  const post = await getPost(slug);

  if (!post) notFound();

  const posts = (await getPosts()).filter(isBlogPost).filter(item => item.slug !== post.slug);
  const bySlug = new Map(posts.map(item => [item.slug, item]));
  const selected = (post.relatedContents || []).filter(item => bySlug.has(item?.slug)).map(item => bySlug.get(item.slug));
  const roots = new Set((post.categories || []).filter(Boolean).map(item => item.parent?._id || item._id));
  const matching = posts.filter(item => item.categories?.some(category => roots.has(category?.parent?._id || category?._id)));
  const related = [...new Map([...selected, ...matching, ...posts].map(item => [item.slug, item])).values()].slice(0, 3);

  return (
    <section className={styles.article}>
      <Link href="/blog" className={styles.back}>← Blog</Link>
      <BlogContent post={post} related={related} preview={Boolean(process.env.NEXT_PUBLIC_PAGES_BASE_PATH)} />
    </section>
  );
}
