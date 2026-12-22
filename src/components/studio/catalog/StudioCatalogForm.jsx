import { useEffect, useState } from "react";
import { FileImage, LoaderCircle, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import useStudioSession from "@/hooks/studio/useStudioSession.js";
import useStudioMediaTask from "@/hooks/studio/useStudioMediaTask.js";
import { CATALOG, catalogError, catalogForm, makeSlug, saveCatalog, validateCatalogForm } from "@/services/studio/catalog.js";
import { mediaMatchesKind, parseMedia } from "@/services/studio/media.js";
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
  const [image, setImage] = useState(null);
  const [imageUnavailable, setImageUnavailable] = useState(false);
  const resource = CATALOG[kind];
  const project = kind === "projects";
  const blocked = pending || busy;

  // Resolve a previously selected media ID without loading the actual file bytes.
  useEffect(() => {
    if (!item?.imageId) return;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    let active = true;
    request("/media/" + item.imageId, { signal: controller.signal }).then(result => {
      if (!active) return;
      const media = parseMedia(result);
      if (media.id !== item.imageId || !mediaMatchesKind(media, "image")) throw new Error("Unavailable image");
      setImage(previous => previous ?? media);
    }).catch(() => { if (active) setImageUnavailable(true); })
      .finally(() => clearTimeout(timer));
    return () => { active = false; clearTimeout(timer); controller.abort(); };
  }, [item, request]);

  function change(field, value) {
    setValues(previous => ({
      ...previous, [field]: value,
      ...(field === "title" && autoSlug ? { slug: makeSlug(value) } : {}),
    }));
    setErrors(previous => ({ ...previous, [field]: undefined, ...(field === "title" && autoSlug ? { slug: undefined } : {}) }));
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
    if (kind === "technologies" && !state.categories.some(category => category.id === result.body.categoryId)) result.errors.categoryId = "Select an available category.";
    if (project && values.technologyIds.some(id => !state.technologies.some(tech => tech.id === id))) result.errors.technologyIds = "Remove unavailable technologies before saving.";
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

  if (picking) return <StudioMediaPicker kind="image" close={() => setPicking(false)} onSelect={media => {
    setImage(media); setImageUnavailable(false); change("imageId", media.id);
  }} />;

  return <StudioMediaDialog title={(item ? "Edit " : "Add ") + resource.singular}
    description={project ? "Projects are saved as drafts. Publishing is handled separately." : "Set the details and display order."}
    close={close} busy={pending} wide={project}>
    <form noValidate className="studio-media-dialog-form studio-catalog-form" onSubmit={submit}>
      <div className="studio-catalog-form-grid">
        {project ? <>
          <Field name="title" label="Project title" errors={errors}><Input {...props("title")} required maxLength={150} placeholder="Portfolio website" /></Field>
          <Field name="slug" label="Slug" errors={errors} hint="Lowercase letters, numbers and hyphens.">
            <Input {...props("slug")} required maxLength={150} onChange={event => { setAutoSlug(false); change("slug", event.target.value); }} placeholder="portfolio-website" />
          </Field>
          <div className="studio-catalog-full"><Field name="description" label="Description (optional)" errors={errors}>
            <textarea {...props("description")} rows={4} maxLength={20000} placeholder="Describe the project and its purpose." />
          </Field></div>
          <Field name="githubUrl" label="GitHub URL (optional)" errors={errors}><Input {...props("githubUrl")} type="url" maxLength={2048} placeholder="https://github.com/…" /></Field>
          <Field name="liveUrl" label="Live URL (optional)" errors={errors}><Input {...props("liveUrl")} type="url" maxLength={2048} placeholder="https://…" /></Field>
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
        <Field name="displayOrder" label="Display order" errors={errors} hint="Lower numbers appear first.">
          <Input {...props("displayOrder")} required type="number" min={0} max={2147483647} step={1} />
        </Field>
        {project && <div className="studio-catalog-full">
          <div className="studio-catalog-field">
            <span className="studio-catalog-label">Project image (optional)</span>
            <div className="studio-catalog-image">
              <FileImage aria-hidden="true" size={21} />
              <div><strong>{values.imageId ? (image?.id === values.imageId ? image.fileName : "Image #" + values.imageId) : "No image selected"}</strong>
                {values.imageId && image?.id !== values.imageId && imageUnavailable && <small>Unable to load image details. Choose another image if needed.</small>}</div>
              {values.imageId && <Button type="button" variant="ghost" disabled={blocked} onClick={() => { change("imageId", null); setImage(null); }}>Remove</Button>}
              <Button type="button" variant="outline" disabled={blocked} onClick={() => setPicking(true)}>{values.imageId ? "Change image" : "Select image"}</Button>
            </div>
            {errors.imageId && <small className="studio-catalog-field-error">{errors.imageId}</small>}
          </div>
        </div>}
        {project && <div className="studio-catalog-full"><TechnologyChoices items={state.technologies} categories={state.categories}
          selected={values.technologyIds} error={errors.technologyIds} onChange={value => change("technologyIds", value)} disabled={blocked} /></div>}
      </div>
      {message && <p className="studio-media-message studio-media-error" role="alert">{message}</p>}
      <div className="studio-media-dialog-buttons">
        <Button type="button" variant="outline" onClick={close} disabled={pending}>Cancel</Button>
        <Button type="submit" disabled={blocked || (kind === "technologies" && !state.categories.length)}>
          {pending ? <><LoaderCircle className="studio-spinner" aria-hidden="true" /> Saving…</> : item ? "Save changes" : project ? "Create draft" : "Create " + resource.singular}
        </Button>
      </div>
    </form>
  </StudioMediaDialog>;
}
