"use client";

import { useEffect, useRef } from "react";
import Matter from "matter-js";

const { Bodies, Body, Composite, Constraint, Engine, Query, Sleeping, Vertices } = Matter;
const STEP = 1000 / 120;
const shapes = ["flower", "heart", "star", "sparkle", "sphere", "rounded-square", "ring",
  "droplet", "triangle", "dumbbell", "half-dome", "arch", "capsule"];
const yellowShapes = new Set(["flower", "heart", "star", "sphere", "ring", "droplet", "capsule"]);
const cutouts = shapes.flatMap((name, i) => {
  const file = `shape-${String(i + 1).padStart(2, "0")}-${name}`;
  return yellowShapes.has(name) ? [{ file }, { file, yellow: true }] : [{ file }];
});

// Bake the softened alpha edge and colored bloom once at source resolution.
function neonSprite(image, yellow) {
  const w = image.width, h = image.height;
  const face = document.createElement("canvas");
  face.width = w;
  face.height = h;
  const ctx = face.getContext("2d");
  ctx.drawImage(image, 0, 0);
  const pixels = ctx.getImageData(0, 0, w, h);
  const data = pixels.data, original = data.slice();
  if (yellow) {
    // Remap chroma while retaining the frosted highlights and contrast.
    for (let i = 0; i < data.length; i += 4) {
      const high = Math.max(data[i], data[i+1], data[i+2]);
      const low = Math.min(data[i], data[i+1], data[i+2]);
      data[i] = high;
      data[i+1] = low + .84*(high-low);
      data[i+2] = low;
    }
  }
  let red = 0, green = 0, blue = 0, weight = 0;
  for (let y = 3; y < h - 3; y++) {
    for (let x = 3; x < w - 3; x++) {
      const i = 4 * (y*w+x);
      if (!original[i+3]) continue;
      let edge = 0;
      for (const offset of [-3*w, 3*w, -3, 3, -2*w-2, 2*w+2, -2*w+2, 2*w-2]) {
        edge += original[i+offset*4+3];
      }
      const coverage = edge / (8*255);
      data[i+3] *= coverage * coverage;
      const saturation = Math.max(data[i],data[i+1],data[i+2]) - Math.min(data[i],data[i+1],data[i+2]);
      const contribution = saturation*saturation*data[i+3]/255;
      red += data[i]*contribution;
      green += data[i+1]*contribution;
      blue += data[i+2]*contribution;
      weight += contribution;
    }
  }
  ctx.putImageData(pixels,0,0);
  const channels = [red,green,blue].map(value => value / (weight || 1));
  const low = Math.min(...channels), range = Math.max(1,Math.max(...channels)-low);
  const rgb = channels.map(value => Math.round(28+227*(value-low)/range)).join(",");
  const pad = Math.ceil(Math.max(w,h)*.95);
  const sprite = document.createElement("canvas");
  sprite.width = w+2*pad;
  sprite.height = h+2*pad;
  const glow = sprite.getContext("2d");
  // Draw only the shadows here so translucent edge pixels don't accumulate.
  glow.shadowOffsetX = sprite.width;
  for (const [blur,alpha] of [[.66,.26],[.41,.30],[.22,.32],[.095,.30]]) {
    glow.shadowBlur = w*blur;
    glow.shadowColor = "rgba("+rgb+","+alpha+")";
    glow.drawImage(face,pad-sprite.width,pad);
  }
  glow.shadowColor = "transparent";
  // A blurred copy carries the face color across the silhouette. Keep the
  // original face sharp in the center and feather just its perimeter.
  const edgeWidth = Math.max(4, Math.round(Math.min(w,h) * .055));
  const soft = document.createElement("canvas");
  soft.width = sprite.width;
  soft.height = sprite.height;
  const haze = soft.getContext("2d");
  haze.globalCompositeOperation = "lighter";
  for (const [radius, count, weight] of [[.023,8,.45],[.056,16,.55]]) {
    haze.globalAlpha = weight/count;
    for (let j = 0; j < count; j++) {
      const angle = 2*Math.PI*j/count;
      haze.drawImage(face, pad+w*radius*Math.cos(angle), pad+h*radius*Math.sin(angle));
    }
  }
  glow.globalAlpha = .72;
  glow.drawImage(soft, 0, 0);
  glow.globalAlpha = 1;
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = (y*w+x)*4;
      if (!data[i+3]) continue;
      let coverage = 0;
      for (let d = 1; d <= edgeWidth; d++) {
        if (x>=d) coverage += original[i-4*d+3];
        if (x+d<w) coverage += original[i+4*d+3];
        if (y>=d) coverage += original[i-4*w*d+3];
        if (y+d<h) coverage += original[i+4*w*d+3];
      }
      const t = Math.max(0, 2*coverage/(4*edgeWidth*255)-1);
      data[i+3] *= t*t*(3-2*t);
    }
  }
  ctx.putImageData(pixels,0,0);
  glow.drawImage(face,pad,pad);
  return { sprite, pad, neonColor: rgb };
}

// Restore the chipped upper-left arc with the intact opposite rim.
function restoreSphere(image) {
  const canvas = document.createElement("canvas");
  const w = canvas.width = image.naturalWidth, h = canvas.height = image.naturalHeight;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(image, 0, 0);
  const pixels = ctx.getImageData(0, 0, w, h);
  const original = pixels.data.slice();
  for (let y = 0; y < h * .31; y++) {
    for (let x = 0; x < w * .46; x++) {
      const blend = Math.min(1, (w*.46-x)/16, (h*.31-y)/16);
      const index = 4*(y*w+x), mirror = 4*(y*w+w-1-x);
      for (let channel = 0; channel < 4; channel++) {
        pixels.data[index+channel] += blend*(original[mirror+channel]-original[index+channel]);
      }
    }
  }
  ctx.putImageData(pixels, 0, 0);
  return canvas;
}

async function loadBlock(src, yellow) {
  const image = new Image();
  image.src = src;
  await image.decode();
  const face = src.endsWith("/shape-05-sphere.png") ? restoreSphere(image) : image;
  const mask = document.createElement("canvas");
  mask.width = 48;
  mask.height = 48;
  const context = mask.getContext("2d");
  context.drawImage(face, 0, 0, 48, 48);
  const pixels = context.getImageData(0, 0, 48, 48).data;
  const points = [];
  // Keep the outside contour of each transparent cutout for its collision body.
  for (let y = 0; y < 48; y++) {
    let left = 48, right = -1;
    for (let x = 0; x < 48; x++) {
      if (pixels[(y * 48 + x) * 4 + 3] < 96) continue;
      left = Math.min(left, x);
      right = x;
    }
    if (right >= 0) points.push({ x: (left + .5) / 48, y: (y + .5) / 48 },
      { x: (right + .5) / 48, y: (y + .5) / 48 });
  }
  return { image, ...neonSprite(face, yellow), hull: Vertices.hull(points) };
}

// Both piles share the original decoded cutouts and baked frosted neon sprites.
const blockAssetCache = new Map();
function getBlockAssets(base) {
  if (!blockAssetCache.has(base)) {
    blockAssetCache.set(base, Promise.allSettled(cutouts.map(({file,yellow})=>loadBlock(`${base}/cutouts/${file}.png`,yellow))));
  }
  return blockAssetCache.get(base);
}

export default function GlassBurst({ host, layer, tray, barrier, glowTarget, launch, base }) {
  useEffect(() => {
    const area = host.current;
    const canvas = layer.current;
    const landing = tray.current;
    const surface = barrier.current?.firstElementChild;
    const context = canvas?.getContext("2d");
    if (!area || !canvas || !landing || !context) return;

    const engine = Engine.create({ enableSleeping: true, positionIterations: 8 });
    engine.gravity.y = 1.15;
    let disposed = false, started = false, blocks = [], boundaries = [];
    let width = 0, floor = 0, liveFloor = 0, frame = 0, previous = 0, accumulator = 0;
    let surfaceMoving = false;
    let grab, pointerId = null;
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const { world } = engine;

    function draw() {
      context.clearRect(0, 0, width, floor + 88);
      for (const { body, sprite, padding, w, h, center } of blocks) {
        context.save();
        context.translate(body.position.x, body.position.y);
        context.rotate(body.angle);
        context.drawImage(sprite, -center.x-padding, -center.y-padding, w+2*padding, h+2*padding);
        context.restore();
      }
    }

    // The section's top edge is a moving physical floor, not a new burst.
    // Preserve body identities, rotations and sprites; lift bodies contacting it.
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
        for (const { body, w, h } of blocks) {
          Body.setPosition(body, {
            x: Math.max(w / 2, Math.min(nextWidth - w / 2, body.position.x * nextWidth / width)),
            y: Math.min(nextFloor - h / 2, body.position.y + nextFloor - floor)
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

    const assets = getBlockAssets(base);
    // Reuse the exact neon colors already calculated for the block sprites.
    // No additional image downloads or canvas pixel reads for the contact card.
    assets.then(results => {
      if (disposed || !glowTarget?.current) return;
      const colors = [...new Set(results.filter(r=>r.status==="fulfilled")
        .map(r=>r.value.neonColor).filter(Boolean))];
      if (!colors.length) return;
      const stops = colors.map(color=>`rgb(${color})`);
      glowTarget.current.style.setProperty("--contact-neon-gradient",
        `linear-gradient(115deg,${[...stops,stops[0]].join(",")})`);
    });
    launch.current = async (origin, playerWidth) => {
      if (started) return;
      started = true;
      const loaded = (await assets).filter(result => result.status === "fulfilled");
      if (disposed || !loaded.length) return;
      resize();
      const size = Math.min(112, Math.max(42, width * .13));
      const columns = Math.max(3, Math.floor((width - 36) / (size + 5)));
      blocks = loaded.map(({ value: { image, sprite, pad, hull } }, i) => {
        const w = size * (.83 + Math.random() * .24);
        const h = w * image.naturalHeight / image.naturalWidth;
        const vertices = hull.map(({ x, y }) => ({ x: x * w, y: y * h }));
        const center = Vertices.centre(vertices);
        const side = i % 2 ? 1 : -1;
        const slot = i % columns;
        const x = motion.matches ? width / 2 + (slot - (columns - 1) / 2) * (size + 5)
          : origin.x + side * (i / loaded.length) * playerWidth * .32;
        const y = motion.matches ? floor - size * (.65 + Math.floor(i / columns))
          : origin.y - (i % 4) * size * .27;
        const body = Bodies.fromVertices(x, y, [vertices], {
          restitution: .56, friction: .35, frictionAir: .012
        });
        Body.setAngle(body, side * (.10 + Math.random() * .35));
        if (!motion.matches) {
          Body.setVelocity(body, { x: side * (3 + Math.random() * 10), y: -7 - Math.random() * 11 });
          Body.setAngularVelocity(body, side * (.07 + Math.random() * .13));
        }
        return { body, sprite, padding: pad*w/image.naturalWidth, w, h, center };
      });
      Composite.add(world, blocks.map(({ body }) => body));
      // A late asset load must also respect the already-raised surface.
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
      disposed = true;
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
  }, [host, layer, tray, barrier, glowTarget, launch, base]);

  return null;
}


// A separate decorative, naturally settled pile at the bottom of the footer.
// Keep hero physics untouched; simulate only once the footer approaches view.
export function FooterGlassPile({base}) {
  const ref = useRef(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    let disposed=false, near=false, loaded=null, frame=0, engine=null;
    let lastWidth=0,lastHeight=0;
    const settle = () => {
      if (!near || !loaded?.length || disposed) return;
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
      const bodies=loaded.map(({value:{image,sprite,pad,hull}},i)=>{
        const w=size*(.83+((i*37)%23)/100);
        const h=w*image.naturalHeight/image.naturalWidth;
        const vertices=hull.map(({x,y})=>({x:x*w,y:y*h}));
        const center=Vertices.centre(vertices);
        const column=i%columns,row=Math.floor(i/columns);
        const x=(column+.5)*width/columns + Math.sin(i*2.31)*size*.06;
        const y=floor-size*.7-row*size*.95;
        const body=Bodies.fromVertices(x,y,[vertices],{restitution:.16,friction:.55,frictionAir:.035});
        Body.setAngle(body,Math.sin(i*1.93)*.52);
        return {body,sprite,w,h,center,padding:pad*w/image.naturalWidth};
      });
      Composite.add(engine.world,[
        Bodies.rectangle(width/2,floor+30,width+120,60,{isStatic:true}),
        Bodies.rectangle(-30,floor/2,60,height*4,{isStatic:true}),
        Bodies.rectangle(width+30,floor/2,60,height*4,{isStatic:true}),
        ...bodies.map(({body})=>body)
      ]);
      const draw=()=>{
        ctx.clearRect(0,0,width,height);
        for(const {body,sprite,padding,w,h,center} of bodies) {
          ctx.save();
          ctx.translate(body.position.x,body.position.y);
          ctx.rotate(body.angle);
          ctx.drawImage(sprite,-center.x-padding,-center.y-padding,w+2*padding,h+2*padding);
          ctx.restore();
        }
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
      getBlockAssets(base).then(results=>{
        if(disposed) return;
        loaded=results.filter(r=>r.status==="fulfilled");
        settle();
      });
    },{rootMargin:"600px 0px"});
    visibility.observe(canvas);
    return ()=>{
      disposed=true; cancelAnimationFrame(frame);
      visibility.disconnect(); resize.disconnect();
      if(engine) { Composite.clear(engine.world,false); Engine.clear(engine); }
    };
  },[base]);
  return <canvas ref={ref} aria-hidden="true" style={{display:"block",width:"100%",height:"100%"}} />;
}
