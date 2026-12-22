import { ArrowUpRight, LoaderCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { Card } from "@/components/ui/card";
import { OVERVIEW_RESOURCES } from "@/services/studio/overview.js";
import StudioIcon from "./StudioIcons.jsx";

const number = new Intl.NumberFormat("en");

export default function StudioOverviewCards({ data }) {
  return (
    <section className="studio-overview-grid" aria-label="Content totals">
      {OVERVIEW_RESOURCES.map(resource => {
        const result = data[resource.key];
        return (
          <Card key={resource.key} className="studio-stat-card">
            <div className="studio-stat-top">
              <span className="studio-stat-icon"><StudioIcon name={resource.icon} size={20} /></span>
              <Link className="studio-stat-link" to={resource.path} aria-label={"View " + resource.label.toLowerCase()}>
                <ArrowUpRight aria-hidden="true" size={19} />
              </Link>
            </div>
            <div className="studio-stat-copy">
              <div className="studio-stat-label">{resource.label}</div>
              <div className="studio-stat-value" data-testid={"studio-total-" + resource.key} aria-live="polite">
                {result.status === "ready" ? number.format(result.count)
                  : result.status === "loading" ? <span className="studio-stat-loading"><LoaderCircle size={23} aria-hidden="true" className="studio-spinner" /><span className="studio-visually-hidden">Loading</span></span>
                  : <span className="studio-stat-unavailable">Unavailable</span>}
              </div>
            </div>
          </Card>
        );
      })}
    </section>
  );
}
