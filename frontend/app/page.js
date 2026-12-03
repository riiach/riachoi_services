"use client";

import { useEffect, useRef, useId } from "react";
import Link from "next/link";
import Matter from "matter-js";
import styles from "./daisy-home.module.css";

const nav = [
  ["About", "/about"], ["Portfolio", "/portfolio"], ["Work", "/work"], ["Blog", "/blog"],
];
const shapes = ["daisy", "ring", "clover", "square", "spark", "capsule", "daisy", "wave", "round", "clover", "diamond", "spark", "daisy", "ring"];
const processSteps = [
  {
    "title": "Clear Communication",
    "description": "I listen to you and take the time to understand your business."
  },
  {
    "title": "Content & Layout",
    "description": "I provide content and wireframes for your review before the design phase."
  },
  {
    "title": "Design & Refinement",
    "description": "I incorporate your feedback and refine the design together with you."
  },
  {
    "title": "Development & Review",
    "description": "I build and review your website with a solid foundation in architecture and security."
  }
];
const faqItems = [
  {
    "question": "What do you need to get started?",
    "answer": "A brief overview of your business, your goals, and any existing brand assets or reference websites is a great starting point. We can work through the remaining requirements together."
  },
  {
    "question": "Will my website work on all devices?",
    "answer": "I design responsive layouts for desktop, tablet, and mobile, and review the website across different screen sizes before delivery."
  },
  {
    "question": "How long will my project take?",
    "answer": "The timeline depends on the number of pages, features, and feedback rounds. We will agree on the scope and milestones before development begins."
  },
  {
    "question": "Can I request changes to the design?",
    "answer": "Yes. Feedback is part of my design process. We will agree on revision rounds and review the layout and design before moving into development."
  },
  {
    "question": "Will I receive the source code?",
    "answer": "Source code and handover requirements can be included in the project scope. We will also discuss how you can maintain and update the website after launch."
  },
  {
    "question": "Can you help with hosting and deployment?",
    "answer": "I can help plan the deployment and connect your domain. Hosting, domain registration, and any third-party service fees are discussed separately before the project starts."
  },
  {
    "question": "Do you provide support after launch?",
    "answer": "We can agree on a post-launch support period and discuss ongoing maintenance, updates, or additional features based on your needs."
  }
];
const specialties = [
  { title: "AI Implementation", kind: "spark", description: "Intelligent tools and thoughtful digital experiences." },
  { title: "Startups", kind: "daisy", description: "A strong digital foundation for your next idea." },
  { title: "E-Commerce", kind: "wave", description: "Clear, seamless experiences built for business." },
];

function flowerPath(petals, inner, outer) {
  const points = Array.from({length: 241}, (_, i) => {
    const angle = i / 240 * Math.PI * 2 - Math.PI / 2;
    const r = inner + (outer - inner) * Math.pow((1 + Math.cos(petals * (angle + Math.PI / 2))) / 2, .72);
    return (50 + Math.cos(angle) * r).toFixed(2) + " " + (50 + Math.sin(angle) * r).toFixed(2);
  });
  return "M" + points.join(" L") + " Z";
}

const paths = {
  daisy: flowerPath(8, 27, 46),
  clover: flowerPath(4, 25, 46),
  spark: flowerPath(4, 12, 46),
  wave: "M10 68 C-2 49 15 15 36 20 C50 23 50 42 62 39 C76 35 76 11 88 20 C105 33 90 82 71 85 C54 88 49 63 36 66 C24 68 20 81 10 68 Z",
  square: "M27 7 H73 Q93 7 93 27 V73 Q93 93 73 93 H27 Q7 93 7 73 V27 Q7 7 27 7 Z",
  diamond: "M50 4 Q56 4 62 11 L89 38 Q101 50 89 62 L62 89 Q50 101 38 89 L11 62 Q-1 50 11 38 L38 11 Q44 4 50 4 Z",
  round: "M50 5 A45 45 0 1 1 49.99 5 Z",
  ring: "M50 5 A45 45 0 1 1 49.99 5 Z M50 31 A19 19 0 1 0 50.01 31 Z",
  capsule: "M28 12 H72 A38 38 0 0 1 72 88 H28 A38 38 0 0 1 28 12 Z",
};

function Motif({kind}) {
  const id = useId();
  const gradient = id + "-color";
  const sheen = id + "-sheen";
  const path = paths[kind] || paths.round;
  return (
    <svg className={styles.motif} viewBox="-12 -12 124 124" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id={gradient} x1="0" y1="0" x2=".8" y2="1" gradientUnits="objectBoundingBox">
          <stop offset="0" stopColor="#faffb0"/>
          <stop offset=".38" stopColor="#f4ff52"/>
          <stop offset=".78" stopColor="#eafa32"/>
          <stop offset="1" stopColor="#ddeb27"/>
        </linearGradient>
        <radialGradient id={sheen} cx=".3" cy=".22" r=".76">
          <stop offset="0" stopColor="#fff" stopOpacity=".68"/>
          <stop offset=".62" stopColor="#fff" stopOpacity=".05"/>
          <stop offset="1" stopColor="#fff" stopOpacity="0"/>
        </radialGradient>
      </defs>
      <path d={path} fillRule="evenodd" fill={"url(#"+gradient+")"} className={styles.motifBase}/>
      <path d={path} fillRule="evenodd" fill={"url(#"+sheen+")"} className={styles.motifSheen}/>
    </svg>
  );
}

function DaisyPhysics() {
  const stage = useRef(null);
  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const { Engine, Bodies, Body, Composite, Constraint } = Matter;
    const items = Array.from(el.querySelectorAll("[data-shape]"));
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
    const engine = Engine.create({ enableSleeping: true });
    engine.gravity.y = 0.92;
    let bodies = [], walls = [], active = null, frame = 0, previous = 0;
    let width = 0, height = 0;
    const release = () => {
      if (!active) return;
      Composite.remove(engine.world, active.joint);
      active = null;
    };
    const paint = () => bodies.forEach((body, i) => {
      items[i].style.transform = "translate3d(" + (body.position.x - body.visualWidth / 2) + "px," + (body.position.y - body.visualHeight / 2) + "px,0) rotate(" + body.angle + "rad)";
    });
    const initialize = () => {
      const w = el.clientWidth, h = el.clientHeight;
      if (!w || !h || (w === width && h === height)) return;
      width = w; height = h;
      release();
      Composite.clear(engine.world, false);
      const size = Math.max(48, Math.min(174, width / (width < 600 ? 4.8 : 8.7), height / 2.8));
      const floor = height - 10;
      walls = [
        Bodies.rectangle(width / 2, floor + 40, width + 200, 80, { isStatic: true }),
        Bodies.rectangle(-40, height / 2, 80, height * 5, { isStatic: true }),
        Bodies.rectangle(width + 40, height / 2, 80, height * 5, { isStatic: true }),
      ];
      bodies = items.map((item, i) => {
        const kind = item.dataset.shape;
        const s = size * (0.83 + (i % 4) * 0.11);
        const vw = kind === "capsule" ? s * 1.38 : s;
        const vh = kind === "capsule" ? s * 0.65 : s;
        const columns = width < 600 ? 5 : 8;
        const x = (i % columns + 0.5) * width / columns;
        const y = reduced.matches ? floor - s * (0.6 + Math.floor(i / columns)) : -s * (0.65 + Math.floor(i / columns) * 1.1) - (i % 3) * s * 0.25;
        const options = { restitution: 0.28, friction: 0.32, frictionAir: 0.022, density: 0.0016 };
        let body;
        if (["round", "ring", "daisy", "clover", "spark", "diamond", "wave"].includes(kind)) body = Bodies.circle(x, y, s * 0.37, options);
        else if (kind === "triangle") body = Bodies.polygon(x, y, 3, s * 0.54, options);
        else body = Bodies.rectangle(x, y, vw * 0.91, vh * 0.91, { ...options, chamfer: { radius: kind === "capsule" ? vh * 0.43 : s * 0.13 } });
        body.visualWidth = vw; body.visualHeight = vh;
        Body.setAngle(body, (i % 5 - 2) * 0.23);
        item.style.width = vw + "px"; item.style.height = vh + "px";
        return body;
      });
      Composite.add(engine.world, [...walls, ...bodies]);
      paint();
    };
    const position = event => {
      const rect = el.getBoundingClientRect();
      return { x: event.clientX - rect.left, y: event.clientY - rect.top };
    };
    const handlers = items.map((item, i) => {
      const down = event => {
        if (active || event.button !== 0 || !bodies[i]) return;
        event.preventDefault();
        const body = bodies[i], p = position(event);
        Matter.Sleeping.set(body, false);
        const offset = Matter.Vector.sub(p, body.position);
        const joint = Constraint.create({ pointA: p, bodyB: body, pointB: offset, stiffness: 0.18, damping: 0.12, length: 0 });
        Composite.add(engine.world, joint);
        active = { joint, pointerId: event.pointerId };
        item.setPointerCapture(event.pointerId);
      };
      const move = event => {
        if (active?.pointerId !== event.pointerId) return;
        active.joint.pointA = position(event);
      };
      const up = event => { if (active?.pointerId === event.pointerId) release(); };
      const key = event => {
        const delta = { ArrowLeft: [-1,0], ArrowRight: [1,0], ArrowUp: [0,-1], ArrowDown: [0,1] }[event.key];
        if (!delta || !bodies[i]) return;
        event.preventDefault();
        Matter.Sleeping.set(bodies[i], false);
        Body.setVelocity(bodies[i], { x: delta[0] * 5, y: delta[1] * 5 });
      };
      const listeners = { pointerdown: down, pointermove: move, pointerup: up, pointercancel: up, lostpointercapture: up, keydown: key };
      Object.entries(listeners).forEach(([type, fn]) => item.addEventListener(type, fn));
      return () => Object.entries(listeners).forEach(([type, fn]) => item.removeEventListener(type, fn));
    });
    const tick = time => {
      const dt = previous ? Math.min(25, time - previous) : 16.67;
      previous = time;
      Engine.update(engine, dt);
      paint();
      frame = requestAnimationFrame(tick);
    };
    const observer = new ResizeObserver(initialize);
    initialize();
    observer.observe(el);
    frame = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      handlers.forEach(cleanup => cleanup());
      release();
      Composite.clear(engine.world, false);
      Engine.clear(engine);
    };
  }, []);
  return (
    <div className={styles.stage} ref={stage} aria-label="Interactive yellow shapes">
      {shapes.map((kind, i) => (
        <button type="button" key={i} data-shape={kind} className={styles.shape} aria-label={"Move " + kind + " " + (i + 1)}><Motif kind={kind} /></button>
      ))}
    </div>
  );
}

export default function Home() {
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <Link href="/" className={styles.wordmark}>Ria Choi</Link>
        <nav aria-label="Main navigation" className={styles.nav}>
          {nav.map(([name, href]) => <Link key={href} href={href}>{name}</Link>)}
        </nav>
        <a className={styles.cta} href="#contact">Get in touch <span aria-hidden="true">↗</span></a>
      </header>
      <main>
        <section className={styles.hero} aria-labelledby="hero-heading">
          <div className={styles.heroText}>
            <div className={styles.eyebrow}><span className={styles.dot}/> DIGITAL SOLUTION STUDIO</div>
            <h1 id="hero-heading">Thoughtful<br/>digital solutions<span className={styles.period}>.</span></h1>
            <div className={styles.heroIntro}>
              <p>As a computer science student, I build professional websites from initial design to secure implementation, delivering engineering solutions tailored to your business.</p>
              <a className={styles.cta} href="#process">See how I work <span aria-hidden="true">↘</span></a>
            </div>
          </div>
          <div className={styles.playground}>
            <DaisyPhysics />
            <p className={styles.playHint}>Drag the shapes to play <span aria-hidden="true">✳</span></p>
          </div>
        </section>
        <section className={styles.manifesto} aria-label="Studio approach">
          <div className={styles.eyebrow}><span className={styles.dot}/> THE APPROACH</div>
          <div className={styles.manifestoArt}><Motif kind="daisy"/></div>
          <h2>High quality<span>.</span><br/>Seamless experiences<span>.</span><br/>Built for business<span>.</span></h2>
        </section>
        <section className={styles.contentSection} id="specialties" aria-labelledby="specialties-heading">
          <div className={styles.sectionHeader}>
            <div><div className={styles.eyebrow}>01 / EXPERTISE</div><h2 id="specialties-heading">What I’m<br/>specialized in.</h2></div>
            <Link className={styles.cta} href="/portfolio">View my work <span aria-hidden="true">↗</span></Link>
          </div>
          <div className={styles.specialtyGrid}>
            {specialties.map(({title,kind,description}, i) => <article key={title} className={styles.specialtyCard}>
              <span className={styles.cardIndex}>0{i+1}</span>
              <div className={styles.specialtyArt}><Motif kind={kind}/></div>
              <h3>{title}</h3><p>{description}</p>
            </article>)}
          </div>
        </section>
        <section id="process" className={styles.contentSection} aria-labelledby="process-heading">
          <div className={styles.sectionHeader}>
            <div><div className={styles.eyebrow}>02 / PROCESS</div><h2 id="process-heading">My professional<br/>process.</h2></div>
            <div className={styles.sectionAside}><p>From understanding your business to building a secure website, I work with you at every step.</p><Link href="/about" className={styles.textLink}>About me <span aria-hidden="true">↗</span></Link></div>
          </div>
          <ol className={styles.processGrid}>
            {processSteps.map(({title,description}, i) => <li key={title} className={styles.processCard}>
              <div className={styles.processTop}><span>0{i+1}</span><div className={styles.processArt}><Motif kind={["clover","square","daisy","ring"][i]}/></div></div>
              <h3>{title}</h3><p>{description}</p>
            </li>)}
          </ol>
        </section>
        <section className={styles.faqSection} aria-labelledby="faq-heading">
          <div><div className={styles.eyebrow}>03 / FAQ</div><h2 id="faq-heading">Frequently asked questions.</h2><p>A few things you might want to know before we start working together.</p></div>
          <div className={styles.faqList}>
            {faqItems.map(({question,answer}) => <details key={question}><summary>{question}<span aria-hidden="true">+</span></summary><p>{answer}</p></details>)}
          </div>
        </section>
      </main>
      <footer id="contact" className={styles.footer}>
        <div className={styles.footerContent}>
          <div><p className={styles.footerHeading}>Let’s build something.</p><a href="mailto:riiachoii@gmail.com">riiachoii@gmail.com</a></div>
          <div className={styles.footerLinks}>
            <nav aria-label="Footer navigation">{nav.map(([name, href]) => <Link key={href} href={href}>{name}</Link>)}</nav>
            <div><a href="https://github.com/riiach">GitHub</a><a href="https://contra.com/ria_choi_wzmyovc8">Contra</a></div>
          </div>
        </div>
        <div className={styles.footerBottom}>© {new Date().getFullYear()} Ria Choi</div>
      </footer>
    </div>
  );
}
