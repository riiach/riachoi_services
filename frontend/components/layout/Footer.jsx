"use client"

import React from "react";
import Logo from "../ui/Logo";
import Link from "next/link";
import Social from "../ui/Social";
import styles from "./Footer.module.css";

const Footer = ({ plain = false, art = null } = {}) => {
  const base = process.env.NEXT_PUBLIC_PAGES_BASE_PATH || "";
  const hrefFor = href => plain && base && href !== "/" && href !== "/#contact" && href !== "/blog" && href !== "/about" && href !== "/work" && href !== "/portfolio" ? "https://riachoi-services.vercel.app" + href : href;
  const cls = (original, simple) => plain ? simple : original;

  // Match the root canvas to the footer near the bottom on iPhone.
  // The host browser may use this solid color for its native toolbar.
  const footerRef = React.useRef(null);
  React.useEffect(() => {
    if (!plain) return;
    const el = footerRef.current;
    if (!el) return;
    const root = document.documentElement;
    const mobile = window.matchMedia("(max-width:767px) and (pointer:coarse)");
    let frame = 0;
    const update = () => {
      frame = 0;
      const viewport = window.visualViewport;
      const bottom = viewport ? viewport.offsetTop + viewport.height : window.innerHeight;
      const rect = el.getBoundingClientRect();
      root.toggleAttribute("data-footer-edge", mobile.matches && rect.top < bottom && rect.bottom <= bottom + 96);
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    const observer = new ResizeObserver(schedule);
    observer.observe(el);
    window.addEventListener("scroll",schedule,{passive:true});
    window.addEventListener("resize",schedule);
    window.visualViewport?.addEventListener("resize",schedule);
    window.visualViewport?.addEventListener("scroll",schedule);
    mobile.addEventListener("change",schedule);
    update();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll",schedule);
      window.removeEventListener("resize",schedule);
      window.visualViewport?.removeEventListener("resize",schedule);
      window.visualViewport?.removeEventListener("scroll",schedule);
      mobile.removeEventListener("change",schedule);
      root.removeAttribute("data-footer-edge");
    };
  },[plain]);


  return (
    <footer
      id="footer"
      ref={footerRef}
      style={{ "--foreground": "#111111" }}
      className={cls("text-foreground w-full rounded-[2rem] border border-white/45 bg-white/35 p-6 shadow-[0_12px_48px_rgba(0,0,0,0.12),inset_0_1px_0_rgba(255,255,255,0.5)] backdrop-blur-xl sm:p-8 dark:text-white", styles.plain)}
    >
      <div className={cls("flex h-auto w-full flex-col items-start justify-between gap-6 md:flex-row", styles.columns)}>
        <div className={cls("flex w-full min-w-0 flex-col items-start gap-4 md:flex-1", styles.brand)}>
          <Link
            href="/"
            className={cls("text-foreground flex flex-row text-3xl font-bold tracking-tight", styles.logo)}
          >
            {plain ? <><img src={base + "/new_logo_black.png"} alt="" width={42} height={42}/><span>Ria Choi</span></> : <Logo className="text-4xl sm:text-5xl md:text-2xl lg:text-4xl" h={42} w={42} />}
          </Link>
          <p>
            {!plain && <><span className="font-doto font-bold">RIA CHOI DIGITAL SOLUTION STUDIO</span><br /></>}
            Provides high-quality web solutions.
            <br />
            Building meaningful experiences.
          </p>
          {plain && <div aria-label="Social links" className={styles.social}><Social /></div>}
        </div>
        <nav aria-label="Footer site map" className={cls("w-full min-w-0 text-sm md:w-2/5 md:shrink-0", styles.siteMap)}>
          {!plain && <h2 className="mb-4 text-base font-semibold">Site map</h2>}
          <ul className={cls("grid grid-cols-2 gap-x-6 gap-y-3", styles.siteMapList)}>
            {[
              { href: "/", label: "Home" },
              { href: "/about", label: "About" },
              { href: "/work", label: "Work" },
              { href: "/portfolio", label: "Portfolio" },
              { href: "/blog", label: "Blog" },
              { href: "/#contact", label: "Contact" },
            ].map(({ href, label }) => <li key={href}><Link href={hrefFor(href)} className={cls("inline-block rounded-sm transition-opacity duration-200 hover:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-4 motion-reduce:transition-none", styles.siteLink)}>{label}</Link></li>)}
          </ul>
        </nav>
      </div>
      {!plain && (
      <div aria-label="Social links" className={cls("mt-6 w-full max-w-full [&>div]:flex-wrap [&>div]:justify-start", styles.social)}>
        <Social />
      </div>
      )}
      <div className={plain ? styles.bottom : undefined}>
      <p className={cls("mt-5 text-xs leading-relaxed text-black/65 dark:text-white", styles.address)}>
        Ria Choi Digital Solution Studio | 29, Dongtan Osanro, Hwaseong-si,
        South Korea
      </p>
      <p className={cls("mt-1 text-xs leading-relaxed text-black/65 dark:text-white", styles.details)}>
        <Link href="tel:+821067645238">+82-10-6764-5238</Link> |
        <Link href="mailto:riiachoii@gmail.com">riiachoii@gmail.com</Link>
      </p>
      <p className={cls("mt-2 text-xs text-black/65 dark:text-white", styles.copyright)}>
        © {new Date().getFullYear()} Ria Choi. All rights reserved.
      </p>
      </div>
      {plain && art && <div className={styles.blockPile} aria-hidden="true">{art}</div>}
    </footer>
  );
};
export default Footer;
