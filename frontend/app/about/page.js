import { getAboutPosts } from "../../sanity/data";
import BlogContent from "../../sections/content/BlogContent";
import LandingHeader from "../../components/layout/LandingHeader";
import Footer from "../../components/layout/Footer";
import styles from "./about.module.css";

export const revalidate = false;
export const metadata = { title: "About | Ria Choi", description: "How I work: thoughtful design, accessible engineering, documentation and sustainable technical decisions." };

const principles = [
  { title: "Design with purpose.", description: "Good design goes beyond aesthetics. I research how people interact with a website, how a brand can stay memorable, and how thoughtful user experiences can turn more visitors into customers and improve conversion rates." },
  { title: "Build to be found and used.", description: "I build with strong technical SEO foundations, semantic HTML, and accessibility in mind. Appropriate ARIA labels, keyboard navigation, and accessible structure help make your website discoverable and usable." },
  { title: "Document every step.", description: "I document the design and development process, key technical decisions, and implementation details so future maintenance, updates, and redesigns can be carried out efficiently." },
  { title: "Choose the right solution.", description: "I evaluate the engineering options behind each requested feature and balance cost, reliability, and maintainability to deliver a solution that fits your business and its long-term needs." },
];

export default async function About() {
  const posts = await getAboutPosts();
  return (
    <main className={styles.shell}>
      <LandingHeader activePage="/about" />
      <section className={styles.hero} aria-labelledby="about-hero-heading">
        <div className={styles.heroCopy}>
          <h1 id="about-hero-heading">Solutions that work for your business.</h1>
          <p>Discover how I deliver solutions tailored to your business and its unique needs.</p>
        </div>
        <div className={styles.heroImage} aria-hidden="true" />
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
      {posts.length > 0 && <section className={styles.stories} aria-label="More about me">
        {posts.map(post => <BlogContent key={post._id || post.slug} post={post} showExtras={false} />)}
      </section>}
      <Footer plain />
    </main>
  );
}
