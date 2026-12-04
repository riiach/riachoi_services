"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Link2 } from "lucide-react";
import PortableContent from "../../components/PortableContent";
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

export default function BlogContent({ post, related = [] }) {
  const [shareStatus, setShareStatus] = useState("");
  const tags = (post.keyword || "").split(",").map(tag => tag.trim()).filter(Boolean);
  const headings = useMemo(() => getArticleHeadings(post.content), [post.content]);
  const [activeHeading, setActiveHeading] = useState(null);
  const prose = useRef(null);
  const navigationTimer = useRef(0);
  const [tocReady, setTocReady] = useState(false);
  const banner = imageFor(post);
  const date = dateLabel(post.publishedAt);

  useEffect(() => {
    const content = prose.current;
    if (!content || !headings.length) {
      setActiveHeading(null);
      return;
    }
    const elements = headings.map(({ id }) => document.getElementById(id)).filter(Boolean);
    let frame = 0;
    function update() {
      frame = 0;
      // Use the same offset as anchor scrolling, with a small reading buffer.
      const offset = elements.length ? parseFloat(getComputedStyle(elements[0]).scrollMarginTop) || 0 : 0;
      const line = Math.min(window.innerHeight * 0.5, offset + 24);
      let current = null;
      if (content.getBoundingClientRect().bottom > line) {
        for (const element of elements) {
          if (element.getBoundingClientRect().top > line) break;
          current = element.id;
        }
      }
      setActiveHeading(current);
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    const observer = typeof ResizeObserver !== "undefined" ? new ResizeObserver(schedule) : null;
    observer?.observe(content);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    update();
    setTocReady(true);
    const cancelNavigation = () => clearTimeout(navigationTimer.current);
    for (const event of ["wheel", "touchstart", "pointerdown", "keydown"]) {
      window.addEventListener(event, cancelNavigation, { passive: true });
    }
    return () => {
      cancelNavigation();
      for (const event of ["wheel", "touchstart", "pointerdown", "keydown"]) {
        window.removeEventListener(event, cancelNavigation);
      }
      cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [headings]);

  function navigateHeading(event, id) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const target = document.getElementById(id);
    if (!target) return;
    event.preventDefault();
    clearTimeout(navigationTimer.current);
    const url = new URL(window.location.href);
    url.hash = encodeURIComponent(id);
    window.history.replaceState(window.history.state, "", url.href);
    if (event.detail === 0) target.focus({ preventScroll: true });
    const offset = () => parseFloat(getComputedStyle(target).scrollMarginTop) || 96;
    const jump = behavior => window.scrollTo({
      top: window.scrollY + target.getBoundingClientRect().top - offset(),
      behavior,
    });
    jump(window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth");
    // Late fonts or images can shift the destination during smooth scrolling.
    // Re-align once if needed, unless the reader has started another interaction.
    navigationTimer.current = window.setTimeout(() => {
      const top = target.getBoundingClientRect().top;
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      if (top < 0 || top >= window.innerHeight ||
          (Math.abs(top - offset()) > 24 && window.scrollY < maxScroll - 2)) {
        jump("instant");
      }
    }, 1000);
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
          {headings.length > 0 && <nav aria-label="Article headings" data-ready={tocReady ? "true" : "false"} className={styles.articleToc}>
            <ul>{headings.map(heading => <li key={heading.id} data-level={heading.level}>
              <a href={"#" + encodeURIComponent(heading.id)} aria-current={activeHeading === heading.id ? "location" : undefined} onClick={event => navigateHeading(event, heading.id)}>{heading.title}</a>
            </li>)}</ul>
          </nav>}
        </aside>
        <div ref={prose} className={styles.articleProse + " blog-content"}>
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
