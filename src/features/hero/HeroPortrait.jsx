import { lazy, Suspense, useEffect, useState } from "react";
import portrait from "../../assets/profile.jpg";
import SceneErrorBoundary from "../../components/three/SceneErrorBoundary";
import { getInitialTheme } from "../../hooks/useTheme";

const HeroScene = lazy(() => import("./HeroScene.jsx"));

export default function HeroPortrait({ playing, reducedMotion }) {
  const [theme, setTheme] = useState(getInitialTheme);
  const [photo, setPhoto] = useState(null);
  const [ready, setReady] = useState(false);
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
  return (
    <figure className="hero-portrait" data-scene-ready={ready}>
      <div className="hero-portrait-frame">
        <div className="hero-portrait-mat">
          <img className="hero-portrait-image" src={portrait}
            alt="Sam Weslie Prabhakaran" width={872} height={972}
            fetchPriority="high" decoding="async" draggable={false}
            onLoad={event => setPhoto(event.currentTarget)} />
        </div>
      </div>
      {photo && <div className="hero-portrait-wave" aria-hidden="true">
        <SceneErrorBoundary fallback={null}>
          <Suspense fallback={null}>
            <HeroScene photo={photo} theme={theme} playing={playing} mobile={mobile}
              reducedMotion={reducedMotion} onReady={() => setReady(true)} />
          </Suspense>
        </SceneErrorBoundary>
      </div>}
      <figcaption className="hero-portrait-caption">FORM IN MOTION <span>·</span> {reducedMotion ? "STATIC VIEW" : "MOVE YOUR POINTER"}</figcaption>
    </figure>
  );
}
