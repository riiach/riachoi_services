"use client";
import { useRef, useState } from "react";
import styles from "./home-glass.module.css";

const assets = ["cart.gif", "ai.gif", "dashboard.gif"];
const base = process.env.NEXT_PUBLIC_PAGES_BASE_PATH || "";
export default function Home() {
  const [active, setActive] = useState(0);
  const [drag, setDrag] = useState(null);
  const start = useRef(null);
  const move = (direction) => setActive(i => (i + direction + 3) % 3);
  return (
    <main className={styles.canvas} aria-label="Ria Choi Digital Solution Studio">
      <div>
        <div className={styles.cards} aria-label="Card carousel"
          onPointerDown={e => {
            if (!window.matchMedia("(max-width: 767px)").matches || !e.isPrimary || e.button !== 0) return;
            start.current = e.clientX; setDrag(0); e.currentTarget.setPointerCapture(e.pointerId);
          }}
          onPointerMove={e => { if (start.current !== null) setDrag(e.clientX - start.current); }}
          onPointerUp={e => { if (start.current === null) return; const dx = e.clientX - start.current; start.current = null; setDrag(null); if (Math.abs(dx) > 40) move(dx < 0 ? 1 : -1); }}
          onPointerCancel={() => { start.current = null; setDrag(null); }}>
          {[0, 1, 2].map(card => <div key={card} className={styles.glass} data-depth={(card-active+3)%3} data-dragging={drag !== null} style={{"--drag": (drag ?? 0)+"px", "--tilt": ((drag ?? 0)/18)+"deg"}} ><img src={base + "/cards/" + assets[card]} alt={["Shopping cart animation","AI thinking animation","Revenue dashboard animation"][card]} draggable={false} /></div>)}
        </div>
        <nav className={styles.dots} aria-label="Select card">
          {[0,1,2].map(i => <button key={i} type="button" aria-label={"Card "+(i+1)} aria-current={active===i} onClick={()=>setActive(i)} />)}
        </nav>
      </div>
    </main>
  );
}
