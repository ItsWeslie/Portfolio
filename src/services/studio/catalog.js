import { StudioApiError } from "./client.js";

export const CATALOG_PAGE_SIZE = 10;
export const CATALOG = {
  categories: { path: "/technology-categories", title: "Technology categories", singular: "category", plural: "categories", icon: "categories", description: "Group the technologies in your portfolio." },
  technologies: { path: "/technologies", title: "Technologies", singular: "technology", plural: "technologies", icon: "technologies", description: "Manage your technology stack and its categories." },
  projects: { path: "/projects", title: "Projects", singular: "project", plural: "projects", icon: "projects", description: "Manage project drafts, their images and associated technologies." },
};

const id = value => Number.isSafeInteger(value) && value > 0;
const nonnegative = value => Number.isSafeInteger(value) && value >= 0;
const order = value => nonnegative(value) && value <= 2147483647;
const named = value => typeof value === "string" && !!value.trim() && value.length <= 150;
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

export function parseCatalogItem(kind, item) {
  if (!Object.hasOwn(CATALOG, kind) || !id(item?.id) || !order(item.displayOrder) ||
      !timestamp(item.createdAt) || !timestamp(item.updatedAt)) throw invalid();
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
  if (!named(item.name)) throw invalid();
  if (kind === "categories") return { ...common, name: item.name };
  if (!id(item.categoryId) || !nullableText(item.iconKey, 150)) throw invalid();
  return { ...common, name: item.name, categoryId: item.categoryId, iconKey: item.iconKey };
}

export function editableCatalogItem(kind, item) {
  return kind !== "projects" || item.status === "DRAFT";
}

export function catalogForm(kind, item) {
  const common = { displayOrder: String(item?.displayOrder ?? 0) };
  if (kind === "projects") return {
    ...common, title: item?.title ?? "", slug: item?.slug ?? "", description: item?.description ?? "",
    githubUrl: item?.githubUrl ?? "", liveUrl: item?.liveUrl ?? "", imageId: item?.imageId ?? null,
    technologyIds: [...(item?.technologyIds ?? [])],
  };
  return { ...common, name: item?.name ?? "", ...(kind === "technologies" ? {
    categoryId: item ? String(item.categoryId) : "", iconKey: item?.iconKey ?? "",
  } : {}) };
}

const optional = value => value.trim() || null;

export function validateCatalogForm(kind, values) {
  const errors = {};
  const required = (field, label) => {
    if (!named(values[field])) errors[field] = label + " is required (up to 150 characters).";
  };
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
  if ((item && result.id !== item.id) || (kind === "projects" && result.status !== "DRAFT")) throw invalid();
  return result;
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
    if (action === "delete") return kind === "projects" ? "Only draft projects can be deleted. Refresh to check its status." : "This record may be in use. Remove its associations before deleting it.";
    if (action !== "list") return kind === "projects" ? "The slug is already in use, an image is not ready, or the project is no longer a draft."
      : "A record with this name may already exist. Check the name and category.";
  }
  if ([400, 422].includes(error?.status)) return "The backend rejected the submitted values. Check the fields and selected items.";
  if (action === "list") return "Unable to load records or their associated options. Check the backend connection and retry.";
  if (action === "view") return "Unable to load this record. Refresh the list.";
  return "The operation could not be confirmed. Refresh the list before trying again.";
}
