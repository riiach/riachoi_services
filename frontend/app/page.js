"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import Matter from "matter-js";
import styles from "./daisy-home.module.css";

const nav = [
  ["About", "/about"], ["Portfolio", "/portfolio"], ["Work", "/work"], ["Blog", "/blog"],
];
const shapes = ["daisy", "ring", "offset", "square", "spark", "capsule", "clover", "wave", "arch", "zigzag", "diamond", "spark", "offset", "ring"];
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
  { title: "Startups", kind: "offset", description: "A strong digital foundation for your next idea." },
  { title: "E-Commerce", kind: "wave", description: "Clear, seamless experiences built for business." },
];

const paths = {
  daisy: "M38 5 H62 L65 30 L84 16 L96 37 L74 50 L96 63 L84 84 L65 70 L62 95 H38 L35 70 L16 84 L4 63 L26 50 L4 37 L16 16 L35 30 Z",
  clover: "M7 7 H42 L50 28 L58 7 H93 V42 L72 50 L93 58 V93 H58 L50 72 L42 93 H7 V58 L28 50 L7 42 Z",
  spark: "M50 3 L64 35 L97 50 L64 65 L50 97 L36 65 L3 50 L36 35 Z",
  wave: "M5 65 L26 12 H50 L62 36 L83 14 L96 36 L74 88 H50 L38 64 L17 86 Z",
  square: "M9 9 H91 V91 H9 Z",
  diamond: "M50 4 L96 50 L50 96 L4 50 Z",
  round: "M50 5 A45 45 0 1 1 49.99 5 Z",
  ring: "M50 5 A45 45 0 1 1 49.99 5 Z M50 31 A19 19 0 1 0 50.01 31 Z",
  capsule: "M28 12 H72 A38 38 0 0 1 72 88 H28 A38 38 0 0 1 28 12 Z",
  offset: "M8 8 H56 V35 H92 V92 H44 V65 H8 Z",
  arch: "M5 95 V48 A45 45 0 0 1 95 48 V95 H65 V48 A15 15 0 0 0 35 48 V95 Z",
  zigzag: "M5 12 H36 L53 39 L73 12 H95 L95 88 H65 L49 61 L29 88 H5 Z",
};

function Motif({kind}) {
  const path = paths[kind] || paths.round;
  return (
    <svg className={styles.motif} viewBox="-12 -12 124 124" preserveAspectRatio="none" aria-hidden="true">
      <path d={path} fillRule="evenodd" className={styles.motifHaloWide}/>
      <path d={path} fillRule="evenodd" className={styles.motifHaloNear}/>
      <path d={path} fillRule="evenodd" className={styles.motifBase}/>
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
    const engine = Engine.create({ enableSleeping: false });
    engine.gravity.y = 0; // The patterned landing points provide a soft downward pull.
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
      const columns = width < 600 ? 4 : width < 950 ? 5 : 7;
      const rows = Math.ceil(items.length / columns);
      const cellW = width / columns;
      const cellH = (height - 30) / rows;
      const size = Math.min(186, cellW * .89, cellH * .91);
      const floor = height + 8;
      walls = [
        Bodies.rectangle(width / 2, floor + 40, width + 200, 80, { isStatic: true }),
        Bodies.rectangle(-40, height / 2, 80, height * 5, { isStatic: true }),
        Bodies.rectangle(width + 40, height / 2, 80, height * 5, { isStatic: true }),
      ];
      bodies = items.map((item, i) => {
        const kind = item.dataset.shape;
        const row = Math.floor(i / columns);
        const col = i % columns;
        const count = Math.min(columns, items.length - row * columns);
        const scales = [1, .78, .94, .85, 1, .82, .96, .88, 1, .78, .95, .83, .9, .8];
        const s = size * scales[i % scales.length];
        const vw = kind === "capsule" ? s * 1.20 : s;
        const vh = kind === "capsule" ? s * .72 : s;
        const homeX = width / 2 + (col - (count - 1) / 2) * cellW;
        const homeY = 22 + (row + .5) * cellH + ((i % 3) - 1) * cellH * .065;
        const x = homeX;
        const y = reduced.matches ? homeY : -s * (.55 + row * .75) - (i % 4) * 14;
        const options = { restitution: 0.28, friction: 0.32, frictionAir: 0.022, density: 0.0016 };
        let body;
        if (["round", "ring", "daisy", "clover", "spark", "diamond", "wave", "offset", "arch", "zigzag"].includes(kind)) body = Bodies.circle(x, y, s * 0.37, options);
        else if (kind === "triangle") body = Bodies.polygon(x, y, 3, s * 0.54, options);
        else body = Bodies.rectangle(x, y, vw * 0.91, vh * 0.91, { ...options, chamfer: { radius: kind === "capsule" ? vh * 0.43 : s * 0.13 } });
        body.visualWidth = vw; body.visualHeight = vh;
        body.home = { x: homeX, y: homeY };
        body.homeAngle = [0, .12, -.13, .08, -.10, .16, -.08][i % 7];
        Body.setAngle(body, body.homeAngle);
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
        active = { joint, body, pointerId: event.pointerId };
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
      // A gentle restoring force makes the composition settle into its designed rhythm.
      // Dragging releases an individual shape from that pattern until pointer-up.
      for (const body of bodies) {
        if (active?.body === body) continue;
        const dx = body.home.x - body.position.x;
        const dy = body.home.y - body.position.y;
        const strength = reduced.matches ? .00024 : .000095;
        Body.applyForce(body, body.position, { x: dx * body.mass * strength, y: dy * body.mass * strength });
        Body.setVelocity(body, { x: body.velocity.x * .88, y: body.velocity.y * .88 });
        const angleDelta = Math.atan2(Math.sin(body.homeAngle - body.angle), Math.cos(body.homeAngle - body.angle));
        Body.setAngularVelocity(body, body.angularVelocity * .75 + angleDelta * .022);
        if (reduced.matches && Math.hypot(dx, dy) < 1) {
          Body.setPosition(body, body.home);
          Body.setVelocity(body, { x: 0, y: 0 });
        }
      }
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
