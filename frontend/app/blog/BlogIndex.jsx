"use client";

import { useState } from "react";
import Link from "next/link";
import styles from "./blog.module.css";

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short", day: "numeric", year: "numeric", timeZone: "UTC",
});

export default function BlogIndex({ posts, categories }) {
  const [active, setActive] = useState("all");
  const roots = categories.filter(category => !category.parent && category._type !== "subCategory");
  const visible = active === "all" ? posts : posts.filter(post =>
    post.categories?.some(category => category && (category._id === active || category.parent?._id === active))
  );

  return (
    <section className={styles.index} aria-labelledby="blog-heading">
      <h1 id="blog-heading" className={styles.heading}>Blog</h1>
      <nav className={styles.categories} aria-label="Blog categories">
        {[{ _id: "all", title: "All" }, ...roots].map(category => (
          <button key={category._id} type="button" aria-pressed={active === category._id}
            onClick={() => setActive(category._id)}>{category.title}</button>
        ))}
      </nav>
      <ul className={styles.list} aria-label="Blog posts">
        {visible.map(post => {
          const category = [...new Set((post.categories || []).filter(Boolean).map(item => item.parent?.title || item.title).filter(Boolean))].join(" · ");
          const date = post.publishedAt ? new Date(post.publishedAt) : null;
          return (
            <li key={post._id}>
              <Link href={"/blog/" + encodeURIComponent(post.slug)} className={styles.row}>
                <div className={styles.thumbnail}>
                  {post.thumbnail && <img src={post.thumbnail} alt="" loading="lazy" decoding="async" />}
                </div>
                <div className={styles.copy}>
                  <h2>{post.title}</h2>
                  {post.summary && <p>{post.summary}</p>}
                </div>
                <div className={styles.meta}>
                  {category && <span className={styles.categoryLabel}>{category}</span>}
                  {date && !Number.isNaN(date.valueOf()) && <time dateTime={post.publishedAt}>{dateFormatter.format(date)}</time>}
                </div>
              </Link>
            </li>
          );
        })}
      </ul>
      {visible.length === 0 && <p className={styles.empty}>No posts in this category yet.</p>}
    </section>
  );
}
