import { motion, useReducedMotion } from "framer-motion";
import { Card, CardHeader, CardContent } from "../../components/ui/card";
import PortfolioDataStatus from "../public/PortfolioDataStatus";
import { dateRange, optionalText } from "../../services/portfolio/publicApi";
import "./experience-timeline.css";

export default function ExperienceSection({ experiences = [], status, retry }) {
  const reduceMotion = useReducedMotion();

  return (
    <section id="experience" className="sw-section sw-block experience-section" aria-labelledby="experience-heading">
      <motion.div className="experience-intro"
        initial={reduceMotion ? false : { opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: "some" }}
        transition={{ duration: reduceMotion ? 0 : 0.4 }}>
        <p className="eyebrow">EXPERIENCE</p>
        <h2 id="experience-heading">Professional <em>journey.</em></h2>
      </motion.div>
      <PortfolioDataStatus status={status} retry={retry} hasFallback={false} />
      {experiences.length > 0 && (
        <ol className="experience-timeline" role="list" aria-label="Professional experience">
          {experiences.map(item => {
            const current = item.currentJob === true;
            const period = dateRange(item.startDate, item.endDate, current);
            const description = optionalText(item.description);
            return (
              <motion.li key={item.id} className="experience-entry" data-current={current}
                initial={reduceMotion ? false : { opacity: 0, y: 10 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: "some" }}
                transition={{ duration: reduceMotion ? 0 : 0.4, ease: "easeOut" }}>
                <span className="experience-marker" aria-hidden="true" />
                <Card className="experience-card">
                  <CardHeader className="experience-card-header">
                    {(period || current) && (
                      <div className="experience-meta">
                        {period && <p className="experience-period">{period}</p>}
                        {current && <span className="experience-current-role">Current role</span>}
                      </div>
                    )}
                    <h3 className="experience-title">{item.designation}</h3>
                    <p className="experience-company">{item.company}</p>
                  </CardHeader>
                  {description && (
                    <CardContent className="experience-card-content">
                      <p className="experience-description portfolio-preserve-text">{item.description}</p>
                    </CardContent>
                  )}
                </Card>
              </motion.li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
