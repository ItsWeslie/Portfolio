import { Suspense, useEffect, useRef, useState } from "react";
import { Canvas, useThree } from "@react-three/fiber";
import { OrbitControls } from "@react-three/drei";
import { getSceneQuality, supportsWebGL2 } from "./sceneConfig";
import SceneErrorBoundary from "./SceneErrorBoundary";
import SceneFallback from "./SceneFallback";
import SceneLighting from "./SceneLighting";
import ParametricWave from "./ParametricWave";

function SceneCamera({ onLost, reducedMotion }) {
  const { gl, camera, size } = useThree();
  useEffect(() => {
    // Fit the complete sculpture at narrow aspect ratios; orbit keeps the same target.
    const distance = Math.max(11, 10 / Math.max(size.width / size.height, 0.65));
    camera.position.set(distance * 0.39, distance * 0.27, distance * 0.88);
    camera.lookAt(0, 0, 0);
    camera.updateProjectionMatrix();
  }, [camera, size.width, size.height]);
  useEffect(() => {
    const canvas = gl.domElement;
    const lost = (event) => { event.preventDefault(); onLost(); };
    canvas.addEventListener("webglcontextlost", lost);
    return () => canvas.removeEventListener("webglcontextlost", lost);
  }, [gl, onLost]);
  return <OrbitControls makeDefault enablePan={false} enableZoom={false} enableDamping={!reducedMotion}
    minPolarAngle={Math.PI / 5} maxPolarAngle={Math.PI / 1.9}
    minAzimuthAngle={-Math.PI / 2.5} maxAzimuthAngle={Math.PI / 2.5} />;
}

export default function SceneCanvas({ theme, playing, speed, reducedMotion, mobile }) {
  const [supported] = useState(supportsWebGL2);
  const [lost, setLost] = useState(false);
  const [visible, setVisible] = useState(true);
  const [pageVisible, setPageVisible] = useState(() => !document.hidden);
  const wrapper = useRef(null);
  const pointer = useRef({ x: 0, active: false });
  const quality = getSceneQuality({ mobile, reducedMotion });
  useEffect(() => {
    if (!wrapper.current || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(wrapper.current);
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const update = () => setPageVisible(!document.hidden);
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);
  const active = playing && quality.animate && visible && pageVisible;
  const move = (event) => {
    if (event.pointerType !== "mouse") return;
    const rect = event.currentTarget.getBoundingClientRect();
    pointer.current = { x: Math.max(-1, Math.min(1, 2 * (event.clientX - rect.left) / rect.width - 1)), active: true };
  };
  return (
    <div className="wave-scene" ref={wrapper} onPointerMove={move} onPointerLeave={() => { pointer.current.active = false; }}>
      {supported && !lost ? (
        <SceneErrorBoundary fallback={<SceneFallback reason="The 3D scene could not initialize." />}>
          <Canvas dpr={quality.dpr} frameloop={active ? "always" : "demand"}
            camera={{ position: [4.3, 3, 9.7], fov: 42, near: 0.1, far: 100 }}
            gl={{ alpha: true, antialias: true, powerPreference: "default" }}
            fallback={<SceneFallback />} aria-label="Interactive three-dimensional parametric wave">
            <Suspense fallback={null}>
              <SceneLighting theme={theme} />
              <ParametricWave segments={quality.segments} playing={active} speed={speed} pointer={pointer} reducedMotion={reducedMotion} />
              <SceneCamera onLost={() => setLost(true)} reducedMotion={reducedMotion} />
            </Suspense>
          </Canvas>
        </SceneErrorBoundary>
      ) : <SceneFallback reason={lost ? "The graphics context was lost." : undefined} />}
    </div>
  );
}
