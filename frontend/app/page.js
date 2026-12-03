"use client";
import { useEffect, useRef, useState } from "react";
import styles from "./home-glass.module.css";
import GlassLogo from "./glass-logo";
import Footer from "../components/layout/Footer";

const base = process.env.NEXT_PUBLIC_PAGES_BASE_PATH || "";
const cards = [
  { file: "ai.gif", label: "AI Implementation" },
  { file: "rocket.gif", label: "Startups" },
  { file: "cart-5000341.gif", label: "E-Commerce" },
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
        offset += Math.max(64, button.getBoundingClientRect().height + 1);
        return at;
      });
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

function StudioShowreel() {
  const runway = useRef(null);
  const player = useRef(null);
  const video = useRef(null);
  const [playing, setPlaying] = useState(false);
  const [muted, setMuted] = useState(true);
  const [ratio, setRatio] = useState(16/9);
  const [expanded, setExpanded] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);

  useEffect(() => {
    const el = runway.current, media = video.current;
    if (!el || !media) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mobile = window.matchMedia("(max-width:767px)");
    let frame = 0, inView = true, resume = false;
    const update = () => {
      frame = 0;
      const span = Math.max(1, el.offsetHeight - el.firstElementChild.offsetHeight);
      const progress = Math.max(0, Math.min(1, -el.getBoundingClientRect().top/span));
      const ease = progress*progress*(3-2*progress);
      const scale = motion.matches ? 1 : 1-(mobile.matches?.20:.38)*ease;
      el.style.setProperty("--reel-scale", scale.toFixed(4));
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    const playIfAllowed = () => {
      if (!motion.matches && inView) media.play().catch(() => {});
    };
    media.muted = true;
    playIfAllowed();
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      if (!inView && !document.fullscreenElement && !media.webkitDisplayingFullscreen) {
        resume = !media.paused;
        if (resume) media.pause();
      } else if (inView && resume) {
        resume = false;
        playIfAllowed();
      }
    });
    observer.observe(el);
    const onMotion = () => { if (motion.matches) media.pause(); schedule(); };
    const onFullscreen = () => setFullscreen(document.fullscreenElement === player.current);
    document.addEventListener("fullscreenchange", onFullscreen);
    window.addEventListener("scroll", schedule, {passive:true});
    window.addEventListener("resize", schedule);
    motion.addEventListener("change", onMotion);
    update();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      document.removeEventListener("fullscreenchange", onFullscreen);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      motion.removeEventListener("change", onMotion);
      media.pause();
    };
  }, []);

  useEffect(() => {
    if (!expanded) return;
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = e => { if (e.key === "Escape") setExpanded(false); };
    window.addEventListener("keydown", onKey);
    return () => { document.body.style.overflow = old; window.removeEventListener("keydown", onKey); };
  }, [expanded]);

  const togglePlay = () => {
    const el = video.current;
    if (!el) return;
    if (el.paused) el.play().catch(() => {});
    else el.pause();
  };
  const toggleSound = () => {
    const el = video.current;
    if (!el) return;
    el.muted = !el.muted;
    setMuted(el.muted);
  };
  const toggleFullscreen = async () => {
    const el = player.current, media = video.current;
    if (!el || !media) return;
    if (expanded) { setExpanded(false); return; }
    if (document.fullscreenElement === el) { await document.exitFullscreen(); return; }
    try {
      if (el.requestFullscreen && document.fullscreenEnabled) { await el.requestFullscreen(); return; }
      if (media.webkitEnterFullscreen) { media.webkitEnterFullscreen(); return; }
    } catch {}
    setExpanded(true);
  };
  return (
    <div ref={runway} className={styles.showreelRunway} aria-label="Studio showreel" style={{"--reel-ratio":ratio}}>
      <div className={styles.showreelStage}>
        <div ref={player} className={styles.showreelPlayer} data-expanded={expanded} data-paused={!playing}>
          <video
            ref={video}
            src={base + "/videos/Render.mp4"}
            muted={muted}
            playsInline
            loop
            preload="auto"
            onLoadedMetadata={e => { const v=e.currentTarget; if(v.videoWidth && v.videoHeight) setRatio(v.videoWidth/v.videoHeight); }}
            onPlay={() => setPlaying(true)}
            onPause={() => setPlaying(false)}
            onEnded={() => setPlaying(false)}
            aria-label="Ria Choi studio introduction video"
          />
          <div className={styles.showreelControls}>
            <button type="button" onClick={togglePlay} aria-label={playing?"Pause video":"Play video"} title={playing?"Pause":"Play"}>
              <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">{playing?<path d="M8 5h3v14H8zm5 0h3v14h-3z"/>:<path d="M9 5v14l11-7z"/>}</svg>
            </button>
            <button type="button" onClick={toggleSound} aria-label={muted?"Unmute video":"Mute video"} title={muted?"Unmute":"Mute"}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"/>{muted?<path d="m17 9 5 6m0-6-5 6"/>:<><path d="M16 9a4 4 0 0 1 0 6"/><path d="M19 6a8 8 0 0 1 0 12"/></>}</svg>
            </button>
            <button type="button" onClick={toggleFullscreen} aria-label={expanded||fullscreen?"Exit full screen":"Expand video"} title={expanded||fullscreen?"Exit full screen":"Full screen"}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{expanded||fullscreen?<path d="M9 3v6H3m12-6v6h6M3 15h6v6m6 0v-6h6"/>:<path d="M9 3H3v6m12-6h6v6M3 15v6h6m6 0h6v-6"/>}</svg>
            </button>
          </div>
        </div>
      </div>
    </div>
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
        <StudioShowreel />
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
              <a className={styles.processLink} href="#work"><span>About</span><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3.5 12.5 12.5 3.5 M4.5 3.5 H12.5 V11.5"/></svg></a>
            </div>
          </div>
          <div className={styles.processBody}>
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
      <h2 id="specialties-heading" className={styles.specialtiesTitle}>What I’m specialized in.</h2>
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
      <FrequentlyAskedQuestions />
      <section id="contact" className={styles.contactSection} aria-label="Contact">
        <div className={styles.contactPanel} onPointerMove={spark}>
          <a href="https://github.com/riiach" target="_blank" rel="noreferrer"><svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 1C4.13 1 1 4.21 1 8.18c0 3.14 1.96 5.81 4.69 6.79c.37.09.31-.17.31-.36v-1.25c-2.12.26-2.21-1.19-2.35-1.43c-.29-.5-.97-.63-.76-.87c.48-.26.98.06 1.55.93c.41.63 1.22.52 1.63.42c.09-.38.28-.71.54-.98c-2.2-.4-3.12-1.78-3.12-3.42c0-.8.25-1.53.76-2.12c-.32-.97.03-1.8.08-1.93c.91-.08 1.85.67 1.93.73c.52-.14 1.11-.22 1.77-.22s1.25.08 1.78.22c.18-.14 1.05-.78 1.9-.71c.05.12.39.94.09 1.9c.51.59.76 1.33.76 2.13c0 1.64-.92 3.02-3.13 3.42a2 2 0 0 1 .44.67c.1.25.15.52.15.79v1.81c.01.14 0 .29.23.29c2.77-.96 4.76-3.65 4.76-6.81c0-3.97-3.13-7.19-7-7.19Z"/></svg>riiach</a>
          <a href="mailto:riiachoii@gmail.com"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M22 8.608v8.142a3.25 3.25 0 0 1-3.066 3.245L18.75 20H5.25a3.25 3.25 0 0 1-3.245-3.066L2 16.75V8.608l9.652 5.056a.75.75 0 0 0 .696 0L22 8.608ZM5.25 4h13.5a3.25 3.25 0 0 1 3.234 2.924L12 12.154l-9.984-5.23a3.25 3.25 0 0 1 3.048-2.919L5.25 4h13.5h-13.5Z"/></svg>riiachoii@gmail.com</a>
          <a href="https://contra.com/ria_choi_wzmyovc8" target="_blank" rel="noreferrer"><svg viewBox="0 0 72 72" aria-hidden="true"><path fill="currentColor" fillRule="evenodd" d="M36 0 C32 20 26 28 0 36 C26 44 32 52 36 72 C40 52 46 44 72 36 C46 28 40 20 36 0 Z M34 0 H38 V34 H72 V38 H38 V72 H34 V38 H0 V34 H34 Z"/></svg>Ria Choi</a>
        </div>
      </section>
      <Footer plain />
    </main>
  );
}
