import { motion, useReducedMotion } from "framer-motion";
import { stack, stackGroups } from "./data/technologies";

const technologyByName = new Map(stack.map((technology) => [technology.name, technology]));

export default function TechStackSection() {
  const reduceMotion = useReducedMotion();

  return (
    <section id="stack" className="sw-section sw-block">
      <motion.div
        initial={reduceMotion ? false : { opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: reduceMotion ? 0 : 0.4 }}
      >
        <p className="eyebrow">03. TECH STACK</p>
        <h2>Engineering toolkit.</h2>
        <p className="section-copy">
          The languages, frameworks and tools I use to build software across the stack.
        </p>
      </motion.div>

      <div className="stack-groups">
        {stackGroups.map(({ title, names }) => (
          <div className="stack-group" key={title}>
            <h3>{title}</h3>
            <ul className="stack-technologies" aria-label={title}>
              {names.map((name) => {
                const { Icon, className } = technologyByName.get(name);
                return (
                  <li className="stack-technology" key={name}>
                    <span className={`tech-logo ${className}`}>
                      <Icon aria-hidden="true" focusable="false" />
                    </span>
                    <span>{name}</span>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
