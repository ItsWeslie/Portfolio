import { ArrowDown, ArrowUpRight, Download } from "lucide-react";
import { useRef } from "react";
import { useReducedMotion } from "framer-motion";
import HeroPortrait from "./HeroPortrait";
import usePointerTilt from "../../hooks/usePointerTilt";

export default function HeroSection() {
  const stage = useRef(null);
  const reduced = useReducedMotion();
  const { move, reset } = usePointerTilt(stage, reduced, {
    xName: "--portrait-x", yName: "--portrait-y", xRange: 14, yRange: 8,
  });
  return (
    <section id="home" className="sw-hero sw-section editorial-hero" aria-labelledby="hero-title">
      <div className="editorial-stage" ref={stage} onPointerMove={move} onPointerLeave={reset} onPointerCancel={reset}>
        <h1 id="hero-title" className="editorial-name" aria-label="Sam Weslie Prabhakaran">WESLIE<span>.</span></h1>
        <HeroPortrait />
        <div className="editorial-quote">
          <p><span>Where words end,</span><span>my code begins</span><em>to tell the story.</em></p>
        </div>
        <div className="editorial-role"><p>Software<br/><em>Engineer.</em></p></div>
        <div className="editorial-actions">
          <a className="sw-btn primary" href="#projects">Explore my work <ArrowUpRight size={16} aria-hidden="true"/></a>
          <button className="sw-btn editorial-ai" type="button" aria-haspopup="dialog" aria-controls="wesmind-dialog"
            onClick={() => window.dispatchEvent(new Event("open-wesmind"))}>Meet WesMind <ArrowUpRight size={16} aria-hidden="true"/></button>
        </div>
      </div>
      <div className="editorial-footer">
        <a href="#about">Scroll to discover <ArrowDown size={15} aria-hidden="true"/></a>
        <a href={import.meta.env.BASE_URL + "Sam_Resume.pdf"} download><Download size={14} aria-hidden="true"/> Resume</a>
        <span>SAM WESLIE / PORTFOLIO</span>
      </div>
    </section>
  );
}
