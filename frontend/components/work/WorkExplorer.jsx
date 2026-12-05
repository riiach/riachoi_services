"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { workFolderImages } from "../../lib/work";

export default function WorkExplorer({ projects }) {
  const slots = Array.from({ length: Math.max(6, projects.length) }, (_, index) => projects[index] || null);
  return (
    <section className="work-shell work-gallery" aria-labelledby="works-heading">
      <h1 id="works-heading" className="work-gallery-heading">Works</h1>
      <div className="work-gallery-grid">
        {slots.map((project, index) => {
          if (!project) return <div key={"empty-" + index} className="work-gallery-tile work-gallery-empty" aria-hidden="true" />;
          const photo = workFolderImages(project)[0];
          const description = project.entries?.find(entry => typeof entry.description === "string" && entry.description.trim())?.description;
          const hasBrandSystem = [...(project.workTypes || []), ...(project.entries || []).map(entry => entry.workType)].some(type => typeof type === "string" && /brand\s*system/i.test(type));
          const cardDescription = [description, hasBrandSystem && "Brand System"].filter(Boolean).join(" · ");
          return (
            <article className="work-gallery-tile" key={project._id || project.slug}>
              <Link href={"/work/" + encodeURIComponent(project.slug)} className="work-gallery-preview" aria-label={"View " + project.title}>
              {photo?.url && <Image src={photo.url} alt="" fill sizes="(max-width: 640px) 100vw, (max-width: 900px) 50vw, 33vw" className="work-gallery-image" />}
              <div className="work-gallery-overlay">
                <h2>{project.title}</h2>
                <div className="work-gallery-bottom">{cardDescription && <p className="work-gallery-description">{cardDescription}</p>}</div>
              </div>
              </Link>
              <Link className="work-gallery-action" href={"/work/" + encodeURIComponent(project.slug)} aria-label={"Explore more about " + project.title}>Explore more <ArrowUpRight size={20} strokeWidth={1.6} aria-hidden="true" /></Link>
            </article>
          );
        })}
      </div>
    </section>
  );
}
