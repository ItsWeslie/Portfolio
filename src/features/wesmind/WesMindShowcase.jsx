import { useRef } from "react";
import useAnimationVisibility from "../../hooks/useAnimationVisibility";
import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight, Code2, FolderCode, MessageCircle } from "lucide-react";
import { ShimmerButton } from "../../components/magicui/shimmer-button";
import { BorderBeam } from "../../components/magicui/border-beam";

export function WesMindOrb({ size = "large", thinking = false, error = false, pulse = 0 }) {
  const orb = useRef(null);
  const active = useAnimationVisibility(orb);
  return (
    <span ref={orb} data-motion-active={active} className={`wes-orb wes-orb--${size}${thinking ? " is-thinking" : ""}${error ? " is-error" : ""}`} aria-hidden="true">
      {pulse > 0 && <span key={pulse} className="wes-orb-reply-pulse" />}
      <span className="wes-orb-scene">
        <span className="wes-orb-outer"><span className="wes-orb-satellite" /></span>
        <span className="wes-orb-sphere"><b>W</b></span>
        <span className="wes-orb-ring" />
        <span className="wes-orb-ring wes-orb-ring-secondary" />
      </span>
    </span>
  );
}

const highlights = [
  { Icon: FolderCode, title: "Explore my work", text: "Discover my projects and applications." },
  { Icon: Code2, title: "Know my skills", text: "Explore my technical expertise." },
  { Icon: MessageCircle, title: "Just ask", text: "A conversational portfolio experience." },
];

export default function WesMindShowcase() {
  const reduceMotion = useReducedMotion();
  const stage = useRef(null);
  const copy = useRef(null);
  const copyActive = useAnimationVisibility(copy);
  function move(event) {
    if (reduceMotion || event.pointerType !== "mouse") return;
    const rect = event.currentTarget.getBoundingClientRect();
    stage.current?.style.setProperty("--orb-x", (0.5 - (event.clientY - rect.top) / rect.height) * 26 + "deg");
    stage.current?.style.setProperty("--orb-y", ((event.clientX - rect.left) / rect.width - 0.5) * 26 + "deg");
  }
  function reset() {
    stage.current?.style.setProperty("--orb-x", "0deg");
    stage.current?.style.setProperty("--orb-y", "0deg");
  }
  return (
    <section id="wesmind" className="sw-section sw-block wes-showcase" aria-labelledby="wes-showcase-title">
      <motion.div className="wes-showcase-grid"
        initial={reduceMotion ? false : { opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: reduceMotion ? 0 : 0.55 }}>
        <div className="wes-showcase-copy" ref={copy} data-motion-active={copyActive}>
          <p className="eyebrow">06 / BEYOND THE PORTFOLIO</p>
          <h2 id="wes-showcase-title">Meet <em>WesMind.</em></h2>
          <p className="section-copy">My AI-powered portfolio companion. Discover my work, explore my skills and get to know my journey through conversation.</p>
          <ShimmerButton type="button" className="wes-showcase-cta"
            background="var(--gold-ink)" shimmerColor="#f3e2b4" shimmerSize="1px" shimmerDuration="4s" borderRadius="10px" aria-haspopup="dialog" aria-controls="wesmind-dialog"
            onClick={() => window.dispatchEvent(new Event("open-wesmind"))}>
            Start a conversation <ArrowUpRight size={16} aria-hidden="true" />
          </ShimmerButton>
        </div>
        <div className="wes-showcase-orb" ref={stage} onPointerMove={move} onPointerLeave={reset} onPointerCancel={reset}>
          <WesMindOrb />
          <span className="wes-showcase-caption">INTELLIGENCE IN MOTION</span>
        </div>
      </motion.div>
      <div className="wes-showcase-features">
        {highlights.map(({ Icon, title, text }, index) => (
          <motion.div key={title} className="wes-showcase-feature"
            initial={reduceMotion ? false : { opacity: 0, y: 8 }} whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }} transition={{ duration: reduceMotion ? 0 : 0.4, delay: reduceMotion ? 0 : index * 0.07 }}>
            <span className="wes-feature-number">0{index + 1} <Icon size={17} aria-hidden="true" /></span>
            <h3>{title}</h3><p>{text}</p>
          </motion.div>
        ))}
      </div>
      <div className="wes-showcase-example">
        {!reduceMotion && <BorderBeam size={140} duration={9} borderWidth={1.5} colorFrom="var(--gold)" colorTo="var(--accent2)" />}
        <div className="wes-example-heading"><span> A CONVERSATION WITH WESMIND</span><span>ILLUSTRATIVE EXAMPLE</span></div>
        <p className="wes-example-question">What kind of applications does Sam build?</p>
        <div className="wes-example-answer"><span>WESMIND</span><p>Sam enjoys building full-stack applications, working with backend systems and exploring how artificial intelligence can improve software.</p></div>
      </div>
    </section>
  );
}
