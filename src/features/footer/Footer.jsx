import { Github, Linkedin, Mail } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";
import profile from "/src/assets/logo.png";

export default function Footer() {
  const reduced = useReducedMotion();
  return (
      <footer className="sw-footer">
        <div className="sw-footer-inner">
        <div className="sw-brand">
          <span>
            <img
              src={profile}
              alt=""
              className="sw-brand-logo"
            />
          </span>
          <b>Sam Weslie Prabhakaran</b>
        </div>
        <p>Software engineer · Personal portfolio</p>
        <div className="sw-footer-links">
          <a
            href="https://github.com/ItsWeslie"
            aria-label="GitHub"
            target="_blank"
            rel="noreferrer"
          >
            <Github aria-hidden="true" />
          </a>
          <a
            href="https://www.linkedin.com/in/samweslie14/"
            aria-label="LinkedIn"
            target="_blank"
            rel="noreferrer"
          >
            <Linkedin aria-hidden="true" />
          </a>
          <a href="mailto:itssamwesliehere@gmail.com" aria-label="Email Sam">
            <Mail aria-hidden="true" />
          </a>
        </div>
        </div>
        <motion.div className="sw-footer-wordmark" aria-hidden="true"
          initial={reduced ? false : { opacity: 0, y: 12 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.15 }}
          transition={{ duration: reduced ? 0 : 0.55, ease: "easeOut" }}>
          <svg viewBox="0 0 1000 106" focusable="false" aria-hidden="true">
            <defs>
              <linearGradient id="sw-footer-word-fade" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="white" />
                <stop offset="45%" stopColor="white" stopOpacity=".93" />
                <stop offset="100%" stopColor="white" stopOpacity=".06" />
              </linearGradient>
              <mask id="sw-footer-word-mask" maskUnits="userSpaceOnUse" x="0" y="0" width="1000" height="106">
                <rect width="1000" height="106" fill="url(#sw-footer-word-fade)" />
              </mask>
            </defs>
            <text x="0" y="145" fontSize="170" textLength="1000" lengthAdjust="spacingAndGlyphs" mask="url(#sw-footer-word-mask)">sam weslie<tspan className="sw-footer-word-dot">.</tspan></text>
          </svg>
        </motion.div>
      </footer>
  );
}
