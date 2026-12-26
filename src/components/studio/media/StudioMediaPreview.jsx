import { useEffect, useState } from "react";
import { Download, FileText, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import useStudioSession from "@/hooks/studio/useStudioSession.js";
import { getMediaBlob, mediaErrorMessage, saveMediaDownload } from "@/services/studio/media.js";
import { formatFileSize } from "@/services/studio/overview.js";
import StudioMediaDialog from "./StudioMediaDialog.jsx";

export default function StudioMediaPreview({ item, close }) {
  const { request, busy } = useStudioSession();
  const [preview, setPreview] = useState({ status: "loading" });
  const [revision, setRevision] = useState(0);
  const [imageError, setImageError] = useState(false);
  const [downloadError, setDownloadError] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    let url;
    setPreview({ status: "loading" });
    setImageError(false);
    setDownloadError(false);
    const timeout = setTimeout(() => controller.abort(), 30000);
    getMediaBlob(request, item, controller.signal).then(blob => {
      if (!active) return;
      url = URL.createObjectURL(blob);
      setPreview({ status: "ready", url, blob });
    }).catch(error => {
      if (active) setPreview({ status: "error", message: mediaErrorMessage(error, "download") });
    }).finally(() => clearTimeout(timeout));
    return () => {
      active = false;
      clearTimeout(timeout);
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [item, request, revision]);

  return (
    <StudioMediaDialog title="File preview" description={item.fileName + " · " + formatFileSize(item.fileSize)} close={close} wide>
      <div className="studio-media-preview-surface">
        {preview.status === "loading" ? <div className="studio-media-state" role="status"><LoaderCircle aria-hidden="true" className="studio-spinner" />Loading file…</div>
          : preview.status === "error" ? <div className="studio-media-state"><p role="alert">{preview.message}</p>
            <Button variant="outline" type="button" disabled={busy} onClick={() => setRevision(value => value + 1)}>Retry preview</Button></div>
          : item.contentType === "application/pdf" ? (
            navigator.pdfViewerEnabled ? <object className="studio-media-pdf" data={preview.url} type="application/pdf" aria-label={"PDF preview of " + item.fileName}>
              <p>PDF preview is unavailable in this browser. Use Download to open the file.</p>
            </object> : <div className="studio-media-state"><FileText size={28} aria-hidden="true" />PDF preview is unavailable in this browser. Download to open the file.</div>
          ) : imageError ? <div className="studio-media-state">Image preview is unavailable. Use Download to open the file.</div>
          : <img src={preview.url} alt={item.fileName} onError={() => setImageError(true)} />}
      </div>
      {downloadError && <p role="alert" className="studio-media-message studio-media-error">Unable to start the download.</p>}
      <div className="studio-media-dialog-buttons">
        <Button variant="outline" type="button" onClick={close}>Close</Button>
        <Button type="button" disabled={preview.status !== "ready" || busy} onClick={() => {
          try { saveMediaDownload(preview.blob, item.fileName); }
          catch { setDownloadError(true); }
        }}><Download aria-hidden="true" /> Download</Button>
      </div>
    </StudioMediaDialog>
  );
}
