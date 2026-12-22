import { motion, useReducedMotion } from "framer-motion";
import CertificationVault from "../../components/CertificationVault";
import PortfolioDataStatus from "../public/PortfolioDataStatus";

export default function CertificationsSection({ certifications, status, retry }) {
  const reduceMotion = useReducedMotion();
  return (
    <section id="certifications" className="sw-section sw-block" aria-labelledby="certifications-heading">
      <motion.div className="cert-intro"
        initial={reduceMotion ? false : { opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: reduceMotion ? 0 : 0.45 }}>
        <p className="eyebrow">05 / CERTIFICATIONS</p>
        <h2 id="certifications-heading">Professional <em>credentials.</em></h2>
        <p className="section-copy">
          {status === "ready" ? "Browse my professional certifications and credentials." : "Browse my certifications in Java, software engineering, web development and databases."}
        </p>
      </motion.div>
      <PortfolioDataStatus status={status} retry={retry} />
      <CertificationVault certifications={certifications} live={status === "ready"} />
    </section>
  );
}
