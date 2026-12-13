import { Environment, Lightformer } from "@react-three/drei";

export default function SceneLighting({ theme }) {
  const dark = theme === "dark";
  return (
    <>
      <ambientLight color={dark ? "#d8b4be" : "#fff0dc"} intensity={dark ? 0.45 : 0.7} />
      <directionalLight position={[-4, 6, 4]} color="#fff7e8" intensity={dark ? 1.7 : 2.1} />
      <directionalLight position={[3, 2, -5]} color="#d7ba7d" intensity={dark ? 3.2 : 1.6} />
      <Environment key={theme} resolution={128} frames={1}>
        <Lightformer form="rect" intensity={dark ? 4 : 3} color="#fff5df" position={[-3, 4, 3]} rotation={[Math.PI / 3, 0, 0]} scale={[7, 4, 1]} />
        <Lightformer form="rect" intensity={dark ? 3.5 : 1.8} color="#e7c589" position={[4, 1, -3]} rotation={[0, -Math.PI / 2, 0]} scale={[3, 6, 1]} />
        <Lightformer form="rect" intensity={dark ? 0.8 : 2} color="#f0e5dd" position={[0, 0, 5]} rotation={[0, Math.PI, 0]} scale={[5, 3, 1]} />
      </Environment>
    </>
  );
}
