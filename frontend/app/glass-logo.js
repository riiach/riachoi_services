"use client";
import { useEffect, useRef, useState } from "react";
import styles from "./home-glass.module.css";

// Trace the actual brand mark, including its cutouts, from the existing PNG.
function traceLogo(image, T) {
  const canvas = document.createElement("canvas");
  const scale = 220 / Math.max(image.naturalWidth, image.naturalHeight);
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
  function simplify(p,tol=.7){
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
    if(!closed||p.length<5||Math.abs(area(p))<8)continue;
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
  const outer=loops.filter(l=>l.a>0).map(l=>({...l,shape:new T.Shape(coords(l.p))}));
  for(const hole of loops.filter(l=>l.a<0)){
    const owner=outer.filter(l=>contains(l.p,hole.p[0])).sort((a,b)=>a.a-b.a)[0];
    if(owner)owner.shape.holes.push(new T.Path(coords(hole.p)));
  }
  if(!outer.length)throw new Error("No logo outline found");
  return outer.map(l=>l.shape);
}

export default function GlassLogo({src}){
  const host=useRef(null);
  const motion=useRef({hover:false,drag:false,lastX:0,delta:0,spin:false});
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
        geometry=new T.ExtrudeGeometry(traceLogo(img,T),{depth:.30,bevelEnabled:true,bevelThickness:.035,bevelSize:.025,bevelSegments:4,curveSegments:16,steps:1});
        geometry.center();
        geometry.computeBoundingBox();
        const size=geometry.boundingBox.getSize(new T.Vector3());
        geometry.scale(3.25/Math.max(size.x,size.y),3.25/Math.max(size.x,size.y),1);
        renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:"low-power"});
        renderer.setClearColor(0xffffff,0);
        renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.75));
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
        material=new T.MeshPhysicalMaterial({color:0xc7d9e6,metalness:0,roughness:.13,transmission:.78,thickness:.45,ior:1.48,clearcoat:1,clearcoatRoughness:.08,envMapIntensity:1.5,attenuationColor:new T.Color(0xc7d9e6),attenuationDistance:2.5});
        mesh=new T.Mesh(geometry,material);
        mesh.rotation.set(-.07,-.27,0);
        scene.add(mesh);
        const light=new T.DirectionalLight(0xffffff,2);light.position.set(-3,5,4);scene.add(light);
        const rim=new T.DirectionalLight(0xc5deff,1.4);rim.position.set(4,1,-3);scene.add(rim);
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
        let last=0,target=-.27,angle=-.27,dirty=true;
        function tick(now){
          if(cancelled)return;
          frame=requestAnimationFrame(tick);
          const dt=Math.min((now-last)/1000||0,.05);last=now;
          if(!visible)return;
          const m=motion.current;
          if(reduced.matches){target=angle=-.27;m.delta=0;m.spin=false;}
          else if(m.drag){target+=m.delta;m.delta=0;}
          else if(m.hover){target+=dt*1.8;}
          else if(m.spin){target+=Math.PI*2;m.spin=false;}
          else if(Math.abs(target-angle)<.015){target=Math.round((angle+.27)/(Math.PI*2))*Math.PI*2-.27;}
          angle+=(target-angle)*(1-Math.exp(-dt*10));
          if(dirty||Math.abs(mesh.rotation.y-angle)>.0001){
            mesh.rotation.y=angle;renderer.render(scene,camera);dirty=false;
          }
        }
        frame=requestAnimationFrame(tick);
      }catch(error){if(!cancelled)console.warn("Glass logo fallback",error);}
    }
    setup();
    return()=>{cancelled=true;cancelAnimationFrame(frame);resizeObserver?.disconnect();intersection?.disconnect();geometry?.dispose();material?.dispose();environment?.dispose();room?.dispose();pmrem?.dispose();renderer?.domElement.remove();renderer?.dispose();};
  },[src]);
  return <button type="button" className={styles.logoStage} ref={host} aria-label="Rotate Ria Choi logo"
    onPointerEnter={e=>{if(e.pointerType==="mouse")motion.current.hover=true;}}
    onPointerLeave={()=>{motion.current.hover=false;}}
    onPointerDown={e=>{if(e.pointerType==="touch"||e.pointerType==="pen"){motion.current.drag=true;motion.current.lastX=e.clientX;e.currentTarget.setPointerCapture(e.pointerId);}}}
    onPointerMove={e=>{const m=motion.current;if(m.drag){m.delta+=(e.clientX-m.lastX)*.016;m.lastX=e.clientX;}}}
    onPointerUp={()=>{motion.current.drag=false;}}
    onPointerCancel={()=>{motion.current.drag=false;}}
    onLostPointerCapture={()=>{motion.current.drag=false;}}
    onClick={e=>{if(e.detail===0)motion.current.spin=true;}}>
    {!ready&&<img className={styles.logoFallback} src={src} alt="" draggable={false}/>}
  </button>;
}
