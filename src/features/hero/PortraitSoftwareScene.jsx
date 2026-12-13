import { useEffect, useRef } from "react";
import { buildPortraitFin, getPortraitFinPose, isWineFin } from "./portraitWaveGeometry";
import { makePortraitTexture } from "./portraitTexture";

const rotate = ([x,y,z], yaw, roll) => {
  const a=x*Math.cos(yaw)+z*Math.sin(yaw), b=-x*Math.sin(yaw)+z*Math.cos(yaw);
  return [a*Math.cos(roll)-y*Math.sin(roll),a*Math.sin(roll)+y*Math.cos(roll),b];
};
const normal = (a,b,c) => {
  const u=b.map((v,i)=>v-a[i]), v=c.map((n,i)=>n-a[i]);
  const n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]];
  const length=Math.hypot(...n)||1;
  return n.map(v=>v/length*(n[2]<0?-1:1));
};
export default function PortraitSoftwareScene({ photo, theme, playing, mobile, reducedMotion, onReady }) {
  const canvas=useRef(null), settings=useRef(null);
  useEffect(()=>{settings.current={theme,playing,mobile,reducedMotion,onReady};},[theme,playing,mobile,reducedMotion,onReady]);
  useEffect(()=>{
    const el=canvas.current,ctx=el.getContext("2d");
    if(!ctx)return;
    const texture=makePortraitTexture(photo), triangles=buildPortraitFin(9);
    let frame=0,last=0,time=0,visible=true,dirty=true,previous,reported=false,pointer=0;
    const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;dirty=true;});
    observer.observe(el);
    const resize=new ResizeObserver(()=>{dirty=true;});resize.observe(el);
    const move=event=>{if(event.pointerType==="mouse"){const rect=el.getBoundingClientRect();pointer=Math.max(-1,Math.min(1,2*(event.clientX-rect.left)/rect.width-1));dirty=true;}};
    const leave=()=>{pointer=0;dirty=true;};
    el.addEventListener("pointermove",move);el.addEventListener("pointerleave",leave);
    function draw(now){
      frame=requestAnimationFrame(draw);
      const cfg=settings.current;
      if(!cfg||!visible||document.hidden){last=now;return;}
      if(now-last<32)return;
      const dt=Math.min(.05,(now-last)/1000);last=now;
      const active=cfg.playing&&!cfg.reducedMotion;
      if(active)time+=dt*.65;
      if(!active&&!dirty&&previous?.theme===cfg.theme&&previous?.mobile===cfg.mobile&&previous?.reducedMotion===cfg.reducedMotion)return;
      const w=el.clientWidth,h=el.clientHeight,dpr=Math.min(devicePixelRatio||1,1.5);
      if(!w||!h)return;
      if(el.width!==Math.round(w*dpr)||el.height!==Math.round(h*dpr)){el.width=Math.round(w*dpr);el.height=Math.round(h*dpr);}
      ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,w,h);
      const scale=Math.min(w/5.25,h/5.25),focal=8.5;
      const project=([x,y,z])=>{const k=focal/(focal-z);return [w/2+x*scale*k,h/2-y*scale*k];};
      const faces=[],count=cfg.mobile?28:46;
      for(let i=0;i<count;i++){
        const pose=getPortraitFinPose(i,count,time,active?pointer:0);
        for(const tri of triangles){
          const pts=tri.map(v=>rotate(v,pose.yaw,pose.roll).map((n,j)=>n+[pose.x,pose.y,pose.z][j]));
          const n=normal(...pts), diffuse=Math.max(0,(-.45*n[0]+.55*n[1]+.7*n[2]));
          const spec=Math.pow(Math.max(0,-.25*n[0]+.35*n[1]+.9*n[2]),12);
          const gold=!isWineFin(i);
          const rgb=gold?[125+78*diffuse+47*spec,88+72*diffuse+50*spec,39+56*diffuse+49*spec]:[55+78*diffuse+51*spec,13+27*diffuse+25*spec,31+33*diffuse+29*spec];
          const shade=cfg.theme==="dark"?.97:1.05;
          faces.push({points:pts.map(project),z:pts.reduce((s,p)=>s+p[2],0)/3,color:"rgb("+rgb.map(v=>Math.round(Math.max(0,Math.min(255,v*shade)))).join(",")+")"});
        }
      }
      faces.sort((a,b)=>a.z-b.z);
      const paint=f=>{ctx.beginPath();f.points.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));ctx.closePath();ctx.fillStyle=f.color;ctx.fill();ctx.strokeStyle=f.color;ctx.lineWidth=.5;ctx.stroke();};
      for(const f of faces)if(f.z<-.15)paint(f);
      const [x,y]=project([-1.28,1.92,-.15]),[right,bottom]=project([1.28,-1.92,-.15]);
      ctx.drawImage(texture,x,y,right-x,bottom-y);
      for(const f of faces)if(f.z>=-.15)paint(f);
      if(!reported){reported=true;cfg.onReady();}
      previous=cfg;dirty=false;
    }
    frame=requestAnimationFrame(draw);
    return()=>{cancelAnimationFrame(frame);observer.disconnect();resize.disconnect();el.removeEventListener("pointermove",move);el.removeEventListener("pointerleave",leave);};
  },[photo]);
  return <canvas className="hero-software-canvas" ref={canvas} />;
}
