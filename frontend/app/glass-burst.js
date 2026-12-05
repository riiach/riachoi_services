"use client";

import { useEffect, useRef } from "react";
import Matter from "matter-js";

const { Bodies, Body, Composite, Constraint, Engine, Query, Sleeping } = Matter;
const STEP = 1000 / 120;
const BLOCK_COUNT = 20;
const GLASS_PADDING = .27;
const glassStyles = [
  { shape: "ring", core: "#9bee12", accent: "#d5ff58", rim: "#a4d62a" },
  { shape: "disc", core: "#ff422b", accent: "#fa395b", rim: "#842df5" },
  { shape: "square", core: "#a9ff40", accent: "#4ff0a3", rim: "#49e9ff" },
  { shape: "disc", core: "#00768b", accent: "#a7f255", rim: "#c0d8e3" },
  { shape: "disc", core: "#f0e7ff", accent: "#6267f9", rim: "#b19af5", band: true },
  { shape: "ring", core: "#53bdf9", accent: "#a082f8", rim: "#90e8ff" },
  { shape: "square", core: "#ffc43b", accent: "#ffea85", rim: "#ffac66" },
];

function smoothstep(from, to, value) {
  const t = Math.max(0, Math.min(1, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

function rgb(hex) {
  const color = Number.parseInt(hex.slice(1), 16);
  return [color >> 16, (color >> 8) & 255, color & 255];
}

function silhouetteDistance(shape, x, y) {
  if (shape === "square") {
    const dx = Math.abs(x) - .55, dy = Math.abs(y) - .55;
    return Math.hypot(Math.max(0, dx), Math.max(0, dy)) + Math.min(0, Math.max(dx, dy)) - .45;
  }
  const radius = Math.hypot(x, y);
  return shape === "ring" ? Math.max(radius - 1, .53 - radius) : radius - 1;
}

// Render each material once. The signed distance gives both the soft glass rim
// and the bloom, including the inner edge of a ring.
function renderGlass({ shape, core, accent, rim, band }) {
  const baseColor = rgb(core), tintColor = rgb(accent), edgeColor = rgb(rim);
  const sprite = document.createElement("canvas");
  const span = 1 + 2 * GLASS_PADDING;
  const side = Math.round(144 * span);
  sprite.width = sprite.height = side;
  const context = sprite.getContext("2d");
  const pixels = context.createImageData(side, side);

  for (let row = 0; row < side; row++) {
    const y = ((row + .5) / side * 2 - 1) * span;
    for (let column = 0; column < side; column++) {
      const x = ((column + .5) / side * 2 - 1) * span;
      const distance = silhouetteDistance(shape, x, y);
      if (distance >= .50) continue;

      const flow = y + .49 * Math.sin(2.35 * x + .48) - .08;
      const tint = band ? 1 - smoothstep(.09, .48, Math.abs(flow)) : smoothstep(-.42, .53, flow);
      const edge = .86 * smoothstep(-.30, .01, distance);
      const reflection = .40 * Math.exp(-2 * ((x + .34) ** 2 + (y + .70) ** 2))
        * smoothstep(-.29, -.035, distance);
      const faceAlpha = (1 - smoothstep(-.016, .018, distance)) * (.88 - .15 * edge);
      const outside = Math.max(0, distance);
      const bloomAlpha = (1 - faceAlpha) * (1 - smoothstep(.28, .50, outside))
        * (.23 * Math.exp(-32 * outside ** 2) + .15 * Math.exp(-7 * outside ** 2));
      const alpha = faceAlpha + bloomAlpha;
      if (!alpha) continue;

      const index = (row * side + column) * 4;
      for (let channel = 0; channel < 3; channel++) {
        const interior = baseColor[channel] * (1 - tint) + tintColor[channel] * tint;
        const colored = interior * (1 - edge) + edgeColor[channel] * edge;
        const face = colored * (1 - reflection) + 255 * reflection;
        const bloom = tintColor[channel] * .42 + edgeColor[channel] * .58;
        pixels.data[index + channel] = (face * faceAlpha + bloom * bloomAlpha) / alpha;
      }
      pixels.data[index + 3] = alpha * 255;
    }
  }

  context.putImageData(pixels, 0, 0);
  return sprite;
}

let glassAssets;
function getGlassAssets() {
  glassAssets ??= glassStyles.map(style => ({ shape: style.shape, sprite: renderGlass(style) }));
  return glassAssets;
}

function glassBody(shape, x, y, size, options) {
  if (shape === "square") {
    return Bodies.rectangle(x, y, size, size, { ...options, chamfer: { radius: size * .225 } });
  }
  // A ring uses its outer rim as the collision surface.
  return Bodies.circle(x, y, size / 2, options, 28);
}

function drawGlass(context, { body, sprite, size }) {
  const extent = size * (1 + 2 * GLASS_PADDING);
  context.save();
  context.translate(body.position.x, body.position.y);
  context.rotate(body.angle);
  context.drawImage(sprite, -extent / 2, -extent / 2, extent, extent);
  context.restore();
}

export default function GlassBurst({ host, layer, tray, barrier, glowTarget, launch }) {
  useEffect(() => {
    const area = host.current;
    const canvas = layer.current;
    const landing = tray.current;
    const surface = barrier.current?.firstElementChild;
    const context = canvas?.getContext("2d");
    if (!area || !canvas || !landing || !context) return;

    const engine = Engine.create({ enableSleeping: true, positionIterations: 8 });
    engine.gravity.y = 1.15;
    let started = false, blocks = [], boundaries = [];
    let width = 0, floor = 0, liveFloor = 0, frame = 0, previous = 0, accumulator = 0;
    let surfaceMoving = false;
    let grab, pointerId = null;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const { world } = engine;

    function draw() {
      context.clearRect(0, 0, width, floor + 88);
      for (const block of blocks) drawGlass(context, block);
    }

    // The section's top edge is a moving physical floor, not a new burst.
    // Preserve body identities, rotations and artwork; lift bodies contacting it.
    function followSurface() {
      if (!surface || !boundaries.length) return;
      const next = Math.max(48, Math.min(floor, surface.getBoundingClientRect().top-area.getBoundingClientRect().top-12));
      if (Math.abs(next-liveFloor)<.1) return;
      Body.setPosition(boundaries[0], {x:width/2,y:next+24});
      for (const {body} of blocks) {
        const overlap=body.bounds.max.y-next;
        if (overlap>0) {
          Body.setPosition(body,{x:body.position.x,y:body.position.y-overlap});
          if (body.velocity.y>0) Body.setVelocity(body,{x:body.velocity.x,y:0});
        }
        Sleeping.set(body,false);
      }
      liveFloor=next;
    }

    function tick(now) {
      frame = 0;
      followSurface();
      accumulator += previous ? Math.min(40, now - previous) : STEP;
      previous = now;
      while (accumulator >= STEP) {
        Engine.update(engine, STEP);
        accumulator -= STEP;
      }
      draw();
      if (surfaceMoving || grab || blocks.some(({ body }) => !body.isSleeping)) wake();
      else {
        previous = 0;
        accumulator = 0;
      }
    }

    function wake() {
      if (!frame) frame = requestAnimationFrame(tick);
    }

    function resize() {
      const nextWidth = area.clientWidth;
      const nextFloor = landing.offsetTop + landing.offsetHeight - 12;
      const ratio = Math.min(window.devicePixelRatio || 1, 1.5);
      if (width === nextWidth && floor === nextFloor && canvas.width === Math.round(width * ratio)) return;
      const wasSized = width && floor;
      for (const wall of boundaries) Composite.remove(world, wall);
      boundaries = [
        Bodies.rectangle(nextWidth / 2, nextFloor + 24, nextWidth + 120, 48, { isStatic: true }),
        Bodies.rectangle(-24, nextFloor / 2, 48, nextFloor + 200, { isStatic: true }),
        Bodies.rectangle(nextWidth + 24, nextFloor / 2, 48, nextFloor + 200, { isStatic: true }),
        Bodies.rectangle(nextWidth / 2, -28, nextWidth + 120, 48, { isStatic: true })
      ];
      Composite.add(world, boundaries);
      if (wasSized) {
        for (const { body, size } of blocks) {
          Body.setPosition(body, {
            x: Math.max(size / 2, Math.min(nextWidth - size / 2, body.position.x * nextWidth / width)),
            y: Math.min(nextFloor - size / 2, body.position.y + nextFloor - floor)
          });
          Sleeping.set(body, false);
        }
      }
      width = nextWidth;
      floor = nextFloor;
      liveFloor = nextFloor;
      followSurface();
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round((floor + 88) * ratio);
      canvas.style.height = `${floor + 88}px`;
      context.scale(ratio, ratio);
      if (blocks.length) wake();
    }

    const glow = glowTarget?.current;
    if (glow) {
      const stops = glassStyles.map(({ accent }) => accent);
      glow.style.setProperty("--contact-neon-gradient",
        `linear-gradient(115deg,${[...stops, stops[0]].join(",")})`);
    }

    launch.current = (origin, playerWidth) => {
      if (started) return;
      started = true;
      resize();
      const assets = getGlassAssets();
      const size = Math.min(112, Math.max(42, width * .13));
      const columns = Math.max(3, Math.floor((width - 36) / (size + 5)));
      blocks = Array.from({ length: BLOCK_COUNT }, (_, i) => {
        const { shape, sprite } = assets[i % assets.length];
        const diameter = size * (.83 + Math.random() * .24);
        const side = i % 2 ? 1 : -1;
        const slot = i % columns;
        const x = motion.matches ? width / 2 + (slot - (columns - 1) / 2) * (size + 5)
          : origin.x + side * (i / BLOCK_COUNT) * playerWidth * .32;
        const y = motion.matches ? floor - size * (.65 + Math.floor(i / columns))
          : origin.y - (i % 4) * size * .27;
        const body = glassBody(shape, x, y, diameter, {
          restitution: .56, friction: .35, frictionAir: .012
        });
        Body.setAngle(body, side * (.10 + Math.random() * .35));
        if (!motion.matches) {
          Body.setVelocity(body, { x: side * (3 + Math.random() * 10), y: -7 - Math.random() * 11 });
          Body.setAngularVelocity(body, side * (.07 + Math.random() * .13));
        }
        return { body, sprite, size: diameter };
      });
      Composite.add(world, blocks.map(({ body }) => body));
      // Respect the current position of the moving floor when spawning.
      for (const {body} of blocks) {
        const overlap=body.bounds.max.y-liveFloor;
        if (overlap>0) Body.setPosition(body,{x:body.position.x,y:body.position.y-overlap});
      }
      if (motion.matches) {
        for (let i = 0; i < 180; i++) Engine.update(engine, STEP);
      }
      wake();
    };

    const point = event => {
      const bounds = area.getBoundingClientRect();
      return { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
    };
    let finger = null;
    const begin = (input, event) => {
      if (grab || !blocks.length || event.target.closest?.("video, a, button")) return false;
      const bounds = canvas.getBoundingClientRect();
      if (input.clientX < bounds.left || input.clientX > bounds.right ||
          input.clientY < bounds.top || input.clientY > bounds.bottom) return false;
      const at = point(input);
      const body = Query.point(blocks.map(block => block.body), at).at(-1);
      if (!body) return false;
      event.preventDefault();
      area.dataset.blockGrab = "";
      Sleeping.set(body, false);
      grab = Constraint.create({
        pointA: at, bodyB: body, pointB: { x: at.x - body.position.x, y: at.y - body.position.y },
        length: 0, stiffness: .22, damping: .18
      });
      Composite.add(world, grab);
      wake();
      return true;
    };
    const finish = () => {
      if (grab) Composite.remove(world, grab);
      grab = null;
      finger = null;
      pointerId = null;
      delete area.dataset.blockGrab;
    };
    const down = event => {
      if (event.pointerType === "touch" || !event.isPrimary || event.button !== 0) return;
      if (begin(event, event)) {
        pointerId = event.pointerId;
        area.setPointerCapture(pointerId);
      }
    };
    const move = event => {
      if (event.pointerId === pointerId && grab) grab.pointA = point(event);
    };
    const release = event => { if (event.pointerId === pointerId) finish(); };
    const touchStart = event => {
      const touch = event.changedTouches[0];
      if (event.touches.length === 1 && begin(touch, event)) finger = touch.identifier;
    };
    const touchMove = event => {
      if (finger === null || !grab) return;
      if (event.cancelable) event.preventDefault();
      const touch = Array.from(event.touches).find(t => t.identifier === finger);
      if (touch) grab.pointA = point(touch);
    };
    const touchEnd = event => {
      if (finger !== null && Array.from(event.changedTouches).some(t => t.identifier === finger)) finish();
    };
    const wheel = event => { if (grab && event.cancelable) event.preventDefault(); };
    // The transparent part of the sliding intro can sit above the canvas.
    // Capture on the document and hit-test the visible blocks before native panning starts.
    const listeners = { pointerdown: down, pointermove: move, pointerup: release,
      pointercancel: release, lostpointercapture: release, touchstart: touchStart,
      touchmove: touchMove, touchend: touchEnd, touchcancel: touchEnd, wheel };
    for (const [name, handler] of Object.entries(listeners)) {
      document.addEventListener(name, handler, { capture: true, passive: false });
    }
    window.addEventListener("blur", finish);
    const onSurfaceRun = event => {
      if (event.target===surface && event.propertyName==="transform") { surfaceMoving=true; wake(); }
    };
    const onSurfaceEnd = event => {
      if (event.target===surface && event.propertyName==="transform") { surfaceMoving=false; wake(); }
    };
    const onScroll = () => { if (blocks.length) wake(); };
    surface?.addEventListener("transitionrun",onSurfaceRun);
    surface?.addEventListener("transitionend",onSurfaceEnd);
    surface?.addEventListener("transitioncancel",onSurfaceEnd);
    window.addEventListener("scroll",onScroll,{passive:true});
    const observer = new ResizeObserver(resize);
    observer.observe(area);
    observer.observe(landing);
    resize();
    return () => {
      launch.current = null;
      observer.disconnect();
      surface?.removeEventListener("transitionrun",onSurfaceRun);
      surface?.removeEventListener("transitionend",onSurfaceEnd);
      surface?.removeEventListener("transitioncancel",onSurfaceEnd);
      window.removeEventListener("scroll",onScroll);
      cancelAnimationFrame(frame);
      window.removeEventListener("blur", finish);
      for (const [name, handler] of Object.entries(listeners)) document.removeEventListener(name, handler, true);
      if (pointerId !== null && area.hasPointerCapture(pointerId)) area.releasePointerCapture(pointerId);
      delete area.dataset.blockGrab;
      Composite.clear(world, false);
      Engine.clear(engine);
    };
  }, [host, layer, tray, barrier, glowTarget, launch]);

  return null;
}


// A separate decorative, naturally settled pile at the bottom of the footer.
// Keep hero physics untouched; simulate only once the footer approaches view.
export function FooterGlassPile() {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    let disposed=false, near=false, frame=0, engine=null;
    let lastWidth=0,lastHeight=0;
    const settle = () => {
      if (!near || disposed) return;
      const width=canvas.clientWidth,height=canvas.clientHeight;
      if (!width || !height || (width===lastWidth && height===lastHeight)) return;
      lastWidth=width; lastHeight=height;
      cancelAnimationFrame(frame);
      if(engine) { Composite.clear(engine.world,false); Engine.clear(engine); }
      engine=Engine.create({enableSleeping:true,positionIterations:10});
      engine.gravity.y=1.25;
      const dpr=Math.min(window.devicePixelRatio||1,1.5);
      const floor=height-14;
      canvas.width=Math.round(width*dpr);
      canvas.height=Math.round(height*dpr);
      ctx.setTransform(dpr,0,0,dpr,0,0);
      const size=2*Math.min(112,Math.max(42,width*.13));
      const columns=Math.max(2,Math.floor((width-12)/(size+3)));
      const assets = getGlassAssets();
      const bodies = Array.from({ length: BLOCK_COUNT }, (_, i) => {
        const { shape, sprite } = assets[i % assets.length];
        const diameter = size * (.83 + ((i * 37) % 23) / 100);
        const column = i % columns, row = Math.floor(i / columns);
        const x = (column + .5) * width / columns + Math.sin(i * 2.31) * size * .06;
        const y = floor - size * .7 - row * size * .95;
        const body = glassBody(shape, x, y, diameter, { restitution: .16, friction: .55, frictionAir: .035 });
        Body.setAngle(body, Math.sin(i * 1.93) * .52);
        return { body, sprite, size: diameter };
      });
      Composite.add(engine.world,[
        Bodies.rectangle(width/2,floor+30,width+120,60,{isStatic:true}),
        Bodies.rectangle(-30,floor/2,60,height*4,{isStatic:true}),
        Bodies.rectangle(width+30,floor/2,60,height*4,{isStatic:true}),
        ...bodies.map(({body})=>body)
      ]);
      const draw=()=>{
        ctx.clearRect(0,0,width,height);
        for (const block of bodies) drawGlass(ctx, block);
      };
      // Pre-settle in short chunks to avoid a long main-thread task.
      let steps=0;
      const simulate=()=>{
        if(disposed) return;
        for(let i=0;i<20;i++) Engine.update(engine,STEP);
        steps+=20;
        if(steps<300) frame=requestAnimationFrame(simulate);
        else { frame=0; draw(); }
      };
      frame=requestAnimationFrame(simulate);
    };
    const resize=new ResizeObserver(settle);
    resize.observe(canvas);
    const visibility=new IntersectionObserver(([entry])=>{
      if(!entry.isIntersecting) return;
      near=true;
      visibility.disconnect();
      settle();
    },{rootMargin:"600px 0px"});
    visibility.observe(canvas);
    return ()=>{
      disposed=true; cancelAnimationFrame(frame);
      visibility.disconnect(); resize.disconnect();
      if(engine) { Composite.clear(engine.world,false); Engine.clear(engine); }
    };
  }, []);
  return <canvas ref={ref} aria-hidden="true" style={{display:"block",width:"100%",height:"100%"}} />;
}


// Static individual glass sprites for the certification list. No physics or shared canvas.
export function CertificationGlassShapes() {
  const host = useRef(null);
  useEffect(() => {
    const assets = getGlassAssets();
    host.current?.querySelectorAll("img").forEach((image, i) => {
      image.src = assets[i % assets.length].sprite.toDataURL("image/png");
    });
  }, []);
  const positions = [[12,0,-12,1],[31,0,8,1.04],[50,0,-17,.98],[69,0,12,1.06],[88,0,-8,1],[22,.69,18,.98],[41,.73,-23,1.03],[60,.68,15,1],[79,.73,-14,.96],[32,1.39,-18,.95],[51,1.43,24,1],[70,1.4,-9,.97],[43,2.08,17,.94],[61,2.1,-22,.94],[52,2.76,12,.91]];
  return <div ref={host} aria-hidden="true" style={{position:"absolute",inset:0,pointerEvents:"none"}}>
    {positions.map(([x,row,angle,scale],i)=><img key={i} alt="" draggable={false} style={{position:"absolute",left:x+"%",bottom:`calc(var(--cert-shape) * ${row})`,width:`calc(var(--cert-shape) * ${scale})`,height:`calc(var(--cert-shape) * ${scale})`,maxWidth:"none",transform:"translateX(-50%) rotate("+angle+"deg)",visibility:"visible"}} />)}
  </div>;
}
