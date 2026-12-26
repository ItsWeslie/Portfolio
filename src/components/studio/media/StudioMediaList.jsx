import { ChevronLeft, ChevronRight, Download, Eye, FileImage, FileText, Inbox, LoaderCircle, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatFileSize } from "@/services/studio/overview.js";
import { mediaTypeLabel } from "@/services/studio/media.js";

function MediaBadge({ value }) {
  return <span className={"studio-media-badge studio-media-badge-" + value.toLowerCase()}>{value.charAt(0) + value.slice(1).toLowerCase()}</span>;
}

export default function StudioMediaList({ state, items, onPreview, onDownload, onDelete, onSelect, disabled = false, picker = false }) {
  const { data, status, error, goTo, refresh } = state;
  const visible = items ?? data?.items ?? [];
  if (status === "loading") return <div className="studio-media-state" role="status"><LoaderCircle className="studio-spinner" aria-hidden="true" /> Loading media…</div>;
  if (status === "error") return (
    <div className="studio-media-state">
      <p role="alert">{error}</p>
      <Button type="button" variant="outline" onClick={() => refresh()} disabled={disabled}>Retry</Button>
    </div>
  );

  return (
    <>
      {visible.length === 0 ? (
        <div className="studio-media-state"><Inbox aria-hidden="true" size={30} />
          <p>{picker && data.totalElements > 0 ? "No compatible ready files on this page." : "No media files yet."}</p>
        </div>
      ) : (
        <div className={"studio-media-rows" + (picker ? " studio-media-picker-rows" : "")}>
          {!picker && <div className="studio-media-row studio-media-table-heading" aria-hidden="true">
            <span>File</span><span>Size</span><span>Visibility</span><span>Status</span><span>Actions</span>
          </div>}
          <ul className="studio-media-files" aria-label={picker ? "Compatible files" : "Media files"}>
            {visible.map(item => {
              const Icon = item.contentType === "application/pdf" ? FileText : FileImage;
              const ready = item.status === "READY";
              return (
                <li className="studio-media-row" key={item.id}>
                  <div className="studio-media-file">
                    <span className="studio-media-file-icon"><Icon size={22} aria-hidden="true" /></span>
                    <div className="studio-media-file-info">
                      <span className="studio-media-filename" title={item.fileName}>{item.fileName}</span>
                      <small>{mediaTypeLabel(item)}{picker ? " · " + formatFileSize(item.fileSize) : ""}</small>
                    </div>
                  </div>
                  {!picker && <>
                    <div className="studio-media-size"><span className="studio-media-mobile-label">Size</span>{formatFileSize(item.fileSize)}</div>
                    <div><span className="studio-media-mobile-label">Visibility</span><MediaBadge value={item.visibility} /></div>
                    <div><span className="studio-media-mobile-label">Status</span><MediaBadge value={item.status} /></div>
                  </>}
                  <div className="studio-media-actions">
                    {picker ? <Button type="button" variant="outline" disabled={disabled} onClick={() => onSelect(item)}>Select <span className="studio-visually-hidden">{item.fileName}</span></Button> : <>
                      <Button type="button" size="icon" variant="ghost" title="Preview" aria-label={"Preview " + item.fileName}
                        disabled={disabled || !ready} onClick={() => onPreview(item)}><Eye aria-hidden="true" /></Button>
                      <Button type="button" size="icon" variant="ghost" title="Download" aria-label={"Download " + item.fileName}
                        disabled={disabled || !ready} onClick={() => onDownload(item)}><Download aria-hidden="true" /></Button>
                      <Button type="button" size="icon" variant="ghost" title={item.status === "PENDING" ? "Pending uploads cannot be deleted" : "Delete"}
                        aria-label={"Delete " + item.fileName} disabled={disabled || item.status === "PENDING"}
                        className="studio-media-delete-button" onClick={() => onDelete(item)}><Trash2 aria-hidden="true" /></Button>
                    </>}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
      {data.totalPages > 0 && (
        <div className="studio-media-pagination">
          <small>{picker ? `Page ${data.page + 1} of ${data.totalPages} · ${visible.length} compatible`
            : `${data.page * data.size + 1}–${data.page * data.size + data.items.length} of ${data.totalElements} files`}</small>
          <div>
            <Button type="button" variant="outline" size="icon" aria-label="Previous media page"
              disabled={disabled || data.page === 0} onClick={() => goTo(data.page - 1)}><ChevronLeft aria-hidden="true" /></Button>
            <Button type="button" variant="outline" size="icon" aria-label="Next media page"
              disabled={disabled || data.page + 1 >= data.totalPages} onClick={() => goTo(data.page + 1)}><ChevronRight aria-hidden="true" /></Button>
          </div>
        </div>
      )}
    </>
  );
}
