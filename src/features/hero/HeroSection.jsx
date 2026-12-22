import { ArrowDown, ArrowUpRight, Download } from "lucide-react";
import { useRef } from "react";
import { useReducedMotion } from "framer-motion";
import HeroPortrait from "./HeroPortrait";
import PortfolioImage from "../public/PortfolioImage";
import PortfolioDataStatus from "../public/PortfolioDataStatus";
import { optionalText } from "../../services/portfolio/publicApi";
import usePointerTilt from "../../hooks/usePointerTilt";

export default function HeroSection({ profile, portraitUrl, resumeUrl, resumeStatus, status, retry }) {
  const stage = useRef(null);
  const reduced = useReducedMotion();
  const { move, reset } = usePointerTilt(stage, reduced, {
    xName: "--portrait-x", yName: "--portrait-y", xRange: 14, yRange: 8,
  });
  return (
    <section id="home" className="sw-hero sw-section editorial-hero" aria-labelledby="hero-title">
      <div className="editorial-stage" ref={stage} onPointerMove={move} onPointerLeave={reset} onPointerCancel={reset}>
        <h1 id="hero-title" className="editorial-name" aria-label={profile?.fullName || "Sam Weslie Prabhakaran"}>WESLIE<span>.</span></h1>
        {profile ? <figure className="editorial-portrait"><PortfolioImage key={portraitUrl} className="editorial-portrait-image" src={portraitUrl} alt={"Portrait of " + profile.fullName} decoding="async" fetchPriority="high" /></figure> : <HeroPortrait />}
        <div className="editorial-quote">
          <p><span>Where words end,</span><span>my code begins</span><em>to tell the story.</em></p>
        </div>
        <div className="editorial-role">{profile ? <p>{optionalText(profile.designation)}</p> : <p>Software<br/><em>Engineer.</em></p>}</div>
        <div className="editorial-actions">
          <a className="sw-btn primary" href="#projects">Explore my work <ArrowUpRight size={16} aria-hidden="true"/></a>
          <button className="sw-btn editorial-ai" type="button" aria-haspopup="dialog" aria-controls="wesmind-dialog"
            onClick={() => window.dispatchEvent(new Event("open-wesmind"))}>Meet WesMind <ArrowUpRight size={16} aria-hidden="true"/></button>
        </div>
      </div>
      <div className="editorial-footer">
        <a href="#about">Scroll to discover <ArrowDown size={15} aria-hidden="true"/></a>
        {resumeUrl && <a href={resumeUrl} download><Download size={14} aria-hidden="true"/> Resume</a>}
        <span>{profile?.fullName || "SAM WESLIE"} / PORTFOLIO</span>
      </div>
      <PortfolioDataStatus status={status} retry={retry} />
      {resumeStatus && resumeStatus !== "demo" && resumeStatus !== "ready" && <div className="portfolio-data-status" role="status">
        <span>{resumeStatus === "loading" ? "Checking active resume…" : resumeStatus === "error" ? "Active resume temporarily unavailable." : "No active resume available."}</span>
        {resumeStatus === "error" && <button type="button" onClick={retry}>Retry live data</button>}
      </div>}
    </section>
  );
}
