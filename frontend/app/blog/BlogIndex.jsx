"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import styles from "./blog.module.css";
import { categoryPosts, availableTags, filterPosts, sortPosts } from "./blogListFilters.mjs";

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  month: "short", day: "numeric", year: "numeric", timeZone: "UTC",
});

export default function BlogIndex({ posts, categories }) {
  const [active, setActive] = useState("all");
  const [subcategories, setSubcategories] = useState([]);
  const [tags, setTags] = useState([]);
  const [order, setOrder] = useState("newest");
  const [menu, setMenu] = useState(null);
  const [query, setQuery] = useState("");
  const controls = useRef(null);
  const searchInput = useRef(null);
  const roots = categories.filter(category => !category.parent && category._type !== "subCategory");
  const scoped = categoryPosts(posts, active);
  const children = categories.filter(category =>
    (category.parent || category._type === "subCategory") &&
    (active === "all" || category.parent?._id === active)
  );
  const tagOptions = availableTags(scoped);
  const normalizedKeyword = query.toLowerCase().trim();
  const visible = sortPosts(filterPosts(scoped, subcategories, tags).filter(post => !normalizedKeyword ||
    post.title?.toLowerCase().includes(normalizedKeyword) ||
    post.keyword?.toLowerCase().includes(normalizedKeyword) ||
    post.categories?.some(category => category?.title?.toLowerCase().includes(normalizedKeyword))
  ), order);
  const count = subcategories.length + tags.length;
  const sortOptions = [
    ["oldest", "Sort by oldest"],
    ["newest", "Sort by newest"],
    ["popular", "Sort by popular posts"],
  ];

  function changeCategory(id) {
    setActive(id);
    setSubcategories([]);
    setTags([]);
    setMenu(null);
  }

  function toggle(setter, value) {
    setter(items => items.includes(value) ? items.filter(item => item !== value) : [...items, value]);
  }

  useEffect(() => {
    if (!menu) return;
    const outside = event => {
      if (!controls.current?.contains(event.target)) setMenu(null);
    };
    const escape = event => {
      if (event.key !== "Escape") return;
      controls.current?.querySelector('[aria-expanded="true"]')?.focus();
      setMenu(null);
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [menu]);

  return (
    <section className={styles.index} aria-labelledby="blog-heading">
      <h1 id="blog-heading" className={styles.heading}>Blog</h1>
      <div className={styles.toolbar}>
        <nav className={styles.categories} aria-label="Blog categories">
          {[{ _id: "all", title: "All" }, ...roots].map(category => (
            <button key={category._id} type="button" aria-pressed={active === category._id}
              onClick={() => changeCategory(category._id)}>{category.title}</button>
          ))}
        </nav>
        <div ref={controls} className={`${styles.controls} ${styles.blogControls}`}>
          <form role="search" aria-label="Blog search" className={styles.searchBar} onSubmit={event => {
            event.preventDefault();
            searchInput.current?.blur();
            setMenu(null);
          }}>
            <input ref={searchInput} type="search" enterKeyHint="search" aria-label="Search blog posts" value={query} onChange={event => setQuery(event.target.value)} />
            <button type="submit" aria-label="Search blog posts">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/></svg>
            </button>
          </form>
          <button type="button" className={styles.controlButton}
            aria-expanded={menu === "filter"} aria-controls="blog-filter-panel"
            onClick={() => setMenu(current => current === "filter" ? null : "filter")}>
            Filter{count ? " (" + count + ")" : ""}
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" aria-hidden="true">
              <path d="M3 6h7m4 0h7M3 12h12m4 0h2M3 18h3m4 0h11"/>
              <circle cx="12" cy="6" r="2"/><circle cx="17" cy="12" r="2"/><circle cx="8" cy="18" r="2"/>
            </svg>
          </button>
          <button type="button" className={styles.controlButton}
            aria-expanded={menu === "sort"} aria-controls="blog-sort-panel"
            onClick={() => setMenu(current => current === "sort" ? null : "sort")}>
            Sort
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
          </button>
          <section id="blog-filter-panel" className={styles.filterPanel} aria-label="Filter posts" hidden={menu !== "filter"}>
            <div className={styles.panelHeading}>
              <strong>Filter by</strong>
              <button type="button" className={styles.reset} disabled={!count}
                onClick={() => { setSubcategories([]); setTags([]); }}>Clear all</button>
            </div>
            <div className={styles.filterOptions}>
              {children.length > 0 && <fieldset className={styles.facet}>
                <legend>Subcategories</legend>
                {children.map(category => <label key={category._id}>
                  <input type="checkbox" checked={subcategories.includes(category._id)}
                    onChange={() => toggle(setSubcategories, category._id)} />
                  <span>{active === "all" && category.parent?.title ? category.parent.title + " / " : ""}{category.title}</span>
                </label>)}
              </fieldset>}
              {tagOptions.length > 0 && <fieldset className={styles.facet}>
                <legend>Tags</legend>
                {tagOptions.map(([key, label]) => <label key={key}>
                  <input type="checkbox" checked={tags.includes(key)} onChange={() => toggle(setTags, key)} />
                  <span>{label}</span>
                </label>)}
              </fieldset>}
              {!children.length && !tagOptions.length && <p className={styles.hint}>No filters available.</p>}
            </div>
            <div className={styles.panelBottom}>
              <span aria-live="polite">{visible.length} {visible.length === 1 ? "post" : "posts"}</span>
              <button type="button" className={styles.done} onClick={() => setMenu(null)}>Done</button>
            </div>
          </section>
          <section id="blog-sort-panel" className={styles.sortPanel} aria-label="Sort posts" hidden={menu !== "sort"}>
            {sortOptions.map(([value, label]) => (
              <button key={value} type="button" className={styles.sortOption} aria-pressed={order === value}
                onClick={() => { setOrder(value); setMenu(null); }}>
                {label}<span aria-hidden="true">{order === value ? "✓" : ""}</span>
              </button>
            ))}
          </section>
        </div>
      </div>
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
      {visible.length === 0 && <p className={styles.empty}>No posts match your selection.</p>}
    </section>
  );
}
