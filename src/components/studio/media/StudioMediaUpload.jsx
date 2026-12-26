import { useRef, useState } from "react";
import { UploadCloud, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import useStudioSession from "@/hooks/studio/useStudioSession.js";
import useStudioMediaTask from "@/hooks/studio/useStudioMediaTask.js";
import { MEDIA_ACCEPT, mediaErrorMessage, uploadMedia, validateMediaMetadata } from "@/services/studio/media.js";
import { formatFileSize } from "@/services/studio/overview.js";
import StudioMediaDialog from "./StudioMediaDialog.jsx";

export default function StudioMediaUpload({ close, onUploaded, onAttemptFailed }) {
  const { request, busy } = useStudioSession();
  const { pending, run } = useStudioMediaTask();
  const [file, setFile] = useState(null);
  const [error, setError] = useState("");
  const input = useRef(null);

  function choose(next) {
    setFile(null);
    setError("");
    if (!next) return;
    try { validateMediaMetadata(next); setFile(next); }
    catch (reason) { setError(mediaErrorMessage(reason, "upload")); }
  }

  async function submit(event) {
    event.preventDefault();
    if (!file || busy || pending) return;
    setError("");
    const result = await run(signal => uploadMedia(request, file, signal), 90000);
    if (!result) return;
    if (result.ok) onUploaded(result.value);
    else {
      setError(mediaErrorMessage(result.error, "upload"));
      onAttemptFailed();
    }
  }

  return (
    <StudioMediaDialog title="Upload file" description="JPG, PNG, GIF, WebP or PDF · up to 10 MB. Uploads start as private."
      close={close} busy={pending}>
      <form onSubmit={submit} className="studio-media-dialog-form">
        <label className="studio-upload-target" onDragOver={event => event.preventDefault()}
          onDrop={event => {
            event.preventDefault();
            if (!pending) choose(event.dataTransfer.files[0]);
          }}>
          <UploadCloud aria-hidden="true" size={30} />
          <strong>{file ? "Change selected file" : "Choose a file"}</strong>
          <span>or drag and drop here</span>
          <input type="file" aria-label="Select media file" accept={MEDIA_ACCEPT} ref={input}
            disabled={pending} onChange={event => choose(event.target.files[0])} />
        </label>
        {file && <div className="studio-upload-selected">
          <div><strong>{file.name}</strong><small>{formatFileSize(file.size)}</small></div>
          <Button type="button" variant="ghost" disabled={pending} onClick={() => {
            choose(null);
            if (input.current) input.current.value = "";
          }}>Remove</Button>
        </div>}
        {error && <p role="alert" className="studio-media-message studio-media-error">{error}</p>}
        <div className="studio-media-dialog-buttons">
          <Button type="button" variant="outline" onClick={close} disabled={pending}>Cancel</Button>
          <Button type="submit" disabled={!file || pending || busy}>
            {pending ? <><LoaderCircle aria-hidden="true" className="studio-spinner" /> Uploading…</> : "Upload"}
          </Button>
        </div>
      </form>
    </StudioMediaDialog>
  );
}
