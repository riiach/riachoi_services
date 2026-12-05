"use client";

import Link from "next/link";
import { getPortfolioImages } from "../../lib/util/portfolio-images";
import { urlFor } from "../../sanity/image";
import { getProjectHref, getProjectTags } from "../../lib/util/portfolio";
import ProjectThumbnailCarousel from "./ProjectThumbnailCarousel";
import PortfolioTag from "./PortfolioTag";

export default function PortfolioCard({ project }) {
  const images = getPortfolioImages(project, (image) => urlFor(image).width(900).height(675).url());
  const count = images.length;
  const href = getProjectHref(project);

  return (
    <article className="portfolio-card">
      {count ? <ProjectThumbnailCarousel images={images} title={project.title} /> : <div className="aspect-[4/3] bg-primary" />}
      <h3 className="portfolio-card-title"><Link href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 transition-opacity hover:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-4">{project.title}<svg aria-hidden="true" className="h-4 w-4 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M5 19 19 5M8 5h11v11" /></svg></Link></h3>
      {project.summary && <p className="portfolio-summary">{project.summary}</p>}
      <div className="portfolio-tags">{getProjectTags(project).map((tag) => <PortfolioTag key={tag}>{tag}</PortfolioTag>)}</div>
    </article>
  );
}
