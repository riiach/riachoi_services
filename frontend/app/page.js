"use client";
import { useEffect, useRef } from "react";
import styles from "./home-glass.module.css";
import GlassLogo from "./glass-logo";

const base = process.env.NEXT_PUBLIC_PAGES_BASE_PATH || "";
const cards = [
  { file: "ai.gif", label: "AI Implementation" },
  { file: "dashboard.gif", label: "Startups" },
  { file: "cart.gif", label: "E-Commerce" },
];

const processSteps = [
  { title: "Clear Communication", description: "I listen to you and take the time to understand your business." },
  { title: "Content & Layout", description: "I provide content and wireframes for your review before the design phase." },
  { title: "Design & Refinement", description: "I incorporate your feedback and refine the design together with you." },
  { title: "Development & Review", description: "I build and review your website with a solid foundation in architecture and security." },
];

function ProcessDiagram({ step }) {
  return (
    <svg className={styles.processDiagram} viewBox="0 0 128 108" fill="none" stroke="currentColor" strokeWidth=".85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {step === 0 && <>
        <path d="M18 58 C18 13 68 13 68 58 S110 99 110 58"/>
        <path d="M34 58 C34 31 56 31 56 58 S94 84 94 58"/>
        <path d="M50 58 C50 44 80 44 80 58"/>
        {[18,34,50,68,80,94,110].map(x => <circle key={x} cx={x} cy="58" r="5.2" fill="#F3F3F3"/>)}
      </>}
      {step === 1 && <>
        <rect x="23" y="20" width="82" height="68" rx="1.5"/>
        <path d="M23 32 H105 M31 26 H34 M38 26 H41 M45 26 H48"/>
        <rect x="31" y="40" width="36" height="26" rx="1"/>
        <path d="M31 66 L44 52 L55 60 L67 49 M75 42 H96 M75 49 H96 M75 56 H90"/>
        <rect x="31" y="73" width="18" height="8" rx="1"/>
        <path d="M57 75 H96 M57 80 H86"/>
      </>}
      {step === 2 && <>
        <circle cx="64" cy="40" r="27"/>
        <circle cx="48" cy="65" r="27"/>
        <circle cx="80" cy="65" r="27"/>
        <path d="M64 43 C51 49 45 57 48 67 C55 74 73 74 80 67 C83 57 77 49 64 43Z"/>
        <path d="M52 60 L65 47 M50 67 L71 46 M55 72 L77 50 M62 74 L81 55 M70 73 L81 62"/>
      </>}
      {step === 3 && <>
        <path d="M35 22 L64 10 L93 22 V50 C93 69 80 83 64 92 C48 83 35 69 35 50Z"/>
        <path d="M45 29 L64 21 L83 29 V50 C83 62 75 75 64 82 C53 75 45 62 45 50Z"/>
        <path d="M58 42 L51 50 L58 58 M70 42 L77 50 L70 58 M66 38 L62 62"/>
        <path d="M93 53 H108 V84 H83"/>
        <circle cx="108" cy="84" r="12" fill="#F3F3F3"/>
        <path d="M102 84 L106 88 L114 79"/>
      </>}
    </svg>
  );
}

export default function Home() {
  const track = useRef(null);
  const lastSpark = useRef({ x: -100, y: -100 });
  const spark = (e) => {
    if (e.pointerType === "touch" || window.matchMedia("(max-width: 767px)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left, y = e.clientY - rect.top;
    if (Math.hypot(x-lastSpark.current.x,y-lastSpark.current.y)<19) return;
    lastSpark.current = {x,y};
    const node = document.createElement("span");
    node.className = styles.spark;
    node.textContent = "✦";
    node.setAttribute("aria-hidden","true");
    node.style.left = x+"px"; node.style.top = y+"px";
    node.style.setProperty("--turn", (Math.random()*70-35)+"deg");
    node.style.setProperty("--spark-color", ["#e8c7ff","#b8e4ff","#ffe1a0","#ffc6db"][Math.floor(Math.random()*4)]);
    e.currentTarget.appendChild(node);
    node.addEventListener("animationend", () => node.remove(), {once:true});
  };
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    let timer;
    let frame = 0;
    const clear = () => {
      for (const item of el.children) item.style.removeProperty("--morph");
      el.parentElement.style.removeProperty("--edge-active");
    };
    const scroll = () => {
      if (!window.matchMedia("(max-width: 767px)").matches) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        el.parentElement.style.setProperty("--edge-active", "1");
        const rect = el.getBoundingClientRect();
        const center = rect.left + rect.width / 2;
        for (const item of el.children) {
          const box = item.getBoundingClientRect();
          const distance = Math.abs(box.left + box.width / 2 - center) / (box.width + 24);
          const morph = Math.sin(Math.PI * Math.min(1, distance));
          item.style.setProperty("--morph", morph.toFixed(3));
        }
      });
      clearTimeout(timer);
      timer = setTimeout(clear, 140);
    };
    el.addEventListener("scroll", scroll, {passive:true});
    return () => {
      el.removeEventListener("scroll", scroll);
      clearTimeout(timer);
      cancelAnimationFrame(frame);
      clear();
    };
  }, []);
  return (
    <main className={styles.canvas} aria-label="Ria Choi Digital Solution Studio">
      <section className={styles.introSection} aria-label="Studio introduction">
        <div className={styles.intro}>
        <GlassLogo src={base + "/new_logo_black.png"} />
        <div className={styles.introText}>
          <h1>Thoughtful Digital Solutions.</h1>
          <p>As a computer science student, I build professional websites from initial design to secure implementation, delivering engineering solutions tailored to your business.</p>
          <a className={styles.introLink} href="#process"><span>See how I work</span><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3.5 12.5 12.5 3.5 M4.5 3.5 H12.5 V11.5"/></svg></a>
        </div>
        </div>
      </section>
      <section id="process" className={styles.processSection} aria-labelledby="process-heading">
        <div className={styles.processInner}>
          <div className={styles.processHeader}>
            <h2 id="process-heading">My professional<br />process.</h2>
            <div className={styles.processIntroduction}>
              <p>From understanding your business to building a secure website, I work with you at every step.</p>
              <a className={styles.processLink} href="#work">My specialties <span aria-hidden="true">↗</span></a>
            </div>
          </div>
          <div className={styles.processBody}>
            <p className={styles.processEyebrow}>/ PROCESS</p>
            <ol className={styles.processGrid}>
              {processSteps.map(({title,description},i) => (
                <li className={styles.processStep} key={title}>
                  <span className={styles.processNumber}>{String(i+1).padStart(3,"0")}</span>
                  <ProcessDiagram step={i} />
                  <h3>{title}</h3>
                  <p>{description}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>
      <section className={styles.hero} id="work" aria-labelledby="specialties-heading">
      <div className={styles.specialties}>
      <h2 id="specialties-heading" className={styles.specialtiesTitle}>What I’m specialized in</h2>
      <div className={styles.viewport}>
      <div ref={track} className={styles.cards} aria-label="Services">
        {cards.map(({file,label}) => (
          <figure className={styles.item} key={file}>
            <div className={styles.glass}>
              <img src={base + "/cards/" + file} alt={label + " animation"} draggable={false} />
            </div>
            <figcaption className={styles.caption}>{label}</figcaption>
          </figure>
        ))}
      </div>
      <div className={styles.edgeLeft} aria-hidden="true" />
      <div className={styles.edgeRight} aria-hidden="true" />
      </div>
      </div>
      </section>
      <section className={styles.contactSection} aria-label="Contact">
        <div className={styles.contactPanel} onPointerMove={spark}>
          <a href="https://github.com/riiach" target="_blank" rel="noreferrer"><svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 1C4.13 1 1 4.21 1 8.18c0 3.14 1.96 5.81 4.69 6.79c.37.09.31-.17.31-.36v-1.25c-2.12.26-2.21-1.19-2.35-1.43c-.29-.5-.97-.63-.76-.87c.48-.26.98.06 1.55.93c.41.63 1.22.52 1.63.42c.09-.38.28-.71.54-.98c-2.2-.4-3.12-1.78-3.12-3.42c0-.8.25-1.53.76-2.12c-.32-.97.03-1.8.08-1.93c.91-.08 1.85.67 1.93.73c.52-.14 1.11-.22 1.77-.22s1.25.08 1.78.22c.18-.14 1.05-.78 1.9-.71c.05.12.39.94.09 1.9c.51.59.76 1.33.76 2.13c0 1.64-.92 3.02-3.13 3.42a2 2 0 0 1 .44.67c.1.25.15.52.15.79v1.81c.01.14 0 .29.23.29c2.77-.96 4.76-3.65 4.76-6.81c0-3.97-3.13-7.19-7-7.19Z"/></svg>riiach</a>
          <a href="mailto:riiachoii@gmail.com"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M22 8.608v8.142a3.25 3.25 0 0 1-3.066 3.245L18.75 20H5.25a3.25 3.25 0 0 1-3.245-3.066L2 16.75V8.608l9.652 5.056a.75.75 0 0 0 .696 0L22 8.608ZM5.25 4h13.5a3.25 3.25 0 0 1 3.234 2.924L12 12.154l-9.984-5.23a3.25 3.25 0 0 1 3.048-2.919L5.25 4h13.5h-13.5Z"/></svg>riiachoii@gmail.com</a>
          <a href="https://contra.com/ria_choi_wzmyovc8" target="_blank" rel="noreferrer"><svg viewBox="0 0 72 72" aria-hidden="true"><path fill="currentColor" fillRule="evenodd" d="M36 0 C32 20 26 28 0 36 C26 44 32 52 36 72 C40 52 46 44 72 36 C46 28 40 20 36 0 Z M34 0 H38 V34 H72 V38 H38 V72 H34 V38 H0 V34 H34 Z"/></svg>Ria Choi</a>
        </div>
      </section>
    </main>
  );
}
