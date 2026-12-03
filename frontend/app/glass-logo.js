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

// Smooth face normals across the bevel's duplicated vertices without
// allowing large triangulated cap faces to dominate the curved normals.
function smoothNormals(geometry,T){
  const p=geometry.getAttribute("position"), n=geometry.getAttribute("normal");
  const sums=new Map(), keys=[];
  const a=new T.Vector3(),b=new T.Vector3(),c=new T.Vector3();
  const u=new T.Vector3(),v=new T.Vector3(),face=new T.Vector3();
  const key=i=>[p.getX(i),p.getY(i),p.getZ(i)].map(x=>Math.round(x*100000)).join(",");
  for(let i=0;i<p.count;i+=3){
    a.fromBufferAttribute(p,i);b.fromBufferAttribute(p,i+1);c.fromBufferAttribute(p,i+2);
    face.crossVectors(u.subVectors(b,a),v.subVectors(c,a));
    if(face.lengthSq()<1e-20)continue;
    face.normalize();
    const tri=[a,b,c];
    for(let j=0;j<3;j++){
      const k=key(i+j);keys[i+j]=k;
      const weight=u.subVectors(tri[(j+1)%3],tri[j]).angleTo(v.subVectors(tri[(j+2)%3],tri[j]));
      if(!sums.has(k))sums.set(k,new T.Vector3());
      sums.get(k).addScaledVector(face,weight);
    }
  }
  for(const value of sums.values())value.normalize();
  for(let i=0;i<p.count;i++){
    const normal=sums.get(keys[i]||key(i));
    if(normal&&normal.lengthSq()>.5)n.setXYZ(i,normal.x,normal.y,normal.z);
  }
  n.needsUpdate=true;
}

// Find the broad, rounded regions of the original silhouette. The spheres
// are separate opaque meshes inside a transmissive resin casting, not a decal.
function placeInclusions(shapes, center, scale, T) {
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
  function boundaryDistance(poly,x,y){
    let best=Infinity;
    for(let i=0,j=poly.length-1;i<poly.length;j=i++){
      const a=poly[j],b=poly[i],dx=b.x-a.x,dy=b.y-a.y;
      const t=Math.max(0,Math.min(1,((x-a.x)*dx+(y-a.y)*dy)/Math.max(1e-12,dx*dx+dy*dy)));
      const d=(x-a.x-t*dx)**2+(y-a.y-t*dy)**2;
      best=Math.min(best,d);
    }
    return Math.sqrt(best);
  }
  const n=81, spacing=3.3/(n-1), field=new Float32Array(n*n);
  const point=(x,y)=>[-1.65+x*spacing,-1.65+y*spacing];
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const [px,py]=point(x,y);
    const region=contours.find(c=>contains(c.outer,px,py)&&!c.holes.some(h=>contains(h,px,py)));
    if(!region)continue;
    let clearance=boundaryDistance(region.outer,px,py);
    for(const hole of region.holes)clearance=Math.min(clearance,boundaryDistance(hole,px,py));
    field[y*n+x]=clearance;
  }
  const candidates=[];
  for(let y=1;y<n-1;y++)for(let x=1;x<n-1;x++){
    const d=field[y*n+x];if(d<.11)continue;
    let peak=true;
    for(let dy=-2;dy<=2&&peak;dy++)for(let dx=-2;dx<=2;dx++){
      if(x+dx<0||x+dx>=n||y+dy<0||y+dy>=n)continue;
      if(field[(y+dy)*n+x+dx]>d+.0001){peak=false;break;}
    }
    const [px,py]=point(x,y);
    candidates.push({x:px,y:py,clearance:d,peak});
  }
  candidates.sort((a,b)=>Number(b.peak)-Number(a.peak)||b.clearance-a.clearance);
  const placed=[];
  for(const c of candidates){
    const r=Math.min(.245,c.clearance*.67);
    if(placed.some(p=>Math.hypot(p.x-c.x,p.y-c.y)<Math.max(.56,p.r+r+.19)))continue;
    placed.push({...c,r});
    if(placed.length===4)break;
  }
  // Fixed local coordinates make every inclusion rotate with the logo.
  return { placements:placed.sort((a,b)=>b.y-a.y||a.x-b.x), field, n, spacing, point };
}

// One continuous, rounded inner core. The signed clearance field keeps
// the connectors inside the original silhouette (including its cutouts).
// Clip every grid triangle against the inset contour and round its Z profile.
function buildConnectedCore(layout,T) {
  const {placements,field,n,point}=layout;
  const positions=[], indices=[], vertexMap=new Map();
  const inset=.045;
  const node=(x,y)=>{const [px,py]=point(x,y);return {x:px,y:py,d:field[y*n+x]-inset};};
  const lerp=(a,b)=>{const t=a.d/(a.d-b.d);return {x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,d:0};};
  function clip(tri){
    const out=[];
    for(let i=0;i<3;i++){
      const a=tri[i],b=tri[(i+1)%3];
      if(a.d>=0)out.push(a);
      if((a.d>=0)!==(b.d>=0))out.push(lerp(a,b));
    }
    return out;
  }
  function vertex(p,side){
    const lobe=placements.reduce((a,c)=>Math.max(a,Math.exp(-((p.x-c.x)**2+(p.y-c.y)**2)/(.14+c.r*c.r))),0);
    // Narrow necks taper softly, while the original bead positions remain bulbous.
    const height=(.115+.105*lobe)*Math.sqrt(Math.max(0,Math.min(1,p.d/.19)));
    const z=side*height;
    const key=[p.x,p.y,z].map(v=>Math.round(v*1e6)).join(",");
    if(vertexMap.has(key))return vertexMap.get(key);
    const i=positions.length/3;positions.push(p.x,p.y,z);vertexMap.set(key,i);return i;
  }
  function emit(tri){
    const polygon=clip(tri);
    if(polygon.length<3)return;
    const front=polygon.map(p=>vertex(p,1)),back=polygon.map(p=>vertex(p,-1));
    for(let j=1;j<polygon.length-1;j++){
      if(new Set([front[0],front[j],front[j+1]]).size===3)indices.push(front[0],front[j],front[j+1]);
      if(new Set([back[0],back[j],back[j+1]]).size===3)indices.push(back[0],back[j+1],back[j]);
    }
  }
  for(let y=0;y<n-1;y++)for(let x=0;x<n-1;x++){
    const a=node(x,y),b=node(x+1,y),c=node(x+1,y+1),d=node(x,y+1);
    emit([a,b,c]);emit([a,c,d]);
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute("position",new T.Float32BufferAttribute(positions,3));
  geometry.setIndex(indices);geometry.computeVertexNormals();
  return geometry;
}

// Object-local Z gradients remain attached to the casting as it rotates.
// A soft color halo bridges the solid inclusions and the surrounding resin.
function applyResinDepth(material, placements, colors, T, halfDepth) {
  const centers=Array.from({length:4},(_,i)=>{
    const p=placements[i];
    return new T.Vector4(p?.x??0,p?.y??0,i%2===0?.025:-.025,p?.r??0);
  });
  const palette=Array.from({length:4},(_,i)=>new T.Color(colors[i%colors.length]));
  material.onBeforeCompile=shader=>{
    shader.uniforms.resinCenters={value:centers};
    shader.uniforms.resinColors={value:palette};
    shader.uniforms.resinHalfDepth={value:halfDepth};
    shader.vertexShader=shader.vertexShader
      .replace("#include <common>","#include <common>\nvarying vec3 vResinLocal;")
      .replace("#include <begin_vertex>","#include <begin_vertex>\nvResinLocal = position;");
    shader.fragmentShader=shader.fragmentShader
      .replace("#include <common>",`#include <common>
        varying vec3 vResinLocal;
        uniform vec4 resinCenters[4];
        uniform vec3 resinColors[4];
        uniform float resinHalfDepth;`)
      .replace("#include <color_fragment>",`#include <color_fragment>
        float resinDepth = smoothstep(0.0, 1.0, abs(vResinLocal.z) / resinHalfDepth);
        float resinWeight = 0.0;
        vec3 resinTint = vec3(0.0);
        for (int i = 0; i < 4; i++) {
          float radius = resinCenters[i].w;
          if (radius > 0.001) {
            vec3 delta = vResinLocal - resinCenters[i].xyz;
            float radial = length(delta.xy) / (radius * 1.85);
            float axial = abs(delta.z) / resinHalfDepth;
            float halo = exp(-2.2 * radial * radial - 0.65 * axial * axial);
            resinTint += resinColors[i] * halo;
            resinWeight += halo;
          }
        }
        float tintStrength = min(0.58, resinWeight * mix(0.67, 0.34, resinDepth));
        vec3 tintColor = resinTint / max(resinWeight, 0.0001);
        diffuseColor.rgb = mix(diffuseColor.rgb, tintColor, tintStrength);
      `)
      .replace("#include <roughnessmap_fragment>",`#include <roughnessmap_fragment>
        // Clear sidewalls, softly frosted front/back faces over the inclusions.
        roughnessFactor = mix(0.18, 0.43, resinDepth);
        roughnessFactor += 0.065 * clamp(resinWeight, 0.0, 1.0);
      `);
  };
  material.customProgramCacheKey=()=> "resin-depth-halo-v1";
}

// Soften the sphere's projected edge in addition to its front/back Z gradient.
// The sphere stays opaque so it remains visible in the transmission render pass.
function applyInclusionDepth(material, radius, T) {
  material.onBeforeCompile=shader=>{
    shader.uniforms.inclusionRadius={value:radius};
    shader.uniforms.inclusionMist={value:new T.Color("#d7efff")};
    shader.vertexShader=shader.vertexShader
      .replace("#include <common>","#include <common>\nvarying vec3 vInclusionLocal;")
      .replace("#include <begin_vertex>","#include <begin_vertex>\nvInclusionLocal = position;");
    shader.fragmentShader=shader.fragmentShader
      .replace("#include <common>",`#include <common>
        varying vec3 vInclusionLocal;
        uniform float inclusionRadius;
        uniform vec3 inclusionMist;`)
      .replace("#include <color_fragment>",`#include <color_fragment>
        float zFade = smoothstep(0.15, 1.0, abs(vInclusionLocal.z) / inclusionRadius);
        diffuseColor.rgb = mix(diffuseColor.rgb, inclusionMist, zFade * 0.16);
      `)
      .replace("#include <normal_fragment_maps>",`#include <normal_fragment_maps>
        float facing = clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0);
        float softRim = 1.0 - smoothstep(0.05, 0.8, facing);
        diffuseColor.rgb = mix(diffuseColor.rgb, inclusionMist, softRim * 0.72);
      `);
  };
  material.customProgramCacheKey=()=> "inclusion-depth-rim-v1";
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
    async function setup(){
      try{
        const T=await import("three");
        const {RoomEnvironment}=await import("three/addons/environments/RoomEnvironment.js");
        const img=new Image();img.src=src;await img.decode();
        if(cancelled)return;
        const shapes=traceLogo(img,T);
        geometry=new T.ExtrudeGeometry(shapes,{depth:.58,bevelEnabled:true,bevelThickness:.065,bevelSize:.027,bevelSegments:10,curveSegments:6,steps:1});
        geometry.computeBoundingBox();
        const center=geometry.boundingBox.getCenter(new T.Vector3());
        const size=geometry.boundingBox.getSize(new T.Vector3());
        const scale=3.25/Math.max(size.x,size.y);
        geometry.translate(-center.x,-center.y,-center.z);
        geometry.scale(scale,scale,1);
        smoothNormals(geometry,T);
        renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:"low-power"});
        renderer.setClearColor(0xffffff,0);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
        renderer.outputColorSpace=T.SRGBColorSpace;
        renderer.toneMapping=T.ACESFilmicToneMapping;
        renderer.toneMappingExposure=1.15;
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
          color:0xf5faff,metalness:0,roughness:.38,
          transmission:1,thickness:.48,ior:1.44,
          clearcoat:.22,clearcoatRoughness:.24,envMapIntensity:1.05,
          attenuationColor:new T.Color("#eff7ff"),attenuationDistance:5
        });
        // Keep the original outline and holes. Only the casting's depth is
        // increased to fit real spheres without protruding through its faces.
        mesh=new T.Group();
        const shell=new T.Mesh(geometry,material);
        mesh.add(shell);
        const colors=[0x91d7ff,0x9de4ff,0x91d7ff,0xa6e2ff];
        const layout=placeInclusions(shapes,center,scale,T);
        applyResinDepth(material,layout.placements,colors,T,size.z/2);
        const coreGeometry=buildConnectedCore(layout,T);
        const coreMaterial=new T.MeshStandardMaterial({color:0x8ed6ff,roughness:.62,metalness:0});
        applyInclusionDepth(coreMaterial,.22,T);
        const core=new T.Mesh(coreGeometry,coreMaterial);
        mesh.add(core);
        inclusions.push(core);
        mesh.rotation.set(-.12,-.40,.025);
        scene.add(mesh);
        const light=new T.DirectionalLight(0xffffff,2);light.position.set(-3,5,4);scene.add(light);
        const rim=new T.DirectionalLight(0xffffff,1.4);rim.position.set(4,1,-3);scene.add(rim);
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
        let last=0,elapsed=0,wasReduced=false;
        function tick(now){
          if(cancelled)return;
          frame=requestAnimationFrame(tick);
          const dt=last?Math.min((now-last)/1000,.05):0;last=now;
          if(!visible)return;
          if(reduced.matches){
            if(!wasReduced){
              mesh.position.y=0;mesh.rotation.set(-.12,-.40,.025);
              renderer.render(scene,camera);
            }
            wasReduced=true;return;
          }
          wasReduced=false;
          elapsed+=dt;
          mesh.position.y=.13*Math.sin(elapsed*2*Math.PI/4.8);
          mesh.rotation.y=-.40-elapsed*2*Math.PI/16;
          mesh.rotation.x=-.12+.055*Math.sin(elapsed*2*Math.PI/7);
          mesh.rotation.z=.025+.025*Math.sin(elapsed*2*Math.PI/6);
          renderer.render(scene,camera);
        }
        frame=requestAnimationFrame(tick);
      }catch(error){if(!cancelled)console.warn("Glass logo fallback",error);}
    }
    setup();
    return()=>{cancelled=true;cancelAnimationFrame(frame);resizeObserver?.disconnect();intersection?.disconnect();geometry?.dispose();material?.dispose();inclusions.forEach(ball=>{ball.geometry.dispose();ball.material.dispose();});environment?.dispose();room?.dispose();pmrem?.dispose();renderer?.domElement.remove();renderer?.dispose();};
  },[src]);
  return <div className={styles.logoStage} ref={host} role="img" aria-label="Floating glass Ria Choi logo">
    {!ready&&<img className={styles.logoFallback} src={src} alt="" draggable={false}/>}
  </div>;
}
