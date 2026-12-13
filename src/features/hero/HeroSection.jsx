import { ArrowRight, ArrowUpRight, Code2, Download, Terminal } from "lucide-react";
import { motion, useReducedMotion } from "framer-motion";

const integrationExample = [
  'const r = await fetch(wesmind_url, {',
  '  method: "POST",',
  '  headers: {',
  '    "Content-Type": "application/json",',
  '  },',
  '  body: JSON.stringify({ message: q }),',
  '});',
  '',
  'const d = await r.json();',
].join("\n");

export default function HeroSection() {
  const reduceMotion = useReducedMotion();

  return (
    <section id="home" className="sw-hero sw-section">
      <motion.div
        className="hero-copy"
        initial={reduceMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduceMotion ? 0 : 0.4 }}
      >
        <h1>
          Hi, I'm Sam Weslie
          <br />
          <span>Prabhakaran</span>
        </h1>
        <p className="hero-lead">
          Software engineer working with Java, Spring Boot and React, with
          a growing focus on Generative AI.
        </p>
        <div className="hero-actions">
          <a className="sw-btn primary" href="#projects">
            Explore my work <ArrowRight size={16} aria-hidden="true" />
          </a>
          <a className="sw-btn" href="/Sam_Resume.pdf" download>
            <Download size={16} aria-hidden="true" /> Download resume
          </a>
        </div>
        <div className="hero-employment">
          <i aria-hidden="true" />
          <div>
            <strong>Assistant System Engineer @ TCS</strong>
            <span>Chennai, Tamil Nadu</span>
          </div>
        </div>
      </motion.div>

      <motion.div
        className="hero-workspace"
        initial={reduceMotion ? false : { opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: reduceMotion ? 0 : 0.45, delay: reduceMotion ? 0 : 0.08 }}
      >
        <div className="hero-workspace-header">
          <div className="hero-window-controls" aria-hidden="true">
            <i /><i /><i />
          </div>
          <span className="hero-filename">
            <Code2 size={15} aria-hidden="true" /> WesMind.jsx
          </span>
          <span className="hero-workspace-language">JSX</span>
        </div>
        <div className="hero-workspace-body">
          <div className="hero-code-label">WesMind / API integration</div>
          <pre><code>{integrationExample}</code></pre>
        </div>
        <div className="hero-workspace-output">
          <div className="hero-output-label">
            <Terminal size={15} aria-hidden="true" /> Response format
          </div>
          <code>{'{ reply: "..." }'}</code>
          <div className="hero-workspace-footer">
            <span>Portfolio intelligence</span>
            <button
              type="button"
              className="hero-wesmind-link"
              aria-haspopup="dialog"
              aria-controls="wesmind-dialog"
              onClick={() => window.dispatchEvent(new Event("open-wesmind"))}
            >
              Ask WesMind <ArrowUpRight size={15} aria-hidden="true" />
            </button>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
