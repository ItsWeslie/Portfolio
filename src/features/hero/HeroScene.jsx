import SceneCanvas from "../../components/three/SceneCanvas";

export default function HeroScene({ theme, playing, mobile, reducedMotion }) {
  return <SceneCanvas theme={theme} playing={playing} speed={0.75}
    mobile={mobile} reducedMotion={reducedMotion} decorative />;
}
