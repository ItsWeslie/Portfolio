import { useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { GraduationCap, ArrowUpRight } from "lucide-react";
import { Button } from "../../components/ui/button";
import { education } from "./data/education";
import "../../education-record.css";
import PortfolioDataStatus from "../public/PortfolioDataStatus";

export default function EducationSection({ records = education, status, retry }) {
  const live = records !== education;
  const [activeId, setActiveId] = useState(records[0]?.id);
  const reduceMotion = useReducedMotion();
  const selected = records.find((record) => record.id === activeId) ?? records[0];

  return (
    <section id="education" className="sw-section sw-block education-section" aria-labelledby="education-heading" data-content-source={live ? "live" : "static"}>
      <motion.div
        className="education-intro"
        initial={reduceMotion ? false : { opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.15 }}
        transition={{ duration: reduceMotion ? 0 : 0.4 }}
      >
        <p className="eyebrow">04 / EDUCATION</p>
        <h2 id="education-heading">Academic <em>background.</em></h2>
        <p className="section-copy">
          My qualifications and the subjects that shaped my foundation in software engineering.
        </p>
      </motion.div>

      <PortfolioDataStatus status={status} retry={retry} />
      <div className="education-layout">
        <div className="education-timeline" role="group" aria-label="Select an academic record">
          {records.map((record, index) => (
            <Button
              type="button"
              variant="ghost"
              className={`education-entry ${selected?.id === record.id ? "active" : ""}`}
              aria-pressed={selected?.id === record.id}
              aria-controls="academic-record"
              key={record.id}
              onClick={() => setActiveId(record.id)}
            >
              <span className="education-entry-index" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
              <span className="education-entry-copy">
                <span className="education-period">{record.year}</span>
                <strong>{record.title}</strong>
              </span>
              <ArrowUpRight className="education-entry-arrow" aria-hidden="true" />
            </Button>
          ))}
        </div>
        {selected && (
          <div id="academic-record" className="academic-record" aria-live="polite" aria-atomic="true">
            <motion.article
              key={selected.id}
              initial={reduceMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.35 }}
              aria-labelledby="academic-title"
            >
              <div className="academic-record-header">
                <p className="academic-period">{selected.year}</p>
                <span className="academic-record-icon"><GraduationCap size={25} aria-hidden="true" /></span>
              </div>
              <h3 id="academic-title">{selected.fullTitle}</h3>
              <dl className="academic-details">
                {live ? <>
                  <div><dt>Institution</dt><dd>{selected.institution}</dd></div>
                  {selected.specialization && <div><dt>Area of study</dt><dd>{selected.specialization}</dd></div>}
                  {selected.description && <div><dt>Details</dt><dd className="portfolio-preserve-text">{selected.description}</dd></div>}
                </> : <>
                {typeof selected.meta === "string" && <div>
                  <dt>Score</dt>
                  <dd className="academic-score">{selected.meta}</dd>
                  {/^(?:100|[0-9]{1,2})%$/.test(selected.meta) && (
                    <dd className="academic-score-track" aria-hidden="true">
                      <motion.span initial={reduceMotion ? false : { width: 0 }} animate={{ width: selected.meta }} transition={{ duration: reduceMotion ? 0 : 0.55, ease: "easeOut" }} />
                    </dd>
                  )}
                </div>}
                <div>
                  <dt>Area of study</dt>
                  <dd>{selected.detail}</dd>
                </div>
                </>}
              </dl>
            </motion.article>
          </div>
        )}
      </div>
    </section>
  );
}
