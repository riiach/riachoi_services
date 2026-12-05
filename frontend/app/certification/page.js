"use client";
import { useEffect, useRef } from "react";
import Link from "next/link";
import LandingHeader from "../../components/layout/LandingHeader";
import Footer from "../../components/layout/Footer";
import { FooterGlassPile } from "../glass-burst";

const credentials = [
 [2019,"Adobe Photoshop Certificate","Adobe"],
 [2019,"Adobe Illustrator Certificate","Adobe"],
 [2019,"Adobe Indesign Certificate","Adobe"],
 [2025,"Azure Fundamental","Microsoft"],
 [2025,"Responsive Web Design Certificate","FreeCodeCamp"],
 [2025,"JavaScript Certification","FreeCodeCamp"],
 [2025,"Front End Development Libraries Certification","FreeCodeCamp"],
 [2025,"JavaScript Certificate","W3Schools.com"],
 [2025,"React Certificate","W3Schools.com"],
 [2025,"IBM Full-Stack JavaScript Developer","Coursera"],
 [2025,"AWS Cloud Practitioner Certification","Coursera"],
 [2026,"3 Portfolio Projects with Laravel + Blade, Vue JS, React JS","Udemy"],
 [2026,"Sparta AI & JAVA Boot Camp","Sparta Boot Camp"],
];

export default function Certification() {
 const list = useRef(null);
 useEffect(() => {
   document.title = "Certification | Ria Choi";
   if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
   const observer = new IntersectionObserver(entries => {
     for (const entry of entries) {
       if (!entry.isIntersecting) continue;
       const detail = entry.target.parentElement;
       detail.open = true;
       observer.unobserve(entry.target);
     }
   }, {rootMargin:"0px 0px -35% 0px",threshold:0.5});
   list.current?.querySelectorAll("summary").forEach(row => observer.observe(row));
   return () => observer.disconnect();
 }, []);
 return <main className="cert-shell">
   <LandingHeader activePage="/about" />
   <section className="cert-content">
     <div className="cert-heading"><h1>Certification</h1><Link href="/about">← Back</Link></div>
     <div className="cert-glass" aria-hidden="true"><FooterGlassPile /></div>
     <div className="cert-labels"><span>Name</span><span>Issuer</span><span>Year</span></div>
     <div ref={list}>
       {credentials.map(([year,name,issuer]) => <details key={name}>
         <summary><span>{name}</span><span>{issuer}</span><span>{year}</span></summary>
         <div className="cert-detail"><div className="cert-image" role="img" aria-label={name + " image reserved"} /></div>
       </details>)}
     </div>
   </section>
   <Footer plain />
   <style jsx>{`
     .cert-shell {background:#fff;color:#111;min-height:100dvh;font-family:var(--font-inter),Inter,sans-serif;}
     .cert-content {box-sizing:border-box;width:min(100%,1600px);margin:auto;padding:calc(var(--landing-header-height,72px) + 64px) clamp(24px,6.5vw,112px) 96px;}
     .cert-heading {display:flex;justify-content:space-between;align-items:flex-start;gap:16px;}
     h1 {margin:0;font-size:clamp(36px,4.1vw,64px);font-weight:500;letter-spacing:-.06em;line-height:1.02;}
     .cert-heading :global(a) {color:#666;text-decoration:none;font-size:14px;}
     .cert-glass {height:50svh;min-height:220px;overflow:hidden;margin:24px 0 48px;}
     .cert-labels,summary {display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr) 64px;gap:16px;align-items:center;}
     .cert-labels {color:#73777d;font-size:13px;padding:12px 0;}
     details {border-top:1px solid #d9dce0;overflow-anchor:none;}
     details:last-child {border-bottom:1px solid #d9dce0;}
     summary {list-style:none;cursor:pointer;padding:16px 0;font-size:clamp(14px,1.3vw,19px);line-height:1.4;}
     summary::-webkit-details-marker {display:none;}
     summary:hover span:first-child {text-decoration:underline;text-underline-offset:4px;}
     summary:focus-visible {outline:2px solid currentColor;outline-offset:-2px;}
     summary span:last-child,.cert-labels span:last-child {text-align:right;}
     .cert-detail {padding:12px 0 28px;}
     .cert-image {width:min(100%,680px);aspect-ratio:4/3;background:#f5f5f5;}
     details[open] .cert-detail {animation:reveal .45s ease both;}
     @keyframes reveal {from{opacity:0;transform:translateY(8px)}to{opacity:1;transform:translateY(0)}}
     @media(max-width:600px){.cert-content{padding-top:calc(var(--landing-header-height,112px) + 40px)}.cert-labels,summary{grid-template-columns:minmax(0,1.6fr) minmax(0,1fr) 42px;gap:8px;}.cert-glass{margin-bottom:24px;}}
     @media(prefers-reduced-motion:reduce){details[open] .cert-detail{animation:none}}
   `}</style>
 </main>;
}
