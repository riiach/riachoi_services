"use client";

import { useEffect, useRef } from "react";
import styles from "../../app/home-glass.module.css";
const base = process.env.NEXT_PUBLIC_PAGES_BASE_PATH || "";

export function ContraLogo() {
  return (
    <svg viewBox="0 0 818.698 819.872" aria-hidden="true" focusable="false">
      <g fill="currentColor" stroke="white" strokeMiterlimit="10">
        <path d="M389.435 0.5 L389.435 0.5 L397.841 0.5 L397.841 389.435 L397.841 397.841 L389.435 397.841 L0.5 397.841 L0.5 389.435 C376.757 239.17 389.431 0.567 389.435 0.5 L389.435 0.5 Z" />
        <path d="M429.263 0.5 L429.263 0.5 L420.857 0.5 L420.857 389.435 L420.857 397.841 L429.263 397.841 L818.198 397.841 L818.198 389.435 C441.941 239.17 429.267 0.567 429.263 0.5 L429.263 0.5 Z" />
        <path d="M0.5 430.438 L0.5 422.031 L397.841 422.031 L397.841 819.372 L389.435 819.372 L389.435 819.372 L389.435 819.372 C389.431 819.306 376.757 580.703 0.5 430.438 Z" />
        <path d="M818.198 430.438 L818.198 422.031 L420.857 422.031 L420.857 819.372 L429.263 819.372 L429.263 819.372 L429.263 819.372 C429.267 819.306 441.941 580.703 818.198 430.438 Z" />
      </g>
    </svg>
  );
}

export default function LandingHeader({ home = false, activePage = '' }) {
  const ref = useRef(null);
  useEffect(() => {
    const header = ref.current;
    const player = home ? document.querySelector("[data-reel-slot] video") : null;
    if (!header) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const h = header.getBoundingClientRect(), v = player?.getBoundingClientRect();
      // Keep the mobile process title below the actual two-row header,
      // including font loading and viewport-size changes.
      header.closest("main")?.style.setProperty("--landing-header-height",Math.ceil(h.height)+"px");
      // Reveal only after the video moves below the header's full height,
      // or after it has completely scrolled off the top of the viewport.
      const covered = !!v && !window.matchMedia("(max-width:767px)").matches &&
        v.top < h.bottom+8 && v.bottom > 0;
      header.inert = covered;
      header.dataset.covered = covered ? "true" : "false";
    };
    const schedule = () => { if (!frame) frame=requestAnimationFrame(update); };
    const observer = new ResizeObserver(schedule);
    if (player) observer.observe(player);
    observer.observe(header);
    window.addEventListener("scroll",schedule,{passive:true});
    window.addEventListener("resize",schedule);
    update();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll",schedule);
      window.removeEventListener("resize",schedule);
    };
  }, [home]);
  const route = path => base ? (["/about","/blog","/work","/portfolio"].includes(path) ? base + path + "/" : "https://riachoi-services.vercel.app" + path) : path;
  return (
    <header ref={ref} className={styles.landingHeader} data-covered={home ? "true" : "false"}>
      <a className={styles.landingBrand} href={home ? "#home" : (base || "") + "/"}>Ria Choi</a>
      <nav className={styles.landingNav} aria-label="Main navigation">
        {[["About","/about"],["Work","/work"],["Portfolio","/portfolio"],["Blog","/blog"]].map(([label,path])=>(
          <a key={path} href={route(path)} aria-current={activePage === path ? "page" : undefined}>{label}</a>
        ))}
      </nav>
      <div className={styles.landingPlatforms} aria-label="Freelance platforms">
        <a href="https://contra.com/ria_choi_wzmyovc8" target="_blank" rel="noopener noreferrer" aria-label="Contra" title="Contra">
          <ContraLogo />
        </a>
        <a href="https://www.fiverr.com/users/riiach/portfolio" target="_blank" rel="noopener noreferrer" aria-label="Fiverr portfolio" title="Fiverr">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M5 9h2V7a5 5 0 0 1 5-5h3v4h-3a1 1 0 0 0-1 1v2h6v9h2v4h-8v-4h2v-5h-2v9H5v-4h2v-5H5z"/><circle cx="19.5" cy="6" r="2" fill="currentColor"/></svg>
        </a>
        <a href="https://www.upwork.com/freelancers/~0135929eb4ab81a712?mp_source=share" target="_blank" rel="noopener noreferrer" aria-label="Upwork" title="Upwork">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6v6c0 4 6 4 6 0V6c1 4 3 9 7 9a5 5 0 1 0-4.9-6.1L9 21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/></svg>
        </a>
      </div>
    </header>
  );
}
