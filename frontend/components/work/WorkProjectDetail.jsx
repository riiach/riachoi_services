"use client";

import { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, Download, Expand, Minimize2, X } from "lucide-react";
import { workFolderColor, isWebsiteWork, websitePreviewUrl } from "../../lib/work";
import BrandSystemPreview from "./BrandSystemPreview";
import { isBrandSystem } from "../../lib/brandSystem";

function WorkWindow({ entry, project, onClose }) {
  const brand = isBrandSystem(entry.workType);
  const website = !brand && isWebsiteWork(entry);
  const url = websitePreviewUrl(entry.websiteUrl);
  const dialogRef = useRef(null);
  const [maximized, setMaximized] = useState(false);
  const closeRef = useRef(null);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    const previousFocus = document.activeElement;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (event) => {
      if (event.key === "Escape") onClose();
      if (event.key === "Tab") {
        const buttons = Array.from(dialogRef.current?.querySelectorAll("button:not([disabled]), a[href], select:not([disabled]), [tabindex='0']") || []).filter((node) => node.getClientRects().length > 0);
        const first = buttons[0];
        const last = buttons[buttons.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = previousOverflow;
      document.removeEventListener("keydown", onKey);
      previousFocus?.focus?.();
    };
  }, [onClose]);

  const savePdf = async () => {
    const previousTitle = document.title;
    document.title = project.title + " Brand System";
    const footer = document.createElement("style");
    footer.textContent = `@media print { @page { @bottom-left { content: "© ${new Date().getFullYear()} Ria Choi Digital Solution Studio. All rights reserved."; font: 9pt Arial, sans-serif; color: #555; vertical-align: middle; } } }`;
    document.head.appendChild(footer);
    document.body.classList.add("brand-system-printing");
    try {
      await document.fonts.ready;
      window.print();
    } finally {
      footer.remove();
      document.body.classList.remove("brand-system-printing");
      document.title = previousTitle;
    }
  };
  return (
    <div
      className="work-window-backdrop"
      role="presentation"
      onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label={(entry.title || entry.workType || "Work") + " interactive workspace"}
        className={"work-window" + (brand ? " work-window--brand" : website ? " work-window--website" : "") + (maximized ? " work-window--maximized" : "")}
      >
        <div className="work-window__toolbar">
          {url && <a href={url} target="_blank" rel="noopener noreferrer" title="Open website in a new tab" aria-label="Open website in a new tab"><ArrowUpRight size={19} strokeWidth={1.8} /></a>}
          {brand && <button type="button" title="Save PDF" aria-label="Save brand system as PDF" onClick={savePdf}><Download size={19} strokeWidth={1.8} /></button>}
          <button ref={closeRef} type="button" title="Close" aria-label="Close workspace" onClick={onClose}>
            <X size={20} strokeWidth={1.8} />
          </button>
          <button
            type="button"
            title={maximized ? "Restore size" : "Expand to full screen"}
            aria-label={maximized ? "Restore workspace size" : "Expand workspace"}
            onClick={() => setMaximized((value) => !value)}
          >
            {maximized ? <Minimize2 size={19} strokeWidth={1.8} /> : <Expand size={19} strokeWidth={1.8} />}
          </button>
        </div>
        <div className="work-window__canvas">{brand ? <BrandSystemPreview system={entry.brandSystem} projectTitle={project.title} /> : website ? <div className="work-website">
          <div className="work-website__address">
            {url ? <a href={url} target="_blank" rel="noopener noreferrer" title="Open website in a new tab">{url}</a> : <span>Website preview</span>}
          </div>
          {url ? <iframe className="work-website__frame" src={url} title={project.title + " website preview"} referrerPolicy="strict-origin-when-cross-origin" sandbox="allow-scripts allow-forms allow-same-origin allow-popups allow-popups-to-escape-sandbox allow-downloads" /> : <div className="work-website__empty">Website preview is not available yet.</div>}
        </div> : url ? <a href={url} target="_blank" rel="noopener noreferrer">Open workspace</a> : <div aria-label="Empty interactive workspace" />}</div>
      </div>
    </div>
  );
}

function WorkPiece({ entry, index, onOpen }) {
  const type = entry.workType || "Work";
  const title = entry.title || type;
  const image = entry.image;
  const details = [
    entry.duration && { label: "TIME", value: entry.duration },
    typeof entry.price === "number" && { label: "PRICE", value: new Intl.NumberFormat("en-US", { style: "currency", currency: entry.currency || "USD", maximumFractionDigits: 2 }).format(entry.price) },
    entry.client && { label: "CLIENT", value: entry.client },
    entry.workMonth && { label: "DATE", value: <time dateTime={entry.workMonth}>{entry.workMonth}</time> },
  ].filter(Boolean);

  return (
    <button className="work-piece" type="button" onClick={() => onOpen(entry)} aria-label={"Open " + title + " workspace"}>
      <div className="work-piece__copy">
        <h2>{title}</h2>
        {entry.introduction && <p>{entry.introduction}</p>}
        {entry.description && <p>{entry.description}</p>}
        {details.length > 0 && (
          <dl className="work-piece__meta">
            {details.map((detail) => (
              <div key={detail.label}><dt>{detail.label}</dt><dd>{detail.value}</dd></div>
            ))}
          </dl>
        )}
        <span className="work-piece__action">Explore workspace <ArrowUpRight aria-hidden="true" size={18} strokeWidth={2} /></span>
      </div>
      <div className={"work-piece__art work-piece__art--" + (index % 5)}>
        {image?.url && <Image src={image.url} alt={image.alt || title} fill sizes="(min-width: 768px) 50vw, 100vw" className="object-cover" />}
      </div>
    </button>
  );
}

export default function WorkProjectDetail({ project }) {
  const [active, setActive] = useState(null);
  const entries = project.entries || [];
  const categoryFor = entry => isBrandSystem(entry.workType) ? "Brand System" : isWebsiteWork(entry) ? "Website" : entry.workType || "Work";
  const categories = [...new Set(entries.map(categoryFor))];
  const [selected, setSelected] = useState(null);
  useEffect(() => {
    if (window.location.hash === "#brand-system") setSelected("Brand System");
  }, []);
  const current = categories.includes(selected) ? selected : categories[0];
  const descriptions = { Website: "Explore a responsive digital experience designed to communicate the brand clearly and make every interaction intuitive.", "Brand System": "Discover a cohesive visual identity, from typography and color to reusable components and consistent brand guidelines." };
  const onClose = () => setActive(null);
  const workMonth = project.projectDate || entries.map(entry => entry.workMonth).filter(Boolean).sort().at(-1);

  return (
    <section className={"work-shell work-detail work-detail--" + workFolderColor(project, 0)}>
      <Link href="/work" className="work-back"><ArrowLeft aria-hidden="true" size={17} /> All work</Link>
      <header className="work-detail__header work-project-hero">
        <div className="work-project-hero__copy">
          {workMonth && <time className="work-project-hero__date" dateTime={workMonth}>{workMonth}</time>}
          <h1 className="work-heading">{project.title}</h1>
          {project.companyIntro && <p className="work-project-hero__description">{project.companyIntro}</p>}
          {project.workDescription && <p>{project.workDescription}</p>}
        </div>
        <div className="work-project-hero__image">{project.workImage?.url && <img src={project.workImage.url} alt={project.workImage.alt || ""} style={{width:"100%",height:"100%",objectFit:"cover"}} />}</div>
      </header>
      {entries.length ? (
        <div className="work-detail-browser">
          <nav className="work-detail-nav" aria-label="Project work categories">
            {categories.map(category => <div className="work-detail-nav__item" key={category}>
              <button type="button" aria-expanded={current === category} onClick={() => setSelected(category)}>{category}</button>
              <div className="work-detail-nav__description" data-expanded={current === category} aria-hidden={current !== category}><div><p>{descriptions[category] || "Explore the design and development behind this piece of work."}</p></div></div>
            </div>)}
          </nav>
          <div className="work-pieces">
            {entries.map((entry, index) => <div className="work-detail-entry" data-selected={categoryFor(entry) === current} key={entry._id || index}><WorkPiece entry={entry} index={index} onOpen={setActive} /></div>)}
          </div>
        </div>
      ) : (
        <div className="work-empty">
          <p>Nothing in this folder yet.</p>
          <span>Project work will appear here as soon as it is published.</span>
        </div>
      )}
      {active && <WorkWindow entry={active} project={project} onClose={onClose} />}
    </section>
  );
}
