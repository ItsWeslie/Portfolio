import { ArrowDown, ArrowUpRight, Download } from "lucide-react";
import { useRef } from "react";
import { useReducedMotion } from "framer-motion";
import HeroPortrait from "./HeroPortrait";

export default function HeroSection() {
  const stage = useRef(null);
  const reduced = useReducedMotion();
  function move(event) {
    if (reduced || event.pointerType !== "mouse") return;
    const rect = event.currentTarget.getBoundingClientRect();
    stage.current.style.setProperty("--portrait-x", ((event.clientX-rect.left)/rect.width-.5)*14+"px");
    stage.current.style.setProperty("--portrait-y", ((event.clientY-rect.top)/rect.height-.5)*8+"px");
  }
  function reset() {
    stage.current.style.setProperty("--portrait-x","0px");
    stage.current.style.setProperty("--portrait-y","0px");
  }
  return (
    <section id="home" className="sw-hero sw-section editorial-hero" aria-labelledby="hero-title">
      <div className="editorial-stage" ref={stage} onPointerMove={move} onPointerLeave={reset}>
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
