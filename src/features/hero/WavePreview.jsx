import { useEffect, useState } from "react";
import { useReducedMotion } from "framer-motion";
import { ArrowLeft, Moon, Sun, Pause, Play } from "lucide-react";
import useTheme from "../../hooks/useTheme";
import SceneCanvas from "../../components/three/SceneCanvas";
import "../../styles/theme-tokens.css";
import "./wave-preview.css";

export default function WavePreview() {
  const [theme, setTheme] = useTheme();
  const [playing, setPlaying] = useState(true);
  const [speed, setSpeed] = useState(1);
  const [renderer, setRenderer] = useState(() => new URLSearchParams(location.search).get("renderer") === "software" ? "software" : "auto");
  const [mobile, setMobile] = useState(() => window.matchMedia("(max-width: 700px)").matches);
  const reducedMotion = Boolean(useReducedMotion());
  useEffect(() => {
    const media = window.matchMedia("(max-width: 700px)");
    const update = (event) => setMobile(event.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);
  return (
    <main className="wave-lab">
      <header className="wave-lab-header">
        <a href={import.meta.env.BASE_URL}><ArrowLeft size={16} aria-hidden="true" /> Portfolio</a>
        <span>THE GILDED EDITION / 02</span>
        <button type="button" onClick={() => setTheme(theme === "dark" ? "light" : "dark")} aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}>
          {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />} {theme === "dark" ? "Light" : "Dark"}
        </button>
      </header>
      <div className="wave-lab-intro">
        <p>FORM / MOTION / MATERIAL</p>
        <h1>Parametric <em>Wave.</em></h1>
        <p>A computational sculpture in antique gold and burgundy ceramic.</p>
      </div>
      <section className="wave-stage" aria-label="Parametric Wave design preview">
        <SceneCanvas key={renderer} renderer={renderer} theme={theme} playing={playing} speed={speed} mobile={mobile} reducedMotion={reducedMotion} />
        <span className="wave-stage-label">{mobile ? "24" : "48"} FINS / PROCEDURAL GEOMETRY</span>
      </section>
      <div className="wave-lab-controls">
        <label>Renderer <select value={renderer} onChange={(event) => setRenderer(event.target.value)}><option value="auto">Automatic (WebGL)</option><option value="software">Software 3D</option></select></label>
        <button type="button" onClick={() => setPlaying((value) => !value)} disabled={reducedMotion} aria-pressed={!playing}>
          {playing && !reducedMotion ? <Pause size={17} /> : <Play size={17} />} {playing && !reducedMotion ? "Pause motion" : "Play motion"}
        </button>
        <label>Speed <input type="range" min=".25" max="2" step=".25" value={speed} disabled={reducedMotion || !playing} onChange={(event) => setSpeed(Number(event.target.value))} /> <output>{speed.toFixed(2)}×</output></label>
        <p>{reducedMotion ? "Reduced motion enabled." : "Move your pointer to ripple the fins. Drag to orbit."}</p>
      </div>
      <footer className="wave-lab-footer"><span>Antique gold / Burgundy / Ivory</span><span>Standalone design lab · Hero integration comes next</span></footer>
    </main>
  );
}
