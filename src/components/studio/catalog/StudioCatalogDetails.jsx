import { useState } from "react";
import { Button } from "@/components/ui/button";
import useStudioSession from "@/hooks/studio/useStudioSession.js";
import useStudioMediaRecord from "@/hooks/studio/useStudioMediaRecord.js";
import { CAREER_FIELDS, catalogTitle, careerSubtitle, formatCatalogDate, isCareerKind } from "@/services/studio/catalog.js";
import StudioMediaDialog from "../media/StudioMediaDialog.jsx";
import StudioMediaPreview from "../media/StudioMediaPreview.jsx";

function Detail({ label, wide, children }) {
  return <div className={wide ? "studio-catalog-full" : undefined}><dt>{label}</dt><dd>{children}</dd></div>;
}

function ExternalLink({ url }) {
  return url ? <a href={url} target="_blank" rel="noopener noreferrer">{url}</a> : "Not provided";
}

export default function StudioCatalogDetails({ kind, item, technologies, close }) {
  const { busy } = useStudioSession();
  const [preview, setPreview] = useState(false);
  const career = isCareerKind(kind);
  const certificate = kind === "certifications";
  const mediaId = certificate ? item.documentId : item.imageId;
  const media = useStudioMediaRecord(mediaId, certificate ? "certificate" : "image");
  function mediaDetails() {
    if (!mediaId) return "None";
    if (media.status === "error") return "File details unavailable";
    if (media.status !== "ready") return "Loading file details…";
    return <span className="studio-catalog-detail-media">
      <span>{media.item.fileName}</span>
      <Button type="button" variant="outline" size="sm" disabled={busy} onClick={() => setPreview(true)}>Preview {certificate ? "document" : "image"}</Button>
    </span>;
  }
  if (preview && media.item) return <StudioMediaPreview item={media.item} close={() => setPreview(false)} />;
  return <StudioMediaDialog title={catalogTitle(kind, item)} description={career ? careerSubtitle(kind, item) : "/" + item.slug} close={close} wide>
    <dl className="studio-catalog-detail">
      {career ? CAREER_FIELDS[kind].filter(field => !["name", "issuer", "designation", "company", "degree", "institution"].includes(field.key)).map(field => {
        const value = item[field.key];
        return <Detail key={field.key} label={field.label} wide={field.wide}>
          {field.type === "date" ? (field.key === "endDate" && item.currentJob ? "Present" : formatCatalogDate(value))
            : field.type === "checkbox" ? (value ? "Yes" : "No")
            : field.type === "url" ? <ExternalLink url={value} />
            : field.type === "media" ? mediaDetails()
            : value || "Not provided"}
        </Detail>;
      }) : <>
        <Detail label="Status">{item.status === "DRAFT" ? "Draft" : item.status}</Detail>
        <Detail label="Display order">{item.displayOrder}</Detail>
        <Detail label="Description" wide>{item.description || "Not provided"}</Detail>
        <Detail label="GitHub URL"><ExternalLink url={item.githubUrl} /></Detail>
        <Detail label="Live URL"><ExternalLink url={item.liveUrl} /></Detail>
        <Detail label="Project image" wide>{mediaDetails()}</Detail>
        <Detail label="Technologies" wide><span className="studio-catalog-tags">{item.technologyIds.length ? item.technologyIds.map(id =>
          <span key={id} className="studio-media-badge">{technologies.find(tech => tech.id === id)?.name ?? "Unavailable technology"}</span>) : "None"}</span></Detail>
      </>}
    </dl>
    <div className="studio-media-dialog-buttons"><Button variant="outline" type="button" onClick={close}>Close</Button></div>
  </StudioMediaDialog>;
}
