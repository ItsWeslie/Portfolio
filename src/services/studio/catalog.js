import { StudioApiError } from "./client.js";

export const CATALOG_PAGE_SIZE = 10;
export const CATALOG = {
  resumes: { path: "/resumes", title: "Resume", singular: "resume", plural: "resumes", icon: "resume", description: "Manage resume versions, PDF documents and active status." },
  profiles: { path: "/profiles", title: "Profile", singular: "profile", plural: "profiles", icon: "profile", description: "Manage personal information, biography and portrait." },
  socialLinks: { path: "/social-links", title: "Social links", singular: "social link", plural: "social links", icon: "social", description: "Manage profile links and their display order." },
  categories: { path: "/technology-categories", title: "Technology categories", singular: "category", plural: "categories", icon: "categories", description: "Group the technologies in your portfolio." },
  technologies: { path: "/technologies", title: "Technologies", singular: "technology", plural: "technologies", icon: "technologies", description: "Manage your technology stack and its categories." },
  certifications: { path: "/certifications", title: "Certifications", singular: "certification", plural: "certifications", icon: "certifications", description: "Manage credentials and their supporting documents." },
  experiences: { path: "/experiences", title: "Experience", singular: "experience", plural: "experience records", icon: "experience", description: "Manage your professional roles and responsibilities." },
  education: { path: "/education", title: "Education", singular: "education record", plural: "education records", icon: "education", description: "Manage degrees, institutions and academic history." },
  projects: { path: "/projects", title: "Projects", singular: "project", plural: "projects", icon: "projects", description: "Manage projects, publishing and associated technologies." },
};

const id = value => Number.isSafeInteger(value) && value > 0;
const nonnegative = value => Number.isSafeInteger(value) && value >= 0;
const order = value => nonnegative(value) && value <= 2147483647;
const named = (value, max = 150) => typeof value === "string" && !!value.trim() && value.length <= max;
const slugPattern = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const nullableText = (value, max) => value === null || (typeof value === "string" && value.length <= max);
const timestamp = value => typeof value === "string" && Number.isFinite(Date.parse(value));
const invalid = () => new StudioApiError(200, "INVALID_RESPONSE", "Unexpected catalog response.");

export function validHttps(value) {
  if (typeof value !== "string" || value.length > 2048 || /[\s\\]/.test(value) || !/^https:\/\/[^/?#]/i.test(value)) return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !!url.hostname && !url.username && !url.password && !/^https:\/\/[^/?#]*@/i.test(value);
  } catch { return false; }
}

export function makeSlug(value) {
  return value.toLowerCase().normalize("NFKD").replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 150).replace(/-+$/, "");
}

// Profile and career records have no display-order field.
export const CONTENT_FIELDS = {
  profiles: [
    { key: "fullName", label: "Full name", required: true, max: 150, wide: true },
    { key: "designation", label: "Designation", max: 150 },
    { key: "location", label: "Location", max: 255 },
    { key: "email", label: "Email", type: "email", max: 254, wide: true },
    { key: "bio", label: "Biography", type: "textarea", max: 20000, wide: true },
    { key: "imageId", label: "Profile portrait", type: "media", wide: true },
  ],
  certifications: [
    { key: "name", label: "Certification name", required: true, max: 255, wide: true },
    { key: "issuer", label: "Issuer", required: true, max: 255, wide: true },
    { key: "issuedDate", label: "Issued date", type: "date" },
    { key: "expiryDate", label: "Expiry date", type: "date" },
    { key: "credentialId", label: "Credential ID", max: 255 },
    { key: "credentialUrl", label: "Credential URL", type: "url", max: 2048 },
    { key: "documentId", label: "Certificate document", type: "media", wide: true },
  ],
  experiences: [
    { key: "company", label: "Company", required: true, max: 255 },
    { key: "designation", label: "Designation", required: true, max: 150 },
    { key: "currentJob", label: "Currently working here", type: "checkbox", wide: true },
    { key: "startDate", label: "Start date", type: "date" },
    { key: "endDate", label: "End date", type: "date" },
    { key: "description", label: "Description", type: "textarea", max: 20000, wide: true },
  ],
  education: [
    { key: "institution", label: "Institution", required: true, max: 255, wide: true },
    { key: "degree", label: "Degree", required: true, max: 255 },
    { key: "specialization", label: "Specialization", max: 255 },
    { key: "startDate", label: "Start date", type: "date" },
    { key: "endDate", label: "End date", type: "date" },
    { key: "description", label: "Description", type: "textarea", max: 20000, wide: true },
  ],
};

export const hasContentFields = kind => Object.hasOwn(CONTENT_FIELDS, kind);
export const isCareerKind = kind => ["certifications", "experiences", "education"].includes(kind);
export const catalogTitle = (kind, item) => kind === "profiles" ? item.fullName : kind === "socialLinks" ? item.platform : (kind === "projects" || kind === "resumes") ? item.title : kind === "experiences" ? item.designation : kind === "education" ? item.degree : item.name;
export const contentSubtitle = (kind, item) => kind === "profiles" ? item.designation || "" : kind === "certifications" ? item.issuer : kind === "experiences" ? item.company : item.institution;

export function validLocalDate(value) {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value) || value.startsWith("0000")) return false;
  const date = new Date(value + "T00:00:00.000Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

const dateFormatter = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
export const formatCatalogDate = value => validLocalDate(value) ? dateFormatter.format(new Date(value + "T00:00:00Z")) : "—";

function parseContentItem(kind, item) {
  const result = { id: item.id, createdAt: item.createdAt, updatedAt: item.updatedAt };
  for (const field of CONTENT_FIELDS[kind]) {
    const value = item[field.key];
    const valid = field.type === "checkbox" ? typeof value === "boolean"
      : field.type === "media" ? value === null || id(value)
      : field.type === "date" ? value === null || validLocalDate(value)
      : field.type === "url" ? value === null || validHttps(value)
      : field.required ? named(value, field.max) : nullableText(value, field.max);
    if (!valid) throw invalid();
    result[field.key] = value;
  }
  const start = kind === "certifications" ? result.issuedDate : result.startDate;
  const end = kind === "certifications" ? result.expiryDate : result.endDate;
  if ((start && end && end < start) || (result.currentJob && end)) throw invalid();
  return result;
}

function contentForm(kind, item) {
  return Object.fromEntries(CONTENT_FIELDS[kind].map(field => [
    field.key, item?.[field.key] ?? (field.type === "checkbox" ? false : field.type === "media" ? null : ""),
  ]));
}

function validateContentForm(kind, values) {
  const errors = {}, body = {};
  for (const field of CONTENT_FIELDS[kind]) {
    const value = values[field.key];
    const label = field.label;
    if (field.type === "checkbox") {
      if (typeof value !== "boolean") errors[field.key] = "Choose whether this is a current job.";
      body[field.key] = value;
    } else if (field.type === "media") {
      if (value !== null && !id(value)) errors[field.key] = kind === "profiles" ? "Choose a valid profile image." : "Choose a valid certificate document.";
      body[field.key] = value;
    } else if (field.type === "date") {
      if (value !== "" && !validLocalDate(value)) errors[field.key] = "Enter a valid date.";
      body[field.key] = value || null;
    } else {
      if (field.required && !named(value, field.max)) errors[field.key] = label + " is required (up to " + field.max + " characters).";
      else if (typeof value !== "string" || value.length > field.max) errors[field.key] = "Use at most " + field.max + " characters.";
      else if (field.type === "url" && value.trim() && !validHttps(value.trim())) errors[field.key] = "Enter a valid HTTPS URL without credentials.";
      else if (field.type === "email" && value.trim() && !/^[^\s@]+@[^\s@]+$/.test(value.trim())) errors[field.key] = "Enter a valid email address.";
      body[field.key] = typeof value === "string" ? value.trim() || null : null;
    }
  }
  const start = kind === "certifications" ? "issuedDate" : "startDate";
  const end = kind === "certifications" ? "expiryDate" : "endDate";
  if (!errors[start] && !errors[end] && body[start] && body[end] && body[end] < body[start]) {
    errors[end] = kind === "certifications" ? "Expiry date must not precede the issued date." : "End date must not precede the start date.";
  }
  if (kind === "experiences" && body.currentJob && body.endDate) errors.endDate = "Current jobs cannot have an end date.";
  return { errors, body };
}

export function parseCatalogItem(kind, item) {
  if (!Object.hasOwn(CATALOG, kind) || !id(item?.id) ||
      !timestamp(item.createdAt) || !timestamp(item.updatedAt)) throw invalid();
  if (hasContentFields(kind)) return parseContentItem(kind, item);
  if (kind === "resumes") {
    if (!named(item.title) || !id(item.documentId) || typeof item.active !== "boolean") throw invalid();
    const { id: itemId, title, documentId, active, createdAt, updatedAt } = item;
    return { id: itemId, title, documentId, active, createdAt, updatedAt };
  }
  if (!order(item.displayOrder)) throw invalid();
  const { id: itemId, displayOrder, createdAt, updatedAt } = item;
  const common = { id: itemId, displayOrder, createdAt, updatedAt };
  if (kind === "projects") {
    if (!named(item.title) || !named(item.slug) || !slugPattern.test(item.slug) ||
        !nullableText(item.description, 20000) || !nullableText(item.githubUrl, 2048) ||
        !nullableText(item.liveUrl, 2048) || (item.githubUrl !== null && !validHttps(item.githubUrl)) ||
        (item.liveUrl !== null && !validHttps(item.liveUrl)) || (item.imageId !== null && !id(item.imageId)) ||
        !Array.isArray(item.technologyIds) || item.technologyIds.length > 100 || !item.technologyIds.every(id) ||
        new Set(item.technologyIds).size !== item.technologyIds.length ||
        typeof item.status !== "string" || !/^[A-Z][A-Z_]{0,39}$/.test(item.status)) throw invalid();
    const { title, slug, description, githubUrl, liveUrl, imageId, technologyIds, status } = item;
    return { ...common, title, slug, description, githubUrl, liveUrl, imageId, technologyIds, status };
  }
  if (kind === "socialLinks") {
    if (!named(item.platform, 80) || !id(item.profileId) || !validHttps(item.url)) throw invalid();
    return { ...common, profileId: item.profileId, platform: item.platform, url: item.url };
  }
  if (!named(item.name)) throw invalid();
  if (kind === "categories") return { ...common, name: item.name };
  if (!id(item.categoryId) || !nullableText(item.iconKey, 150)) throw invalid();
  return { ...common, name: item.name, categoryId: item.categoryId, iconKey: item.iconKey };
}

export function editableCatalogItem(kind, item) {
  if (kind === "projects") return item.status === "DRAFT";
  if (kind === "resumes") return item.active === false;
  return true;
}

export function catalogForm(kind, item) {
  if (hasContentFields(kind)) return contentForm(kind, item);
  if (kind === "resumes") return { title: item?.title ?? "", documentId: item?.documentId ?? null };
  const common = { displayOrder: String(item?.displayOrder ?? 0) };
  if (kind === "projects") return {
    ...common, title: item?.title ?? "", slug: item?.slug ?? "", description: item?.description ?? "",
    githubUrl: item?.githubUrl ?? "", liveUrl: item?.liveUrl ?? "", imageId: item?.imageId ?? null,
    technologyIds: [...(item?.technologyIds ?? [])],
  };
  if (kind === "socialLinks") return { ...common, profileId: item ? String(item.profileId) : "", platform: item?.platform ?? "", url: item?.url ?? "" };
  return { ...common, name: item?.name ?? "", ...(kind === "technologies" ? {
    categoryId: item ? String(item.categoryId) : "", iconKey: item?.iconKey ?? "",
  } : {}) };
}

const optional = value => value.trim() || null;

export function validateCatalogForm(kind, values) {
  if (hasContentFields(kind)) return validateContentForm(kind, values);
  const errors = {};
  const required = (field, label) => {
    if (!named(values[field])) errors[field] = label + " is required (up to 150 characters).";
  };
  if (kind === "resumes") {
    required("title", "Title");
    if (!id(values.documentId)) errors.documentId = "Select a PDF resume from the media library.";
    return { errors, body: { title: typeof values.title === "string" ? values.title.trim() : "", documentId: values.documentId } };
  }
  const displayOrder = Number(values.displayOrder);
  if (!/^\d+$/.test(values.displayOrder) || !order(displayOrder)) errors.displayOrder = "Enter a whole number from 0 to 2147483647.";
  let body = { displayOrder };
  if (kind === "projects") {
    required("title", "Title");
    if (!named(values.slug) || !slugPattern.test(values.slug)) errors.slug = "Use lowercase letters, numbers and hyphens (up to 150 characters).";
    if (values.description.length > 20000) errors.description = "Use at most 20000 characters.";
    for (const field of ["githubUrl", "liveUrl"]) {
      if (values[field].trim() && !validHttps(values[field].trim())) errors[field] = "Enter a valid HTTPS URL without credentials (up to 2048 characters).";
    }
    if (values.imageId !== null && !id(values.imageId)) errors.imageId = "Select a valid image.";
    if (!Array.isArray(values.technologyIds) || values.technologyIds.length > 100 ||
        !values.technologyIds.every(id) || new Set(values.technologyIds).size !== values.technologyIds.length) errors.technologyIds = "Select up to 100 distinct technologies.";
    body = { ...body, title: values.title.trim(), slug: values.slug, description: optional(values.description),
      githubUrl: optional(values.githubUrl), liveUrl: optional(values.liveUrl), imageId: values.imageId, technologyIds: values.technologyIds };
  } else if (kind === "socialLinks") {
    const profileId = Number(values.profileId);
    if (!/^\d+$/.test(values.profileId) || !id(profileId)) errors.profileId = "Select a profile.";
    if (!named(values.platform, 80)) errors.platform = "Platform is required (up to 80 characters).";
    if (!validHttps(values.url?.trim())) errors.url = "Enter a valid HTTPS URL without credentials.";
    body = { ...body, profileId, platform: values.platform.trim(), url: values.url.trim() };
  } else {
    required("name", "Name");
    body.name = values.name.trim();
    if (kind === "technologies") {
      const categoryId = Number(values.categoryId);
      if (!/^\d+$/.test(values.categoryId) || !id(categoryId)) errors.categoryId = "Select a technology category.";
      if (values.iconKey.length > 150) errors.iconKey = "Use at most 150 characters.";
      body = { ...body, categoryId, iconKey: optional(values.iconKey) };
    }
  }
  return { errors, body };
}

export async function listCatalog(request, kind, page = 0, size = CATALOG_PAGE_SIZE, signal) {
  if (!Object.hasOwn(CATALOG, kind) || !nonnegative(page) || !id(size) || size > 100 || page * size > 2147483647) throw new Error("Invalid catalog page");
  const result = await request(CATALOG[kind].path, { query: { page, size }, signal });
  if (!nonnegative(result?.totalElements) || !nonnegative(result.totalPages) ||
      result.page !== page || result.size !== size || !Array.isArray(result.items) ||
      result.totalPages !== Math.ceil(result.totalElements / size) ||
      result.items.length !== Math.max(0, Math.min(size, result.totalElements - page * size))) throw invalid();
  const items = result.items.map(item => parseCatalogItem(kind, item));
  if (new Set(items.map(item => item.id)).size !== items.length) throw invalid();
  return { items, page, size, totalElements: result.totalElements, totalPages: result.totalPages };
}

// Read lookup pages in display order; never silently truncate the selection list.
export async function catalogOptions(request, kind, signal) {
  const first = await listCatalog(request, kind, 0, 100, signal);
  const items = [...first.items];
  for (let page = 1; page < first.totalPages; page++) {
    if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
    const next = await listCatalog(request, kind, page, 100, signal);
    if (next.totalElements !== first.totalElements) throw invalid();
    items.push(...next.items);
  }
  if (new Set(items.map(item => item.id)).size !== items.length) throw invalid();
  return items;
}

export async function saveCatalog(request, kind, item, body, signal) {
  if (!Object.hasOwn(CATALOG, kind) || (item && (!id(item.id) || !editableCatalogItem(kind, item)))) throw new Error("Invalid catalog mutation");
  const result = parseCatalogItem(kind, await request(CATALOG[kind].path + (item ? "/" + item.id : ""), {
    method: item ? "PUT" : "POST", body, signal,
  }));
  if ((item && result.id !== item.id) || (kind === "projects" && result.status !== "DRAFT") || (kind === "resumes" && result.active)) throw invalid();
  return result;
}

export function catalogPublicationAction(kind, item) {
  if (!id(item?.id)) return null;
  if (kind === "projects") return item.status === "DRAFT" ? "publish" : item.status === "PUBLISHED" ? "unpublish" : null;
  if (kind === "resumes") return item.active === false ? "activate" : item.active === true ? "deactivate" : null;
  return null;
}

export async function changeCatalogPublication(request, kind, item, action, signal) {
  if (!action || catalogPublicationAction(kind, item) !== action) throw new Error("Invalid publication action");
  const result = parseCatalogItem(kind, await request(CATALOG[kind].path + "/" + item.id + "/" + action, {
    method: "POST", signal,
  }));
  const expected = { publish: "unpublish", unpublish: "publish", activate: "deactivate", deactivate: "activate" };
  if (result.id !== item.id || catalogPublicationAction(kind, result) !== expected[action]) throw invalid();
  return result;
}

export function publicationError(error) {
  if ([401, 403].includes(error?.status)) return "The request could not be authorized. Check your session.";
  if (error?.status === 404) return "The record or publication API was not found. Check the backend version and refresh.";
  if (error?.status === 409) return "The attached file may not be ready, or the record has changed. Refresh and check its status.";
  return "The status change could not be confirmed. Refresh before trying again.";
}

export async function removeCatalog(request, kind, item, signal) {
  if (!Object.hasOwn(CATALOG, kind) || !id(item?.id) || !editableCatalogItem(kind, item)) throw new Error("Invalid catalog deletion");
  if (await request(CATALOG[kind].path + "/" + item.id, { method: "DELETE", signal }) !== null) throw invalid();
}

export function catalogError(error, kind, action) {
  if ([401, 403].includes(error?.status)) return "The request could not be authorized. Check your session.";
  if (error?.status === 404) return action === "list" ? "The content API was not found. Check the backend version."
    : action === "create" ? "A selected item is no longer available, or the content API was not found. Refresh before retrying."
      : "This record or an associated item was not found. Refresh before retrying.";
  if (error?.status === 409) {
    if (kind === "resumes" && action === "delete") return "An active resume cannot be deleted. Refresh to check its status.";
    if (kind === "resumes" && action !== "list") return "An active resume cannot be edited, or the selected PDF is not ready. Refresh and check the selection.";
    if (action === "delete") return kind === "projects" ? "Only draft projects can be deleted. Refresh to check its status." : "This record may be in use. Remove its associations before deleting it.";
    if (action !== "list" && kind === "profiles") return "The selected portrait may not be ready, or the record has changed. Refresh and check the selection.";
    if (action !== "list" && kind === "socialLinks") return "The selected profile or link has changed. Refresh before retrying.";
    if (action !== "list" && isCareerKind(kind)) return kind === "certifications"
      ? "The selected document may not be ready, or the record has changed. Refresh and check the selection."
      : "This record conflicts with its current state. Refresh before retrying.";
    if (action !== "list") return kind === "projects" ? "The slug is already in use, an image is not ready, or the project is no longer a draft."
      : "A record with this name may already exist. Check the name and category.";
  }
  if ([400, 422].includes(error?.status)) return "The backend rejected the submitted values. Check the fields and selected items.";
  if (action === "list") return "Unable to load records or their associated options. Check the backend connection and retry.";
  if (action === "view") return "Unable to load this record. Refresh the list.";
  return "The operation could not be confirmed. Refresh the list before trying again.";
}
