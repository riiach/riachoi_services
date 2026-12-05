"use client";

import { useEffect, useRef, useState } from "react";
import PortfolioCard from "./PortfolioCard";
import { getProjectTags } from "../../lib/util/portfolio";
import styles from "../../app/blog/blog.module.css";

export default function PortfolioList({ projects, categories }) {
  const [active, setActive] = useState("all");
  const [subcategories, setSubcategories] = useState([]);
  const [tags, setTags] = useState([]);
  const [order, setOrder] = useState("newest");
  const [menu, setMenu] = useState(null);
  const controls = useRef(null);
  const roots = categories.filter(category => !category.parent && category._type !== "portfolioSubCategory");
  const scoped = projects.filter(p => active === "all" || p.categories?.some(c => c?._id === active) || p.subCategory?.parentId === active);
  const children = categories.filter(category =>
    (category.parent || category._type === "portfolioSubCategory") &&
    (active === "all" || category.parent?._id === active)
  );
  const tagOptions = [...new Map(scoped.flatMap(getProjectTags).map(t => [t.toLowerCase(), t])).entries()].sort((a,b) => a[1].localeCompare(b[1]));
  const visible = scoped.filter(p => (!subcategories.length || subcategories.includes(p.subCategory?._id)) && (!tags.length || getProjectTags(p).some(t => tags.includes(t.toLowerCase())))).sort((a,b) => { if (!a.projectDate || !b.projectDate) return Number(!a.projectDate)-Number(!b.projectDate); return order === "oldest" ? a.projectDate.localeCompare(b.projectDate) : b.projectDate.localeCompare(a.projectDate); });
  const count = subcategories.length + tags.length;
  const sortOptions = [
    ["oldest", "Sort by oldest"],
    ["newest", "Sort by newest"],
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
    <section aria-label="Portfolio projects">
      <div className={`${styles.toolbar} portfolio-toolbar`}>
        <nav className={`${styles.categories} portfolio-category-nav`} aria-label="Portfolio categories">
          {[{ _id: "all", title: "All" }, ...roots].map(category => (
            <button key={category._id} type="button" aria-pressed={active === category._id}
              onClick={() => changeCategory(category._id)}>{category.title}</button>
          ))}
        </nav>
        <div ref={controls} className={`${styles.controls} portfolio-controls`}>
          <button type="button" className={styles.controlButton}
            aria-expanded={menu === "filter"} aria-controls="portfolio-filter-panel"
            onClick={() => setMenu(current => current === "filter" ? null : "filter")}>
            Filter{count ? " (" + count + ")" : ""}
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" aria-hidden="true">
              <path d="M3 6h7m4 0h7M3 12h12m4 0h2M3 18h3m4 0h11"/>
              <circle cx="12" cy="6" r="2"/><circle cx="17" cy="12" r="2"/><circle cx="8" cy="18" r="2"/>
            </svg>
          </button>
          <button type="button" className={styles.controlButton}
            aria-expanded={menu === "sort"} aria-controls="portfolio-sort-panel"
            onClick={() => setMenu(current => current === "sort" ? null : "sort")}>
            Sort
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>
          </button>
          <section id="portfolio-filter-panel" className={styles.filterPanel} aria-label="Filter projects" hidden={menu !== "filter"}>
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
              <span aria-live="polite">{visible.length} {visible.length === 1 ? "project" : "projects"}</span>
              <button type="button" className={styles.done} onClick={() => setMenu(null)}>Done</button>
            </div>
          </section>
          <section id="portfolio-sort-panel" className={styles.sortPanel} aria-label="Sort projects" hidden={menu !== "sort"}>
            {sortOptions.map(([value, label]) => (
              <button key={value} type="button" className={styles.sortOption} aria-pressed={order === value}
                onClick={() => { setOrder(value); setMenu(null); }}>
                {label}<span aria-hidden="true">{order === value ? "✓" : ""}</span>
              </button>
            ))}
          </section>
        </div>
      </div>
      <div className="portfolio-grid">{visible.map(project => <PortfolioCard key={project._id} project={project} />)}</div>
      {!visible.length && <p className={styles.empty}>No projects match your selection.</p>}
    </section>
  );
}
