import { pageMetadata } from "../../lib/seo";
import { getAboutPosts, getPosts, getWorkProjects } from "../../sanity/data";
import BlogContent from "../../sections/content/BlogContent";
import LandingHeader from "../../components/layout/LandingHeader";
import Footer from "../../components/layout/Footer";
import Link from "next/link";
import { urlFor } from "../../sanity/image";
import { client } from "../../sanity/client";
import styles from "./about.module.css";

const base = process.env.NEXT_PUBLIC_PAGES_BASE_PATH || "";

export const revalidate = false;
export const metadata = pageMetadata("/about", "About Ria Choi Studio | Design & Development", "See how Ria Choi plans, designs, develops, and hands over responsive websites, from the first brief through launch.");

const principles = [
  { title: "Design with purpose.", description: "Good design goes beyond aesthetics. I research how people interact with a website, how a brand can stay memorable, and how thoughtful user experiences can turn more visitors into customers and improve conversion rates." },
  { title: "Build to be found and used.", description: "I build with strong technical SEO foundations, semantic HTML, and accessibility in mind. Appropriate ARIA labels, keyboard navigation, and accessible structure help make your website discoverable and usable." },
  { title: "Document every step.", description: "I document the design and development process, key technical decisions, and implementation details so future maintenance, updates, and redesigns can be carried out efficiently." },
  { title: "Choose the right solution.", description: "I evaluate the engineering options behind each requested feature and balance cost, reliability, and maintainability to deliver a solution that fits your business and its long-term needs." },
];

export default async function About() {
  const [posts, blogPosts, projects, systemsArticle] = await Promise.all([getAboutPosts(), getPosts(), getWorkProjects(), client.fetch('*[_type == "article" && slug.current == "systems-and-technical-documents"][0]{featuredImage, featuredImageUrl}', {}, { perspective: "published", next: { revalidate: 60, tags: ["sanity-content"] } })]);
  const systemsThumbnail = systemsArticle?.featuredImageUrl || (systemsArticle?.featuredImage?.asset ? urlFor(systemsArticle.featuredImage).width(900).auto("format").url() : null);
  const featured = blogPosts.find(post => /semantic\s+caching/i.test(post.title || "") && /context\s+caching/i.test(post.title || ""))
    || blogPosts.find(post => post.slug === "context-caching-vs-semantic-memory");
  const verde = projects.find(project => project.slug === "verde");
  const brand = verde?.entries.find(entry => /brand\s*system/i.test(entry.workType || ""));
  const thumbnail = featured?.featuredImageUrl || (featured?.featuredImage?.asset?._ref ? urlFor(featured.featuredImage).width(1200).height(720).fit("crop").auto("format").url() : null);
  const articles = [
    { title: "The VERDE Brand System", description: "Explore how I develop and deliver a cohesive brand system.",
      href: brand ? `/work/${verde.slug}#brand-system` : undefined,
      image: brand?.image?.url || verde?.thumbnails?.[0]?.url },
    { title: "Systems & Technical Documents", description: "Discover how I document systems and evaluate engineering choices to find the right solution.",
      href: "/about/systems-and-technical-documents", image: systemsThumbnail },
    { title: "Certifications & Awards", description: "Explore the certifications I’ve earned, what I’ve learned along the way, and the awards I’ve received.", href: "/certification", image: base + "/about/get_to_know_me.png" },
  ];
  return (
    <main className={styles.shell}>
      <LandingHeader activePage="/about" />
      <section className={styles.hero} aria-labelledby="about-hero-heading">
        <div className={styles.heroCopy}>
          <h1 id="about-hero-heading">Solutions that work for your business.</h1>
          <p>Discover how I deliver solutions tailored to your business and its unique needs.</p>
        </div>
        <div className={styles.heroImage} aria-hidden="true">
          <img src={base + "/about/floral-motion.png"} alt="" />
        </div>
      </section>
      <section className={styles.approach} aria-labelledby="approach-heading">
        <div className={styles.eyebrow}><span>(01)</span><span>MY APPROACH</span></div>
        <div className={styles.headingGroup}>
          <h2 id="approach-heading">How I work.</h2>
          <p>Discover what I value throughout the process.</p>
        </div>
        <ol className={styles.principles}>
          {principles.map(({ title, description }, index) => (
            <li key={title} className={styles.principle}>
              <span className={styles.number} aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
              <div className={styles.copy}><h3>{title}</h3><p>{description}</p></div>
            </li>
          ))}
        </ol>
      </section>
      {posts.length > 0 && <section id="about-stories" className={styles.stories} aria-label="More about me">
        {posts.map(post => <BlogContent key={post._id || post.slug} post={post} showExtras={false} />)}
      </section>}
      <section className={styles.articles} aria-labelledby="articles-heading">
        <div className={styles.eyebrow}><span>(02)</span><span>ARTICLES</span></div>
        <div className={styles.articleHeading}>
          <h2 id="articles-heading">Explore more.</h2>
          <p>Read a few articles to discover how I work.</p>
        </div>
        <div className={styles.articleGrid}>
          <article className={styles.featuredArticle}>
            <div className={styles.featuredMedia}>{thumbnail && <img src={thumbnail} alt={featured?.featuredImage?.alt || ""} />}</div>
            <div className={styles.articleCopy}>
              <span className={styles.articleMeta}>Featured article</span>
              {featured?.publishedAt && <time className={styles.articleMeta} dateTime={featured.publishedAt}>{new Date(featured.publishedAt).toLocaleDateString("en-US", {year:"numeric",month:"short",day:"numeric",timeZone:"UTC"})}</time>}
              <h3>{featured?.title || "Semantic Caching VS Context Caching"}</h3>
              {featured?.summary && <p>{featured.summary}</p>}
              {featured?.slug && <Link className={styles.readMore} href={`/blog/${featured.slug}`}>Read more</Link>}
            </div>
          </article>
          <div className={styles.articleStack}>
            {articles.map(article => <article className={styles.smallArticle} key={article.title}>
              <div className={styles.articleCopy}><h3>{article.href ? <Link className={styles.articleTitleLink} href={article.href}>{article.title}</Link> : article.title}</h3><p>{article.description}</p></div>
              <div className={styles.articlePlaceholder}>{article.image && <img src={article.image} alt="" />}</div>
            </article>)}
          </div>
        </div>
      </section>
      <section className={styles.videoSection} aria-label="Studio video">
        <iframe
          className={styles.videoFrame}
          src="https://www.youtube.com/embed/0E10jbwzk44?playsinline=1"
          title="Studio introduction on YouTube"
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
          allow="encrypted-media; picture-in-picture; fullscreen"
          allowFullScreen
        />
      </section>
      <Footer plain />
    </main>
  );
}
