import { StudioApiError } from "./client.js";

export const OVERVIEW_RESOURCES = [
  { key: "projects", label: "Projects", path: "/projects", icon: "projects", size: 1 },
  { key: "technologies", label: "Technologies", path: "/technologies", icon: "technologies", size: 1 },
  { key: "certifications", label: "Certifications", path: "/certifications", icon: "certifications", size: 4 },
  { key: "media", label: "Media files", path: "/media", icon: "media", size: 4 },
];

const text = value => typeof value === "string" && Boolean(value.trim());

function normalizeItem(key, item) {
  if (!Number.isSafeInteger(item?.id) || item.id < 1) return null;
  if (key === "certifications" && text(item.name) && text(item.issuer)) {
    return { id: item.id, name: item.name, detail: item.issuer };
  }
  if (key === "media" && text(item.fileName) && Number.isSafeInteger(item.fileSize) && item.fileSize >= 0) {
    return { id: item.id, name: item.fileName, detail: formatFileSize(item.fileSize) };
  }
  return null;
}

export function formatFileSize(bytes) {
  if (bytes < 1024) return bytes + " B";
  if (bytes < 1024 ** 2) return (bytes / 1024).toFixed(1) + " KB";
  if (bytes < 1024 ** 3) return (bytes / 1024 ** 2).toFixed(1) + " MB";
  return (bytes / 1024 ** 3).toFixed(1) + " GB";
}

export async function fetchOverviewResource(request, resource, signal) {
  const result = await request(resource.path, { query: { page: 0, size: resource.size }, signal });
  const count = result?.totalElements;
  if (!Number.isSafeInteger(count) || count < 0 || !Array.isArray(result.items) ||
      result.items.length !== Math.min(count, resource.size) ||
      result.page !== 0 || result.size !== resource.size) {
    throw new StudioApiError(200, "INVALID_RESPONSE", "Unexpected overview response.");
  }
  const items = ["certifications", "media"].includes(resource.key)
    ? result.items.map(item => normalizeItem(resource.key, item))
    : [];
  if (items.some(item => item === null) || new Set(items.map(item => item?.id)).size !== items.length) {
    throw new StudioApiError(200, "INVALID_RESPONSE", "Unexpected overview records.");
  }
  return { count, items };
}

export function initialOverview() {
  return Object.fromEntries(OVERVIEW_RESOURCES.map(resource => [resource.key, { status: "loading" }]));
}
