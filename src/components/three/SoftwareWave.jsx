import { useEffect, useRef } from "react";
import { getFinTransform, isBurgundyFin } from "./waveGeometry";

// CPU projection of the same parametric fin transforms; no WebGL or external assets.
function bladePoint(t, edge) {
  return [0, -1.39 + 2.89 * t, -0.48 + 1.04 * Math.sin(Math.PI * t) - edge * (0.24 + 0.10 * Math.sin(Math.PI * t))];
}
function mix(a,b,t) { return a+(b-a)*t; }
function color(rgb, shade) {
  return "rgb(" + rgb.map(v => Math.round(Math.max(0, Math.min(255, v * shade + Math.max(0,shade-1)*40)))).join(",") + ")";
}
export default function SoftwareWave({ theme, playing, speed, mobile, reducedMotion, reason }) {
  const canvas = useRef(null);
  const settings = useRef(null);
  const wake = useRef(null);
  const scene = useRef({ yaw: 0.39, pitch: 0.23, time: 0, x: 0, targetX: 0, strength: 0, active: false, drag: null });
  useEffect(() => { settings.current = { theme, playing, speed, mobile, reducedMotion }; wake.current?.(); }, [theme, playing, speed, mobile, reducedMotion]);
  useEffect(() => {
    const element = canvas.current;
    const ctx = element.getContext("2d");
    if (!ctx) return;
    let frame = 0;
    let previous = 0;
    let visible = true;
    let dirty = true;
    let lastSettings;
    const schedule = () => {
      if (visible && !document.hidden && !frame) frame = requestAnimationFrame(draw);
    };
    const suspend = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      previous = 0;
    };
    const redraw = () => { dirty = true; schedule(); };
    wake.current = redraw;
    const observer = typeof IntersectionObserver !== "undefined" ? new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) redraw(); else suspend();
    }) : null;
    observer?.observe(element);
    const resize = typeof ResizeObserver !== "undefined" ? new ResizeObserver(redraw) : null;
    resize?.observe(element);
    const onVisibility = () => { if (document.hidden) suspend(); else redraw(); };
    document.addEventListener("visibilitychange", onVisibility);
    function draw(now) {
      frame = 0;
      const config = settings.current;
      const s = scene.current;
      const dt = previous ? Math.min((now - previous) / 1000, 0.05) : 0;
      previous = now;
      if (config && visible && !document.hidden) {
        const running = config.playing && !config.reducedMotion;
        if (running) {
          s.time += dt * config.speed;
          s.x = mix(s.x, s.targetX, 1-Math.exp(-dt*7));
          s.strength = mix(s.strength, s.active ? 1 : 0, 1-Math.exp(-dt*7));
        }
        if (running || dirty || lastSettings !== config || s.drag) {
          const w = element.clientWidth, h = element.clientHeight;
          const dpr = Math.min(devicePixelRatio || 1, 1.5);
          if (element.width !== Math.round(w*dpr) || element.height !== Math.round(h*dpr)) {
            element.width = Math.round(w*dpr); element.height = Math.round(h*dpr);
          }
          ctx.setTransform(dpr,0,0,dpr,0,0);
          ctx.clearRect(0,0,w,h);
          const scale = Math.min(w/8.6,h/4.5);
          const cy = Math.cos(s.yaw), sy = Math.sin(s.yaw), cp = Math.cos(s.pitch), sp = Math.sin(s.pitch);
          const count = config.mobile ? 24 : 48;
          const faces = [];
          const project = (point,pose,thickness) => {
            let [x,y,z] = point;
            x += thickness; y *= pose.height; z *= pose.depth;
            const c = Math.cos(pose.twist), a = Math.sin(pose.twist);
            const xx = x*c+z*a, zz = -x*a+z*c;
            x = xx*Math.cos(pose.lean)-y*Math.sin(pose.lean)+pose.x;
            y = xx*Math.sin(pose.lean)+y*Math.cos(pose.lean)+pose.y;
            z = zz+pose.z;
            const rx = x*cy+z*sy, rz = -x*sy+z*cy;
            const ry = y*cp-rz*sp, depth = y*sp+rz*cp;
            const p = 10/(10-depth);
            return [w/2+rx*scale*p,h/2-ry*scale*p,depth];
          };
          for (let i=0;i<count;i++) {
            const pose = getFinTransform(i,count,s.time,s.x,s.strength,config.reducedMotion?0:1);
            const rgb = isBurgundyFin(i) ? [118,37,63] : [184,155,94];
            for (let j=0;j<24;j++) {
              const t=j/24, u=(j+1)/24;
              const a=bladePoint(t,0), b=bladePoint(u,0), c=bladePoint(u,1), d=bladePoint(t,1);
              const shade=(config.theme==="dark"?0.78:0.92)+0.42*Math.cos(t*7.5+s.yaw+pose.twist)+0.15*Math.sin(i*.3);
              for (const side of [-0.035,0.035]) {
                const pts=[a,b,c,d].map(p=>project(p,pose,side));
                faces.push({pts,z:pts.reduce((sum,p)=>sum+p[2],0)/4,fill:color(rgb,shade+(side>0?.13:0))});
              }
              for (const edge of [[a,b],[c,d]]) {
                const pts=[project(edge[0],pose,-.035),project(edge[1],pose,-.035),project(edge[1],pose,.035),project(edge[0],pose,.035)];
                faces.push({pts,z:pts.reduce((sum,p)=>sum+p[2],0)/4,fill:color(rgb,shade+0.45)});
              }
            }
          }
          faces.sort((a,b)=>a.z-b.z);
          for(const face of faces){
            ctx.beginPath(); face.pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();
            ctx.fillStyle=face.fill;ctx.fill();ctx.strokeStyle=face.fill;ctx.lineWidth=.5;ctx.stroke();
          }
          dirty=false;lastSettings=config;
        }
      }
      if (config?.playing && !config.reducedMotion) schedule();
      if (!frame) previous = 0;
    }
    const down = e => { const s=scene.current;s.drag={x:e.clientX,y:e.clientY};element.setPointerCapture(e.pointerId);redraw(); };
    const move = e => { const s=scene.current;const rect=element.getBoundingClientRect();s.targetX=2*(e.clientX-rect.left)/rect.width-1;s.active=true;if(s.drag){s.yaw=Math.max(-1.25,Math.min(1.25,s.yaw+(e.clientX-s.drag.x)*.007));s.pitch=Math.max(-.3,Math.min(.9,s.pitch+(e.clientY-s.drag.y)*.007));s.drag={x:e.clientX,y:e.clientY};redraw();} };
    const up = () => { scene.current.drag=null;redraw(); };
    const leave = () => { scene.current.active=false; };
    element.addEventListener("pointerdown",down);element.addEventListener("pointermove",move);element.addEventListener("pointerup",up);element.addEventListener("pointercancel",up);element.addEventListener("pointerleave",leave);
    schedule();
    return () => { wake.current = null; suspend(); observer?.disconnect();resize?.disconnect();document.removeEventListener("visibilitychange", onVisibility);element.removeEventListener("pointerdown",down);element.removeEventListener("pointermove",move);element.removeEventListener("pointerup",up);element.removeEventListener("pointercancel",up);element.removeEventListener("pointerleave",leave); };
  }, []);
  return <div className="software-wave"><canvas ref={canvas} aria-label="Interactive software-rendered three-dimensional wave" /><span className="software-wave-note">{reason || "Software 3D renderer"}</span></div>;
}
