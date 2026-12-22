import { useState } from "react";
import { LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import useStudioSession from "@/hooks/studio/useStudioSession.js";
import useStudioMediaTask from "@/hooks/studio/useStudioMediaTask.js";
import { CATALOG, catalogError, catalogTitle, isCareerKind, removeCatalog } from "@/services/studio/catalog.js";
import StudioMediaDialog from "../media/StudioMediaDialog.jsx";

export default function StudioCatalogDelete({ kind, item, close, onDeleted, onAttemptFailed }) {
  const { request, busy } = useStudioSession();
  const { pending, run } = useStudioMediaTask();
  const [error, setError] = useState("");
  const resource = CATALOG[kind];
  async function remove() {
    setError("");
    const result = await run(signal => removeCatalog(request, kind, item, signal));
    if (result?.ok) onDeleted();
    else if (result) { setError(catalogError(result.error, kind, "delete")); onAttemptFailed(); }
  }
  return <StudioMediaDialog title={"Delete " + resource.singular}
    description={'Permanently delete "' + catalogTitle(kind, item) + '"? This cannot be undone.'}
    close={close} busy={pending}>
    {(!isCareerKind(kind) || kind === "certifications") && <p className="studio-catalog-delete-note">{kind === "projects" ? "Associated technologies and media files will not be deleted."
      : kind === "certifications" ? "The certificate document will remain in the media library."
      : kind === "profiles" ? "Remove associated social links first. The portrait will remain in the media library."
      : kind === "resumes" ? "The PDF document will remain in the media library."
      : kind === "socialLinks" ? "The associated profile will not be deleted."
      : "Records used by other portfolio content may not be deleted until those associations are removed."}</p>}
    {error && <p role="alert" className="studio-media-message studio-media-error">{error}</p>}
    <div className="studio-media-dialog-buttons">
      <Button type="button" variant="outline" disabled={pending} onClick={close}>Cancel</Button>
      <Button type="button" variant="destructive" disabled={pending || busy} onClick={remove}>
        {pending && <LoaderCircle className="studio-spinner" aria-hidden="true" />} Delete {resource.singular}
      </Button>
    </div>
  </StudioMediaDialog>;
}
