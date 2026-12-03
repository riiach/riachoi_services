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
          <a href="https://github.com/riiach" target="_blank" rel="noreferrer"><svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 1C4.13 1 1 4.21 1 8.18c0 3.14 1.96 5.81 4.69 6.79c.37.09.31-.17.31-.36v-1.25c-2.12.26-2.21-1.19-2.35-1.43c-.29-.5-.97-.63-.76-.87c.48-.26.98.06 1.55.93c.41.63 1.22.52 1.63.42c.09-.38.28-.71.54-.98c-2.2-.4-3.12-1.78-3.12-3.42c0-.8.25-1.53.76-2.12c-.32-.97.03-1.8.08-1.93c.91-.08 1.85.67 1.93.73c.52-.14 1.11-.22 1.77-.22s1.25.08 1.78.22c.18-.14 1.05-.78 1.9-.71c.05.12.39.94.09 1.9c.51.59.76 1.33.76 2.13c0 1.64-.92 3.02-3.13 3.42a2 2 0 0 1 .44.67c.1.25.15.52.15.79v1.81c.01.14 0 .29.23.29c2.77-.96 4.76-3.65 4.76-6.81c0-3.97-3.13-7.19-7-7.19Z"/></svg>riiach</a>
          <a href="mailto:riiachoii@gmail.com"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M22 8.608v8.142a3.25 3.25 0 0 1-3.066 3.245L18.75 20H5.25a3.25 3.25 0 0 1-3.245-3.066L2 16.75V8.608l9.652 5.056a.75.75 0 0 0 .696 0L22 8.608ZM5.25 4h13.5a3.25 3.25 0 0 1 3.234 2.924L12 12.154l-9.984-5.23a3.25 3.25 0 0 1 3.048-2.919L5.25 4h13.5h-13.5Z"/></svg>riiachoii@gmail.com</a>
          <a href="https://contra.com/ria_choi_wzmyovc8" target="_blank" rel="noreferrer"><svg viewBox="0 0 48 48" fill="currentColor" aria-hidden="true"><path d="M24 23.8C21.7 17.1 17.9 9.3 10.3 2.5 8.1 12.5 12.5 20.5 23.7 24.1c-7.4-1.4-15.5-1.3-22.2 2.3 7 7.2 15 9.8 22.1-1.9-3.9 7.4-5.3 15-2 22.5 7.8-6.8 10.2-14.3 2.6-22.8 6.5 5.5 13.2 8.1 21.3 5.7-4.2-9.1-10.7-13-21.5-6.1 6.6-5.2 10-11.1 9.4-19.2-9.8 1.7-15.7 6.2-11.4 19.2Z"/></svg>Ria Choi</a>
        </div>
      </section>
    </main>
  );
}
