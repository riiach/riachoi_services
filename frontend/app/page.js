"use client";
import { useEffect, useRef, useState } from "react";
import styles from "./home-glass.module.css";
import GlassLogo from "./glass-logo";
import GlassBurst, { FooterGlassPile } from "./glass-burst";
import Footer from "../components/layout/Footer";

const base = process.env.NEXT_PUBLIC_PAGES_BASE_PATH || "";
const cards = [
  { file: "ai.gif", label: "AI Implementation", shadow: "139, 102, 222" },
  { file: "rocket.gif", label: "Startups", shadow: "235, 139, 76" },
  { file: "cart-5000341.gif", label: "E-Commerce", shadow: "76, 175, 165" },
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
  { title: "Clear Communication", description: "I listen to you and take the time to understand your business." },
  { title: "Content & Layout", description: "I provide content and wireframes for your review before the design phase." },
  { title: "Design & Refinement", description: "I incorporate your feedback and refine the design together with you." },
  { title: "Development & Review", description: "I build and review your website with a solid foundation in architecture and security." },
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
  { question: "What do you need to get started?", answer: "A brief overview of your business, your goals, and any existing brand assets or reference websites is a great starting point. We can work through the remaining requirements together." },
  { question: "Will my website work on all devices?", answer: "I design responsive layouts for desktop, tablet, and mobile, and review the website across different screen sizes before delivery." },
  { question: "How long will my project take?", answer: "The timeline depends on the number of pages, features, and feedback rounds. We will agree on the scope and milestones before development begins." },
  { question: "Can I request changes to the design?", answer: "Yes. Feedback is part of my design process. We will agree on revision rounds and review the layout and design before moving into development." },
  { question: "Will I receive the source code?", answer: "Source code and handover requirements can be included in the project scope. We will also discuss how you can maintain and update the website after launch." },
  { question: "Can you help with hosting and deployment?", answer: "I can help plan the deployment and connect your domain. Hosting, domain registration, and any third-party service fees are discussed separately before the project starts." },
  { question: "Do you provide support after launch?", answer: "We can agree on a post-launch support period and discuss ongoing maintenance, updates, or additional features based on your needs." },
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
        // Exit early enough that the text is still visible below the video
        // and is not already behind the fixed header or rising intro surface.
        // Use the stable section scroll position instead of the moving text
        // crossing a threshold near the top of the screen.
        const vh = window.innerHeight;
        const scrolled = Math.max(0,-el.getBoundingClientRect().top);
        const headerBottom = document.querySelector("header[data-covered]")?.getBoundingClientRect().bottom || 0;
        const restingTop = heading.getBoundingClientRect().top + scrolled;
        const end = Math.max(48,Math.min(vh*.28,restingTop-headerBottom-32));
        const start = Math.min(24,end*.12);
        const exit = motion.matches ? 0 : Math.max(0,Math.min(1,(scrolled-start)/Math.max(1,end-start)));
        // Each line folds upward in sequence. Direct values avoid relying on
        // CSS arithmetic inside a 3D transform on mobile Safari.
        for (const [i,line] of Array.from(heading.querySelectorAll("[data-flip-line]")).entries()) {
          const progress = Math.max(0,Math.min(1,(exit-i*.1)/.8));
          const flip = progress*progress*(3-2*progress);
          line.style.setProperty("--exit-angle",(-95*flip)+"deg");
          line.style.setProperty("--exit-shift",(-72*flip)+"%");
          line.style.setProperty("--exit-opacity",String(Math.max(0,Math.min(1,(1-progress)*4))));
        }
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
      el.style.setProperty("--reel-travel", (motion.matches ? 0 : travelled+extraTop*ease)+"px");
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


      // The statement enters naturally after the video reaches its final size.
      const vh = window.innerHeight;
      const t = motion.matches ? 1 : Math.max(0, Math.min(1,(vh*.68-heading.getBoundingClientRect().top)/Math.max(1,vh*.35)));
      const flip = t*t*(3-2*t);
      el.style.setProperty("--flip-shift", ((flip-1)*105)+"%");
      el.style.setProperty("--flip-compression", (.2+.8*flip).toFixed(4));
      el.style.setProperty("--flip-opacity", Math.min(1,t*2.5).toFixed(4));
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
          <svg viewBox="0 0 72 72" aria-hidden="true"><path fill="currentColor" fillRule="evenodd" d="M36 0 C32 20 26 28 0 36 C26 44 32 52 36 72 C40 52 46 44 72 36 C46 28 40 20 36 0 Z M34 0 H38 V34 H72 V38 H38 V72 H34 V38 H0 V34 H34 Z"/></svg>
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
function useSectionSlides(introRef, processRef, workRef) {
  useEffect(() => {
    const intro = introRef.current, process = processRef.current, work = workRef.current;
    if (!intro || !process || !work) return;
    const root = document.documentElement;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const introSurface = intro.firstElementChild;
    const processSurface = process.firstElementChild;
    const links = [[introSurface,process],[processSurface,work]];
    let animation = 0, paint = 0, active = false, gate = false;
    let target = 0, lastWheel = -Infinity, lastTouch = -Infinity, lastNative = -Infinity;
    let touch = null, gesture = "", lastY = window.scrollY, quietTimer = 0;
    let savedBehavior = "", savedOverscroll = "";
    const viewportHeight = () => root.clientHeight || window.innerHeight;
    const bounds = () => links.map(([surface,slot]) => {
      const end = slot.getBoundingClientRect().top + window.scrollY;
      return {surface,start:Math.max(0,end-viewportHeight()),end};
    });
    const scrollTo = y => window.scrollTo({top:y,left:0,behavior:"instant"});
    const clamp = (x,a,b) => Math.max(a,Math.min(b,x));
    const pin = () => {
      paint = 0;
      const y = window.scrollY;
      for(const {surface,start,end} of bounds()) {
        const offset = motion.matches ? 0 : clamp(y-start,0,end-start);
        surface.style.setProperty("--slide-pin",offset+"px");
      }
    };
    const schedulePin = () => { if(!paint) paint=requestAnimationFrame(pin); };
    const restore = () => {
      root.style.scrollBehavior=savedBehavior;
      root.style.overscrollBehaviorY=savedOverscroll;
    };
    const unlock = () => {
      if(!gate || active || touch) return;
      gate=false; gesture="";
      clearTimeout(quietTimer);
      restore();
    };
    const checkQuiet = () => {
      clearTimeout(quietTimer);
      if(!gate || active || touch) return;
      const remaining=240-(performance.now()-Math.max(lastWheel,lastTouch,lastNative));
      if(remaining<=0) unlock();
      else quietTimer=window.setTimeout(checkQuiet,remaining+8);
    };
    const begin = (boundary,dir) => {
      if(active || gate || motion.matches) return false;
      active=true; gate=true;
      savedBehavior=root.style.scrollBehavior;
      savedOverscroll=root.style.overscrollBehaviorY;
      root.style.scrollBehavior="auto";
      root.style.overscrollBehaviorY="none";
      const from = dir>0 ? boundary.start : boundary.end;
      target = dir>0 ? boundary.end : boundary.start;
      scrollTo(from); pin();
      const started=performance.now();
      const step=now=>{
        if(!active) return;
        const t=clamp((now-started)/900,0,1);
        const eased=t*t*t*(t*(t*6-15)+10);
        scrollTo(from+(target-from)*eased);
        pin();
        if(t<1) animation=requestAnimationFrame(step);
        else {
          animation=0; active=false;
          scrollTo(target); pin(); lastY=target;
          checkQuiet();
        }
      };
      animation=requestAnimationFrame(step);
      return true;
    };
    const crossed = (y,delta) => {
      if(delta>0) return bounds().find(b=>y>=b.start-3 && y<b.end-3 || y<b.start && y+delta>=b.start);
      if(delta<0) return bounds().reverse().find(b=>y<=b.end+3 && y>b.start+3 || y>b.end && y+delta<=b.end);
      return null;
    };
    const editable = el => el instanceof Element && !!el.closest("input,textarea,select,[contenteditable=true]");
    const wheel = e => {
      if(motion.matches || e.ctrlKey || editable(e.target)) return;
      if(Math.abs(e.deltaX)>Math.abs(e.deltaY)) return;
      const now=performance.now();
      if(gate && !active && !touch && now-Math.max(lastWheel,lastTouch,lastNative)>240) unlock();
      lastWheel=now;
      if(gate) { if(e.cancelable)e.preventDefault(); checkQuiet(); return; }
      if(!e.deltaY) return;
      gesture="wheel";
      const delta=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?viewportHeight():1);
      const boundary=crossed(window.scrollY,delta);
      if(boundary && e.cancelable) {
        e.preventDefault();
        begin(boundary,Math.sign(delta));
      }
    };
    const touchStart=e=>{
      if(motion.matches || e.touches.length!==1 || editable(e.target) || e.target.closest?.("[data-block-grab]")) return;
      if(gate && !active) unlock();
      const p=e.touches[0];
      touch={x:p.clientX,y:p.clientY,lastY:p.clientY,horizontal:false};
      lastTouch=performance.now(); gesture="touch";
    };
    const touchMove=e=>{
      if(!touch || motion.matches || e.touches.length!==1) return;
      const p=e.touches[0],dx=p.clientX-touch.x,dy=p.clientY-touch.y;
      if(Math.abs(dx)>Math.abs(dy)*1.2 && Math.abs(dx)>8) touch.horizontal=true;
      if(touch.horizontal || e.target.closest?.("[data-block-grab]")) return;
      const delta=touch.lastY-p.clientY; touch.lastY=p.clientY;
      lastTouch=performance.now();
      if(gate) { if(e.cancelable)e.preventDefault(); return; }
      if(Math.abs(dy)<6) return;
      const boundary=crossed(window.scrollY,delta);
      if(boundary && e.cancelable) { e.preventDefault(); begin(boundary,Math.sign(delta)); }
    };
    const touchEnd=()=>{
      if(!touch)return;
      if(touch.horizontal) gesture="";
      touch=null; lastTouch=performance.now(); checkQuiet();
    };
    const onScroll=()=>{
      schedulePin();
      const y=window.scrollY, delta=y-lastY;
      if(active){ lastY=y; return; }
      if(gate){
        if(Math.abs(y-target)>2){ lastNative=performance.now(); scrollTo(target); }
        lastY=target; checkQuiet(); return;
      }
      // A native inertial scroll may already be underway before touchmove
      // becomes cancelable. Catch boundary crossing without skipping a slide.
      const recent=performance.now()-Math.max(lastWheel,lastTouch,lastNative)<350;
      if(!motion.matches && gesture && recent && Math.abs(delta)>1) {
        lastNative=performance.now();
        const boundary=crossed(lastY,delta);
        if(boundary){ begin(boundary,Math.sign(delta)); lastY=window.scrollY; return; }
      }
      lastY=y;
    };
    const cancel=()=>{
      cancelAnimationFrame(animation); animation=0;
      if(gate)restore();
      active=false;gate=false;touch=null;gesture="";
      clearTimeout(quietTimer);
      lastY=window.scrollY; pin();
    };
    // Keep anchor links and keyboard navigation native; do not fight a
    // deliberate jump to another section or a change of motion preference.
    const onClick=e=>{ if(e.target.closest?.("a[href^='#']")) cancel(); };
    const onKey=e=>{ if(["Tab","Home","End","PageUp","PageDown","ArrowUp","ArrowDown"," "].includes(e.key)) cancel(); };
    window.addEventListener("wheel",wheel,{passive:false});
    window.addEventListener("touchstart",touchStart,{passive:true});
    window.addEventListener("touchmove",touchMove,{passive:false});
    window.addEventListener("touchend",touchEnd,{passive:true});
    window.addEventListener("touchcancel",touchEnd,{passive:true});
    window.addEventListener("scroll",onScroll,{passive:true});
    window.addEventListener("resize",cancel);
    window.addEventListener("hashchange",cancel);
    window.addEventListener("click",onClick,true);
    window.addEventListener("keydown",onKey,true);
    motion.addEventListener("change",cancel);
    pin();
    return ()=>{
      cancel();cancelAnimationFrame(paint);
      for(const [surface] of links)surface.style.removeProperty("--slide-pin");
      window.removeEventListener("wheel",wheel);
      window.removeEventListener("touchstart",touchStart);
      window.removeEventListener("touchmove",touchMove);
      window.removeEventListener("touchend",touchEnd);
      window.removeEventListener("touchcancel",touchEnd);
      window.removeEventListener("scroll",onScroll);
      window.removeEventListener("resize",cancel);
      window.removeEventListener("hashchange",cancel);
      window.removeEventListener("click",onClick,true);
      window.removeEventListener("keydown",onKey,true);
      motion.removeEventListener("change",cancel);
    };
  },[introRef,processRef,workRef]);
}

export default function Home() {
  const track = useRef(null);
  const burstHost = useRef(null);
  const burstLayer = useRef(null);
  const burstTray = useRef(null);
  const launchBurst = useRef(null);
  const contact = useRef(null);
  const introReveal = useRef(null);
  const processGrid = useRef(null);
  const processSlide = useRef(null);
  const workSlide = useRef(null);
  useSectionSlides(introReveal,processSlide,workSlide);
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
    const el = introReveal.current;
    const firstSection = burstHost.current;
    if (!el || !firstSection) return;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const statement = firstSection.querySelector("#studio-statement-heading");
    // Scroll is the only animation clock. Begin after the real first
    // section's bottom is visible and its statement has finished flipping.
    // Both inputs are stable layout measurements, not the moving surface.
    let frame = 0;
    const update = () => {
      frame = 0;
      const vh = window.innerHeight;
      const overlap = Math.max(0,-parseFloat(getComputedStyle(el).marginTop)||0);
      const pastEnd = vh*.8-firstSection.getBoundingClientRect().bottom;
      const pastFlip = statement ? vh*.33-statement.getBoundingClientRect().top : pastEnd;
      const travel = reduced.matches ? 0 : Math.max(0,Math.min(overlap,Math.min(pastEnd,pastFlip)));
      el.style.setProperty("--intro-lift",travel+"px");
    };
    const schedule = () => { if (!frame) frame=requestAnimationFrame(update); };
    update();
    window.addEventListener("scroll",schedule,{passive:true});
    window.addEventListener("resize",schedule);
    reduced.addEventListener("change",schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll",schedule);
      window.removeEventListener("resize",schedule);
      reduced.removeEventListener("change",schedule);
      el.style.removeProperty("--intro-lift");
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
      // Use a bounded transform pin instead of relying on sticky ancestors.
      // The board has a continuous screen-space path from the lower edge
      // during FAQ exit to the center, in both scroll directions.
      const distance = Math.max(1, section.offsetHeight - stage.offsetHeight);
      const top = section.getBoundingClientRect().top;
      const vh = stage.clientHeight;
      const ph = panel.offsetHeight;
      const center = Math.max(0,(vh-ph)/2);
      const startOffset = Math.min(vh*.22,ph*.38);
      // Keep moving slowly through the pinned viewport rather than
      // stopping at its center. Retain clearance above the card at release.
      const endOffset = -Math.min(vh*.12,Math.max(0,center-36));
      const pinTravel = reduced.matches ? 0 : Math.max(0,Math.min(distance,-top));
      let rise = 0;
      if (!reduced.matches) {
        if (top >= 0) {
          const entry = Math.max(0,Math.min(1,1-top/Math.max(1,vh)));
          // Enter immediately when the section reaches the lower edge.
          const desiredTop = (vh+12)+(center+startOffset-vh-12)*entry;
          rise = desiredTop-top-center;
          if (top>vh) rise=12-center;
        } else {
          const progress = pinTravel/distance;
          rise = startOffset+(endOffset-startOffset)*progress;
        }
      }
      stage.style.setProperty("--contact-pin",pinTravel+"px");
      panel.style.setProperty("--contact-rise",rise+"px");
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    const observer = new ResizeObserver(schedule);
    observer.observe(section);
    observer.observe(stage);
    observer.observe(panel);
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
      panel.style.removeProperty("--contact-rise");
      stage.style.removeProperty("--contact-pin");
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
    <main id="home" className={styles.canvas} aria-label="Ria Choi Digital Solution Studio">
      <LandingHeader />
      <section className={styles.introSection} aria-label="Studio introduction">
        <div ref={burstHost} className={styles.burstHost}>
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
              <GlassCta href="#work" className={styles.processLink}>About</GlassCta>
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
        <GlassCta href={base ? "https://riachoi-services.vercel.app/portfolio" : "/portfolio"}>See My Work</GlassCta>
      </div>
      <div className={styles.viewport}>
      <div ref={track} className={styles.cards} role="region" aria-label="Services" tabIndex={0}>
        {cards.map(({file,label,shadow}) => (
          <figure className={styles.item} key={file} style={{"--card-shadow-rgb":shadow}}>
            <div className={styles.glass}>
              <img src={base + "/cards/" + file} alt={label + " animation"} draggable={false} onLoad={setCardShadow} />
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
      </div>
      <FrequentlyAskedQuestions />
      <section ref={contact} id="contact" className={styles.contactSection} aria-label="Contact">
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
          <a href="https://contra.com/ria_choi_wzmyovc8" target="_blank" rel="noreferrer"><svg viewBox="0 0 72 72" aria-hidden="true"><path fill="currentColor" fillRule="evenodd" d="M36 0 C32 20 26 28 0 36 C26 44 32 52 36 72 C40 52 46 44 72 36 C46 28 40 20 36 0 Z M34 0 H38 V34 H72 V38 H38 V72 H34 V38 H0 V34 H34 Z"/></svg>Ria Choi</a>
        </div>
        </div>
        </div>
      </section>
      <Footer plain art={<FooterGlassPile base={base} />} />
    </main>
  );
}
