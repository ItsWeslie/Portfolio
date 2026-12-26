import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import StudioIcon from "@/components/studio/StudioIcons.jsx";
import { SECTION_DESCRIPTIONS } from "./navigation.js";

export default function StudioSection({ section }) {
  return (
    <div className="studio-section">
      <div className="studio-page-heading">
        <div><h1>{section.label}</h1><p>{SECTION_DESCRIPTIONS[section.path]}</p></div>
      </div>
      <Card className="studio-section-pending">
        <span className="studio-stat-icon"><StudioIcon name={section.icon} size={24} /></span>
        <h2>Management screen coming next</h2>
        <p>This section is reserved for its content management phase.</p>
        <Button variant="outline" asChild><Link to="/dashboard"><ArrowLeft aria-hidden="true" /> Back to overview</Link></Button>
      </Card>
    </div>
  );
}
