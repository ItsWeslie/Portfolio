import { useState } from "react";
import { LoaderCircle, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import useStudioSession from "@/hooks/studio/useStudioSession.js";
import useStudioMediaTask from "@/hooks/studio/useStudioMediaTask.js";
import { cleanupMedia, deleteMedia, mediaErrorMessage } from "@/services/studio/media.js";
import StudioMediaDialog from "./StudioMediaDialog.jsx";

export default function StudioMediaRemove({ item, cleanup = false, close, onComplete, onAttemptFailed }) {
  const { request, busy } = useStudioSession();
  const { pending, run } = useStudioMediaTask();
  const [error, setError] = useState("");

  async function confirm() {
    if (pending || busy) return;
    setError("");
    const result = await run(signal => cleanup ? cleanupMedia(request, signal) : deleteMedia(request, item.id, signal), cleanup ? 120000 : 30000);
    if (!result) return;
    if (result.ok) onComplete(result.value);
    else {
      setError(mediaErrorMessage(result.error, cleanup ? "cleanup" : "delete"));
      onAttemptFailed();
    }
  }

  return (
    <StudioMediaDialog title={cleanup ? "Clean up failed media?" : "Delete file?"}
      description={cleanup
        ? "Retry queued deletions and remove up to 10 eligible failed uploads. Pending and referenced files are protected by the backend."
        : "This permanently removes the selected file. Files referenced by portfolio content cannot be deleted."}
      close={close} busy={pending}>
      {!cleanup && <div className="studio-upload-selected"><strong>{item.fileName}</strong></div>}
      {error && <p role="alert" className="studio-media-message studio-media-error">{error}</p>}
      <div className="studio-media-dialog-buttons">
        <Button type="button" variant="outline" onClick={close} disabled={pending}>Cancel</Button>
        <Button type="button" variant="destructive" disabled={pending || busy} onClick={confirm}>
          {pending ? <><LoaderCircle aria-hidden="true" className="studio-spinner" /> {cleanup ? "Cleaning up…" : "Deleting…"}</>
            : <><Trash2 aria-hidden="true" /> {cleanup ? "Run cleanup" : "Delete permanently"}</>}
        </Button>
      </div>
    </StudioMediaDialog>
  );
}
