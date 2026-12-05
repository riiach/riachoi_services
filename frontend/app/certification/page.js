"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import LandingHeader from "../../components/layout/LandingHeader";
import Footer from "../../components/layout/Footer";
import { CertificationGlassShapes } from "../glass-burst";

// Chronological order (oldest first); entries within a year retain their source order.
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
 const [active,setActive] = useState(-1);
 const current = useRef(-1);
 const lastScroll = useRef(0);
 const descriptions = ["Digital image editing, compositing, and visual design with Photoshop.","Vector illustration, typography, and scalable graphic design with Illustrator.","Editorial layouts, typography, and document design with InDesign.","Foundational cloud concepts and Microsoft Azure services.","Responsive layouts, semantic HTML, and CSS for different screen sizes.","JavaScript fundamentals, algorithms, and programming concepts.","Front-end libraries and component-based web development.","JavaScript syntax, browser programming, and core language concepts.","React components, state, and interactive user interfaces.","Full-stack JavaScript development across client and server applications.","AWS cloud concepts, core services, security, and pricing fundamentals.","Portfolio projects using Laravel, Blade, Vue.js, and React.","Java backend development and AI application development."];
 const select = index => { current.current=index; setActive(index); };
 useEffect(() => {
   document.title = "Certification | Ria Choi";
   if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
   let frame=0;
   lastScroll.current=window.scrollY;
   const update=()=>{
     frame=0;
     const y=window.scrollY;
     if(y===lastScroll.current) return;
     const down=y>lastScroll.current;
     lastScroll.current=y;
     const rows=Array.from(list.current?.querySelectorAll("[data-cert-row]") || []);
     const line=window.innerHeight*.58;
     let next=current.current;
     if(down && next+1<rows.length && rows[next+1].getBoundingClientRect().top<=line) next++;
     else if(!down && next>=0 && rows[next].getBoundingClientRect().top>line) next--;
     if(next!==current.current) select(next);
   };
   const schedule=()=>{if(!frame) frame=requestAnimationFrame(update);};
   window.addEventListener("scroll",schedule,{passive:true});
   return ()=>{window.removeEventListener("scroll",schedule);cancelAnimationFrame(frame);};
 }, []);
 return <main className="cert-shell">
   <LandingHeader activePage="/about" />
   <section className="cert-content">
     <div className="cert-heading"><h1>Certification</h1><Link href="/about">← Back</Link></div>
     <div className="cert-glass" aria-hidden="true"><CertificationGlassShapes /></div>
     <div className="cert-labels"><span>Name</span><span>Issuer</span><span>Year</span></div>
     <div ref={list}>
       {credentials.map(([year,name,issuer],i) => <article className="cert-row" key={name}>
         <h2><button type="button" data-cert-row id={"cert-title-"+i} aria-expanded={active===i} aria-controls={"cert-panel-"+i} onClick={()=>select(active===i?-1:i)}><span>{name}</span><span>{issuer}</span><span>{year}</span></button></h2>
         <div className="cert-panel" data-open={active===i} id={"cert-panel-"+i} role="region" aria-labelledby={"cert-title-"+i} aria-hidden={active!==i}>
           <div className="cert-clip"><div className="cert-detail"><div className="cert-image" aria-hidden="true" /><p>{descriptions[i]}</p></div></div>
         </div>
       </article>)}
     </div>
   </section>
   <Footer plain />
   <style jsx>{`
     .cert-shell {background:#fff;color:#111;min-height:100dvh;font-family:var(--font-inter),Inter,sans-serif;}
     .cert-shell > :global(footer) {padding-inline:calc(max(0px,(100% - 1600px)/2) + clamp(24px,6.5vw,112px));} .cert-shell > :global(footer) > div {max-width:none;}
     .cert-content {box-sizing:border-box;width:min(100%,1600px);margin:auto;padding:calc(var(--landing-header-height,72px) + 64px) clamp(24px,6.5vw,112px) 96px;}
     .cert-heading {display:flex;justify-content:space-between;align-items:flex-start;gap:16px;}
     h1 {margin:0;font-size:clamp(36px,4.1vw,64px);font-weight:500;letter-spacing:-.06em;line-height:1.02;}
     .cert-heading :global(a) {color:#666;text-decoration:none;font-size:14px;}
     .cert-glass {position:relative;--cert-shape:min(16vw,260px);height:50svh;min-height:0;margin:24px 0 8px;pointer-events:none;} .cert-content {overflow-x:clip;}
     .cert-labels,button {display:grid;grid-template-columns:minmax(0,2fr) minmax(0,1fr) 64px;gap:16px;align-items:center;}
     .cert-labels {color:#73777d;font-size:13px;padding:12px 0;}
     .cert-row {border-top:1px solid #d9dce0;overflow-anchor:none;}
     .cert-row:last-child {border-bottom:1px solid #d9dce0;}
     button {width:100%;border:0;background:none;color:inherit;text-align:left;cursor:pointer;padding:16px 0;font-size:clamp(14px,1.3vw,19px);line-height:1.4;}
     h2 {margin:0;font:inherit;}
     button:hover span:first-child {text-decoration:underline;text-underline-offset:4px;}
     button:focus-visible {outline:2px solid currentColor;outline-offset:-2px;}
     button span:last-child,.cert-labels span:last-child {text-align:right;}
     .cert-panel {display:grid;grid-template-rows:0fr;opacity:0;transition:grid-template-rows .48s cubic-bezier(.22,.61,.36,1),opacity .32s ease; }
     .cert-panel[data-open="true"] {grid-template-rows:1fr;opacity:1;}
     .cert-clip {min-height:0;overflow:hidden;}
     .cert-detail {display:grid;grid-template-columns:minmax(0,240px) minmax(0,1fr);gap:clamp(16px,4vw,64px);align-items:end;padding:12px 0 28px;}
     .cert-image {width:100%;aspect-ratio:4/3;background:#f5f5f5;}
     .cert-detail p {margin:0;color:#51555a;font-size:clamp(14px,1.12vw,17px);line-height:1.65;}
     .cert-shell {overflow-anchor:none;}
     @media(max-width:600px){.cert-content{padding-top:calc(var(--landing-header-height,112px) + 40px)}.cert-labels,button{grid-template-columns:minmax(0,1.6fr) minmax(0,1fr) 42px;gap:8px;}.cert-glass{--cert-shape:16vw;height:30vw;min-height:0;margin:20px 0 4px;}.cert-detail{grid-template-columns:minmax(0,35%) minmax(0,1fr);gap:14px;}}
     @media(prefers-reduced-motion:reduce){ .cert-panel{transition:none}}
   `}</style>
 </main>;
}
