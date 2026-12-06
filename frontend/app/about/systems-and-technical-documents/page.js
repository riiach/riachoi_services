import { pageMetadata } from "../../../lib/seo";
import Link from "next/link";
import { notFound } from "next/navigation";
import LandingHeader from "../../../components/layout/LandingHeader";
import Footer from "../../../components/layout/Footer";
import BlogContent from "../../../sections/content/BlogContent";
import { client } from "../../../sanity/client";
import styles from "../../blog/blog.module.css";

export const revalidate = 60;
export const metadata = pageMetadata("/about/systems-and-technical-documents", "Systems & Technical Documents | Ria Choi", "Explore the architecture decisions, delivery documentation, and technical planning behind Ria Choi’s work.");

export default async function SystemsDocumentationPage() {
  const article = await client.fetch(
    '*[_type == "article" && slug.current == "systems-and-technical-documents"][0]{title, "slug": slug.current, summary, content, featuredImage, featuredImageUrl, publishedAt}',
    {},
    { perspective: "published", next: { revalidate: 60, tags: ["sanity-content"] } }
  );
  if (!article) notFound();

  return (
    <main className={styles.shell}>
      <LandingHeader activePage="/about" />
      <section className={styles.article}>
        <Link href="/about" className={styles.back}>← About</Link>
        <BlogContent post={article} />
      </section>
      <Footer plain />
    </main>
  );
}
