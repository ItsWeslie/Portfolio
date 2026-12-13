import { useMemo, useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { ExtrudeGeometry, Object3D, Shape } from "three";
import { getFinTransform, isBurgundyFin } from "./waveGeometry";

export default function ParametricWave({ segments = 48, playing = true, speed = 1, pointer, reducedMotion = false }) {
  const goldRef = useRef(null);
  const wineRef = useRef(null);
  const time = useRef(0);
  const response = useRef({ x: 0, strength: 0 });
  const dummy = useMemo(() => new Object3D(), []);
  // A swept, tapered blade with a beveled edge. Extrusion is shared by both instance groups.
  const geometry = useMemo(() => {
    const shape = new Shape();
    shape.moveTo(-0.57, -1.38);
    shape.bezierCurveTo(-0.88, -0.65, 0.52, -0.26, 0.39, 0.47);
    shape.bezierCurveTo(0.33, 0.91, -0.19, 1.32, -0.5, 1.44);
    shape.lineTo(-0.24, 1.5);
    shape.bezierCurveTo(0.22, 1.31, 0.7, 0.96, 0.76, 0.48);
    shape.bezierCurveTo(0.9, -0.4, -0.47, -0.83, -0.35, -1.39);
    shape.closePath();
    const mesh = new ExtrudeGeometry(shape, {
      depth: 0.055, bevelEnabled: true, bevelThickness: 0.012,
      bevelSize: 0.012, bevelSegments: 2, curveSegments: 18, steps: 1,
    });
    mesh.translate(0, 0, -0.0275);
    mesh.rotateY(Math.PI / 2);
    mesh.computeVertexNormals();
    return mesh;
  }, []);
  const counts = useMemo(() => {
    const wine = Array.from({ length: segments }, (_, index) => index).filter(isBurgundyFin).length;
    return { gold: segments - wine, wine };
  }, [segments]);

  useFrame((_, delta) => {
    if (!goldRef.current || !wineRef.current) return;
    const dt = Math.min(delta, 0.05);
    if (playing && !reducedMotion) {
      time.current += dt * speed;
      const target = pointer?.current ?? { x: 0, active: false };
      const weight = 1 - Math.exp(-dt * 7);
      response.current.x += (target.x - response.current.x) * weight;
      response.current.strength += ((target.active ? 1 : 0) - response.current.strength) * weight;
    }
    let goldIndex = 0;
    let wineIndex = 0;
    for (let i = 0; i < segments; i++) {
      const pose = getFinTransform(i, segments, time.current, response.current.x, response.current.strength, reducedMotion ? 0 : 1);
      dummy.position.set(pose.x, pose.y, pose.z);
      dummy.rotation.set(0, pose.twist, pose.lean);
      dummy.scale.set(1, pose.height, pose.depth);
      dummy.updateMatrix();
      if (isBurgundyFin(i)) wineRef.current.setMatrixAt(wineIndex++, dummy.matrix);
      else goldRef.current.setMatrixAt(goldIndex++, dummy.matrix);
    }
    goldRef.current.instanceMatrix.needsUpdate = true;
    wineRef.current.instanceMatrix.needsUpdate = true;
  });
  return (
    <group rotation={[0, -0.12, 0]}>
      <instancedMesh key={`gold-${segments}`} ref={goldRef} args={[geometry, undefined, counts.gold]} frustumCulled={false}>
        <meshStandardMaterial color="#b89b5e" metalness={0.91} roughness={0.32} envMapIntensity={1.35} />
      </instancedMesh>
      <instancedMesh key={`wine-${segments}`} ref={wineRef} args={[geometry, undefined, counts.wine]} frustumCulled={false}>
        <meshPhysicalMaterial color="#76253f" metalness={0.18} roughness={0.28} clearcoat={0.75} clearcoatRoughness={0.25} envMapIntensity={0.9} />
      </instancedMesh>
    </group>
  );
}
