import { BriefcaseBusiness } from "lucide-react";
import PortfolioDataStatus from "../public/PortfolioDataStatus";
import { dateRange, optionalText } from "../../services/portfolio/publicApi";

export default function ExperienceSection({ experiences = [], status, retry }) {
  return (
    <section id="experience" className="sw-section sw-block education-section" aria-labelledby="experience-heading">
      <div className="education-intro">
        <p className="eyebrow">EXPERIENCE</p>
        <h2 id="experience-heading">Professional <em>journey.</em></h2>
      </div>
      <PortfolioDataStatus status={status} retry={retry} hasFallback={false} />
      <div className="portfolio-experience-list">
        {experiences.map(item => (
          <article key={item.id} className="academic-record">
            <div className="academic-record-header">
              <p className="academic-period">{dateRange(item.startDate, item.endDate, item.currentJob === true)}</p>
              <span className="academic-record-icon"><BriefcaseBusiness size={25} aria-hidden="true" /></span>
            </div>
            <h3>{item.designation}</h3>
            <p>{item.company}</p>
            {optionalText(item.description) && <p className="portfolio-preserve-text">{item.description}</p>}
          </article>
        ))}
      </div>
    </section>
  );
}
