"use client";
import { useEffect, useRef } from "react";
import styles from "./home-glass.module.css";

const base = process.env.NEXT_PUBLIC_PAGES_BASE_PATH || "";
const cards = [
  { file: "ai.gif", label: "AI Implementation" },
  { file: "dashboard.gif", label: "Startups" },
  { file: "cart.gif", label: "E-Commerce" },
];

export default function Home() {
  const track = useRef(null);
  const lastSpark = useRef({ x: -100, y: -100 });
  const spark = (e) => {
    if ((e.pointerType === "touch" && !e.buttons) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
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
      <section className={styles.hero}>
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
      </section>
      <section className={styles.contactSection} aria-label="Contact">
        <div className={styles.contactPanel} onPointerMove={spark} onPointerDown={e => { if (e.pointerType === "touch") { lastSpark.current = {x:-100,y:-100}; } }}>
          <a href="https://github.com/riiach" target="_blank" rel="noreferrer"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 .8a11.2 11.2 0 0 0-3.54 21.83c.56.1.76-.24.76-.54v-2.1c-3.12.68-3.78-1.32-3.78-1.32-.51-1.3-1.25-1.65-1.25-1.65-1.02-.7.08-.69.08-.69 1.13.08 1.72 1.16 1.72 1.16 1 .1.82 2.08 3.27 1.48.1-.73.39-1.23.71-1.51-2.49-.28-5.1-1.25-5.1-5.54 0-1.22.44-2.22 1.16-3-.12-.28-.5-1.42.11-2.96 0 0 .95-.3 3.08 1.15a10.7 10.7 0 0 1 5.6 0c2.13-1.45 3.08-1.15 3.08-1.15.61 1.54.23 2.68.11 2.96.72.78 1.16 1.78 1.16 3 0 4.3-2.62 5.25-5.12 5.53.4.35.76 1.03.76 2.08v3.08c0 .3.2.65.77.54A11.2 11.2 0 0 0 12 .8Z"/></svg>riiach</a>
          <a href="mailto:riiachoii@gmail.com"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="3"/><path d="m3 7 9 6 9-6"/></svg>riiachoii@gmail.com</a>
          <a href="https://contra.com/ria_choi_wzmyovc8" target="_blank" rel="noreferrer"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 1 15 9 23 12 15 15 12 23 9 15 1 12 9 9Z"/></svg>Ria Choi</a>
        </div>
      </section>
    </main>
  );
}
