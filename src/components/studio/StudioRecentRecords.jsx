import { ArrowRight, File, Inbox, LoaderCircle } from "lucide-react";
import { Link } from "react-router-dom";
import { Card } from "@/components/ui/card";
import StudioIcon from "./StudioIcons.jsx";

export default function StudioRecentRecords({ title, data, path, icon, empty }) {
  return (
    <Card className="studio-recent-card">
      <div className="studio-panel-heading">
        <h2>{title}</h2>
        <Link className="studio-panel-link" to={path}>View all <ArrowRight aria-hidden="true" size={15} /></Link>
      </div>
      {data.status === "loading" ? (
        <div className="studio-panel-state" role="status"><LoaderCircle size={21} aria-hidden="true" className="studio-spinner" /> Loading records…</div>
      ) : data.status === "error" ? (
        <div className="studio-panel-state">Records unavailable. Try refreshing the overview.</div>
      ) : data.items.length === 0 ? (
        <div className="studio-panel-state"><Inbox size={24} aria-hidden="true" />{empty}</div>
      ) : (
        <ul className="studio-recent-list" aria-label={title}>
          {data.items.map(record => (
            <li key={record.id}>
              <span className="studio-record-icon">
                {icon === "media" ? <File aria-hidden="true" size={19} /> : <StudioIcon name={icon} size={19} />}
              </span>
              <div className="studio-record-description">
                <span title={record.name}>{record.name}</span>
                <small title={record.detail}>{record.detail}</small>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
