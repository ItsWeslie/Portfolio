import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import useStudioSession from "@/hooks/studio/useStudioSession.js";
import { parseMedia } from "@/services/studio/media.js";
import StudioMediaDialog from "../media/StudioMediaDialog.jsx";

export default function StudioCatalogDetails({ item, technologies, close }) {
  const { request } = useStudioSession();
  const [imageName, setImageName] = useState("");
  useEffect(() => {
    if (!item.imageId) return;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    let active = true;
    request("/media/" + item.imageId, { signal: controller.signal }).then(result => {
      const media = parseMedia(result);
      if (media.id !== item.imageId) throw new Error("Wrong media record");
      if (active) setImageName(media.fileName);
    }).catch(() => { if (active) setImageName("Image details unavailable"); }).finally(() => clearTimeout(timer));
    return () => { active = false; clearTimeout(timer); controller.abort(); };
  }, [item.imageId, request]);
  return <StudioMediaDialog title={item.title} description={"/" + item.slug} close={close} wide>
    <dl className="studio-catalog-detail">
      <div><dt>Status</dt><dd>{item.status === "DRAFT" ? "Draft" : item.status}</dd></div>
      <div><dt>Display order</dt><dd>{item.displayOrder}</dd></div>
      <div className="studio-catalog-full"><dt>Description</dt><dd>{item.description || "Not provided"}</dd></div>
      <div><dt>GitHub URL</dt><dd>{item.githubUrl ? <a href={item.githubUrl} target="_blank" rel="noopener noreferrer">{item.githubUrl}</a> : "Not provided"}</dd></div>
      <div><dt>Live URL</dt><dd>{item.liveUrl ? <a href={item.liveUrl} target="_blank" rel="noopener noreferrer">{item.liveUrl}</a> : "Not provided"}</dd></div>
      <div className="studio-catalog-full"><dt>Project image</dt><dd>{item.imageId ? imageName || "Loading image details…" : "None"}</dd></div>
      <div className="studio-catalog-full"><dt>Technologies</dt><dd className="studio-catalog-tags">{item.technologyIds.length ? item.technologyIds.map(id =>
        <span key={id} className="studio-media-badge">{technologies.find(tech => tech.id === id)?.name ?? "Unavailable technology"}</span>) : "None"}</dd></div>
    </dl>
    <div className="studio-media-dialog-buttons"><Button variant="outline" type="button" onClick={close}>Close</Button></div>
  </StudioMediaDialog>;
}
