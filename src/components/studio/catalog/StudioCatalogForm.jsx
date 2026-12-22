import { useState } from "react";
import { FileImage, FileText, LoaderCircle, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import useStudioSession from "@/hooks/studio/useStudioSession.js";
import useStudioMediaTask from "@/hooks/studio/useStudioMediaTask.js";
import useStudioMediaRecord from "@/hooks/studio/useStudioMediaRecord.js";
import { CONTENT_FIELDS, CATALOG, catalogError, catalogForm, hasContentFields, makeSlug, saveCatalog, validateCatalogForm } from "@/services/studio/catalog.js";
import StudioMediaDialog from "../media/StudioMediaDialog.jsx";
import StudioMediaPicker from "../media/StudioMediaPicker.jsx";

function Field({ name, label, errors, children, hint }) {
  return <div className="studio-catalog-field">
    <label htmlFor={"catalog-" + name}>{label}</label>
    {children}
    {errors[name] ? <small id={"catalog-" + name + "-hint"} className="studio-catalog-field-error">{errors[name]}</small>
      : hint && <small id={"catalog-" + name + "-hint"}>{hint}</small>}
  </div>;
}

function TechnologyChoices({ items, categories, selected, onChange, disabled, error }) {
  const [search, setSearch] = useState("");
  const category = id => categories.find(item => item.id === id)?.name ?? "Unavailable category";
  const visible = items.filter(item => (item.name + " " + category(item.categoryId)).toLowerCase().includes(search.trim().toLowerCase()));
  const missing = selected.filter(id => !items.some(item => item.id === id));
  return <fieldset className="studio-catalog-field studio-catalog-tech-field" disabled={disabled}>
    <legend>Technologies <span>{selected.length} selected</span></legend>
    <div className="studio-catalog-search">
      <Search size={16} aria-hidden="true" />
      <Input aria-label="Search technologies" value={search} onChange={event => setSearch(event.target.value)} placeholder="Search technologies" />
    </div>
    <div className="studio-catalog-technology-options">
      {visible.map(item => {
        const checked = selected.includes(item.id);
        return <label key={item.id} className="studio-catalog-check">
          <input type="checkbox" checked={checked} disabled={disabled || (!checked && selected.length >= 100)}
            onChange={() => onChange(checked ? selected.filter(id => id !== item.id) : [...selected, item.id])} />
          <span>{item.name}<small>{category(item.categoryId)}</small></span>
        </label>;
      })}
      {missing.map(id => <label className="studio-catalog-check" key={id}>
        <input type="checkbox" checked onChange={() => onChange(selected.filter(value => value !== id))} />
        <span>Unavailable technology #{id}<small>Uncheck to remove this association.</small></span>
      </label>)}
      {!visible.length && !missing.length && <p className="studio-catalog-options-empty">{items.length ? "No matching technologies." : "No technologies added yet."}</p>}
    </div>
    {error && <small className="studio-catalog-field-error">{error}</small>}
    {selected.length === 100 && <small>Maximum 100 technologies per project.</small>}
  </fieldset>;
}

export default function StudioCatalogForm({ kind, item, state, close, onSaved, onAttemptFailed }) {
  const { request, busy } = useStudioSession();
  const { run, pending } = useStudioMediaTask();
  const [values, setValues] = useState(() => catalogForm(kind, item));
  const [errors, setErrors] = useState({});
  const [message, setMessage] = useState("");
  const [autoSlug, setAutoSlug] = useState(!item);
  const [picking, setPicking] = useState(false);
  const [selection, setSelection] = useState(null);
  const resource = CATALOG[kind];
  const project = kind === "projects";
  const content = hasContentFields(kind);
  const profile = kind === "profiles";
  const social = kind === "socialLinks";
  const certificate = kind === "certifications";
  const resume = kind === "resumes";
  const mediaField = project || profile ? "imageId" : certificate || resume ? "documentId" : null;
  const mediaKind = resume ? "resume" : certificate ? "certificate" : "image";
  const mediaId = mediaField ? values[mediaField] : null;
  const mediaLabel = resume ? "PDF" : certificate ? "document" : profile ? "portrait" : "image";
  const media = useStudioMediaRecord(mediaId, mediaKind, selection);
  const MediaIcon = certificate || resume ? FileText : FileImage;
  const blocked = pending || busy;

  function change(field, value) {
    setValues(previous => ({
      ...previous, [field]: value,
      ...(project && field === "title" && autoSlug ? { slug: makeSlug(value) } : {}),
      ...(field === "currentJob" && value ? { endDate: "" } : {}),
    }));
    setErrors(previous => ({ ...previous, [field]: undefined,
      ...(project && field === "title" && autoSlug ? { slug: undefined } : {}),
      ...(field === "currentJob" ? { endDate: undefined } : {}),
    }));
    setMessage("");
  }
  function props(field) {
    return { id: "catalog-" + field, value: values[field], disabled: blocked,
      "aria-invalid": !!errors[field], "aria-describedby": errors[field] ? "catalog-" + field + "-hint" : undefined,
      onChange: event => change(field, event.target.value) };
  }
  async function submit(event) {
    event.preventDefault();
    if (blocked) return;
    const result = validateCatalogForm(kind, values);
    for (const input of event.currentTarget.querySelectorAll('input[type="date"]')) {
      if (input.validity.badInput || input.validity.rangeUnderflow || input.validity.rangeOverflow) {
        result.errors[input.id.replace("catalog-", "")] = "Enter a valid date.";
      }
    }
    if (kind === "technologies" && !state.categories.some(category => category.id === result.body.categoryId)) result.errors.categoryId = "Select an available category.";
    if (social && !state.profiles.some(profile => profile.id === result.body.profileId)) result.errors.profileId = "Select an available profile.";
    if (project && values.technologyIds.some(id => !state.technologies.some(tech => tech.id === id))) result.errors.technologyIds = "Remove unavailable technologies before saving.";
    if (resume && mediaId && media.status !== "ready") result.errors.documentId = "Select an available PDF resume before saving.";
    setErrors(result.errors);
    setMessage("");
    if (Object.keys(result.errors).length) {
      setMessage("Check the highlighted fields.");
      return;
    }
    const outcome = await run(signal => saveCatalog(request, kind, item, result.body, signal));
    if (!outcome) return;
    if (outcome.ok) onSaved(outcome.value);
    else {
      setMessage(catalogError(outcome.error, kind, item ? "update" : "create"));
      onAttemptFailed();
    }
  }

  if (picking) return <StudioMediaPicker kind={mediaKind} close={() => setPicking(false)} onSelect={item => {
    setSelection(item); change(mediaField, item.id);
  }} />;

  return <StudioMediaDialog title={(item ? "Edit " : "Add ") + resource.singular}
    description={project ? "Projects are saved as drafts. Publishing is handled separately."
      : resume ? "Choose a ready PDF. New resumes are saved as inactive."
        : content ? "Fill in the details. Fields marked optional can be left blank." : "Set the details and display order."}
    close={close} busy={pending} wide={project || content || social}>
    <form noValidate className="studio-media-dialog-form studio-catalog-form" onSubmit={submit}>
      <div className="studio-catalog-form-grid">
        {content ? CONTENT_FIELDS[kind].filter(field => field.type !== "media").map(field => {
          if (field.type === "checkbox") return <div className="studio-catalog-full" key={field.key}>
            <label className="studio-catalog-check studio-career-current">
              <input type="checkbox" checked={values[field.key]} disabled={blocked} onChange={event => change(field.key, event.target.checked)} />
              <span>{field.label}</span>
            </label>
          </div>;
          const optional = !field.required && field.type !== "checkbox";
          const fieldProps = props(field.key);
          return <div className={field.wide ? "studio-catalog-full" : undefined} key={field.key}>
            <Field name={field.key} label={field.label + (optional ? " (optional)" : "")} errors={errors}
              hint={field.key === "endDate" && values.currentJob ? "Current jobs do not have an end date." : undefined}>
              {field.type === "textarea" ? <textarea {...fieldProps} maxLength={field.max} rows={4} />
                : <Input {...fieldProps} type={field.type || "text"} required={field.required} maxLength={field.max}
                    {...(field.type === "date" ? { min: "0001-01-01", max: "9999-12-31" } : {})}
                    disabled={blocked || (field.key === "endDate" && values.currentJob)} />}
            </Field>
          </div>;
        }) : project ? <>
          <Field name="title" label="Project title" errors={errors}><Input {...props("title")} required maxLength={150} placeholder="Portfolio website" /></Field>
          <Field name="slug" label="Slug" errors={errors} hint="Lowercase letters, numbers and hyphens.">
            <Input {...props("slug")} required maxLength={150} onChange={event => { setAutoSlug(false); change("slug", event.target.value); }} placeholder="portfolio-website" />
          </Field>
          <div className="studio-catalog-full"><Field name="description" label="Description (optional)" errors={errors}>
            <textarea {...props("description")} rows={4} maxLength={20000} placeholder="Describe the project and its purpose." />
          </Field></div>
          <Field name="githubUrl" label="GitHub URL (optional)" errors={errors}><Input {...props("githubUrl")} type="url" maxLength={2048} placeholder="https://github.com/…" /></Field>
          <Field name="liveUrl" label="Live URL (optional)" errors={errors}><Input {...props("liveUrl")} type="url" maxLength={2048} placeholder="https://…" /></Field>
        </> : resume ? <div className="studio-catalog-full">
          <Field name="title" label="Resume title" errors={errors}><Input {...props("title")} required maxLength={150} placeholder="Software Engineer — 2026" /></Field>
        </div> : social ? <>
          <div className="studio-catalog-full"><Field name="profileId" label="Profile" errors={errors}>
            <select {...props("profileId")} required>
              <option value="">Select a profile</option>
              {state.profiles.map(profile => <option key={profile.id} value={profile.id}>{profile.fullName}{profile.designation ? " — " + profile.designation : ""} (#{profile.id})</option>)}
              {values.profileId && !state.profiles.some(profile => String(profile.id) === values.profileId) && <option value={values.profileId} disabled>Unavailable profile</option>}
            </select>
          </Field>{!state.profiles.length && <p className="studio-catalog-options-empty">Create a profile first.</p>}</div>
          <div className="studio-catalog-full"><Field name="platform" label="Platform" errors={errors}><Input {...props("platform")} required maxLength={80} placeholder="GitHub" /></Field></div>
          <div className="studio-catalog-full"><Field name="url" label="Profile URL" errors={errors}><Input {...props("url")} type="url" required maxLength={2048} placeholder="https://github.com/…" /></Field></div>
        </> : <div className="studio-catalog-full"><Field name="name" label={kind === "categories" ? "Category name" : "Technology name"} errors={errors}><Input {...props("name")} required maxLength={150} placeholder={kind === "categories" ? "Backend" : "Java"} /></Field></div>}
        {kind === "technologies" && <>
          <div className="studio-catalog-full"><Field name="categoryId" label="Category" errors={errors}>
            <select {...props("categoryId")} required>
              <option value="">Select a category</option>
              {state.categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
              {values.categoryId && !state.categories.some(category => String(category.id) === values.categoryId) && <option value={values.categoryId} disabled>Unavailable category</option>}
            </select>
          </Field>{!state.categories.length && <p className="studio-catalog-options-empty">Create a technology category first.</p>}</div>
          <Field name="iconKey" label="Icon key (optional)" errors={errors} hint="Identifier used by the portfolio’s icon mapping.">
            <Input {...props("iconKey")} maxLength={150} placeholder="java" />
          </Field>
        </>}
        {!content && !resume && <Field name="displayOrder" label="Display order" errors={errors} hint="Lower numbers appear first.">
          <Input {...props("displayOrder")} required type="number" min={0} max={2147483647} step={1} />
        </Field>}
        {mediaField && <div className="studio-catalog-full">
          <div className="studio-catalog-field">
            <span className="studio-catalog-label">{resume ? "Resume PDF" : certificate ? "Certificate document (optional)" : profile ? "Profile portrait (optional)" : "Project image (optional)"}</span>
            <div className="studio-catalog-image">
              <MediaIcon aria-hidden="true" size={21} />
              <div><strong>{mediaId ? (media.item?.fileName || (certificate || resume ? "Document #" : "Image #") + mediaId) : "No " + mediaLabel + " selected"}</strong>
                {media.status === "error" && <small>Unable to load {mediaLabel} details. Choose another {mediaLabel} if needed.</small>}</div>
              {mediaId && <Button type="button" variant="ghost" disabled={blocked} onClick={() => { change(mediaField, null); setSelection(null); }}>Remove</Button>}
              <Button type="button" variant="outline" disabled={blocked} onClick={() => setPicking(true)}>{(mediaId ? "Change " : "Select ") + mediaLabel}</Button>
            </div>
            {certificate && <small>Select a ready image or PDF from the media library.</small>}
            {profile && <small>Select a ready image from the media library.</small>}
            {resume && <small>Only ready PDF documents are available for selection.</small>}
            {errors[mediaField] && <small className="studio-catalog-field-error">{errors[mediaField]}</small>}
          </div>
        </div>}
        {project && <div className="studio-catalog-full"><TechnologyChoices items={state.technologies} categories={state.categories}
          selected={values.technologyIds} error={errors.technologyIds} onChange={value => change("technologyIds", value)} disabled={blocked} /></div>}
      </div>
      {message && <p className="studio-media-message studio-media-error" role="alert">{message}</p>}
      <div className="studio-media-dialog-buttons">
        <Button type="button" variant="outline" onClick={close} disabled={pending}>Cancel</Button>
        <Button type="submit" disabled={blocked || (kind === "technologies" && !state.categories.length) || (social && !state.profiles.length)}>
          {pending ? <><LoaderCircle className="studio-spinner" aria-hidden="true" /> Saving…</> : item ? "Save changes" : project ? "Create draft" : "Create " + resource.singular}
        </Button>
      </div>
    </form>
  </StudioMediaDialog>;
}
