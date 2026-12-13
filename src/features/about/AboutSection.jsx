import { motion, useReducedMotion } from "framer-motion";
import AboutAvatar from "../../components/AboutAvatar";

const focusAreas = [
  {
    title: "Backend engineering",
    description: "Java, Spring Boot, REST APIs and relational databases.",
  },
  {
    title: "Full-stack development",
    description: "Connecting backend services with responsive React interfaces.",
  },
  {
    title: "Generative AI",
    description: "Exploring conversational interfaces through WesMind, the assistant integrated into this portfolio.",
  },
];

export default function AboutSection() {
  const reduceMotion = useReducedMotion();

  return (
    <section id="about" className="sw-section sw-block">
      <motion.div
        className="about-copy"
        initial={reduceMotion ? false : { opacity: 0, y: 14 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: reduceMotion ? 0 : 0.45 }}
      >
        <p className="eyebrow">01. ABOUT</p>
        <h2>Engineering across the stack.</h2>
        <p className="section-copy">
          I enjoy understanding how systems work, from the APIs and data behind
          an application to the interface people use. I’m also exploring how
          conversational AI can make software easier to navigate.
        </p>

        <dl className="about-focus">
          {focusAreas.map(({ title, description }) => (
            <div className="about-focus-row" key={title}>
              <dt>{title}</dt>
              <dd>{description}</dd>
            </div>
          ))}
        </dl>
      </motion.div>

      <AboutAvatar />
    </section>
  );
}
