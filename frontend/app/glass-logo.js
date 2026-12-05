"use client";
import { useEffect, useRef, useState } from "react";
import styles from "./home-glass.module.css";

// Trace the actual brand mark, including its cutouts, from the existing PNG.
function traceLogo(image, T) {
  const canvas = document.createElement("canvas");
  const scale = 480 / Math.max(image.naturalWidth, image.naturalHeight);
  const w = canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
  const h = canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
  const ctx = canvas.getContext("2d", {willReadFrequently:true});
  ctx.drawImage(image, 0, 0, w, h);
  const data = ctx.getImageData(0,0,w,h).data;
  const mask = new Uint8Array(w*h);
  for(let i=0;i<mask.length;i++) {
    const k=i*4;
    mask[i]=data[k+3]>110 && (data[k]+data[k+1]+data[k+2])/3<175 ? 1:0;
  }
  const inside=(x,y)=>x>=0 && y>=0 && x<w && y<h && mask[y*w+x];
  const edges=new Map();
  const key=(x,y)=>y*(w+1)+x;
  function edge(x,y,a,b) {
    const k=key(x,y), end=key(a,b);
    if(!edges.has(k)) edges.set(k,[]);
    edges.get(k).push(end);
  }
  for(let y=0;y<h;y++) for(let x=0;x<w;x++) if(inside(x,y)) {
    if(!inside(x,y-1)) edge(x,y,x+1,y);
    if(!inside(x+1,y)) edge(x+1,y,x+1,y+1);
    if(!inside(x,y+1)) edge(x+1,y+1,x,y+1);
    if(!inside(x-1,y)) edge(x,y+1,x,y);
  }
  const point=k=>[k%(w+1),Math.floor(k/(w+1))];
  const area=p=>p.reduce((a,v,i)=>{const q=p[(i+1)%p.length];return a+v[0]*q[1]-q[0]*v[1];},0)/2;
  function simplify(p,tol=.85){
    if(p.length<=3)return p;
    const a=p[0],b=p[p.length-1],dx=b[0]-a[0],dy=b[1]-a[1],den=dx*dx+dy*dy;
    let max=0,idx=0;
    for(let i=1;i<p.length-1;i++){
      const t=den?Math.max(0,Math.min(1,((p[i][0]-a[0])*dx+(p[i][1]-a[1])*dy)/den)):0;
      const d=Math.hypot(p[i][0]-a[0]-t*dx,p[i][1]-a[1]-t*dy);
      if(d>max){max=d;idx=i;}
    }
    return max>tol?[...simplify(p.slice(0,idx+1),tol).slice(0,-1),...simplify(p.slice(idx),tol)]:[a,b];
  }
  const loops=[];
  while(edges.size){
    const start=edges.keys().next().value;
    let k=start, p=[],closed=false;
    do{
      p.push(point(k));
      const list=edges.get(k);
      if(!list?.length)break;
      const next=list.pop();
      if(!list.length)edges.delete(k);
      k=next;
      if(k===start){closed=true;break;}
    }while(p.length< (w+1)*(h+1)*4);
    if(!closed||p.length<5||Math.abs(area(p))<30)continue;
    // Filter the raster staircase before fitting smooth curves.
    p=p.map((v,i)=>{let x=0,y=0;const weights=[1,2,3,4,3,2,1];for(let j=-3;j<=3;j++){const q=p[(i+j+p.length)%p.length];x+=q[0]*weights[j+3];y+=q[1]*weights[j+3];}return [x/16,y/16];});
    let split=1;
    for(let i=2;i<p.length;i++) if(Math.hypot(p[i][0]-p[0][0],p[i][1]-p[0][1])>Math.hypot(p[split][0]-p[0][0],p[split][1]-p[0][1]))split=i;
    p=[...simplify(p.slice(0,split+1)).slice(0,-1),...simplify([...p.slice(split),p[0]]).slice(0,-1)];
    if(p.length>2)loops.push({p,a:area(p)});
  }
  function contains(poly,p){
    let yes=false;
    for(let i=0,j=poly.length-1;i<poly.length;j=i++){
      const a=poly[i],b=poly[j];
      if((a[1]>p[1])!==(b[1]>p[1]) && p[0]<(b[0]-a[0])*(p[1]-a[1])/(b[1]-a[1])+a[0])yes=!yes;
    }
    return yes;
  }
  const unit=3.35/Math.max(w,h);
  const coords=p=>p.map(([x,y])=>new T.Vector2((x-w/2)*unit,(h/2-y)*unit));
  // Fit closed quadratic splines instead of straight segments at raster corners.
  function roundedPath(poly, PathType){
    const points=coords(poly);
    const path=new PathType();
    const mid=(a,b)=>new T.Vector2().addVectors(a,b).multiplyScalar(.5);
    const start=mid(points[points.length-1],points[0]);
    path.moveTo(start.x,start.y);
    for(let i=0;i<points.length;i++){
      const p=points[i], end=mid(p,points[(i+1)%points.length]);
      path.quadraticCurveTo(p.x,p.y,end.x,end.y);
    }
    path.closePath();
    return path;
  }
  const outer=loops.filter(l=>l.a>0).map(l=>({...l,shape:roundedPath(l.p,T.Shape)}));
  for(const hole of loops.filter(l=>l.a<0)){
    const owner=outer.filter(l=>contains(l.p,hole.p[0])).sort((a,b)=>a.a-b.a)[0];
    if(owner)owner.shape.holes.push(roundedPath(hole.p,T.Path));
  }
  if(!outer.length)throw new Error("No logo outline found");
  return outer.map(l=>l.shape);
}

// Sample signed planar clearance from the original rounded logo paths.
// The shell and the inset core share this field, so holes and silhouettes
// remain aligned at every rotation angle.
function buildLogoField(shapes, center, scale, T) {
  const contours=shapes.map(shape=>{
    const points=shape.extractPoints(8);
    const project=path=>path.map(p=>new T.Vector2((p.x-center.x)*scale,(p.y-center.y)*scale));
    return {outer:project(points.shape),holes:points.holes.map(project)};
  });
  function contains(poly,x,y){
    let inside=false;
    for(let i=0,j=poly.length-1;i<poly.length;j=i++){
      const a=poly[i],b=poly[j];
      if((a.y>y)!==(b.y>y)&&x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x)inside=!inside;
    }
    return inside;
  }
  const segments = contours.flatMap(c => [c.outer, ...c.holes]).flatMap(poly =>
    poly.map((b, i) => {
      const a = poly[(i + poly.length - 1) % poly.length];
      return {a, b, length: Math.hypot(b.x - a.x, b.y - a.y)};
    }).filter(edge => edge.length > 0)
  );
  const n=193,extent=1.74,step=2*extent/(n-1),field=new Float32Array(n*n);
  const point=(x,y)=>[-extent+x*step,-extent+y*step];
  let peak = 0;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const [px,py]=point(x,y);
    const inside=contours.some(c=>contains(c.outer,px,py)&&!c.holes.some(h=>contains(h,px,py)));
    // Integrate 1/r³ over each line segment. sqrt(2/integral) approaches
    // Euclidean distance at a straight boundary and stays smooth where two
    // or more boundaries are equally close, including at branch junctions.
    let integral = 0;
    for (const {a, b, length} of segments) {
      const ax = a.x - px, ay = a.y - py;
      const bx = b.x - px, by = b.y - py;
      const ra = Math.sqrt(ax * ax + ay * ay), rb = Math.sqrt(bx * bx + by * by);
      const product = ra * rb;
      const denominator = product * (product + ax * bx + ay * by);
      integral += length * (ra + rb) / Math.max(1e-24, denominator);
    }
    field[y*n+x]=Math.sqrt(2/integral)*(inside?1:-1);
  }
  // Filter residual subpixel variation from the PNG trace.
  const kernel=[1,4,6,4,1], scratch=new Float32Array(field.length);
  const clampIndex=i=>Math.max(0,Math.min(n-1,i));
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    let sum=0;
    for(let k=-2;k<=2;k++)sum+=kernel[k+2]*field[y*n+clampIndex(x+k)];
    scratch[y*n+x]=sum/16;
  }
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    let sum=0;
    for(let k=-2;k<=2;k++)sum+=kernel[k+2]*scratch[clampIndex(y+k)*n+x];
    field[y*n+x]=sum/16;
  }
  // Derivatives of the smoothed implicit surface give continuous normals,
  // independent of irregular triangle sizes at the rounded equator.
  const gx=new Float32Array(field.length),gy=new Float32Array(field.length);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=y*n+x;
    peak = Math.max(peak, field[i]);
    gx[i]=(field[y*n+clampIndex(x+1)]-field[y*n+clampIndex(x-1)])/(2*step);
    gy[i]=(field[clampIndex(y+1)*n+x]-field[clampIndex(y-1)*n+x])/(2*step);
  }
  return {field,n,point,gx,gy,peak};
}

// The two nested level sets satisfy z² = gain * (distance - inset).
// Reflection about z=0 closes each skin smoothly at its own outline.
function buildRoundedVolume(layout,inset,halfDepth,T,withColor=false){
  const {field,n,point,gx,gy,peak}=layout;
  const gain = halfDepth * halfDepth / (peak - inset);
  const positions=[],normals=[],indices=[],colors=[],vertexMap=new Map();
  const blue=new T.Color("#0874E8"),sky=new T.Color("#259AF8"),cyan=new T.Color("#20BCEB"),color=new T.Color();
  const node=(x,y)=>{const [px,py]=point(x,y);const i=y*n+x;return {x:px,y:py,d:field[i]-inset,gx:gx[i],gy:gy[i]};};
  const intersection=(a,b)=>{const t=a.d/(a.d-b.d);return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,d:0,gx:a.gx+(b.gx-a.gx)*t,gy:a.gy+(b.gy-a.gy)*t};};
  function clip(tri){
    const out=[];
    for(let i=0;i<3;i++){
      const a=tri[i],b=tri[(i+1)%3];
      if(a.d>=0)out.push(a);
      if((a.d>=0)!==(b.d>=0))out.push(intersection(a,b));
    }
    return out;
  }
  function vertex(p,side){
    const z = side * Math.sqrt(gain * p.d);
    const key=[p.x,p.y,z].map(v=>Math.round(v*1e6)).join(",");
    if(vertexMap.has(key))return vertexMap.get(key);
    const i=positions.length/3;positions.push(p.x,p.y,z);vertexMap.set(key,i);
    // Gradient of the same implicit surface, including its equator.
    const nx = -gain * p.gx, ny = -gain * p.gy, nz = 2 * z;
    const length=Math.hypot(nx,ny,nz);
    if(length>1e-8)normals.push(nx/length,ny/length,nz/length);
    else normals.push(0,0,side);
    if(withColor){
      const lower=Math.exp(-((p.x+.32)**2+(p.y+1.0)**2)/.75);
      const right=Math.exp(-((p.x-1.0)**2+(p.y-.35)**2)/.95);
      color.copy(blue).lerp(sky,.55*right).lerp(cyan,.78*lower);
      colors.push(color.r,color.g,color.b);
    }
    return i;
  }
  function emit(tri){
    const polygon=clip(tri);
    if(polygon.length<3)return;
    const front=polygon.map(p=>vertex(p,1)),back=polygon.map(p=>vertex(p,-1));
    for(let j=1;j<polygon.length-1;j++){
      const a=front[0],b=front[j],c=front[j+1],d=back[0],e=back[j+1],f=back[j];
      if(a!==b&&b!==c&&a!==c)indices.push(a,b,c);
      if(d!==e&&e!==f&&d!==f)indices.push(d,e,f);
    }
  }
  for(let y=0;y<n-1;y++)for(let x=0;x<n-1;x++){
    const a=node(x,y),b=node(x+1,y),c=node(x+1,y+1),d=node(x,y+1);
    emit([a,b,c]);emit([a,c,d]);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute("position",new T.Float32BufferAttribute(positions,3));
  if(withColor)geometry.setAttribute("color",new T.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);
  geometry.setAttribute("normal",new T.Float32BufferAttribute(normals,3));
  geometry.computeBoundingSphere();
  return geometry;
}

// Keep reusable area-weighted samples in shell coordinates so each planted
// cluster follows its point on the logo as the logo turns.
function sampleGrassSurface(shell, MeshSurfaceSampler, T) {
  const sampler = new MeshSurfaceSampler(shell).build();
  const samples = new Float32Array(210000 * 6);
  const root = new T.Vector3(), normal = new T.Vector3();
  for (let i = 0; i < samples.length; i += 6) {
    sampler.sample(root, normal);
    root.toArray(samples, i);
    normal.toArray(samples, i + 3);
  }
  return samples;
}

// Blend two noise scales for ragged pink patches. Compute the color fields
// once per blade in local coordinates rather than every rendered frame.
function meadowNoise(x, y, z) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  const fade = t => t*t*(3 - 2*t);
  const tx = fade(x - ix), ty = fade(y - iy), tz = fade(z - iz);
  function hash(a, b, c) {
    let n = Math.imul(a, 374761393) + Math.imul(b, 668265263) + Math.imul(c, 2147483647);
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  }
  const row = (b, c) => hash(ix, b, c) * (1 - tx) + hash(ix + 1, b, c) * tx;
  const lower = row(iy, iz) * (1 - ty) + row(iy + 1, iz) * ty;
  const upper = row(iy, iz + 1) * (1 - ty) + row(iy + 1, iz + 1) * ty;
  return lower * (1 - tz) + upper * tz;
}

function meadowPattern(x, y, z, target) {
  target[0] = meadowNoise(x*3.3 + 6.2, y*3.3 + 2.7, z*3.3 + 9.1);
  target[1] = .73*meadowNoise(x*4.1 + 1.4, y*4.1 + 8.1, z*4.1 + 3.3)
    + .27*meadowNoise(x*10.5 + 12.1, y*10.5 + 1.4, z*10.5 + 4.5);
}

function createGrass(samples, center, growth, wind, T) {
  const roots = [], directions = [], seeds = [], patterns = [];
  const pattern = [0, 0];
  for (let i = 0; i < samples.length; i += 6) {
    if ((i / 6) % 15 >= 8) continue;
    const x = samples[i], y = samples[i + 1], z = samples[i + 2];
    roots.push(x, y, z);
    meadowPattern(x, y, z, pattern);
    patterns.push(...pattern);
    directions.push(samples[i + 3], samples[i + 4], samples[i + 5]);
    seeds.push(Math.random());
  }
  const geometry = new T.InstancedBufferGeometry();
  geometry.setAttribute("position", new T.Float32BufferAttribute([
    -1,0,0, 1,0,0, -.65,.55,0, .65,.55,0, 0,1,0
  ], 3));
  geometry.setIndex([0,1,2, 2,1,3, 2,3,4]);
  geometry.setAttribute("root", new T.InstancedBufferAttribute(new Float32Array(roots), 3));
  geometry.setAttribute("direction", new T.InstancedBufferAttribute(new Float32Array(directions), 3));
  geometry.setAttribute("seed", new T.InstancedBufferAttribute(new Float32Array(seeds), 1));
  geometry.setAttribute("pattern", new T.InstancedBufferAttribute(new Float32Array(patterns), 2));
  geometry.instanceCount = seeds.length;
  const material = new T.ShaderMaterial({
    side: T.DoubleSide,
    uniforms: {
      growth,
      windPhase: wind.phase,
      windAmount: wind.amount,
      dragBend: wind.bend,
      origin: { value: center }
    },
    vertexShader: `
      attribute vec3 root, direction;
      attribute float seed;
      attribute vec2 pattern;
      uniform float growth, windPhase, windAmount;
      uniform vec2 dragBend;
      uniform vec3 origin;
      varying vec3 tint;
      void main() {
        float t = position.y;
        float distanceFromTap = length(root - origin);
        float arrival = min(.75, distanceFromTap*.22) + seed*.055;
        float grow = smoothstep(arrival, arrival + .19, growth);
        vec3 n = normalize(direction);
        float gust = sin(windPhase - root.x*3.6 + root.y*2.4 + root.z*2.0);
        float flutter = sin(windPhase*1.95 + dot(root, vec3(7.0, -5.0, 6.0)) + seed*3.1);
        vec3 sway = vec3(.76*gust + .24*flutter, .33*flutter, .42*gust) * windAmount;
        vec3 drag = vec3(dragBend.x, dragBend.y, .5*root.x*dragBend.x);
        vec3 drift = vec3(.28, .42, .12*cos(root.x*4.0)) + sway + drag;
        vec3 bend = drift - n*dot(drift,n);
        vec3 axis = normalize(mat3(modelViewMatrix)*n);
        vec4 base = modelViewMatrix*vec4(root - n*.004, 1.);
        vec3 blade = n*t*(.105 + seed*.095) + bend*t*t*.095;
        base.xyz += mat3(modelViewMatrix)*blade*grow;
        vec2 across = vec2(-axis.y, axis.x) + .001*vec2(cos(seed*6.28),sin(seed*6.28));
        base.xy += normalize(across)*position.x*(.0029 + seed*.0018)*grow;
        gl_Position = projectionMatrix*base;
        vec3 sage = vec3(.21,.32,.12), straw = vec3(.66,.53,.23), blush = vec3(.83,.41,.43);
        vec3 hue = mix(sage, straw, smoothstep(.23,.76,pattern.x));
        hue = mix(hue, blush, smoothstep(.43,.70,pattern.y));
        tint = hue*(.43 + .57*t)*(.78 + .28*seed)*(.78 + .22*n.y);
        float ivory = step(.78, fract(seed*17.67));
        tint = mix(tint, mix(vec3(.45,.44,.39), vec3(.99,.97,.91), t), ivory);
      }`,
    fragmentShader: `
      varying vec3 tint;
      void main() {
        gl_FragColor = vec4(tint, 1.);
        #include <colorspace_fragment>
      }`
  });
  const grass = new T.Mesh(geometry, material);
  grass.frustumCulled = false;
  return grass;
}

// Color the ground under the grass so the blue glass cannot show through
// gaps between blades, even where the camera looks straight down the pile.
function createMeadowGround(source, center, growth, T) {
  const geometry = source.clone();
  const positions = geometry.getAttribute("position");
  const normals = geometry.getAttribute("normal");
  const colors = new Float32Array(positions.count * 3);
  const pattern = [0, 0];
  const sage = new T.Color(.14, .23, .085);
  const straw = new T.Color(.45, .36, .15);
  const blush = new T.Color(.54, .26, .28);
  const color = new T.Color();
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i), y = positions.getY(i), z = positions.getZ(i);
    meadowPattern(x, y, z, pattern);
    const mottling = meadowNoise(x*44, y*44, z*44);
    color.copy(sage).lerp(straw, T.MathUtils.smoothstep(pattern[0], .23, .76));
    color.lerp(blush, T.MathUtils.smoothstep(pattern[1], .43, .70));
    color.multiplyScalar((.72 + .28*mottling) * (.86 + .14*normals.getY(i)));
    color.toArray(colors, i * 3);
    positions.setXYZ(i, x + .004*normals.getX(i), y + .004*normals.getY(i),
      z + .004*normals.getZ(i));
  }
  geometry.setAttribute("color", new T.BufferAttribute(colors, 3));
  const material = new T.ShaderMaterial({
    vertexColors: true,
    uniforms: { growth, origin: { value: center } },
    vertexShader: `
      varying vec3 root, tint;
      void main() {
        root = position;
        tint = color;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform float growth;
      uniform vec3 origin;
      varying vec3 root, tint;
      void main() {
        float arrival = min(.75, length(root - origin)*.22);
        if (growth < arrival + .12) discard;
        gl_FragColor = vec4(tint, 1.0);
        #include <colorspace_fragment>
      }`
  });
  return new T.Mesh(geometry, material);
}

export default function GlassLogo({src}){
  const host=useRef(null);
  const [ready,setReady]=useState(false);
  useEffect(()=>{
    const el=host.current;
    if(!el)return;
    let cancelled=false,renderer,environment,geometry,material,room,pmrem,resizeObserver,intersection,frame=0,visible=true;
    const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
    let mesh,scene,camera;
    const inclusions=[];
    let removeInteraction=()=>{};
    async function setup(){
      try{
        const T=await import("three");
        const {RoomEnvironment}=await import("three/addons/environments/RoomEnvironment.js");
        const {MeshSurfaceSampler}=await import("three/addons/math/MeshSurfaceSampler.js");
        const img=new Image();img.src=src;await img.decode();
        if(cancelled)return;
        const shapes=traceLogo(img,T);
        const bounds=new T.Box2();
        shapes.forEach(shape=>shape.getPoints(12).forEach(p=>bounds.expandByPoint(p)));
        const center=bounds.getCenter(new T.Vector2());
        const size=bounds.getSize(new T.Vector2());
        const scale=3.25/Math.max(size.x,size.y);
        const layout=buildLogoField(shapes,center,scale,T);
        // A round, continuous outer envelope and a smaller fully enclosed core.
        geometry=buildRoundedVolume(layout,0,.43,T);
        renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:"low-power"});
        renderer.setClearColor(0xffffff,0);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
        renderer.outputColorSpace=T.SRGBColorSpace;
        renderer.toneMapping=T.ACESFilmicToneMapping;
        renderer.toneMappingExposure=1.02;
        renderer.transmissionResolutionScale=.75;
        renderer.domElement.setAttribute("aria-hidden","true");
        scene=new T.Scene();
        camera=new T.PerspectiveCamera(35,1,.1,100);
        camera.position.set(0,0,8.5);
        room=new RoomEnvironment();
        pmrem=new T.PMREMGenerator(renderer);
        environment=pmrem.fromScene(room,.05);
        scene.environment=environment.texture;
        room.dispose();room=null;pmrem.dispose();pmrem=null;
        material=new T.MeshPhysicalMaterial({
          color:0xffffff,metalness:0,roughness:.32,
          transmission:.98,thickness:.32,ior:1.37,
          clearcoat:.07,clearcoatRoughness:.32,envMapIntensity:.95,
          attenuationColor:new T.Color("#ffffff"),attenuationDistance:5
        });
        // Concentrate the white frost at grazing angles to keep the core clear head-on.
        material.onBeforeCompile = shader => {
          shader.fragmentShader = shader.fragmentShader.replace(
            "#include <opaque_fragment>",
            `
              float resinAngle = clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
              float whiteFrost = 0.06 + 0.32 * pow(1.0 - resinAngle, 1.7);
              outgoingLight = mix(outgoingLight, vec3(1.45), whiteFrost);
              #include <opaque_fragment>
            `
          );
        };
        mesh=new T.Group();
        const shell=new T.Mesh(geometry,material);
        mesh.add(shell);
        const coreGeometry=buildRoundedVolume(layout,.085,.28,T,true);
        const coreMaterial=new T.MeshStandardMaterial({
          color:0xffffff,vertexColors:true,roughness:.58,metalness:0,
          emissive:0x0865c8,emissiveIntensity:.065
        });
        const core=new T.Mesh(coreGeometry,coreMaterial);
        mesh.add(core);
        inclusions.push(core);
        mesh.rotation.set(-.12,-.40,.025);
        scene.add(mesh);
        const light=new T.DirectionalLight(0xffffff,1.65);light.position.set(-3,5,4);scene.add(light);
        const rim=new T.DirectionalLight(0xffffff,1.15);rim.position.set(4,1,-3);scene.add(rim);
        const resize=()=>{
          const w=el.clientWidth,h=el.clientHeight;if(!w||!h)return;
          renderer.setSize(w,h,false);camera.aspect=w/h;
          camera.position.z=8.5*Math.max(1,1/camera.aspect);
          camera.updateProjectionMatrix();renderer.render(scene,camera);
        };
        el.appendChild(renderer.domElement);
        resize();setReady(true);
        resizeObserver=new ResizeObserver(resize);resizeObserver.observe(el);
        intersection=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;});intersection.observe(el);
        let last = 0, elapsed = 0, spinTime = 0, growthStarted = 0;
        let pointerId = null, previousX = 0, previousY = 0, turn = 0;
        const dragTravel = new T.Vector2();
        const dragSpeed = new T.Vector2();
        const bendSpeed = new T.Vector2();
        const wind = {
          phase: { value: 0 },
          amount: { value: 0 },
          bend: { value: new T.Vector2() }
        };
        const ray = new T.Raycaster(), cursor = new T.Vector2();
        const growth = { value: 0 };
        let planted = false;
        function hitLogo(x, y) {
          cursor.set(x, y);
          ray.setFromCamera(cursor, camera);
          // The original shell remains the hit target under the grown grass.
          return ray.intersectObject(shell, false)[0];
        }
        // A pointer can enter through a gap in the rotating mark. Start the
        // wave on the nearest projected surface in that case.
        function hoverOrigin(x, y) {
          const positions = geometry.getAttribute("position");
          const local = new T.Vector3(), projected = new T.Vector3();
          let best = Infinity, nearest = 0;
          for (let i = 0; i < positions.count; i++) {
            local.fromBufferAttribute(positions, i);
            projected.copy(local).applyMatrix4(shell.matrixWorld).project(camera);
            const distance = ((projected.x - x) * camera.aspect) ** 2 + (projected.y - y) ** 2;
            if (distance < best) { best = distance; nearest = i; }
          }
          return local.fromBufferAttribute(positions, nearest);
        }
        function plant(x, y, hover = false) {
          if (planted) return false;
          const hit = hitLogo(x, y);
          if (!hit && !hover) return false;
          const center = hit ? shell.worldToLocal(hit.point) : hoverOrigin(x, y);
          const samples = sampleGrassSurface(shell, MeshSurfaceSampler, T);
          const grass = createGrass(samples, center, growth, wind, T);
          const ground = createMeadowGround(geometry, center, growth, T);
          growthStarted = performance.now();
          planted = true;
          // The drag handler suppresses panning only when the logo is grabbed.
          el.style.touchAction = "pan-y pinch-zoom";
          mesh.add(grass, ground);
          inclusions.push(grass, ground);
          return true;
        }
        const pointerPosition = event => {
          const rect = el.getBoundingClientRect();
          return [(event.clientX - rect.left) / rect.width * 2 - 1,
            1 - (event.clientY - rect.top) / rect.height * 2];
        };
        const plantAtPointer = event => {
          if (!planted) plant(...pointerPosition(event));
        };
        const preventDragScroll = event => {
          if (pointerId !== null && event.cancelable) event.preventDefault();
        };
        const startDrag = event => {
          if (!event.isPrimary || (event.pointerType !== "touch" && event.button !== 0) || pointerId !== null) return;
          const position = pointerPosition(event);
          if (!planted) {
            if (!plant(...position)) return;
          } else if (!hitLogo(...position)) return;
          pointerId = event.pointerId;
          previousX = event.clientX;
          previousY = event.clientY;
          el.setPointerCapture(pointerId);
          window.addEventListener("wheel", preventDragScroll, { passive: false, capture: true });
          el.style.cursor = "grabbing";
        };
        const movePointer = event => {
          if (event.pointerId === pointerId) {
            const scale = 2 * Math.PI / el.clientWidth;
            const dx = (event.clientX - previousX) * scale;
            turn += dx;
            dragTravel.x += dx;
            dragTravel.y -= (event.clientY - previousY) * scale;
            previousX = event.clientX;
            previousY = event.clientY;
          } else if (!planted && event.isPrimary && event.pointerType === "touch" && event.buttons) {
            startDrag(event);
          } else if (event.pointerType === "mouse" && !event.buttons) {
            if (!planted) plant(...pointerPosition(event), true);
          }
        };
        const endDrag = event => {
          if (event.pointerId !== pointerId) return;
          pointerId = null;
          window.removeEventListener("wheel", preventDragScroll, true);
          el.style.removeProperty("cursor");
          // Pointer capture is released by the browser on pointerup/cancel.
        };
        const keydown = event => {
          if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault();
            turn += event.key === "ArrowRight" ? Math.PI / 8 : -Math.PI / 8;
            return;
          }
          if (event.key !== "Enter" && event.key !== " ") return;
          event.preventDefault();
          if (event.repeat) return;
          for (const y of [0, .25, -.25, .45, -.45]) {
            if ([0, -.25, .25, -.45, .45].some(x => plant(x, y))) return;
          }
        };
        const listeners = {
          pointerenter:movePointer, pointermove:movePointer, pointerdown:startDrag,
          pointerup:endDrag, pointercancel:endDrag, lostpointercapture:endDrag,
          click:plantAtPointer, keydown
        };
        for (const [name, handler] of Object.entries(listeners)) el.addEventListener(name, handler);
        if (window.matchMedia("(hover: hover)").matches && el.matches(":hover")) {
          plant(0, 0, true);
        }
        // Keep this listener in place before a gesture begins so the browser
        // can wait for it before starting native touch scrolling.
        el.addEventListener("touchmove", preventDragScroll, { passive: false });
        removeInteraction = () => {
          el.removeEventListener("touchmove", preventDragScroll);
          window.removeEventListener("wheel", preventDragScroll, true);
          for (const [name, handler] of Object.entries(listeners)) el.removeEventListener(name, handler);
          if (pointerId !== null && el.hasPointerCapture(pointerId)) el.releasePointerCapture(pointerId);
          el.style.removeProperty("touch-action");
          el.style.removeProperty("cursor");
        };
        function updateWind(dt) {
          const bend = wind.bend.value;
          if (reduced.matches) {
            wind.amount.value = 0;
            bend.set(0, 0);
            bendSpeed.set(0, 0);
            dragSpeed.set(0, 0);
            dragTravel.set(0, 0);
            return;
          }
          if (!dt) return;

          // Smooth pointer velocity, then let the fibers lag behind and
          // rebound with a damped spring. A stopped pointer contributes zero.
          const response = 1 - Math.exp(-24 * dt);
          dragSpeed.x += (T.MathUtils.clamp(dragTravel.x / dt, -16, 16) - dragSpeed.x) * response;
          dragSpeed.y += (T.MathUtils.clamp(dragTravel.y / dt, -16, 16) - dragSpeed.y) * response;
          dragTravel.set(0, 0);
          const energy = Math.min(1, dragSpeed.length() / 12);
          const steps = Math.ceil(dt * 120);
          const step = dt / steps;
          for (let i = 0; i < steps; i++) {
            bendSpeed.x += (-160 * (.12*dragSpeed.x + bend.x) - 12*bendSpeed.x) * step;
            bendSpeed.y += (-160 * (.12*dragSpeed.y + bend.y) - 12*bendSpeed.y) * step;
            bend.addScaledVector(bendSpeed, step);
          }
          wind.phase.value += (2.6 + 11*energy) * dt;
          wind.amount.value = .95 + .7*energy;
        }
        function tick(now){
          if(cancelled)return;
          frame=requestAnimationFrame(tick);
          const dt=last?Math.min((now-last)/1000,.05):0;last=now;
          if(!visible)return;
          if (planted) updateWind(dt);
          if (!reduced.matches) {
            elapsed += dt;
            if (pointerId === null) spinTime += dt;
          }
          mesh.position.y = .13*Math.sin(elapsed*2*Math.PI/4.8);
          mesh.rotation.set(-.12+.085*Math.sin(elapsed*2*Math.PI/5.6),
            -.40-spinTime*2*Math.PI/16+turn, .025+.078*Math.sin(elapsed*2*Math.PI/4.1));
          if (planted && growth.value < 1) {
            growth.value = reduced.matches ? 1 : T.MathUtils.clamp((now - growthStarted) / 2600, 0, 1);
            if (growth.value === 1) {
              shell.visible = false;
              core.visible = false;
            }
          }
          renderer.render(scene,camera);
        }
        frame=requestAnimationFrame(tick);
      }catch(error){if(!cancelled)console.warn("Glass logo fallback",error);}
    }
    setup();
    return()=>{cancelled=true;cancelAnimationFrame(frame);removeInteraction();resizeObserver?.disconnect();intersection?.disconnect();geometry?.dispose();material?.dispose();inclusions.forEach(ball=>{ball.geometry.dispose();ball.material.dispose();});environment?.dispose();room?.dispose();pmrem?.dispose();renderer?.domElement.remove();renderer?.dispose();};
  },[src]);
  return <div className={styles.logoStage} ref={host} role={ready?"button":"img"} tabIndex={ready?0:undefined} data-ready={ready?"true":"false"} aria-label={ready?"Grow meadow grass on the Ria Choi logo. Drag or use the arrow keys to turn it.":"Floating glass Ria Choi logo"}>
    {!ready&&<img className={styles.logoFallback} src={src} alt="" draggable={false}/>}
  </div>;
}
