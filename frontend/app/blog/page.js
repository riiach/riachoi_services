import { getPosts, getCategories } from "../../sanity/data";
import { urlFor } from "../../sanity/image";
import BlogIndex from "./BlogIndex";
import { isBlogPost, isBlogCategory } from "./blogFilters";

export const revalidate = false;

export const metadata = {
  title: "Blog | Ria Choi",
  description: "Development articles and projects",
};

export default async function Blog() {
  const [posts, categories] = await Promise.all([getPosts(), getCategories()]);
  const filteredPosts = posts.filter(isBlogPost).map(post => ({
    ...post,
    thumbnail: post.featuredImageUrl || (post.featuredImage?.asset?._ref
      ? urlFor(post.featuredImage).width(480).height(300).fit("crop").auto("format").url()
      : null),
  }));
  if (process.env.NEXT_PUBLIC_PAGES_BASE_PATH && !filteredPosts.length) {
    throw new Error("No published blog posts returned by Sanity; refusing to deploy an empty blog.");
  }
  return <BlogIndex posts={filteredPosts} categories={categories.filter(isBlogCategory)} />;
}
