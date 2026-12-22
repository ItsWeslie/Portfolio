import { useState } from "react";
import { LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import useStudioSession from "@/hooks/studio/useStudioSession.js";
import useStudioMediaTask from "@/hooks/studio/useStudioMediaTask.js";
import { catalogPublicationAction, catalogTitle, changeCatalogPublication, publicationError } from "@/services/studio/catalog.js";
import StudioMediaDialog from "../media/StudioMediaDialog.jsx";

const messages = {
  publish: { title: "Publish project", description: "Mark this project as published. It must be unpublished before editing or deleting it." },
  unpublish: { title: "Unpublish project", description: "Return this project to draft so it can be edited or deleted." },
  activate: { title: "Activate resume", description: "Set this as the active resume. Any previous active resume will become inactive." },
  deactivate: { title: "Deactivate resume", description: "Remove this resume's active status. Its PDF will remain in the media library." },
};

export default function StudioCatalogPublication({ kind, item, close, onChanged, onAttemptFailed }) {
  const { request, busy } = useStudioSession();
  const { pending, run } = useStudioMediaTask();
  const [error, setError] = useState("");
  const action = catalogPublicationAction(kind, item);
  const message = messages[action];
  if (!message) return null;

  async function confirm() {
    setError("");
    const result = await run(signal => changeCatalogPublication(request, kind, item, action, signal));
    if (result?.ok) onChanged(action);
    else if (result) {
      setError(publicationError(result.error));
      onAttemptFailed();
    }
  }

  return <StudioMediaDialog title={message.title} description={catalogTitle(kind, item)} close={close} busy={pending}>
    <p className="studio-catalog-delete-note">{message.description}</p>
    <p className="studio-catalog-delete-note">Files remain private. Public portfolio integration will be enabled separately.</p>
    {error && <p role="alert" className="studio-media-message studio-media-error">{error}</p>}
    <div className="studio-media-dialog-buttons">
      <Button type="button" variant="outline" disabled={pending} onClick={close}>Cancel</Button>
      <Button type="button" disabled={pending || busy || !!error} onClick={confirm}>
        {pending && <LoaderCircle className="studio-spinner" aria-hidden="true" />} {message.title}
      </Button>
    </div>
  </StudioMediaDialog>;
}
