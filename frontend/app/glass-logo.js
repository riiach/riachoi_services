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

// Build object-space material maps from the original logo silhouette.
 // The geometry itself is unchanged: a blue/cyan frosted core fades into
 // a clearer resin perimeter, including the inner cutouts and back face.
function resinMaps(image, geometry, T) {
  const source = document.createElement("canvas");
  const scale = 384 / Math.max(image.naturalWidth,image.naturalHeight);
  const w = source.width = Math.max(1,Math.round(image.naturalWidth*scale));
  const h = source.height = Math.max(1,Math.round(image.naturalHeight*scale));
  const ctx = source.getContext("2d",{willReadFrequently:true});
  ctx.drawImage(image,0,0,w,h);
  const pixels = ctx.getImageData(0,0,w,h).data;
  let x0=w,y0=h,x1=0,y1=0;
  const mask=new Uint8Array(w*h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=y*w+x,k=i*4;
    if(pixels[k+3]>110&&(pixels[k]+pixels[k+1]+pixels[k+2])/3<175){
      mask[i]=1;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
    }
  }
  const n=512,distance=new Float32Array(n*n);
  const pad=5, width=x1-x0+1,height=y1-y0+1;
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const sx=Math.floor(x0-pad+(x+.5)/n*(width+pad*2));
    const sy=Math.floor(y1+1+pad-(y+.5)/n*(height+pad*2));
    distance[y*n+x]=sx>=0&&sx<w&&sy>=0&&sy<h&&mask[sy*w+sx]?1e5:0;
  }
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=y*n+x;
    if(x>0)distance[i]=Math.min(distance[i],distance[i-1]+1);
    if(y>0)distance[i]=Math.min(distance[i],distance[i-n]+1);
    if(x>0&&y>0)distance[i]=Math.min(distance[i],distance[i-n-1]+1.414);
    if(x<n-1&&y>0)distance[i]=Math.min(distance[i],distance[i-n+1]+1.414);
  }
  for(let y=n-1;y>=0;y--)for(let x=n-1;x>=0;x--){
    const i=y*n+x;
    if(x<n-1)distance[i]=Math.min(distance[i],distance[i+1]+1);
    if(y<n-1)distance[i]=Math.min(distance[i],distance[i+n]+1);
    if(x<n-1&&y<n-1)distance[i]=Math.min(distance[i],distance[i+n+1]+1.414);
    if(x>0&&y<n-1)distance[i]=Math.min(distance[i],distance[i+n-1]+1.414);
  }
  const peak=distance.reduce((a,b)=>Math.max(a,b),0);
  const smooth=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
  const color=new Uint8Array(n*n*4), properties=new Uint8Array(n*n*4);
  const blue=new T.Color("#2595ef"), cyan=new T.Color("#75e9f4"), mist=new T.Color("#c2d8fa"), resin=new T.Color("#f1faff"), c=new T.Color();
  const gaussian=(u,v,x,y,r)=>Math.exp(-((u-x)**2+(v-y)**2)/r);
  for(let y=0;y<n;y++)for(let x=0;x<n;x++){
    const i=y*n+x,k=i*4,u=x/(n-1),v=y/(n-1);
    const core=smooth(.08,.65,distance[i]/Math.max(1,peak));
    const noise=((Math.sin(x*127.1+y*311.7)*43758.5453)%1+1)%1-.5;
    c.copy(mist).lerp(blue,gaussian(u,v,.36,.55,.095)*.97).lerp(cyan,gaussian(u,v,.38,.13,.055)*.9).lerp(resin,1-core);
    c.multiplyScalar(1+noise*.025).convertLinearToSRGB();
    color[k]=Math.round(Math.min(1,c.r)*255);color[k+1]=Math.round(Math.min(1,c.g)*255);color[k+2]=Math.round(Math.min(1,c.b)*255);color[k+3]=255;
    // R = transmission map, G = roughness map, B unused.
    properties[k]=Math.round(255*(1-.57*core));
    properties[k+1]=Math.round(255*Math.max(.09,Math.min(1,.12+.46*core+noise*.04)));
    properties[k+2]=255;properties[k+3]=255;
  }
  geometry.computeBoundingBox();
  const box=geometry.boundingBox,p=geometry.getAttribute("position"),uv=new Float32Array(p.count*2);
  for(let i=0;i<p.count;i++){
    uv[i*2]=(p.getX(i)-box.min.x)/Math.max(.0001,box.max.x-box.min.x);
    uv[i*2+1]=(p.getY(i)-box.min.y)/Math.max(.0001,box.max.y-box.min.y);
  }
  geometry.setAttribute("uv",new T.BufferAttribute(uv,2));
  const texture=(data,isColor)=>{
    const tex=new T.DataTexture(data,n,n,T.RGBAFormat);
    if(isColor)tex.colorSpace=T.SRGBColorSpace;
    tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;
    return tex;
  };
  return {color:texture(color,true),properties:texture(properties,false)};
}

export default function GlassLogo({src}){
  const host=useRef(null);
  const [ready,setReady]=useState(false);
  useEffect(()=>{
    const el=host.current;
    if(!el)return;
    let cancelled=false,renderer,environment,geometry,material,maps,room,pmrem,resizeObserver,intersection,frame=0,visible=true;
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
        maps=resinMaps(img,geometry,T);
        material=new T.MeshPhysicalMaterial({
          color:0xffffff,map:maps.color,metalness:0,roughness:1,roughnessMap:maps.properties,
          transmission:1,transmissionMap:maps.properties,thickness:.42,ior:1.46,
          clearcoat:.42,clearcoatRoughness:.23,envMapIntensity:1.1,
          attenuationColor:new T.Color("#d9efff"),attenuationDistance:3.5
        });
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
    return()=>{cancelled=true;cancelAnimationFrame(frame);resizeObserver?.disconnect();intersection?.disconnect();geometry?.dispose();material?.dispose();maps?.color.dispose();maps?.properties.dispose();environment?.dispose();room?.dispose();pmrem?.dispose();renderer?.domElement.remove();renderer?.dispose();};
  },[src]);
  return <div className={styles.logoStage} ref={host} role="img" aria-label="Floating glass Ria Choi logo">
    {!ready&&<img className={styles.logoFallback} src={src} alt="" draggable={false}/>}
  </div>;
}
