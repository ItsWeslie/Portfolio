import { useState } from "react";
import { Cloud, LoaderCircle, Plus, RefreshCw, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import useStudioSession from "@/hooks/studio/useStudioSession.js";
import useStudioMediaPage from "@/hooks/studio/useStudioMediaPage.js";
import useStudioMediaTask from "@/hooks/studio/useStudioMediaTask.js";
import { checkMediaStorage, getMediaBlob, mediaErrorMessage, saveMediaDownload } from "@/services/studio/media.js";
import StudioMediaList from "@/components/studio/media/StudioMediaList.jsx";
import StudioMediaUpload from "@/components/studio/media/StudioMediaUpload.jsx";
import StudioMediaPreview from "@/components/studio/media/StudioMediaPreview.jsx";
import StudioMediaRemove from "@/components/studio/media/StudioMediaRemove.jsx";
import "@/components/studio/media/studio-media.css";

export default function StudioMedia() {
  const { request, busy } = useStudioSession();
  const state = useStudioMediaPage();
  const { pending, run } = useStudioMediaTask();
  const [modal, setModal] = useState(null);
  const [notice, setNotice] = useState(null);
  const [action, setAction] = useState("");
  const [storage, setStorage] = useState(null);
  const blocked = pending || busy;
  const close = () => setModal(null);

  async function checkStorage() {
    if (blocked) return;
    setAction("check");
    setStorage(null);
    const result = await run(signal => checkMediaStorage(request, signal));
    if (result) setStorage(result.ok
      ? { error: false, text: "Storage check passed · " + (result.value === "vercel-blob" ? "Vercel Blob" : "Local storage") }
      : { error: true, text: mediaErrorMessage(result.error, "check") });
    setAction("");
  }

  async function download(item) {
    if (blocked) return;
    setAction("download");
    setNotice(null);
    const result = await run(async signal => getMediaBlob(request, item, signal));
    if (result?.ok) {
      try { saveMediaDownload(result.value, item.fileName); setNotice({ text: "Download started." }); }
      catch { setNotice({ error: true, text: "Unable to start the download." }); }
    } else if (result) setNotice({ error: true, text: mediaErrorMessage(result.error, "download") });
    setAction("");
  }

  function uploadComplete(item) {
    close();
    state.refresh(true);
    setNotice({ text: item.fileName + " uploaded." });
  }

  function removeComplete(result) {
    const cleanup = modal.type === "cleanup";
    close();
    state.refresh();
    setNotice(cleanup
      ? { error: result.failed > 0, text: `Cleanup: ${result.deleted} removed, ${result.failed} failed out of ${result.attempted} attempted.` }
      : { text: "File deleted." });
  }

  return (
    <div className="studio-media-page">
      <div className="studio-page-heading studio-media-page-heading">
        <div><h1>Media library</h1><p>Manage images and documents for your portfolio.</p></div>
        <Button type="button" disabled={blocked} onClick={() => { setNotice(null); setModal({ type: "upload" }); }}>
          <Plus aria-hidden="true" /> Upload file
        </Button>
      </div>
      <Card className="studio-media-panel">
        <div className="studio-media-toolbar">
          <div className="studio-media-toolbar-heading">
            <h2>Files{state.status === "ready" ? " (" + state.data.totalElements + ")" : ""}</h2>
            {storage && <p className={storage.error ? "studio-media-storage-error" : "studio-media-storage-ok"}
              role={storage.error ? "alert" : "status"}>{storage.text}</p>}
          </div>
          <div className="studio-media-toolbar-actions">
            <Button type="button" variant="outline" disabled={blocked} onClick={checkStorage}>
              {pending && action === "check" ? <LoaderCircle className="studio-spinner" aria-hidden="true" /> : <Cloud aria-hidden="true" />} Check storage
            </Button>
            <Button type="button" variant="outline" disabled={blocked} onClick={() => { setNotice(null); setModal({ type: "cleanup" }); }}>
              <Trash2 aria-hidden="true" /> Cleanup
            </Button>
            <Button type="button" variant="outline" size="icon" aria-label="Refresh media"
              disabled={blocked || state.status === "loading"} onClick={() => { setNotice(null); state.refresh(); }}>
              <RefreshCw aria-hidden="true" className={state.status === "loading" ? "studio-spinner" : undefined} />
            </Button>
          </div>
        </div>
        {notice && <p className={"studio-media-message" + (notice.error ? " studio-media-error" : "")} role={notice.error ? "alert" : "status"}>{notice.text}</p>}
        {pending && action === "download" && <p className="studio-media-message" role="status">Preparing download…</p>}
        <StudioMediaList state={state} disabled={blocked}
          onPreview={item => setModal({ type: "preview", item })}
          onDownload={download} onDelete={item => { setNotice(null); setModal({ type: "delete", item }); }} />
        {state.status === "ready" && state.data.items.some(item => item.status !== "READY") &&
          <p className="studio-media-policy">Pending uploads cannot be removed. Failed uploads become eligible for cleanup after one hour.</p>}
      </Card>
      {modal?.type === "upload" && <StudioMediaUpload close={close} onUploaded={uploadComplete} onAttemptFailed={() => state.refresh(true)} />}
      {modal?.type === "preview" && <StudioMediaPreview item={modal.item} close={close} />}
      {(modal?.type === "delete" || modal?.type === "cleanup") &&
        <StudioMediaRemove item={modal.item} cleanup={modal.type === "cleanup"} close={close}
          onComplete={removeComplete} onAttemptFailed={() => state.refresh()} />}
    </div>
  );
}
