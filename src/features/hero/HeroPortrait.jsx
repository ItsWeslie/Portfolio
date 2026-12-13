import { lazy, Suspense, useEffect, useState } from "react";
import portrait from "../../assets/profile.jpg";
import SceneFallback from "../../components/three/SceneFallback";
import SceneErrorBoundary from "../../components/three/SceneErrorBoundary";
import { getInitialTheme } from "../../hooks/useTheme";

const HeroScene = lazy(() => import("./HeroScene.jsx"));

export default function HeroPortrait({ playing, reducedMotion }) {
  const [theme, setTheme] = useState(getInitialTheme);
  const [mobile, setMobile] = useState(() => window.matchMedia("(max-width: 700px)").matches);
  useEffect(() => {
    const root = document.documentElement;
    const sync = () => setTheme(root.dataset.theme === "light" ? "light" : "dark");
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ["data-theme"] });
    sync();
    return () => observer.disconnect();
  }, []);
  useEffect(() => {
    const media = window.matchMedia("(max-width: 700px)");
    const update = event => setMobile(event.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  const staticWave = <SceneFallback decorative />;
  return (
    <figure className="hero-portrait">
      <div className="hero-portrait-frame">
        <div className="hero-portrait-mat">
          <img className="hero-portrait-image" src={portrait}
            alt="Sam Weslie Prabhakaran" width={872} height={972}
            fetchPriority="high" decoding="async" draggable={false} />
        </div>
      </div>
      <div className="hero-portrait-wave" aria-hidden="true">
        <SceneErrorBoundary fallback={staticWave}>
          <Suspense fallback={staticWave}>
            <HeroScene theme={theme} playing={playing} mobile={mobile} reducedMotion={reducedMotion} />
          </Suspense>
        </SceneErrorBoundary>
      </div>
      <figcaption className="hero-portrait-caption"><span>FIG. 01</span><span>FORM IN MOTION</span></figcaption>
    </figure>
  );
}
