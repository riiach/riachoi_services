"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import "./certification.css";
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
 ["2026.09","Sparta Java Backend Bootcamp (7th Cohort)","Sparta Coding Club"],
];

export default function Certification() {
 const list = useRef(null);
 const [active,setActive] = useState(-1);
 const current = useRef(-1);
 const lastScroll = useRef(0);
 const descriptions = ["Digital image editing, compositing, and visual design with Photoshop.","Vector illustration, typography, and scalable graphic design with Illustrator.","Editorial layouts, typography, and document design with InDesign.","Foundational cloud concepts and Microsoft Azure services.","Responsive layouts, semantic HTML, and CSS for different screen sizes.","JavaScript fundamentals, algorithms, and programming concepts.","Front-end libraries and component-based web development.","JavaScript syntax, browser programming, and core language concepts.","React components, state, and interactive user interfaces.","Full-stack JavaScript development across client and server applications.","AWS cloud concepts, core services, security, and pricing fundamentals.","Portfolio projects using Laravel, Blade, Vue.js, and React.","Java and object-oriented programming, Spring backend development, authentication and authorization, data processing, technical documentation, and performance optimization through team projects."];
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

 </main>;
}
