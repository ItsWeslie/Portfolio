import { useState } from "react";
import { Plus, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import useStudioSession from "@/hooks/studio/useStudioSession.js";
import useStudioCatalogPage from "@/hooks/studio/useStudioCatalogPage.js";
import { CATALOG } from "@/services/studio/catalog.js";
import StudioCatalogList from "@/components/studio/catalog/StudioCatalogList.jsx";
import StudioCatalogForm from "@/components/studio/catalog/StudioCatalogForm.jsx";
import StudioCatalogDelete from "@/components/studio/catalog/StudioCatalogDelete.jsx";
import StudioCatalogPublication from "@/components/studio/catalog/StudioCatalogPublication.jsx";
import StudioCatalogDetails from "@/components/studio/catalog/StudioCatalogDetails.jsx";
import "@/components/studio/media/studio-media.css";
import "@/components/studio/catalog/studio-catalog.css";

export default function StudioCatalog({ kind }) {
  const resource = CATALOG[kind];
  const state = useStudioCatalogPage(kind);
  const { busy } = useStudioSession();
  const [modal, setModal] = useState(null);
  const [notice, setNotice] = useState("");
  const close = () => setModal(null);
  const ready = state.status === "ready";
  // Keep form lookups stable during a failed mutation or a background refresh.
  function open(type, item = null) {
    setNotice("");
    setModal({ type, item, options: { categories: state.categories, technologies: state.technologies, profiles: state.profiles } });
  }
  function saved() {
    setNotice(modal.item ? "Changes saved." : (kind === "projects" ? "Project draft created." : "New " + resource.singular + " created."));
    close();
    state.refresh(!modal.item);
  }
  function deleted() {
    setNotice(resource.singular.charAt(0).toUpperCase() + resource.singular.slice(1) + " deleted.");
    close();
    state.refresh();
  }
  function publicationChanged(action) {
    setNotice({ publish: "Project published.", unpublish: "Project returned to draft.",
      activate: "Resume activated.", deactivate: "Resume deactivated." }[action]);
    close();
    state.refresh();
  }
  return <div className="studio-catalog-page">
    <div className="studio-page-heading studio-media-page-heading">
      <div><h1>{resource.title}</h1><p>{resource.description}</p></div>
      <Button type="button" disabled={busy || !ready} onClick={() => open("edit")}><Plus aria-hidden="true" /> Add {resource.singular}</Button>
    </div>
    <Card className="studio-media-panel">
      <div className="studio-media-toolbar">
        <div className="studio-media-toolbar-heading"><h2>{ready ? resource.title + " (" + state.data.totalElements + ")" : "Records"}</h2></div>
        <Button type="button" size="icon" variant="outline" aria-label="Refresh records" disabled={busy || state.status === "loading"}
          onClick={() => { setNotice(""); state.refresh(); }}><RefreshCw aria-hidden="true" /></Button>
      </div>
      {notice && <p role="status" className="studio-media-message">{notice}</p>}
      <StudioCatalogList kind={kind} state={state} disabled={busy} onEdit={item => open("edit", item)}
        onView={item => open("view", item)} onDelete={item => open("delete", item)} onPublication={item => open("publication", item)} />
    </Card>
    {modal?.type === "edit" && <StudioCatalogForm kind={kind} item={modal.item} state={modal.options}
      close={close} onSaved={saved} onAttemptFailed={() => state.refresh()} />}
    {modal?.type === "delete" && <StudioCatalogDelete kind={kind} item={modal.item} close={close}
      onDeleted={deleted} onAttemptFailed={() => state.refresh()} />}
    {modal?.type === "publication" && <StudioCatalogPublication kind={kind} item={modal.item} close={close}
      onChanged={publicationChanged} onAttemptFailed={() => state.refresh()} />}
    {modal?.type === "view" && <StudioCatalogDetails kind={kind} item={modal.item} technologies={modal.options.technologies} profiles={modal.options.profiles} close={close} />}
  </div>;
}
