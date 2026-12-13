import { useCallback, useEffect, useState } from "react";
import "./App.css";
import "./education-record.css";
import "./about-avatar.css";
import "./project-screenshots.css";
import "./apple-terminal.css";
import { Toaster } from "sonner";
import WelcomeTextReveal from "./components/WelcomeTextReveal";
import ShapeMorphReveal from "./components/ShapeMorphReveal";
import SoftwarePortfolio from "./pages/SoftwarePortfolio";
import AboutAvatar from "./components/AboutAvatar";
import ProjectExplorerMount from "./components/ProjectExplorerMount";
import WesMind, { WesMindMark } from "./components/WesMind";
import DevelopmentTicker from "./components/DevelopmentTicker";

const INTRO_SESSION_KEY = "portfolio-intro-seen";
const WELCOME_DURATION_MS = 600;
const INTRO_FALLBACK_MS = 1800;

function shouldShowIntro() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  try {
    return sessionStorage.getItem(INTRO_SESSION_KEY) !== "true";
  } catch {
    // Storage can be unavailable in restricted browsing contexts.
    return true;
  }
}

function App() {
  const [wesMindOpen, setWesMindOpen] = useState(false);
  const [introStage, setIntroStage] = useState(() =>
    shouldShowIntro() ? "welcome" : null,
  );
  const introActive = introStage !== null;
  const finishIntro = useCallback(() => setIntroStage(null), []);

  useEffect(() => {
    if (!introActive) return undefined;

    try {
      sessionStorage.setItem(INTRO_SESSION_KEY, "true");
    } catch {
      // The intro still works when session storage is disabled.
    }

    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const onPreferenceChange = (event) => {
      if (event.matches) finishIntro();
    };
    const onKeyDown = (event) => {
      if (event.key === "Escape" || event.key === "Tab") finishIntro();
    };

    const revealTimer = window.setTimeout(() => {
      setIntroStage((stage) => stage === "welcome" ? "reveal" : stage);
    }, WELCOME_DURATION_MS);
    const fallbackTimer = window.setTimeout(finishIntro, INTRO_FALLBACK_MS);

    preference.addEventListener("change", onPreferenceChange);
    window.addEventListener("keydown", onKeyDown);
    window.addEventListener("focusin", finishIntro);

    return () => {
      window.clearTimeout(revealTimer);
      window.clearTimeout(fallbackTimer);
      preference.removeEventListener("change", onPreferenceChange);
      window.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("focusin", finishIntro);
    };
  }, [introActive, finishIntro]);

  useEffect(() => {
    const open = () => setWesMindOpen(true);
    window.addEventListener("open-wesmind", open);
    return () => window.removeEventListener("open-wesmind", open);
  }, []);
  return (
    <>
      {introActive && (
        <div
          className={introStage === "reveal"
            ? "portfolio-loader portfolio-loader-reveal"
            : "portfolio-loader"}
          aria-hidden="true"
          onPointerDown={finishIntro}
        >
          {introStage === "welcome" ? (
            <WelcomeTextReveal />
          ) : (
            <ShapeMorphReveal onComplete={finishIntro} />
          )}
        </div>
      )}
      <Toaster position="bottom-right" richColors />
      <DevelopmentTicker />
      <SoftwarePortfolio />
      <AboutAvatar />
      <ProjectExplorerMount />
      {!wesMindOpen && (
        <button
          className="wes-float"
          onClick={() => setWesMindOpen(true)}
          aria-label="Ask WesMind"
        >
          <WesMindMark />
          <span className="wes-float-label">Ask WesMind</span>
        </button>
      )}
      <WesMind open={wesMindOpen} onClose={() => setWesMindOpen(false)} />
    </>
  );
}
export default App;
