"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Expand, Minimize2, Move, Pencil, Highlighter, Sticker, X } from "lucide-react";
import styles from "./home-glass.module.css";
import GlassLogo from "./glass-logo";
import GlassBurst from "./glass-burst";
import Footer from "../components/layout/Footer";
import LandingHeader, { ContraLogo } from "../components/layout/LandingHeader";

const base = process.env.NEXT_PUBLIC_PAGES_BASE_PATH || "";
const cards = [
  { file: "ai.gif", label: "AI Implementation", description: "I build AI chatbots for your customers and design AI workflows for your team.", shadow: "139, 102, 222" },
  { file: "rocket.gif", label: "Startups", description: "I design clean landing pages that show who you are and what makes your brand different.", shadow: "235, 139, 76" },
  { file: "cart-5000341.gif", label: "E-Commerce", description: "I study how customers shop to design a secure checkout that helps more of them complete their purchase.", shadow: "76, 175, 165" },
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
  const manuallyPaused = useRef(false);

  useEffect(() => {
    const el = runway.current, media = video.current;
    if (!el || !media) return;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const mobile = window.matchMedia("(max-width:767px)");
    let frame = 0, inView = true, disposed = false;
    let retryTimer = 0, attempts = 0, pending = false;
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
      el.style.setProperty("--reel-radius", "0px");
      if (!burstSent && onSmallest.current && (progress === 1 || motion.matches)) {
        const frameBounds = player.getBoundingClientRect();
        const originBounds = el.getBoundingClientRect();
        burstSent = true;
        onSmallest.current({
          x: frameBounds.left + frameBounds.width / 2 - originBounds.left,
          y: frameBounds.top + frameBounds.height * .2 - originBounds.top
        }, frameBounds.width);
      }


      const headingTop = heading.getBoundingClientRect().top;
      const wasEntered = heading.dataset.reelEntry === "entered";
      const entered = headingTop < window.innerHeight * (wasEntered ? .94 : .8);
      heading.dataset.reelEntry = entered ? "entered" : "waiting";
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(update); };
    // Retry autoplay after media readiness and Safari lifecycle changes.
    // Never override a deliberate pause or reduced-motion preference.
    const allowed = () => !disposed && !motion.matches && inView &&
      !document.hidden && !manuallyPaused.current;
    const clearRetry = () => {
      clearTimeout(retryTimer);
      retryTimer = 0;
    };
    function retry() {
      if (!allowed() || retryTimer || attempts >= 4) return;
      retryTimer = window.setTimeout(() => {
        retryTimer = 0;
        playIfAllowed();
      }, 350 * (attempts + 1));
    }
    function playIfAllowed() {
      if (!allowed() || pending || !media.paused) return;
      media.defaultMuted = true;
      media.muted = true;
      media.playsInline = true;
      pending = true;
      attempts += 1;
      Promise.resolve(media.play()).then(() => {
        pending = false;
        if (!allowed()) {
          if (!disposed) media.pause();
          return;
        }
        attempts = 0;
        if (media.paused) retry();
      }).catch(() => {
        pending = false;
        retry();
      });
    }
    function resumePlayback() {
      attempts = 0;
      clearRetry();
      playIfAllowed();
    }
    function suspendPlayback() {
      clearRetry();
      media.pause();
    }
    function onUnexpectedPause() {
      if (allowed()) retry();
    }
    function onPlaying() {
      attempts = 0;
      clearRetry();
    }
    function onVisibility() {
      if (document.hidden) suspendPlayback();
      else resumePlayback();
    }
    media.defaultMuted = true;
    media.muted = true;
    media.playsInline = true;
    for (const event of ["loadedmetadata", "loadeddata", "canplay"]) {
      media.addEventListener(event, resumePlayback);
    }
    media.addEventListener("pause", onUnexpectedPause);
    media.addEventListener("playing", onPlaying);
    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pageshow", resumePlayback);
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting;
      if (!inView) suspendPlayback();
      else resumePlayback();
    });
    observer.observe(el);
    const onMotion = () => {
      if (motion.matches) suspendPlayback();
      else resumePlayback();
      schedule();
    };
    if (motion.matches) suspendPlayback();
    else resumePlayback();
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
      disposed = true;
      clearRetry();
      for (const event of ["loadedmetadata", "loadeddata", "canplay"]) {
        media.removeEventListener(event, resumePlayback);
      }
      media.removeEventListener("pause", onUnexpectedPause);
      media.removeEventListener("playing", onPlaying);
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pageshow", resumePlayback);
      media.pause();
    };
  }, [onSmallest]);

  const togglePlay = () => {
    const el = video.current;
    if (!el) return;
    if (el.paused) {
      manuallyPaused.current = false;
      el.play().catch(() => {});
    } else {
      manuallyPaused.current = true;
      el.pause();
    }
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
            autoPlay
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

// Only the Thoughtful → Process → Specialized boundaries consume a gesture.
// The earlier hero transition and later FAQ retain their normal scroll behavior.
const tools = [["pencil", Pencil], ["highlighter", Highlighter], ["sticker", Sticker], ["tape", null], ["note", null]];
const inkPalettes = {
  pencil: [
    ["Black","#28252c"], ["Soft red","#dd7479"], ["Soft blue","#648fc7"],
    ["Orange","#e28c4c"], ["Green","#599769"],
  ],
  highlighter: [
    ["Yellow","#ffd952"], ["Pink","#f87ca9"], ["Sky blue","#65cdec"],
    ["Mint","#67d997"], ["Lavender","#ac91f2"],
  ],
};
const legacyNoteStyles = Array.from({length:30}, (_, index) => {
  const id = index + 1;
  const extension = id === 2 ? ".png" : ".svg";
  return {id, src:base + "/stickers/note-" + String(id).padStart(2,"0") + extension};
});
const postits = Array.from({length:9}, (_, index) => {
  const number = index + 1;
  return {id:"postit-" + number,label:"Note design " + number,
    src:base + "/stickers/postit-" + String(number).padStart(2,"0") + ".png"};
});
const notesById = new Map([...legacyNoteStyles,...postits].map(note => [note.id,note]));
const pickerTools = new Set(["pencil", "highlighter", "sticker", "tape", "note"]);
const isDrawing = type => type === "pencil" || type === "highlighter";
function makeStickerGroup(prefix, label, count) {
  return Array.from({length:count}, (_, index) => {
    const number = index + 1;
    return {
      id: prefix === "tape" ? number : prefix + "-" + number,
      label: label + " " + number,
      src: base + "/stickers/" + prefix + "-" + String(number).padStart(2,"0") + ".svg",
    };
  });
}
const geometricStickers = makeStickerGroup("outline", "Geometric sticker", 25);
const tapeStickers = makeStickerGroup("tape", "Tape", 16);
const stickersById = new Map([...geometricStickers,...tapeStickers].map(sticker => [sticker.id,sticker]));
const artworkPickers = {
  sticker: { label:"Stickers", choices:geometricStickers.slice(0,16) },
  tape: { label:"Tape designs", choices:tapeStickers },
  note: { label:"Note designs", choices:postits },
};
const storageKey = "studio-guestbook-v1";
const canvasSize = {width:4480, height:2640};
const initialCamera = {x:0,y:0,zoom:1};
const clamp = (value,min,max) => Math.max(min,Math.min(max,value));

function restoreCanvasEntry(entry) {
  if (entry.space === "world") return entry;
  return {
    ...entry, space:"world",
    x:entry.x * canvasSize.width / 100,
    y:entry.y * canvasSize.height / 100,
    ...(isDrawing(entry.type) && {points:entry.points.map(([x,y]) =>
      [x * canvasSize.width / 100,y * canvasSize.height / 100])}),
  };
}

function Guestbook() {
  const [entries, setEntries] = useState([]);
  const [name, setName] = useState("User1");
  const [ownerId, setOwnerId] = useState(null);
  const [loaded, setLoaded] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [tool, setTool] = useState(null);
  const [picker, setPicker] = useState(null);
  const [artwork, setArtwork] = useState({
    sticker:geometricStickers[0].id, tape:tapeStickers[0].id, note:postits[0].id,
  });
  const [ink, setInk] = useState({pencil:0,highlighter:0});
  const [selected, setSelected] = useState(null);
  const [draft, setDraft] = useState(null);
  const [fresh, setFresh] = useState(new Set());
  const [editing, setEditing] = useState(false);
  const [editingNote, setEditingNote] = useState(false);
  const dialog = useRef(null);
  const toolButtons = useRef({});
  const gesture = useRef(null);
  const pointers = useRef(new Map());
  const camera = useRef(initialCamera);
  const [view, setView] = useState(initialCamera);
  const viewport = useRef(null);
  const revealed = useRef(false);
  const expand = useRef(null);
  const boardRef = useRef(null);
  const placeholder = useRef(null);
  const origin = useRef(null);
  const morph = useRef(null);
  const closing = useRef(false);

  useEffect(() => {
    let saved;
    try { saved = JSON.parse(localStorage.getItem(storageKey)); } catch {}
    const visitorId = typeof saved?.ownerId === "string" && saved.ownerId ? saved.ownerId : crypto.randomUUID();
    const visitorName = typeof saved?.name === "string" && saved.name.trim() ? saved.name : "User1";
    setOwnerId(visitorId);
    setName(visitorName);
    if (Array.isArray(saved?.entries)) {
      setEntries(saved.entries.filter(entry => entry && Number.isFinite(entry.x) && Number.isFinite(entry.y) &&
        (!isDrawing(entry.type) || Array.isArray(entry.points))).map(entry => {
          const restored = restoreCanvasEntry(entry);
          return {
            ...restored,
            ownerId:entry.ownerId ?? visitorId,
            authorName:entry.authorName ?? (entry.ownerId && entry.ownerId !== visitorId ? "Guest" : visitorName),
          };
        }));
    }
    setLoaded(true);
  }, []);

  useEffect(() => {
    if (!loaded) return;
    try { localStorage.setItem(storageKey, JSON.stringify({entries, name, ownerId})); } catch {}
  }, [entries, name, ownerId, loaded]);

  function updateCamera(next) {
    const frame = viewport.current;
    const limitX = Math.max(0,(canvasSize.width * next.zoom - (frame?.clientWidth || 0)) / 2);
    const limitY = Math.max(0,(canvasSize.height * next.zoom - (frame?.clientHeight || 0)) / 2);
    camera.current = {...next,x:clamp(next.x,-limitX,limitX),y:clamp(next.y,-limitY,limitY)};
    setView(camera.current);
  }

  function zoomAt(nextZoom, anchor, destination = anchor) {
    const box = viewport.current.getBoundingClientRect();
    const center = {x:box.left + box.width / 2,y:box.top + box.height / 2};
    const previous = camera.current;
    const zoom = clamp(nextZoom,.5,3);
    const ratio = zoom / previous.zoom;
    updateCamera({
      zoom,
      x:destination.x - center.x - (anchor.x - center.x - previous.x) * ratio,
      y:destination.y - center.y - (anchor.y - center.y - previous.y) * ratio,
    });
  }

  useEffect(() => {
    const frame = viewport.current;
    if (!expanded || tool || !frame) return;
    const wheel = event => {
      if (event.target.closest("form,textarea")) return;
      event.preventDefault();
      const delta = event.deltaY * (event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? frame.clientHeight : 1);
      zoomAt(camera.current.zoom * Math.exp(-delta * .0015),{x:event.clientX,y:event.clientY});
    };
    frame.addEventListener("wheel",wheel,{passive:false});
    return () => frame.removeEventListener("wheel",wheel);
  }, [expanded, tool]);

  function stopMorph() {
    const current = morph.current;
    morph.current = null;
    if (current) {
      current.animation.onfinish = null;
      current.animation.cancel();
    }
  }

  function animateFrame(modal, from, to, duration, easing, finish) {
    const base = modal.getBoundingClientRect();
    const frame = rect => ({
      width: rect.width + "px",
      height: rect.height + "px",
      transform: "translate(" + (rect.left + rect.width / 2 - base.left - base.width / 2) + "px," +
        (rect.top + rect.height / 2 - base.top - base.height / 2) + "px)",
    });
    const animation = modal.animate([frame(from), frame(to)], { duration, easing, fill: "both" });
    morph.current = { animation };
    animation.onfinish = () => {
      if (morph.current?.animation !== animation) return;
      morph.current = null;
      animation.onfinish = null;
      finish();
      animation.cancel();
    };
  }

  function openCanvas() {
    if (expanded || !boardRef.current) return;
    origin.current = boardRef.current.getBoundingClientRect();
    closing.current = false;
    updateCamera(initialCamera);
    setExpanded(true);
  }

  useLayoutEffect(() => {
    if (!expanded) return;
    const modal = dialog.current;
    if (!modal.open) modal.showModal();
    if (origin.current && modal.animate &&
        !window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      modal.dataset.morph = "opening";
      animateFrame(modal, origin.current, modal.getBoundingClientRect(), 540, "cubic-bezier(.22,1,.36,1)", () => {
        delete modal.dataset.morph;
      });
    }
    return () => {
      stopMorph();
      delete modal.dataset.morph;
    };
  }, [expanded]);

  function closeCanvas() {
    const modal = dialog.current;
    if (!modal?.open || closing.current) return;
    if (!placeholder.current || !modal.animate ||
        window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      modal.close();
      return;
    }
    closing.current = true;
    updateCamera(initialCamera);
    const start = modal.getBoundingClientRect();
    const target = placeholder.current.getBoundingClientRect();
    stopMorph();
    modal.dataset.morph = "closing";
    animateFrame(modal, start, target, 420, "cubic-bezier(.4,0,.2,1)", () => {
      modal.close();
      delete modal.dataset.morph;
    });
  }

  function select(id) {
    setSelected(id);
    setEditing(false);
    setEditingNote(false);
  }

  function chooseTool(value) {
    const openPicker = pickerTools.has(value) && picker !== value;
    setPicker(openPicker ? value : null);
    setTool(openPicker || value !== tool ? value : null);
    select(null);
  }

  function finishPicking() {
    setPicker(null);
    toolButtons.current[picker]?.focus({preventScroll:true});
  }

  function add(entry) {
    const id = crypto.randomUUID();
    setEntries(current => [...current, {...entry, id, space:"world", ownerId, authorName:name}]);
    setFresh(current => new Set(current).add(id));
    select(entry.type === "note" || !revealed.current ? id : null);
    if (entry.type === "note") setEditingNote(true);
    revealed.current = true;
  }

  function position(surface, pointer) {
    const box = surface.getBoundingClientRect();
    return [
      clamp((pointer.x - box.left) * canvasSize.width / box.width,0,canvasSize.width),
      clamp((pointer.y - box.top) * canvasSize.height / box.height,0,canvasSize.height),
    ];
  }

  function tapeEntry(startPoint, endPoint) {
    const [x,y] = startPoint;
    const dx = endPoint[0] - x;
    const dy = endPoint[1] - y;
    const distance = Math.hypot(dx,dy);
    if (distance < 5) return {type:"tape",x,y,stickerId:artwork.tape,width:88,angle:0};
    const width = Math.min(560,distance);
    return {type:"tape",x:x + dx * width / (2 * distance),y:y + dy * width / (2 * distance),
      stickerId:artwork.tape,width,angle:Math.atan2(dy,dx) * 180 / Math.PI};
  }

  function start(event) {
    if (!loaded || event.button !== 0 || event.target.closest("form,a,textarea")) return;
    const surface = event.currentTarget;
    const point = {x:event.clientX,y:event.clientY};
    if (gesture.current) {
      if (expanded && !tool && event.pointerType === "touch" && pointers.current.size === 1) {
        pointers.current.set(event.pointerId,point);
        surface.setPointerCapture(event.pointerId);
      }
      return;
    }
    const onMark = Boolean(event.target.closest("button,[role=button]"));
    const onDrawing = Boolean(event.target.closest("[data-drawing]")) && isDrawing(tool);
    if (onMark && !onDrawing && event.pointerType !== "touch") return;
    if (!tool && !expanded) return;
    if (picker) {
      setPicker(null);
      return;
    }
    const startPoint = position(surface,point);
    const touch = event.pointerType === "touch";
    const mode = onDrawing ? "draw" : onMark || !tool ? "pan" : isDrawing(tool) ? "draw" : tool === "tape" ? "tape" : "stamp";
    gesture.current = {id:event.pointerId,mode,startPoint,point,moved:false,touch,onMark};
    pointers.current.set(event.pointerId,point);
    if (!onMark) {
      select(null);
      surface.setPointerCapture(event.pointerId);
    }
    if (mode === "draw") {
      const [x,y] = startPoint;
      const entry = {type:tool,ink:ink[tool],x,y,points:[[x,y],[x + .5,y]]};
      gesture.current.entry = entry;
      if (!onMark) setDraft(entry);
    }
  }

  function move(event) {
    const current = gesture.current;
    const previous = pointers.current.get(event.pointerId);
    if (!current || !previous) return;
    const point = {x:event.clientX,y:event.clientY};
    const other = [...pointers.current].find(([id]) => id !== event.pointerId)?.[1];
    pointers.current.set(event.pointerId,point);

    if (other) {
      const before = Math.hypot(previous.x-other.x,previous.y-other.y);
      const after = Math.hypot(point.x-other.x,point.y-other.y);
      if (before > 1) {
        current.moved = true;
        zoomAt(camera.current.zoom * after / before,
          {x:(previous.x+other.x)/2,y:(previous.y+other.y)/2},
          {x:(point.x+other.x)/2,y:(point.y+other.y)/2});
      }
      return;
    }
    if (!current.moved && Math.hypot(point.x-current.point.x,point.y-current.point.y) >= 7) {
      current.moved = true;
      if (current.onMark) event.currentTarget.setPointerCapture(event.pointerId);
    }
    const end = position(event.currentTarget,point);
    if (current.mode === "draw") {
      if (current.onMark && !current.moved) return;
      const samples = current.entry.points;
      const [lastX,lastY] = samples[samples.length - 1];
      if (Math.hypot(end[0] - lastX,end[1] - lastY) * camera.current.zoom < 1.4) return;
      samples.push(end);
      setDraft({...current.entry});
    } else if (current.mode === "tape" && current.moved) {
      setDraft(tapeEntry(current.startPoint,end));
    } else if (current.moved && (current.mode === "pan" || (current.mode === "stamp" && current.touch))) {
      const anchor = current.panPoint || current.point;
      updateCamera({...camera.current,x:camera.current.x + point.x-anchor.x,y:camera.current.y + point.y-anchor.y});
      current.panPoint = point;
    }
  }

  function finish(event) {
    const current = gesture.current;
    if (!current || !pointers.current.delete(event.pointerId)) return;
    if (pointers.current.size) {
      const [id,point] = pointers.current.entries().next().value;
      Object.assign(current,{id,point,panPoint:point,moved:true});
      return;
    }
    gesture.current = null;
    setDraft(null);
    if (event.type !== "pointerup") return;
    if (current.mode === "draw") {
      if (current.onMark && !current.moved) return;
      const end = position(event.currentTarget,{x:event.clientX,y:event.clientY});
      const samples = current.entry.points;
      const [lastX,lastY] = samples[samples.length - 1];
      if (Math.hypot(end[0] - lastX,end[1] - lastY) * camera.current.zoom >= 1) samples.push(end);
      add(current.entry);
    } else if (current.mode === "tape") {
      add(tapeEntry(current.startPoint,position(event.currentTarget,{x:event.clientX,y:event.clientY})));
    } else if (current.mode === "stamp" && !current.moved) {
      const [x,y] = current.startPoint;
      if (tool === "note") add({type:tool,x,y,noteId:artwork.note,text:""});
      else add({type:tool,x,y,stickerId:artwork[tool]});
    }
  }

  function renderTape(entry) {
    const asset = stickersById.get(entry.stickerId);
    return <span className={styles.guestbookTapeStrip} aria-hidden="true" style={{
      width:entry.width, transform:"rotate(" + entry.angle + "deg)",backgroundImage:`url("${asset.src}")`,
    }} />;
  }

  function renderStroke(entry, interactive = false) {
    const samples = entry.points;
    if (!samples.length) return null;
    let path = "M" + samples[0].join(",");
    for (let index = 1; index < samples.length - 1; index++) {
      const [x,y] = samples[index];
      const [nextX,nextY] = samples[index + 1];
      path += ` Q${x},${y} ${(x + nextX) / 2},${(y + nextY) / 2}`;
    }
    path += " L" + samples[samples.length - 1].join(",");
    const palette = inkPalettes[entry.type];
    const color = (palette[entry.ink] || palette[0])[1];
    return <>
      {entry.type === "highlighter"
        ? <path className={styles.guestbookHighlighter} stroke={color} d={path} vectorEffect="non-scaling-stroke" />
        : <>
          <path className={styles.guestbookPencilBase} stroke={color} d={path} vectorEffect="non-scaling-stroke" />
          <path className={styles.guestbookPencilGrain} stroke={color} d={path} vectorEffect="non-scaling-stroke" />
        </>}
      {interactive && <path className={styles.guestbookStrokeHit} d={path} vectorEffect="non-scaling-stroke" />}
    </>;
  }

  function board() {
    const active = entries.find(entry => entry.id === selected);
    const artworkPicker = artworkPickers[picker];
    const frame = viewport.current;
    const visible = {
      left:canvasSize.width / 2 - (view.x + (frame?.clientWidth || 320) / 2) / view.zoom,
      top:canvasSize.height / 2 - (view.y + (frame?.clientHeight || 240) / 2) / view.zoom,
      width:(frame?.clientWidth || 320) / view.zoom,
      height:(frame?.clientHeight || 240) / view.zoom,
    };
    const ownsActive = Boolean(active && ownerId && active.ownerId === ownerId);
    let right = active?.x;
    let top = active?.y;
    if (active && isDrawing(active.type)) {
      for (const [x,y] of active.points) {
        right = Math.max(right,x);
        top = Math.min(top,y);
      }
    } else if (active?.type === "tape" && active.width) {
      const angle = active.angle * Math.PI / 180;
      right += (Math.abs(Math.cos(angle)) * active.width + Math.abs(Math.sin(angle)) * 28) / 2;
      top -= (Math.abs(Math.sin(angle)) * active.width + Math.abs(Math.cos(angle)) * 28) / 2;
    } else if (active) {
      right += active.type === "note" ? 56 : 44;
      top -= active.type === "note" ? 49 : 24;
    }
    const labelInset = Math.min(visible.width / 2,(ownsActive ? 150 : 92) / view.zoom);
    return <div ref={boardRef} className={styles.guestbookBoard} data-expanded={expanded}>
      <div ref={viewport} className={styles.guestbookViewport}>
      <div className={styles.guestbookSurface} data-tool={tool} style={{
        width:canvasSize.width,height:canvasSize.height,
        transform:`translate(calc(-50% + ${view.x}px),calc(-50% + ${view.y}px)) scale(${view.zoom})`,
      }} onPointerDown={start} onPointerMove={move}
        onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish} aria-label="Guestbook canvas">
        <svg className={styles.guestbookDrawing} viewBox={`0 0 ${canvasSize.width} ${canvasSize.height}`} preserveAspectRatio="none" aria-label="Canvas drawings">
          {entries.filter(entry => isDrawing(entry.type)).map(entry =>
            <g key={entry.id} className={styles.guestbookStroke} data-drawing data-fresh={fresh.has(entry.id)}
              role="button" tabIndex={0} aria-label="Show drawing author"
              onClick={() => select(entry.id)}
              onKeyDown={event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); select(entry.id); } }}>
              {renderStroke(entry,true)}
            </g>)}
          {draft && isDrawing(draft.type) && renderStroke(draft)}
        </svg>
        {draft?.type === "tape" && <div className={styles.guestbookTapeDraft} style={{left:draft.x,top:draft.y}}>{renderTape(draft)}</div>}
        {entries.filter(entry => !isDrawing(entry.type)).map(entry => {
          const sticker = entry.type === "sticker" || entry.type === "tape" ? stickersById.get(entry.stickerId) : null;
          const note = entry.type === "note" ? notesById.get(entry.noteId) : null;
          const inline = entry.type === "note" && editingNote && entry.id === selected &&
            ownerId && entry.ownerId === ownerId;
          const Mark = inline ? "div" : "button";
          return <Mark type={inline ? undefined : "button"} key={entry.id} className={styles.guestbookMark} data-kind={entry.type}
            data-designed-note={note ? true : undefined} data-tape-strip={entry.width ? true : undefined}
            data-fresh={fresh.has(entry.id)} style={{left:entry.x,top:entry.y}}
            aria-label={inline ? undefined : entry.type === "note" ? entry.text || "Guestbook note" : "Show " + entry.type + " author"}
            onClick={inline ? undefined : () => select(entry.id)}>
            {entry.type === "tape" && entry.width && sticker ? renderTape(entry)
              : sticker ? <img className={styles.guestbookStickerArt} src={sticker.src} alt="" draggable={false} />
              : entry.type === "note" ? <>
                {note ? <img className={styles.guestbookNoteArt} src={note.src} alt="" draggable={false} />
                  : <span className={styles.guestbookLegacyNote} aria-hidden="true" />}
                {inline ? <textarea className={styles.guestbookNoteText} aria-label="Guestbook note"
                  placeholder="Leave a note…" maxLength={120} value={entry.text || ""} autoFocus
                  onBlur={() => setEditingNote(false)}
                  onChange={event => {
                    const text = event.target.value;
                    setEntries(current => current.map(item => item.id === entry.id && item.ownerId === ownerId ? {...item,text} : item));
                  }} /> : entry.text && <span className={styles.guestbookNoteText}>{entry.text}</span>}
              </> : <span>{entry.type === "sticker" ? "✦" : entry.text}</span>}
          </Mark>;
        })}
        <div className={styles.guestbookContacts} aria-label="Contact links">
          <a href="https://github.com/riiach" target="_blank" rel="noreferrer" aria-label="GitHub"><svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M8 1C4.13 1 1 4.21 1 8.18c0 3.14 1.96 5.81 4.69 6.79c.37.09.31-.17.31-.36v-1.25c-2.12.26-2.21-1.19-2.35-1.43c-.29-.5-.97-.63-.76-.87c.48-.26.98.06 1.55.93c.41.63 1.22.52 1.63.42c.09-.38.28-.71.54-.98c-2.2-.4-3.12-1.78-3.12-3.42c0-.8.25-1.53.76-2.12c-.32-.97.03-1.8.08-1.93c.91-.08 1.85.67 1.93.73c.52-.14 1.11-.22 1.77-.22s1.25.08 1.78.22c.18-.14 1.05-.78 1.9-.71c.05.12.39.94.09 1.9c.51.59.76 1.33.76 2.13c0 1.64-.92 3.02-3.13 3.42a2 2 0 0 1 .44.67c.1.25.15.52.15.79v1.81c.01.14 0 .29.23.29c2.77-.96 4.76-3.65 4.76-6.81c0-3.97-3.13-7.19-7-7.19Z"/></svg> <span>riiach</span></a>
          <a href="mailto:riiachoii@gmail.com" aria-label="Email"><svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M22 8.608v8.142a3.25 3.25 0 0 1-3.066 3.245L18.75 20H5.25a3.25 3.25 0 0 1-3.245-3.066L2 16.75V8.608l9.652 5.056a.75.75 0 0 0 .696 0L22 8.608ZM5.25 4h13.5a3.25 3.25 0 0 1 3.234 2.924L12 12.154l-9.984-5.23a3.25 3.25 0 0 1 3.048-2.919L5.25 4h13.5h-13.5Z"/></svg> <span>riiachoii@gmail.com</span></a>
          <a href="https://contra.com/ria_choi_wzmyovc8" target="_blank" rel="noreferrer"><ContraLogo /> <span>Ria Choi</span></a>
        </div>
        {active && <form className={styles.guestbookBubble} style={{
          left:clamp(right,visible.left+labelInset,visible.left+visible.width-6 / view.zoom),
          top:clamp(top,visible.top+Math.min(visible.height,42 / view.zoom),visible.top+visible.height),
        }} onSubmit={event => { event.preventDefault(); setEditing(false); }}>
          <div className={styles.guestbookAuthor}>
            {ownsActive && editing ? <input aria-label="Display name" maxLength={24} defaultValue={name} autoFocus
              onBlur={event => {
                const next = event.target.value.trim() || "User1";
                setName(next);
                setEntries(current => current.map(entry => entry.ownerId === ownerId ? {...entry,authorName:next} : entry));
                setEditing(false);
              }} onKeyDown={event => { if (event.key === "Enter") { event.preventDefault(); event.currentTarget.blur(); } }} />
              : ownsActive ? <button type="button" className={styles.guestbookAuthorName} aria-label="Edit display name"
                onClick={() => setEditing(true)}>{active.authorName}</button> : <span>{active.authorName}</span>}
            {ownsActive && active.type === "note" && <button type="button" aria-label="Edit note"
              onClick={() => setEditingNote(true)}><Pencil size={14} /></button>}
            {ownsActive && <button type="button" aria-label={"Delete " + active.type}
              onClick={() => {
                setEntries(current => current.filter(entry => entry.id !== active.id || entry.ownerId !== ownerId));
                setFresh(current => { const next = new Set(current); next.delete(active.id); return next; });
                select(null);
              }}><X size={15} /></button>}
          </div>
        </form>}
      </div>
      </div>
      <div className={styles.guestbookExpandShell}>
      <button type="button" className={styles.guestbookExpand} ref={expanded ? null : expand}
        aria-label={expanded ? "Close expanded guestbook" : "Expand guestbook"}
        onClick={() => expanded ? closeCanvas() : openCanvas()}>{expanded ? <Minimize2 size={19} strokeWidth={1.8} /> : <Expand size={19} strokeWidth={1.8} />}</button>
      </div>
      {artworkPicker && <div className={styles.guestbookStickerPicker} role="group" aria-label={artworkPicker.label}>
        <div className={styles.guestbookStickerGrid}>
          {artworkPicker.choices.map(item => <button key={item.id} type="button" aria-label={item.label}
            aria-pressed={artwork[picker] === item.id} onClick={() => {
              setArtwork(current => ({...current,[picker]:item.id}));
              finishPicking();
            }}>
            <img src={item.src} alt="" draggable={false} />
          </button>)}
        </div>
      </div>}
      {inkPalettes[picker] && <div className={styles.guestbookStickerPicker} role="group" aria-label={picker + " colors"}>
        <div className={styles.guestbookInkPicker}>
          {inkPalettes[picker].map(([label,color],index) => <button key={label} type="button" aria-label={label} title={label}
            aria-pressed={ink[picker] === index} onClick={() => {
              setInk(current => ({...current,[picker]:index}));
              finishPicking();
            }}>
            <span className={styles.guestbookInkSwatch} style={{backgroundColor:color}} aria-hidden="true" />
          </button>)}
        </div>
      </div>}
      <div className={styles.guestbookToolbar} role="group" aria-label="Guestbook tools">
        {expanded && <button type="button" aria-label="Pan canvas" title="Pan or zoom the canvas" aria-pressed={!tool} onClick={() => chooseTool(null)}><Move size={19} strokeWidth={1.8} /></button>}
        {tools.map(([value,Icon]) => <button key={value} type="button" title={value} aria-label={value}
          ref={node => { toolButtons.current[value] = node; }} aria-pressed={tool === value}
          aria-expanded={pickerTools.has(value) ? picker === value : undefined}
          onClick={() => chooseTool(value)}>
          {Icon ? <Icon size={19} strokeWidth={1.8} /> : <img className={styles.guestbookStickerIcon}
            src={artworkPickers[value].choices[0].src} alt="" draggable={false} />}
        </button>)}
      </div>
    </div>;
  }

  return <>
    {expanded ? <div ref={placeholder} className={styles.guestbookPlaceholder} aria-hidden="true" /> : board()}
    <dialog ref={dialog} className={styles.guestbookDialog} aria-label="Expanded guestbook"
      onCancel={event => { event.preventDefault(); closeCanvas(); }}
      onClose={() => { stopMorph(); closing.current = false; gesture.current = null; pointers.current.clear();
        setDraft(null); setExpanded(false); updateCamera(initialCamera); chooseTool(null); requestAnimationFrame(() => expand.current?.focus()); }}>
      {expanded && board()}
    </dialog>
  </>;
}

export default function Home() {
  useLayoutEffect(() => {
    const previous = history.scrollRestoration;
    history.scrollRestoration = "manual";
    if (!window.location.hash && window.scrollY !== 0) {
      window.scrollTo({top:0, behavior:"instant"});
    }
    return () => { history.scrollRestoration = previous; };
  }, []);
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
      contact.current.previousElementSibling, contact.current.nextElementSibling].filter(Boolean);
    const grid = processGrid.current;
    const serviceCards = Array.from(track.current?.children ?? []);
    const targets = [...sections, grid, ...serviceCards].filter(Boolean);
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        const key = entry.target === grid || serviceCards.includes(entry.target) ? "reveal" : "slide";
        if (entry.isIntersecting) {
          entry.target.dataset[key] = "entered";
        } else if (entry.boundingClientRect.top >= (entry.rootBounds?.bottom ?? window.innerHeight)) {
          // Re-arm only after the target moves back below the entry threshold.
          entry.target.dataset[key] = "waiting";
        }
      }
    }, {rootMargin:"0px 0px -8% 0px"});
    targets.forEach(target => observer.observe(target));
    return () => {
      observer.disconnect();
      sections.forEach(section => delete section.dataset.slide);
      if (grid) delete grid.dataset.reveal;
      serviceCards.forEach(card => delete card.dataset.reveal);
    };
  }, []);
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
      <LandingHeader home />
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
          <GlassCta href="#process">See how I work</GlassCta>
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
        <GlassCta href={base ? "https://riachoi-services.vercel.app/portfolio" : "/portfolio"} className={styles.underlineCta}>See my work</GlassCta>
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
        <Guestbook />
      </section>
      <Footer plain />
    </main>
  );
}
