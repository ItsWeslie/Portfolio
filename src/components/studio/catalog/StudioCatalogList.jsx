import { CheckCircle, ChevronLeft, ChevronRight, CircleOff, Eye, EyeOff, Globe, Inbox, LoaderCircle, Pencil, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import StudioIcon from "@/components/studio/StudioIcons.jsx";
import { CATALOG, catalogPublicationAction, catalogTitle, contentSubtitle, editableCatalogItem, formatCatalogDate, isCareerKind } from "@/services/studio/catalog.js";

export default function StudioCatalogList({ kind, state, disabled, onEdit, onView, onDelete, onPublication }) {
  const { status, data, categories, technologies, profiles, error, refresh, goTo } = state;
  const resource = CATALOG[kind];
  if (status === "loading") return <div className="studio-media-state" role="status"><LoaderCircle className="studio-spinner" aria-hidden="true" /> Loading {resource.plural}…</div>;
  if (status === "error") return <div className="studio-media-state"><p role="alert">{error}</p><Button variant="outline" type="button" onClick={() => refresh()} disabled={disabled}>Retry</Button></div>;
  if (!data.items.length) return <div className="studio-media-state"><Inbox size={30} aria-hidden="true" /><p>No {resource.plural} yet.</p></div>;
  const project = kind === "projects";
  const technology = kind === "technologies";
  const career = isCareerKind(kind);
  const profile = kind === "profiles";
  const social = kind === "socialLinks";
  const resume = kind === "resumes";
  const certificate = kind === "certifications";
  const experience = kind === "experiences";
  const primaryHeading = resume ? "Resume" : social ? "Platform" : profile ? "Full name" : certificate ? "Certification" : experience ? "Role" : kind === "education" ? "Degree" : project ? "Project" : "Name";
  const extraHeading = certificate ? "Document" : experience ? "Status" : "Specialization";
  const categoryName = id => categories.find(category => category.id === id)?.name ?? "Unavailable category";
  const technologyName = id => technologies.find(item => item.id === id)?.name ?? "Unavailable technology";
  return (
    <>
      <div className={"studio-catalog-row studio-media-table-heading studio-catalog-heading studio-catalog-" + kind} aria-hidden="true">
        <span>{primaryHeading}</span>
        {technology && <><span>Category</span><span>Icon key</span></>}
        {project && <><span>Technologies</span><span>Status</span></>}
        {profile && <><span>Location</span><span>Portrait</span></>}
        {social && <><span>Profile</span><span>URL</span></>}
        {resume && <><span>Updated</span><span>Status</span></>}
        {career ? <><span>Dates</span><span>{extraHeading}</span></> : !profile && !resume && <span>Order</span>}<span>Actions</span>
      </div>
      <ul className="studio-media-files" aria-label={resource.title}>
        {data.items.map(item => {
          const name = catalogTitle(kind, item);
          const editable = editableCatalogItem(kind, item);
          const action = catalogPublicationAction(kind, item);
          const ActionIcon = { publish: Globe, unpublish: EyeOff, activate: CheckCircle, deactivate: CircleOff }[action];
          const actionLabel = action && action[0].toUpperCase() + action.slice(1);
          return <li key={item.id} className={"studio-catalog-row studio-catalog-" + kind}>
            <div className="studio-catalog-name">
              <span className="studio-media-file-icon"><StudioIcon name={resource.icon} size={21} /></span>
              <div><strong>{name}</strong>{project && <small title={item.slug}>/{item.slug}</small>}{(career || profile) && contentSubtitle(kind, item) && <small title={contentSubtitle(kind, item)}>{contentSubtitle(kind, item)}</small>}</div>
            </div>
            {technology && <>
              <div className="studio-catalog-value"><span className="studio-media-mobile-label">Category</span>{categoryName(item.categoryId)}</div>
              <div className="studio-catalog-value"><span className="studio-media-mobile-label">Icon key</span>{item.iconKey || "—"}</div>
            </>}
            {project && <>
              <div className="studio-catalog-tags"><span className="studio-media-mobile-label">Technologies</span>
                {item.technologyIds.length ? <>{item.technologyIds.slice(0, 3).map(id => <span key={id} className="studio-media-badge">{technologyName(id)}</span>)}
                  {item.technologyIds.length > 3 && <span className="studio-catalog-value">+{item.technologyIds.length - 3} more</span>}</> : <span className="studio-catalog-value">None</span>}
              </div>
              <div><span className="studio-media-mobile-label">Status</span><span className={"studio-media-badge " + (editable ? "studio-media-badge-pending" : "studio-media-badge-ready")}>{item.status === "DRAFT" ? "Draft" : item.status === "PUBLISHED" ? "Published" : item.status.toLowerCase().replaceAll("_", " ")}</span></div>
            </>}
            {profile && <>
              <div className="studio-catalog-value"><span className="studio-media-mobile-label">Location</span><span>{item.location || "—"}</span></div>
              <div className="studio-catalog-value"><span className="studio-media-mobile-label">Portrait</span><span className={"studio-media-badge" + (item.imageId ? " studio-media-badge-ready" : "")}>{item.imageId ? "Attached" : "None"}</span></div>
            </>}
            {social && <>
              <div className="studio-catalog-value"><span className="studio-media-mobile-label">Profile</span><span>{profiles.find(profile => profile.id === item.profileId)?.fullName ?? "Unavailable profile"}</span></div>
              <div className="studio-catalog-value studio-social-url"><span className="studio-media-mobile-label">URL</span><a href={item.url} target="_blank" rel="noopener noreferrer">{item.url}</a></div>
            </>}
            {resume && <>
              <div className="studio-catalog-value"><span className="studio-media-mobile-label">Updated</span><span>{formatCatalogDate(item.updatedAt.slice(0, 10))}</span></div>
              <div className="studio-catalog-value"><span className="studio-media-mobile-label">Status</span><span className={"studio-media-badge " + (item.active ? "studio-media-badge-ready" : "studio-media-badge-pending")}>{item.active ? "Active" : "Inactive"}</span></div>
            </>}
            {career ? <>
              <div className="studio-catalog-value studio-career-dates"><span className="studio-media-mobile-label">Dates</span>
                <span>{certificate ? "Issued" : "From"}: {formatCatalogDate(certificate ? item.issuedDate : item.startDate)}</span>
                <span>{certificate ? "Expires" : "To"}: {experience && item.currentJob ? "Present" : formatCatalogDate(certificate ? item.expiryDate : item.endDate)}</span>
              </div>
              <div className="studio-catalog-value"><span className="studio-media-mobile-label">{extraHeading}</span>
                {certificate ? <span className={"studio-media-badge" + (item.documentId ? " studio-media-badge-ready" : "")}>{item.documentId ? "Attached" : "None"}</span>
                  : experience ? (item.currentJob ? <span className="studio-media-badge studio-media-badge-ready">Current</span> : "Not current")
                  : <span>{item.specialization || "—"}</span>}
              </div>
            </> : !profile && !resume && <div className="studio-catalog-value"><span className="studio-media-mobile-label">Order</span><span>{item.displayOrder}</span></div>}
            <div className="studio-media-actions">
              {ActionIcon && <Button type="button" size="icon" variant="ghost" title={actionLabel} aria-label={actionLabel + " " + name}
                disabled={disabled} onClick={() => onPublication(item)}><ActionIcon aria-hidden="true" /></Button>}
              {(project || career || profile || social || resume) && <Button type="button" size="icon" variant="ghost" title="View details" aria-label={"View " + name} disabled={disabled} onClick={() => onView(item)}><Eye aria-hidden="true" /></Button>}
              <Button type="button" size="icon" variant="ghost" title={editable ? "Edit" : resume ? "Active resumes cannot be edited" : "Only drafts can be edited"} aria-label={"Edit " + name}
                disabled={disabled || !editable} onClick={() => onEdit(item)}><Pencil aria-hidden="true" /></Button>
              <Button type="button" size="icon" variant="ghost" title={editable ? "Delete" : resume ? "Active resumes cannot be deleted" : "Only drafts can be deleted"} aria-label={"Delete " + name}
                disabled={disabled || !editable} onClick={() => onDelete(item)} className="studio-media-delete-button"><Trash2 aria-hidden="true" /></Button>
            </div>
          </li>;
        })}
      </ul>
      <div className="studio-media-pagination">
        <small>{data.page * data.size + 1}–{data.page * data.size + data.items.length} of {data.totalElements} {resource.plural}</small>
        <div>
          <Button size="icon" variant="outline" type="button" aria-label="Previous page" disabled={disabled || data.page === 0} onClick={() => goTo(data.page - 1)}><ChevronLeft aria-hidden="true" /></Button>
          <Button size="icon" variant="outline" type="button" aria-label="Next page" disabled={disabled || data.page + 1 >= data.totalPages} onClick={() => goTo(data.page + 1)}><ChevronRight aria-hidden="true" /></Button>
        </div>
      </div>
    </>
  );
}
