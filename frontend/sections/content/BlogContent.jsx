"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, Link2 } from "lucide-react";
import PortableContent from "../../components/PortableContent";
import SubscribeOverlay from "../../components/layout/SubscribeOverlay";
import { getArticleHeadings } from "../../lib/util/article-headings";
import { urlFor } from "../../sanity/image";
import styles from "../../app/blog/blog.module.css";

const formatter = new Intl.DateTimeFormat("en-US", {
  month: "long", day: "numeric", year: "numeric", timeZone: "UTC",
});

function dateLabel(value) {
  const date = new Date(value);
  return value && !Number.isNaN(date.valueOf()) ? formatter.format(date) : "";
}

function imageFor(post) {
  return post.featuredImageUrl || (post.featuredImage?.asset ? urlFor(post.featuredImage).width(1600).height(900).url() : null);
}

function categoriesFor(post) {
  return [...new Set((post.categories || []).filter(Boolean).map(item => item.parent?.title || item.title).filter(Boolean))];
}

export default function BlogContent({ post, related = [], preview = false }) {
  const [shareStatus, setShareStatus] = useState("");
  const tags = (post.keyword || "").split(",").map(tag => tag.trim()).filter(Boolean);
  const headings = getArticleHeadings(post.content);
  const banner = imageFor(post);
  const date = dateLabel(post.publishedAt);

  function navigateHeading(event, id) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const target = document.getElementById(id);
    if (!target) return;
    event.preventDefault();
    target.focus({ preventScroll: true });
    target.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
      block: "start",
      inline: "nearest",
    });
    const url = new URL(window.location.href);
    url.hash = encodeURIComponent(id);
    window.history.replaceState(window.history.state, "", url.href);
  }

  async function share() {
    const url = new URL(window.location.href);
    url.hash = "";
    try {
      if (navigator.share) {
        await navigator.share({ title: post.title, url: url.href });
        setShareStatus("");
      } else {
        await navigator.clipboard.writeText(url.href);
        setShareStatus("Link copied");
      }
    } catch (error) {
      if (error?.name === "AbortError") return;
      try {
        await navigator.clipboard.writeText(url.href);
        setShareStatus("Link copied");
      } catch {
        setShareStatus("Copy the URL from your browser.");
      }
    }
  }

  return (
    <article className={styles.editorialArticle}>
      <header className={styles.editorialHeader}>
        <div className={styles.articleMeta}>
          {date && <time dateTime={post.publishedAt}>{date}</time>}
          {categoriesFor(post).map(category => <span key={category}>{category}</span>)}
        </div>
        <h1>{post.title}</h1>
        {post.summary && <p className={styles.articleSummary}>{post.summary}</p>}
        {post.author?.name && <p className={styles.articleAuthor}>{post.author.name}</p>}
        {tags.length > 0 && <div className={styles.articleTags} aria-label="Tags">
          {tags.map((tag, index) => <span key={index}>{tag}</span>)}
        </div>}
      </header>
      {banner && <div className={styles.articleBanner}><img src={banner} alt={post.title} /></div>}
      <div className={styles.articleActions}>
        <span role="status">{shareStatus}</span>
        <button type="button" onClick={share} aria-label="Share article" title="Share article"><Link2 size={20} aria-hidden="true" /></button>
      </div>
      <div className={styles.editorialBody}>
        <aside className={styles.articleSidebar}>
          {headings.length > 0 && <nav aria-label="Article headings" className={styles.articleToc}>
            <ul>{headings.map(heading => <li key={heading.id} data-level={heading.level}>
              <a href={"#" + encodeURIComponent(heading.id)} onClick={event => navigateHeading(event, heading.id)}>{heading.title}</a>
            </li>)}</ul>
          </nav>}
          <section id="subscribe" className={styles.articleSubscribe}>
            <h2>Subscribe</h2>
            <p>Stay connected with the latest posts, projects, tutorials, and tech updates.</p>
            {preview ? <a className={styles.articleSubscribeLink} href={"https://riachoi-services.vercel.app/blog/" + encodeURIComponent(post.slug) + "#subscribe"}>Subscribe <ArrowUpRight size={16} aria-hidden="true" /></a>
              : <SubscribeOverlay><button className={styles.articleSubscribeLink} type="button">Subscribe <ArrowUpRight size={16} aria-hidden="true" /></button></SubscribeOverlay>}
          </section>
        </aside>
        <div className={styles.articleProse + " blog-content"}>
          <PortableContent value={post.content} />
        </div>
      </div>
      {related.length > 0 && <section className={styles.relatedSection} aria-label="Related posts">
        <div className={styles.relatedHeader}><h2>Related Posts</h2><Link href="/blog">View all</Link></div>
        <div className={styles.relatedGrid}>
          {related.map(item => {
            const image = imageFor(item);
            const date = dateLabel(item.publishedAt);
            return <Link key={item.slug} href={"/blog/" + encodeURIComponent(item.slug)} className={styles.relatedCard}>
              <div className={styles.relatedThumbnail}>{image && <img src={image} alt="" loading="lazy" decoding="async" />}</div>
              <h3>{item.title}</h3>
              <div className={styles.relatedMeta}>{categoriesFor(item).length > 0 && <span>{categoriesFor(item).join(" · ")}</span>}
                {date && <time dateTime={item.publishedAt}>{date}</time>}</div>
            </Link>;
          })}
        </div>
      </section>}
    </article>
  );
}
