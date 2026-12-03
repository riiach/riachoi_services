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

export default function GlassLogo({src}){
  const host=useRef(null);
  const [ready,setReady]=useState(false);
  useEffect(()=>{
    const el=host.current;
    if(!el)return;
    let cancelled=false,renderer,environment,geometry,material,room,pmrem,resizeObserver,intersection,frame=0,visible=true;
    const reduced=window.matchMedia("(prefers-reduced-motion: reduce)");
    let mesh,scene,camera;
    async function setup(){
      try{
        const T=await import("three");
        const {RoomEnvironment}=await import("three/addons/environments/RoomEnvironment.js");
        const img=new Image();img.src=src;await img.decode();
        if(cancelled)return;
        geometry=new T.ExtrudeGeometry(traceLogo(img,T),{depth:.30,bevelEnabled:true,bevelThickness:.065,bevelSize:.027,bevelSegments:10,curveSegments:6,steps:1});
        geometry.center();
        geometry.computeBoundingBox();
        const size=geometry.boundingBox.getSize(new T.Vector3());
        geometry.scale(3.25/Math.max(size.x,size.y),3.25/Math.max(size.x,size.y),1);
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
        material=new T.MeshPhysicalMaterial({color:0x191919,metalness:0,roughness:.15,transmission:.55,thickness:.45,ior:1.48,clearcoat:1,clearcoatRoughness:.08,envMapIntensity:1.25,attenuationColor:new T.Color(0x242424),attenuationDistance:.85});
        mesh=new T.Mesh(geometry,material);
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
    return()=>{cancelled=true;cancelAnimationFrame(frame);resizeObserver?.disconnect();intersection?.disconnect();geometry?.dispose();material?.dispose();environment?.dispose();room?.dispose();pmrem?.dispose();renderer?.domElement.remove();renderer?.dispose();};
  },[src]);
  return <div className={styles.logoStage} ref={host} role="img" aria-label="Floating glass Ria Choi logo">
    {!ready&&<img className={styles.logoFallback} src={src} alt="" draggable={false}/>}
  </div>;
}
