"use client";
import { useEffect, useRef, useState } from "react";
import styles from "./home-glass.module.css";
import GlassLogo from "./glass-logo";
import GlassBurst, { FooterGlassPile } from "./glass-burst";
import Footer from "../components/layout/Footer";

const base = process.env.NEXT_PUBLIC_PAGES_BASE_PATH || "";
const cards = [
  { file: "ai.gif", label: "AI Implementation", description: "I build AI chatbots for your customers and design AI workflows for your team.", shadow: "139, 102, 222" },
  { file: "rocket.gif", label: "Startups", description: "I design clean landing pages that show who you are and what makes your brand different.", shadow: "235, 139, 76" },
  { file: "cart-5000341.gif", label: "E-Commerce", description: "I integrate Shopify and build custom online stores. I study how customers shop to design a secure checkout that helps more of them complete their purchase.", shadow: "76, 175, 165" },
];

// GIFs can begin on a black frame. Accumulate chromatic pixels from
// several frames, then use the dominant hue for the lower shadow.
// Keep the colored per-card fallback if sampling is unavailable.
const shadowSampling = new WeakSet();
function setCardShadow(event) {
  const img = event.currentTarget;
  const card = img.closest("figure");
  if (!card || shadowSampling.has(img)) return;
  shadowSampling.add(img);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 64;
  const ctx = canvas.getContext("2d", {willReadFrequently:true});
  if (!ctx) return;
  const bins = Array.from({length:12},()=>({score:0,r:0,g:0,b:0}));
  const sample = () => {
    if (!img.isConnected) return;
    try {
      ctx.clearRect(0,0,64,64);
      ctx.drawImage(img,0,0,64,64);
      const pixels = ctx.getImageData(0,0,64,64).data;
      for (let i=0;i<pixels.length;i+=4) {
        const r=pixels[i],g=pixels[i+1],b=pixels[i+2],a=pixels[i+3];
        const hi=Math.max(r,g,b),lo=Math.min(r,g,b),delta=hi-lo;
        if (a<128 || hi<45 || delta<16 || delta/hi<.13) continue;
        let h=hi===r?(g-b)/delta:hi===g?(b-r)/delta+2:(r-g)/delta+4;
        h=(h+6)%6;
        const bin=bins[Math.floor(h*2)%12];
        const score=(delta/255)**1.4*(hi/255)*a/255;
        bin.score+=score; bin.r+=r*score; bin.g+=g*score; bin.b+=b*score;
      }
      const best=bins.reduce((a,b)=>b.score>a.score?b:a);
      if(best.score<1) return;
      const rgb=[best.r,best.g,best.b].map(c=>c/best.score);
      const high=Math.max(...rgb),low=Math.min(...rgb);
      if(high-low<16) return;
      // Lift dark source colors while keeping their hue for a colored glow.
      const lift=Math.max(1,165/Math.max(1,high));
      card.style.setProperty("--card-shadow-rgb",rgb.map(c=>Math.min(255,Math.round(c*lift))).join(", "));
    } catch {
      // Keep the per-card colored fallback; never replace it with gray.
    }
  };
  sample();
  for(const delay of [250,650,1150,1800,2600,3600]) window.setTimeout(sample,delay);
}

const processSteps = [
  { title: "Discovery & Planning", description: "I understand your business and turn your ideas into a clear plan, with organized content, a sitemap, wireframes, and feature specifications." },
  { title: "Design", description: "I present a visual concept and brand system that reflect your business, then refine the design with your feedback." },
  { title: "Development", description: "Each page typically takes 2–3 working days to build, with an estimated extra day per complex feature, depending on its scope." },
  { title: "Testing & Handover", description: "Where relevant, I test security, AI performance, operating costs, and system load under realistic conditions, then deliver a report." },
];

const processImages = [
  "IMG_4361.png",
  "IMG_4360.png",
  "A6866F6A-211C-4387-9F95-DFA6BD2B8756.png",
  "IMG_4359.png",
];

function ProcessDiagram({ step }) {
  return <img className={styles.processDiagram} src={base + "/process/" + processImages[step]} alt="" loading="lazy" decoding="async" draggable={false} />;
}

const faqItems = [
  { question: "What do you need to get started?", answer: "If you contact me directly, I will send you a simple project brief template by email to make it easy to share your requirements. If you found me through a platform such as Contra or Fiverr, please refer to the booking instructions on that platform." },
  { question: "Will my website work on all devices?", answer: "I design responsive layouts for desktop, tablet, and mobile, and review the website across different screen sizes before delivery." },
  { question: "How long will my project take?", answer: "A standard landing page typically takes about one week. Projects with more pages or complex features may require additional time. Excluding the initial planning, documentation, and design phases, development generally takes 2–3 working days per page." },
  { question: "How many rounds of revisions are included?", answer: "Depending on the project scope, I typically include up to three rounds of revisions at each agreed stage, including the final review. Additional revisions or changes beyond the agreed scope may incur extra fees, which will be discussed before work continues." },
  { question: "Will I receive the source code?", answer: "Source code and handover requirements can be included in the project scope. We will also discuss how you can maintain and update the website after launch." },
  { question: "Can you help with hosting and deployment?", answer: "I can help plan the deployment and connect your domain. Hosting, domain registration, and any third-party service fees are discussed separately before the project starts." },
  { question: "How does ongoing maintenance work?", answer: "Post-launch maintenance is provided according to our agreement. We will define the support period, covered updates, and any ongoing fees before handover. Additional features or work outside the maintenance agreement can be quoted separately." },
];

function FrequentlyAskedQuestions() {
  const section = useRef(null);
  const [openIndex, setOpenIndex] = useState(-1);
  const panel = useRef(null);

  useEffect(() => {
    const el = section.current, inner = panel.current;
    if (!el || !inner) return;
    const list = inner.querySelector("."+styles.faqList);
    const buttons = Array.from(list.querySelectorAll("button"));
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0, previous = -1, thresholds = [];
    const update = () => {
      frame = 0;
      if (reduced.matches) return;
      // Start at the FAQ section's actual top edge, including its padding.
      // Do not use the heading or sticky element as the scroll origin.
      const distance = -el.getBoundingClientRect().top;
      let index = -1;
      for (let i=0;i<thresholds.length;i++) {
        if (distance >= thresholds[i]) index=i;
      }
      if (index !== previous) {
        previous = index;
        setOpenIndex(index);
      }
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    const measure = () => {
      let offset = 0;
      // Measure question headers only. Expanded answers never change the
      // activation thresholds, nor do closed rows reserve answer space.
      thresholds = buttons.map(button => {
        const at = offset;
        offset += Math.max(window.innerWidth < 768 ? 120 : 150, button.getBoundingClientRect().height + 1);
        return at;
      });
      schedule();
    };
    const onMotionChange = () => {
      previous = -1;
      setOpenIndex(-1);
      measure();
    };
    const observer = new ResizeObserver(measure);
    buttons.forEach(button => observer.observe(button));
    measure();
    window.addEventListener("scroll",schedule,{passive:true});
    window.addEventListener("resize",measure);
    reduced.addEventListener("change",onMotionChange);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll",schedule);
      window.removeEventListener("resize",measure);
      reduced.removeEventListener("change",onMotionChange);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <section ref={section} className={styles.faqSection} aria-labelledby="faq-heading">
      <div ref={panel} className={styles.faqInner}>
        <div className={styles.faqIntro}>
          <h2 id="faq-heading">Frequently asked<br />questions.</h2>
          <p>A few things you might want to know before we start working together.</p>
        </div>
        <div className={styles.faqList}>
          {faqItems.map(({question,answer},i) => {
            const expanded = openIndex === i;
            return (
              <div key={question} className={styles.faqItem}>
                <h3>
                  <button id={"faq-question-"+i} className={styles.faqQuestion} type="button" aria-expanded={expanded} aria-controls={"faq-answer-"+i} onClick={() => setOpenIndex(current => current === i ? -1 : i)}>
                    <span>{question}</span>
                    <svg className={styles.faqArrow} viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 10h12"/><path className={styles.faqPlusVertical} d="M10 4v12"/></svg>
                  </button>
                </h3>
                <div id={"faq-answer-"+i} role="region" aria-labelledby={"faq-question-"+i} aria-hidden={!expanded} className={styles.faqAnswer} data-expanded={expanded}>
                  <div className={styles.faqAnswerInner}><p>{answer}</p></div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function StudioShowreel({ onSmallest }) {
  const runway = useRef(null);
  const video = useRef(null);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const el = runway.current, media = video.current;
    if (!el || !media) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mobile = window.matchMedia("(max-width:767px)");
    let frame = 0, inView = true, resume = false;
    const slot = el.querySelector("[data-reel-slot]");
    const viewport = slot?.firstElementChild;
    const heading = el.querySelector("h2");
    const player = media.parentElement;
    let burstSent = false;
    if (!slot || !viewport || !heading) return;
    const update = () => {
      frame = 0;
      if (mobile.matches) {
        // Mobile starts at the finished video size with visible text.
        // Only the exit flips, using scroll distance in both directions.
        const ratio = media.videoWidth && media.videoHeight ? media.videoWidth/media.videoHeight : 16/9;
        el.style.setProperty("--mobile-reel-ratio",String(ratio));
        // Trigger a real timed exit instead of directly mapping each
        // animation frame to scroll distance (a fast swipe skipped the flip).
        const vh = el.closest("[data-mobile-hero]")?.clientHeight || window.innerHeight;
        const scrolled = Math.max(0,-el.getBoundingClientRect().top);
        const trigger = Math.max(32,Math.min(76,vh*.085));
        const wasExiting = heading.dataset.mobileExit === "true";
        const exiting = !motion.matches && (wasExiting ? scrolled > 12 : scrolled >= trigger);
        heading.dataset.mobileExit = exiting ? "true" : "false";
        if (!burstSent && onSmallest.current) {
          const frameBounds = player.getBoundingClientRect();
          const originBounds = el.getBoundingClientRect();
          burstSent = true;
          onSmallest.current({
            x:frameBounds.left+frameBounds.width/2-originBounds.left,
            y:frameBounds.top+frameBounds.height*.2-originBounds.top
          },frameBounds.width);
        }
        return;
      }
      // Consume exactly the resize distance, then release into normal flow.
      // No sticky/fixed positioning, scroll locking, or post-resize hold.
      const h = viewport.clientHeight, w = viewport.clientWidth;
      const extraTop = parseFloat(getComputedStyle(slot).paddingBottom) || 0;
      const distance = Math.max(1,slot.clientHeight-h-extraTop);
      const travelled = Math.max(0,Math.min(distance,-slot.getBoundingClientRect().top));
      const progress = motion.matches ? 0 : travelled/distance;
      const ease = progress*progress*(3-2*progress);

      const ratio = media.videoWidth && media.videoHeight ? media.videoWidth/media.videoHeight : 16/9;
      const endW = Math.min(w*(mobile.matches?.80:.62),h*.66*ratio);
      const endH = endW/ratio;
      el.style.setProperty("--reel-width", (w+(endW-w)*ease)+"px");
      el.style.setProperty("--reel-height", (h+(endH-h)*ease)+"px");
      el.style.setProperty("--reel-radius", (ease*(mobile.matches?18:36))+"px");
      if (!burstSent && onSmallest.current && (progress === 1 || motion.matches)) {
        const frameBounds = player.getBoundingClientRect();
        const originBounds = el.getBoundingClientRect();
        burstSent = true;
        onSmallest.current({
          x: frameBounds.left + frameBounds.width / 2 - originBounds.left,
          y: frameBounds.top + frameBounds.height * .2 - originBounds.top
        }, frameBounds.width);
      }


      if (heading.dataset.reelEntry !== "entered") {
        heading.dataset.reelEntry = heading.getBoundingClientRect().top < window.innerHeight * .8
          ? "entered" : "waiting";
      }
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    const playIfAllowed = () => {
      if (!motion.matches && inView) media.play().catch(() => {});
    };
    media.muted = true;
    playIfAllowed();
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      if (!inView) {
        resume = !media.paused;
        if (resume) media.pause();
      } else if (resume) {
        resume = false;
        playIfAllowed();
      }
    });
    observer.observe(el);
    const onMotion = () => { if (motion.matches) media.pause(); schedule(); };
    const resizeObserver = new ResizeObserver(schedule);
    resizeObserver.observe(slot);
    resizeObserver.observe(viewport);
    resizeObserver.observe(heading);
    media.addEventListener("loadedmetadata", schedule);
    window.addEventListener("scroll", schedule, {passive:true});
    window.addEventListener("resize", schedule);
    motion.addEventListener("change", onMotion);
    update();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      resizeObserver.disconnect();
      media.removeEventListener("loadedmetadata", schedule);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      motion.removeEventListener("change", onMotion);
      media.pause();
    };
  }, [onSmallest]);

  const togglePlay = () => {
    const el = video.current;
    if (!el) return;
    if (el.paused) el.play().catch(() => {});
    else el.pause();
  };
  return (
    <div ref={runway} className={styles.showreelRunway} aria-label="Studio showreel">
      <div className={styles.showreelStage}>
        <div className={styles.showreelGroup}>
        <div className={styles.showreelSlot} data-reel-slot>
        <div className={styles.showreelViewport}>
        <div className={styles.showreelPlayer}>
          <video
            ref={video}
            src={base + "/videos/Render_Web.mp4"}
            muted
            playsInline
            loop
            preload="auto"
            role="button"
            tabIndex={0}
            onClick={togglePlay}
            onKeyDown={e=>{if(e.key==="Enter"||e.key===" "){e.preventDefault();togglePlay();}}}
            onPlay={()=>setPlaying(true)}
            onPause={()=>setPlaying(false)}
            aria-label={playing?"Pause studio introduction video":"Play studio introduction video"}
          />
        </div>
        </div>
        </div>
        <StudioStatement />
        </div>
      </div>
    </div>
  );
}

function StudioStatement() {
  return (
    <section className={styles.studioStatement} aria-labelledby="studio-statement-heading">
      <h2 id="studio-statement-heading" className={styles.statementHeading}>
        {["High Quality","Seamless Experiences","Built for Business"].map(line => (
          <span key={line} className={styles.statementLine} data-flip-line><span>{line}</span></span>
        ))}
      </h2>
    </section>
  );
}

function GlassCta({href, children, className=""}) {
  const [pressed, setPressed] = useState(false);
  const release = useRef(null);
  useEffect(() => () => clearTimeout(release.current), []);
  const activate = () => {
    clearTimeout(release.current);
    setPressed(true);
    release.current = setTimeout(() => setPressed(false), 950);
  };
  return (
    <a href={href} className={styles.glassCta+" "+className}
      data-pressed={pressed?"true":undefined} onClick={activate}>
      <span className={styles.glassCtaLight} aria-hidden="true" />
      <span className={styles.glassCtaLabel}>{children}</span>
      <span className={styles.glassCtaArrow} aria-hidden="true">
        {[0,1].map(i=><svg key={i} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round"><path d="M3.5 12.5 12.5 3.5 M4.5 3.5 H12.5 V11.5"/></svg>)}
      </span>
    </a>
  );
}

function ContraLogo() {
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

function LandingHeader() {
  const ref = useRef(null);
  useEffect(() => {
    const header = ref.current;
    const player = document.querySelector("[data-reel-slot] video");
    if (!header || !player) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const h = header.getBoundingClientRect(), v = player.getBoundingClientRect();
      // Keep the mobile process title below the actual two-row header,
      // including font loading and viewport-size changes.
      header.closest("main")?.style.setProperty("--landing-header-height",Math.ceil(h.height)+"px");
      // Reveal only after the video moves below the header's full height,
      // or after it has completely scrolled off the top of the viewport.
      const covered = !window.matchMedia("(max-width:767px)").matches &&
        v.top < h.bottom+8 && v.bottom > 0;
      header.inert = covered;
      header.dataset.covered = covered ? "true" : "false";
    };
    const schedule = () => { if (!frame) frame=requestAnimationFrame(update); };
    const observer = new ResizeObserver(schedule);
    observer.observe(player);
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
  }, []);
  const route = path => base ? "https://riachoi-services.vercel.app"+path : path;
  return (
    <header ref={ref} className={styles.landingHeader} data-covered="true">
      <a className={styles.landingBrand} href="#home">Ria Choi</a>
      <nav className={styles.landingNav} aria-label="Main navigation">
        {[["About","/about"],["Blog","/blog"],["Portfolio","/portfolio"],["Work","/work"]].map(([label,path])=>(
          <a key={path} href={route(path)}>{label}</a>
        ))}
      </nav>
      <div className={styles.landingPlatforms} aria-label="Freelance platforms">
        <a href="https://contra.com/ria_choi_wzmyovc8" target="_blank" rel="noopener noreferrer" aria-label="Contra" title="Contra">
          <ContraLogo />
        </a>
        <a href="https://www.fiverr.com/users/riiach/portfolio" target="_blank" rel="noopener noreferrer" aria-label="Fiverr portfolio" title="Fiverr">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M5 9h2V7a5 5 0 0 1 5-5h3v4h-3a1 1 0 0 0-1 1v2h6v9h2v4h-8v-4h2v-5h-2v9H5v-4h2v-5H5z"/><circle cx="19.5" cy="6" r="2" fill="currentColor"/></svg>
        </a>
        <span className={styles.platformPending} aria-label="Upwork profile not linked" title="Upwork — profile URL not configured">
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6v6c0 4 6 4 6 0V6c1 4 3 9 7 9a5 5 0 1 0-4.9-6.1L9 21" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" fill="none"/></svg>
        </span>
      </div>
    </header>
  );
}

// Only the Thoughtful → Process → Specialized boundaries consume a gesture.
// The earlier hero transition and later FAQ retain their normal scroll behavior.
export default function Home() {
  const track = useRef(null);
  const burstHost = useRef(null);
  const burstLayer = useRef(null);
  const burstTray = useRef(null);
  const launchBurst = useRef(null);
  const contact = useRef(null);
  const introReveal = useRef(null);
  const processGrid = useRef(null);
  const openingSlide = useRef(null);
  const processSlide = useRef(null);
  const workSlide = useRef(null);
  useEffect(() => {
    const slides = [openingSlide.current, processSlide.current];
    const measure = () => {
      for (const slide of slides) {
        slide.style.setProperty("--slide-height", slide.offsetHeight + "px");
      }
    };
    measure();
    const observer = new ResizeObserver(measure);
    slides.forEach(slide => observer.observe(slide));
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    if (!("IntersectionObserver" in window)) return;
    const sections = [introReveal.current, processSlide.current, workSlide.current,
      contact.current.previousElementSibling, contact.current.nextElementSibling];
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.dataset.slide = "entered";
        observer.unobserve(entry.target);
      }
    }, {rootMargin:"0px 0px -6% 0px"});
    for (const section of sections) {
      if (section.getBoundingClientRect().top < window.innerHeight * .94) continue;
      section.dataset.slide = "waiting";
      observer.observe(section);
    }
    return () => {
      observer.disconnect();
      sections.forEach(section => delete section.dataset.slide);
    };
  }, []);
  useEffect(() => {
    const grid = processGrid.current;
    if (!grid || !("IntersectionObserver" in window)) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let observer;
    const reveal = () => {
      grid.dataset.reveal = "entered";
      observer?.disconnect();
    };
    if (reduced.matches) return;
    // Trigger the ordered sequence when the first row enters the viewport.
    // Observe the stable grid, rather than the tilted, translated cards.
    if (grid.getBoundingClientRect().top < window.innerHeight*.82) {
      if (grid.getBoundingClientRect().bottom > 0) reveal();
      return;
    }
    grid.dataset.reveal = "waiting";
    observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) reveal();
    }, {rootMargin:"0px 0px -12% 0px", threshold:0});
    observer.observe(grid);
    const onMotion = () => { if (reduced.matches) reveal(); };
    reduced.addEventListener("change",onMotion);
    return () => {
      observer.disconnect();
      reduced.removeEventListener("change",onMotion);
      delete grid.dataset.reveal;
    };
  }, []);
  useEffect(() => {
    const section = contact.current;
    const stage = section?.firstElementChild;
    const panel = stage?.firstElementChild;
    if (!section || !stage || !panel) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    const update = () => {
      frame = 0;
      const sectionTop = section.getBoundingClientRect().top;
      const faq = section.previousElementSibling;
      const remaining = Math.max(1, faq.offsetHeight * .2);
      const height = stage.clientHeight;
      const header = window.matchMedia("(max-width:767px)").matches
        ? parseFloat(getComputedStyle(section).getPropertyValue("--landing-header-height")) || 0
        : 0;
      const progress = Math.max(0, Math.min(1, 1 - sectionTop / remaining));
      const eased = progress * progress * (3 - 2 * progress);
      // The sticky stage supplies the pin. Move only from 75% to 50%
      // within the usable viewport, leaving the final offset constant.
      const rise = header / 2 + (height - header) * .25 * (1 - eased);
      section.dataset.entered = String(reduced.matches || sectionTop <= remaining);
      panel.style.setProperty("--contact-rise",rise+"px");
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    const observer = new ResizeObserver(schedule);
    observer.observe(section);
    observer.observe(section.previousElementSibling);
    observer.observe(stage);
    observer.observe(panel);
    const landingHeader = document.querySelector("header[data-covered]");
    if (landingHeader) observer.observe(landingHeader);
    window.addEventListener("scroll",schedule,{passive:true});
    window.addEventListener("resize",schedule);
    reduced.addEventListener("change",schedule);
    update();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("scroll",schedule);
      window.removeEventListener("resize",schedule);
      reduced.removeEventListener("change",schedule);
      delete section.dataset.entered;
      panel.style.removeProperty("--contact-rise");

    };
  }, []);
  const lastSticker = useRef({ x: 0, y: 0, time: -Infinity, index: -1 });
  const showSticker = (event) => {
    const tap = event.type === "click";
    const coarse = window.matchMedia("(pointer: coarse)").matches;
    const smallScreen = window.matchMedia("(max-width: 767px)").matches;
    const touchClick = event.nativeEvent?.pointerType === "touch";
    const touchMode = smallScreen || coarse || touchClick;
    if (tap ? !touchMode : touchMode || event.pointerType === "touch") return;

    const panel = event.currentTarget;
    const rect = panel.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;
    const now = performance.now();
    const previous = lastSticker.current;
    if (!tap && event.type === "pointermove" &&
        (now - previous.time < 100 || Math.hypot(x-previous.x,y-previous.y)<42)) return;

    // Stamp one block per interaction, keeping all previous stickers.
    // Avoid stacking repeated hover stamps on the same small area.
    if (!tap && Array.from(panel.querySelectorAll("[data-contact-sticker]")).some(node =>
      Math.hypot(parseFloat(node.style.left)*rect.width/100-x,parseFloat(node.style.top)*rect.height/100-y)<32
    )) return;
    let index = Math.floor(Math.random()*(previous.index<0?12:11));
    if (previous.index>=0 && index>=previous.index) index++;
    const sticker=document.createElement("span");
    sticker.className=styles.contactSticker;
    sticker.setAttribute("aria-hidden","true");
    sticker.dataset.contactSticker=tap?"tap":"hover";
    sticker.style.left=(x/Math.max(1,rect.width)*100)+"%";
    sticker.style.top=(y/Math.max(1,rect.height)*100)+"%";
    sticker.style.backgroundImage='url("'+base+'/stickers/contact-blocks.svg")';
    sticker.style.backgroundPosition=(index%4*100/3)+"% "+(Math.floor(index/4)*50)+"%";
    sticker.style.setProperty("--turn",(Math.random()*24-12)+"deg");
    panel.appendChild(sticker);
    lastSticker.current={x,y,time:now,index};
  };
  useEffect(() => {
    const el = track.current;
    if (!el) return;
    let timer;
    let frame = 0;
    const clear = () => {
      for (const item of el.children) item.style.removeProperty("--morph");
    };
    const scroll = () => {
      if (!window.matchMedia("(max-width: 767px)").matches) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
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
    <main id="home" className={styles.canvas} aria-label="Ria Choi Digital Solution Studio">
      <LandingHeader />
      <div className={styles.slideGroup}>
      <section ref={openingSlide} className={styles.introSection} aria-label="Studio introduction">
        <div ref={burstHost} className={styles.burstHost} data-mobile-hero>
          <GlassBurst host={burstHost} layer={burstLayer} tray={burstTray} barrier={introReveal} glowTarget={contact} launch={launchBurst} base={base} />
          <StudioShowreel onSmallest={launchBurst} />
          <div ref={burstTray} className={styles.burstTray} aria-hidden="true" />
          <canvas ref={burstLayer} className={styles.burstLayer} aria-hidden="true" />
        </div>
        <div ref={introReveal} className={styles.introReveal}>
        <div className={styles.introSurface}>
        <div className={styles.intro}>
        <GlassLogo src={base + "/new_logo_black.png"} />
        <div className={styles.introText}>
          <h1>Thoughtful Digital Solutions.</h1>
          <p>As a computer science student, I build professional websites from initial design to secure implementation, delivering engineering solutions tailored to your business.</p>
          <GlassCta href="#process">See How I Work</GlassCta>
        </div>
        </div>
        </div>
        </div>
      </section>
      <div ref={processSlide} className={styles.processSlide}>
      <section id="process" className={styles.processSection} aria-labelledby="process-heading">
        <div className={styles.processInner}>
          <div className={styles.processHeader}>
            <h2 id="process-heading">My professional<br />process.</h2>
            <div className={styles.processIntroduction}>
              <p>From understanding your business to building a secure website, I work with you at every step.</p>
              <GlassCta href="#work" className={styles.processLink+" "+styles.underlineCta}>About</GlassCta>
            </div>
          </div>
          <div className={styles.processBody}>
            <ol ref={processGrid} className={styles.processGrid}>
              {processSteps.map(({title,description},i) => (
                <li className={styles.processStep} key={title} style={{"--step-index":i}}>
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
      </div>
      <div ref={workSlide} className={styles.workSlide}>
      <section className={styles.hero} id="work" aria-labelledby="specialties-heading">
      <div className={styles.specialties}>
      <div className={styles.specialtiesHeader}>
        <h2 id="specialties-heading" className={styles.specialtiesTitle}>What I’m specialized in.</h2>
        <GlassCta href={base ? "https://riachoi-services.vercel.app/portfolio" : "/portfolio"} className={styles.underlineCta}>See My Work</GlassCta>
      </div>
      <div className={styles.viewport}>
      <div ref={track} className={styles.cards} role="region" aria-label="Services" tabIndex={0}>
        {cards.map(({file,label,shadow,description}) => (
          <figure className={styles.item} key={file} style={{"--card-shadow-rgb":shadow}}>
            <div className={styles.glass}>
              <img src={base + "/cards/" + file} alt={label + " animation"} draggable={false} onLoad={setCardShadow} />
            </div>
            <figcaption className={styles.caption}>
              <h3>{label}</h3>
              <p>{description}</p>
            </figcaption>
          </figure>
        ))}
      </div>
      </div>
      </div>
      </section>
      </div>
      </div>
      <FrequentlyAskedQuestions />
      <section ref={contact} id="contact" className={styles.contactSection} style={{"--contact-art":`url("${base}/contact-ribbons.jpg")`}} aria-label="Contact">
        <div className={styles.contactStage}>
        <div className={styles.contactFrame}>
        <div
          className={styles.contactPanel}
          onPointerEnter={showSticker}
          onPointerMove={showSticker}
          onClick={showSticker}
        >
          <a href="https://github.com/riiach" target="_blank" rel="noreferrer"><svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 1C4.13 1 1 4.21 1 8.18c0 3.14 1.96 5.81 4.69 6.79c.37.09.31-.17.31-.36v-1.25c-2.12.26-2.21-1.19-2.35-1.43c-.29-.5-.97-.63-.76-.87c.48-.26.98.06 1.55.93c.41.63 1.22.52 1.63.42c.09-.38.28-.71.54-.98c-2.2-.4-3.12-1.78-3.12-3.42c0-.8.25-1.53.76-2.12c-.32-.97.03-1.8.08-1.93c.91-.08 1.85.67 1.93.73c.52-.14 1.11-.22 1.77-.22s1.25.08 1.78.22c.18-.14 1.05-.78 1.9-.71c.05.12.39.94.09 1.9c.51.59.76 1.33.76 2.13c0 1.64-.92 3.02-3.13 3.42a2 2 0 0 1 .44.67c.1.25.15.52.15.79v1.81c.01.14 0 .29.23.29c2.77-.96 4.76-3.65 4.76-6.81c0-3.97-3.13-7.19-7-7.19Z"/></svg>riiach</a>
          <a href="mailto:riiachoii@gmail.com"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M22 8.608v8.142a3.25 3.25 0 0 1-3.066 3.245L18.75 20H5.25a3.25 3.25 0 0 1-3.245-3.066L2 16.75V8.608l9.652 5.056a.75.75 0 0 0 .696 0L22 8.608ZM5.25 4h13.5a3.25 3.25 0 0 1 3.234 2.924L12 12.154l-9.984-5.23a3.25 3.25 0 0 1 3.048-2.919L5.25 4h13.5h-13.5Z"/></svg>riiachoii@gmail.com</a>
          <a href="https://contra.com/ria_choi_wzmyovc8" target="_blank" rel="noreferrer"><ContraLogo />Ria Choi</a>
        </div>
        </div>
        </div>
      </section>
      <Footer plain art={<FooterGlassPile base={base} />} />
    </main>
  );
}
