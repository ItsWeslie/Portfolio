/* global __PORTFOLIO_SHOW_NOTICE__ */
import { useState } from "react";
import { X } from "lucide-react";
import "../development-ticker.css";

const DISMISS_KEY = "portfolio-status-dismissed";

export default function DevelopmentTicker() {
  const [visible, setVisible] = useState(() => {
    if (!__PORTFOLIO_SHOW_NOTICE__) return false;
    try { return sessionStorage.getItem(DISMISS_KEY) !== "true"; }
    catch { return true; }
  });

  const dismiss = () => {
    try { sessionStorage.setItem(DISMISS_KEY, "true"); }
    catch { /* Dismiss for the current visit even without storage. */ }
    setVisible(false);
  };

  if (!visible) return null;
  return (
    <aside className="dev-ticker" aria-label="Portfolio development status">
      <div className="dev-ticker-message">
        <span aria-hidden="true" className="dev-ticker-dot" />
        <p>Portfolio under active development.</p>
      </div>
      <button type="button" className="dev-ticker-close" onClick={dismiss} aria-label="Dismiss portfolio status">
        <X size={17} aria-hidden="true" />
      </button>
    </aside>
  );
}
