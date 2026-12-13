/* global __PORTFOLIO_SHOW_NOTICE__ */
import { useRef, useState } from "react";
import { Pause, Play, X } from "lucide-react";
import useAnimationVisibility from "../hooks/useAnimationVisibility";
import "../development-ticker.css";

const DISMISS_KEY = "portfolio-status-dismissed";
const MESSAGE = "Portfolio under active development.";

function MarqueeTrack({ paused }) {
  const viewportRef = useRef(null);
  const active = useAnimationVisibility(viewportRef);

  return (
    <div className="dev-ticker-message" ref={viewportRef}>
      <p className="dev-ticker-static">{MESSAGE}</p>
      <div className="dev-ticker-viewport" aria-hidden="true">
        <div className="dev-ticker-track" data-motion-active={active} data-paused={paused}>
          {[0, 1].map(group => (
            <div className="dev-ticker-group" key={group}>
              {[0, 1, 2].map(item => (
                <span className="dev-ticker-item" key={item}>
                  <span className="dev-ticker-star">✦</span>
                  {MESSAGE}
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function DevelopmentTicker() {
  const [visible, setVisible] = useState(() => {
    if (!__PORTFOLIO_SHOW_NOTICE__) return false;
    try { return sessionStorage.getItem(DISMISS_KEY) !== "true"; }
    catch { return true; }
  });
  const [paused, setPaused] = useState(false);

  const dismiss = () => {
    try { sessionStorage.setItem(DISMISS_KEY, "true"); }
    catch { /* Dismiss for the current visit even without storage. */ }
    setVisible(false);
  };

  if (!visible) return null;
  return (
    <aside className="dev-ticker" aria-label="Portfolio development status">
      <span className="dev-ticker-label" aria-hidden="true">
        <span className="dev-ticker-dot" />
        <span>DEV UPDATE</span>
      </span>
      <MarqueeTrack paused={paused} />
      <div className="dev-ticker-actions">
        <button type="button" className="dev-ticker-control dev-ticker-pause"
          onClick={() => setPaused(value => !value)}
          aria-label={paused ? "Resume development marquee" : "Pause development marquee"}
          title={paused ? "Resume marquee" : "Pause marquee"}>
          {paused ? <Play size={14} aria-hidden="true" /> : <Pause size={14} aria-hidden="true" />}
        </button>
        <button type="button" className="dev-ticker-control dev-ticker-close" onClick={dismiss} aria-label="Dismiss portfolio status" title="Dismiss notice">
          <X size={17} aria-hidden="true" />
        </button>
      </div>
    </aside>
  );
}
