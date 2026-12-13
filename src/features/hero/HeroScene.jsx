import { useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { BufferGeometry, CanvasTexture, DoubleSide, Float32BufferAttribute, Object3D, SRGBColorSpace } from "three";
import { supportsWebGL2 } from "../../components/three/sceneConfig";
import SceneErrorBoundary from "../../components/three/SceneErrorBoundary";
import SceneLighting from "../../components/three/SceneLighting";
import { buildPortraitFin, getPortraitFinPose, isWineFin } from "./portraitWaveGeometry";
import { makePortraitTexture } from "./portraitTexture";
import PortraitSoftwareScene from "./PortraitSoftwareScene";

function PortraitSculpture({ photo, theme, active, mobile, pointer, onReady, onLost }) {
  const gold=useRef(null),wine=useRef(null),clock=useRef(0),reported=useRef(false),ripple=useRef(0);
  const { camera, size, gl }=useThree();
  const segments=mobile?28:46;
  const geometry=useMemo(()=>{
    const result=new BufferGeometry();
    result.setAttribute("position",new Float32BufferAttribute(buildPortraitFin(16).flat(2),3));
    result.computeVertexNormals();return result;
  },[]);
  const texture=useMemo(()=>{
    const result=new CanvasTexture(makePortraitTexture(photo));
    result.colorSpace=SRGBColorSpace;return result;
  },[photo]);
  const dummy=useMemo(()=>new Object3D(),[]);
  const wineCount=Array.from({length:segments},(_,i)=>i).filter(isWineFin).length;
  useEffect(()=>()=>{geometry.dispose();},[geometry]);
  useEffect(()=>()=>{texture.dispose();},[texture]);
  useEffect(()=>{
    // Match the reference's 5.25-unit framing in both dimensions.
    const aspect=size.width/Math.max(1,size.height);
    camera.position.set(0,0,8.5*Math.max(1,1/aspect));camera.lookAt(0,0,0);camera.updateProjectionMatrix();
  },[camera,size.width,size.height]);
  useEffect(()=>{
    const element=gl.domElement;
    const lost=event=>{event.preventDefault();onLost();};
    element.addEventListener("webglcontextlost",lost);
    return()=>element.removeEventListener("webglcontextlost",lost);
  },[gl,onLost]);
  useFrame((_,delta)=>{
    if(!gold.current||!wine.current)return;
    const dt=Math.min(delta,.05);
    if(active){clock.current+=dt*.65;ripple.current+=(pointer.current-ripple.current)*(1-Math.exp(-dt*7));}
    let g=0,w=0;
    for(let i=0;i<segments;i++){
      const p=getPortraitFinPose(i,segments,clock.current,ripple.current);
      dummy.position.set(p.x,p.y,p.z);dummy.rotation.set(0,p.yaw,p.roll,"ZYX");dummy.updateMatrix();
      if(isWineFin(i))wine.current.setMatrixAt(w++,dummy.matrix);else gold.current.setMatrixAt(g++,dummy.matrix);
    }
    gold.current.instanceMatrix.needsUpdate=true;wine.current.instanceMatrix.needsUpdate=true;
    if(!reported.current){reported.current=true;onReady();}
  });
  return <>
    <SceneLighting theme={theme} />
    <mesh position={[0,0,-.15]}>
      <planeGeometry args={[2.56,3.84]} />
      <meshBasicMaterial map={texture} transparent alphaTest={.05} toneMapped={false} />
    </mesh>
    <instancedMesh key={"gold"+segments} ref={gold} args={[geometry,undefined,segments-wineCount]} frustumCulled={false}>
      <meshStandardMaterial color="#b89b5e" side={DoubleSide} metalness={.78} roughness={.37} envMapIntensity={1.5} />
    </instancedMesh>
    <instancedMesh key={"wine"+segments} ref={wine} args={[geometry,undefined,wineCount]} frustumCulled={false}>
      <meshPhysicalMaterial color="#76253f" side={DoubleSide} metalness={.15} roughness={.34} clearcoat={.6} />
    </instancedMesh>
  </>;
}
export default function HeroScene(props) {
  const {photo,theme,playing,mobile,reducedMotion,onReady}=props;
  const [supported]=useState(()=>!reducedMotion&&supportsWebGL2());
  const [lost,setLost]=useState(false),[visible,setVisible]=useState(true),[pageVisible,setPageVisible]=useState(()=>!document.hidden);
  const root=useRef(null),pointer=useRef(0);
  useEffect(()=>{
    const observer=new IntersectionObserver(([entry])=>setVisible(entry.isIntersecting));observer.observe(root.current);
    const change=()=>setPageVisible(!document.hidden);document.addEventListener("visibilitychange",change);
    return()=>{observer.disconnect();document.removeEventListener("visibilitychange",change);};
  },[]);
  const active=playing&&!reducedMotion&&visible&&pageVisible;
  const fallback=<PortraitSoftwareScene {...props}/>;
  return <div className="hero-scene-canvas" ref={root} onPointerMove={event=>{
    if(event.pointerType!=="mouse")return;
    const box=event.currentTarget.getBoundingClientRect();pointer.current=Math.max(-1,Math.min(1,2*(event.clientX-box.left)/box.width-1));
  }} onPointerLeave={()=>{pointer.current=0;}}>
    {supported&&!lost&&!reducedMotion?<SceneErrorBoundary fallback={fallback}>
      <Canvas dpr={[1,mobile?1.25:1.5]} frameloop={active?"always":"demand"} camera={{position:[0,0,8.5],fov:35,near:.1,far:30}} gl={{alpha:true,antialias:true}}>
        <PortraitSculpture photo={photo} theme={theme} mobile={mobile} active={active} pointer={pointer} onReady={onReady} onLost={()=>setLost(true)} />
      </Canvas>
    </SceneErrorBoundary>:fallback}
  </div>;
}
