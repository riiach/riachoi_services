"use client";

import { useCategory } from "../../context/category";
import { matchesCategory } from "../../lib/util/category-filter";
import { groupPortfolioProjects } from "../../lib/util/portfolio";
import PortfolioCard from "./PortfolioCard";

export default function PortfolioList({ projects = [] }) {
  const { selectedCategory, selectedSubCategory } = useCategory();
  const years = groupPortfolioProjects(projects.filter((project) =>
    matchesCategory(project, selectedCategory) &&
    (!selectedSubCategory || project.subCategory?._id === selectedSubCategory)
  ));
  return (
    <section aria-label="Portfolio projects" className="min-w-0 w-full">
      <div className="portfolio-groups">
        {years.map(({ year, months }) => <section key={year} aria-label={`${year} projects`}>
          <h2 className="sr-only">{year}</h2>
          <div className="portfolio-grid">
            {months.flatMap((month) => month.projects.map((project, index) => <div key={project._id || project.slug} className="min-w-0">
              
              <PortfolioCard project={project} />
            </div>))}
          </div>
        </section>)}
        {!years.length && <p className="py-12 text-foreground/60">{selectedCategory === "all" ? "New projects are coming soon." : "No projects in this category yet."}</p>}
      </div>
    </section>
  );
}
