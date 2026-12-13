import { ArrowDown, ArrowRight, ArrowUpRight, Download, Pause, Play, Sparkles } from "lucide-react";
import { useState } from "react";
import { useReducedMotion } from "framer-motion";
import HeroPortrait from "./HeroPortrait";

export default function HeroSection() {
  const reduceMotion = Boolean(useReducedMotion());
  const [playing, setPlaying] = useState(true);

  return (
    <section id="home" className="sw-hero sw-section digital-portrait" aria-labelledby="hero-title">
      <div className="hero-edition">
        <span>SOFTWARE ENGINEER</span>
        <span className="hero-edition-line" aria-hidden="true" />
        <span>CHENNAI, INDIA</span>
      </div>

      <div className="hero-composition">
        <h1 id="hero-title" className="hero-editorial-title">
          <span className="hero-title-first">Beyond</span>{" "}
          <em className="hero-title-second">the code.</em>
        </h1>

        <div className="hero-intro">
          <p className="hero-identity">Sam Weslie<br />{" "}Prabhakaran</p>
          <span className="hero-gold-rule" aria-hidden="true" />
          <p className="hero-lead">
            Software engineer working with Java, Spring Boot and React, with
            a growing focus on Generative AI.
          </p>
          <div className="hero-actions">
            <a className="sw-btn primary" href="#projects">
              Explore my work <ArrowRight size={16} aria-hidden="true" />
            </a>
            <a className="hero-resume" href={import.meta.env.BASE_URL + "Sam_Resume.pdf"} download>
              <Download size={15} aria-hidden="true" /> Download resume
            </a>
          </div>
        </div>

        <HeroPortrait playing={playing} reducedMotion={reduceMotion} />

        <div className="hero-aside">
          <div className="hero-employment">
            <span className="hero-detail-label">CURRENTLY</span>
            <strong>Assistant System Engineer @ TCS</strong>
            <span>Chennai, Tamil Nadu</span>
          </div>
          <div className="hero-ai-intro">
            <span className="hero-detail-label"><Sparkles size={13} aria-hidden="true" /> PORTFOLIO INTELLIGENCE</span>
            <p className="hero-ai-title">Meet WesMind.</p>
            <p>Ask my AI assistant about my projects, skills and engineering work.</p>
            <button type="button" className="hero-wesmind-link" aria-haspopup="dialog"
              aria-controls="wesmind-dialog" onClick={() => window.dispatchEvent(new Event("open-wesmind"))}>
              Ask WesMind <ArrowUpRight size={15} aria-hidden="true" />
            </button>
          </div>
        </div>
      </div>

      <div className="hero-edition-footer">
        <span>JAVA / SPRING BOOT / REACT / GEN AI</span>
        <a href="#about" className="hero-scroll">Discover more <ArrowDown size={15} aria-hidden="true" /></a>
        <button type="button" className="hero-motion-toggle" disabled={reduceMotion} aria-pressed={!playing || reduceMotion}
          onClick={() => setPlaying(value => !value)}>
          {playing && !reduceMotion ? <Pause size={14} aria-hidden="true" /> : <Play size={14} aria-hidden="true" />}
          {reduceMotion ? "Reduced motion" : playing ? "Pause sculpture" : "Play sculpture"}
        </button>
      </div>
    </section>
  );
}
