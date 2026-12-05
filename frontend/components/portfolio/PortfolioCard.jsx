"use client";

import Link from "next/link";
import { getPortfolioImages } from "../../lib/util/portfolio-images";
import { urlFor } from "../../sanity/image";
import { getProjectHref, getProjectTags } from "../../lib/util/portfolio";
import Image from "next/image";
import PortfolioTag from "./PortfolioTag";

export default function PortfolioCard({ project }) {
  const images = getPortfolioImages(project, (image) => urlFor(image).width(900).height(675).url());
  const count = images.length;
  const href = getProjectHref(project);

  return (
    <article className="portfolio-card">
      <Link href={href} aria-label={project.title}>{count ? <div className="relative aspect-[16/10] overflow-hidden bg-primary"><Image src={images[0].src} alt={images[0].alt || project.title} unoptimized={images[0].unoptimized} fill sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="object-cover" /></div> : <div className="aspect-[4/3] bg-primary" />}</Link>
      <h3 className="portfolio-card-title"><Link href={href} target={href.startsWith("/") ? undefined : "_blank"} rel={href.startsWith("/") ? undefined : "noopener noreferrer"} className="inline-flex items-center gap-2 transition-opacity hover:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-4">{project.title}</Link></h3>
      {project.summary && <p className="portfolio-summary">{project.summary}</p>}
      <div className="portfolio-tags">{getProjectTags(project).map((tag) => <PortfolioTag key={tag}>{tag}</PortfolioTag>)}</div>
    </article>
  );
}
