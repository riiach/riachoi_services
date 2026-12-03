"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import Matter from "matter-js";
import styles from "./daisy-home.module.css";

const nav = [
  ["About", "/about"], ["Portfolio", "/portfolio"], ["Work", "/work"], ["Blog", "/blog"],
];
const shapes = ["round", "square", "triangle", "capsule", "diamond", "round", "square", "capsule", "triangle", "round", "diamond", "square"];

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
      const size = Math.max(42, Math.min(132, width / (width < 600 ? 6.3 : 10.2), height / 3.1));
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
        if (kind === "round") body = Bodies.circle(x, y, s * 0.47, options);
        else if (kind === "triangle") body = Bodies.polygon(x, y, 3, s * 0.54, options);
        else body = Bodies.rectangle(x, y, vw * 0.91, vh * 0.91, { ...options, chamfer: { radius: kind === "capsule" ? vh * 0.43 : s * 0.13 } });
        body.visualWidth = vw; body.visualHeight = vh;
        Body.setAngle(body, (kind === "diamond" ? Math.PI / 4 : 0) + (i % 3 - 1) * 0.17);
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
        const offset = Matter.Vector.rotate(Matter.Vector.sub(p, body.position), -body.angle);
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
        <button type="button" key={i} data-shape={kind} className={styles.shape} aria-label={"Move " + kind + " " + (i + 1)}><span /></button>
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
      <main className={styles.hero}>
        <div className={styles.heroText}>
          {/* Temporary headline until the final copy is selected. */}
          <h1>Ideas in motion.</h1>
        </div>
        <DaisyPhysics />
      </main>
      <footer id="contact" className={styles.footer}>
        <div className={styles.footerContent}>
          <div><p className={styles.footerHeading}>Get in touch.</p><a href="mailto:riiachoii@gmail.com">riiachoii@gmail.com</a></div>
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
