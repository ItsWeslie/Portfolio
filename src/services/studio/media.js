import { StudioApiError } from "./client.js";

export const MEDIA_PAGE_SIZE = 10;
export const MEDIA_MAX_BYTES = 10 * 1024 * 1024;
const TYPES = {
  jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png",
  gif: "image/gif", webp: "image/webp", pdf: "application/pdf",
};
const ALLOWED_TYPES = new Set(Object.values(TYPES));
const STATUSES = new Set(["PENDING", "READY", "FAILED"]);
const VISIBILITIES = new Set(["PRIVATE", "PUBLIC"]);
export const MEDIA_ACCEPT = Object.keys(TYPES).map(extension => "." + extension).join(",");

const invalid = () => new StudioApiError(200, "INVALID_RESPONSE", "Unexpected media response.");
const fileError = (code, message) => new StudioApiError(400, code, message);
const safeId = value => Number.isSafeInteger(value) && value > 0;
const nonnegative = value => Number.isSafeInteger(value) && value >= 0;

function extensionOf(name) {
  if (typeof name !== "string" || !name || name.length > 200) {
    throw fileError("INVALID_FILE_NAME", "Choose a file with a valid name (up to 200 characters).");
  }
  const normalized = name.normalize("NFKC");
  const trimmed = normalized.trim();
  const dot = trimmed.lastIndexOf(".");
  if (normalized.length > 200 || /[\\/:\p{Cc}\p{Cf}]/u.test(normalized) ||
      trimmed.startsWith(".") || trimmed.includes("..") || dot <= 0 ||
      !/[\p{L}\p{N}]/u.test(trimmed.slice(0, dot)) || dot === trimmed.length - 1) {
    throw fileError("INVALID_FILE_NAME", "Choose a valid filename without paths or hidden characters.");
  }
  const extension = trimmed.slice(dot + 1).toLowerCase();
  if (!Object.hasOwn(TYPES, extension)) throw fileError("UNSUPPORTED_FILE_TYPE", "Choose a JPG, PNG, GIF, WebP or PDF file.");
  return extension;
}

export function validateMediaMetadata(file) {
  if (!file || !Number.isSafeInteger(file.size) || file.size <= 0) {
    throw fileError("INVALID_FILE", "Choose a non-empty file.");
  }
  if (file.size > MEDIA_MAX_BYTES) throw fileError("FILE_TOO_LARGE", "Choose a file no larger than 10 MB.");
  const extension = extensionOf(file.name);
  const declared = file.type?.split(";")[0].trim().toLowerCase();
  if (declared && declared !== "application/octet-stream" && declared !== TYPES[extension]) {
    throw fileError("UNSUPPORTED_FILE_TYPE", "The file type does not match its extension.");
  }
  return extension;
}

const ascii = text => [...text].map(character => character.charCodeAt(0));
const matches = (bytes, offset, signature) => signature.every((byte, index) => bytes[offset + index] === byte);

export function mediaSignatureMatches(extension, bytes) {
  switch (extension) {
    case "jpg": case "jpeg": return bytes.length >= 4 && matches(bytes, 0, [255, 216, 255]);
    case "png": return bytes.length >= 20 && matches(bytes, 0, [137, 80, 78, 71, 13, 10, 26, 10]) && matches(bytes, 12, ascii("IHDR"));
    case "gif": return bytes.length >= 13 && (matches(bytes, 0, ascii("GIF87a")) || matches(bytes, 0, ascii("GIF89a")));
    case "webp": return bytes.length >= 20 && matches(bytes, 0, ascii("RIFF")) && matches(bytes, 8, ascii("WEBP")) &&
      ["VP8 ", "VP8L", "VP8X"].some(type => matches(bytes, 12, ascii(type)));
    case "pdf": return bytes.length >= 9 && matches(bytes, 0, ascii("%PDF-")) && [49, 50].includes(bytes[5]) &&
      bytes[6] === 46 && bytes[7] >= 48 && bytes[7] <= 57 && [10, 13].includes(bytes[8]);
    default: return false;
  }
}

export async function validateMediaFile(file) {
  const extension = validateMediaMetadata(file);
  let header;
  try { header = new Uint8Array(await file.slice(0, 20).arrayBuffer()); }
  catch { throw fileError("INVALID_FILE", "Unable to read the selected file."); }
  if (!mediaSignatureMatches(extension, header)) {
    throw fileError("INVALID_FILE", "The file content does not match its extension.");
  }
}

export function parseMedia(item) {
  if (!safeId(item?.id) || typeof item.fileName !== "string" || !safeId(item.fileSize) ||
      !ALLOWED_TYPES.has(item.contentType) || !STATUSES.has(item.status) ||
      !VISIBILITIES.has(item.visibility) || typeof item.createdAt !== "string" || !Number.isFinite(Date.parse(item.createdAt)) ||
      typeof item.updatedAt !== "string" || !Number.isFinite(Date.parse(item.updatedAt))) throw invalid();
  let extension;
  try { extension = extensionOf(item.fileName); }
  catch { throw invalid(); }
  if (TYPES[extension] !== item.contentType) throw invalid();
  const { id, fileName, contentType, fileSize, status, visibility, createdAt, updatedAt } = item;
  return { id, fileName, contentType, fileSize, status, visibility, createdAt, updatedAt };
}

export function mediaMatchesKind(item, kind) {
  if (item?.status !== "READY" || !ALLOWED_TYPES.has(item.contentType)) return false;
  if (kind === "image") return item.contentType.startsWith("image/");
  if (kind === "resume") return item.contentType === "application/pdf";
  if (kind === "certificate" || kind === "any") return true;
  return false;
}

export function mediaTypeLabel(item) {
  return item.contentType === "application/pdf" ? "PDF" : item.contentType.split("/")[1].toUpperCase();
}

export async function listMedia(request, page = 0, signal, size = MEDIA_PAGE_SIZE) {
  if (!nonnegative(page) || !safeId(size) || size > 100 || page * size > 2147483647) throw new Error("Invalid media page");
  const result = await request("/media", { query: { page, size }, signal });
  if (!nonnegative(result?.totalElements) || !nonnegative(result.totalPages) ||
      result.page !== page || result.size !== size || !Array.isArray(result.items) ||
      result.totalPages !== Math.ceil(result.totalElements / size) ||
      result.items.length !== Math.max(0, Math.min(size, result.totalElements - page * size))) throw invalid();
  const items = result.items.map(parseMedia);
  if (new Set(items.map(item => item.id)).size !== items.length) throw invalid();
  return { items, page, size, totalElements: result.totalElements, totalPages: result.totalPages };
}

export async function uploadMedia(request, file, signal) {
  await validateMediaFile(file);
  if (signal?.aborted) throw new DOMException("Aborted", "AbortError");
  const body = new FormData();
  body.append("file", file);
  const item = parseMedia(await request("/media/uploads", { method: "POST", body, signal }));
  if (item.status !== "READY" || item.visibility !== "PRIVATE" || item.fileSize !== file.size) throw invalid();
  return item;
}

export async function getMediaBlob(request, item, signal) {
  const verified = parseMedia(item);
  if (verified.status !== "READY") throw fileError("CONFLICT", "This file is not ready.");
  const blob = await request("/media/" + verified.id + "/download", { responseType: "blob", signal });
  if (!(blob instanceof Blob) || blob.type !== verified.contentType || blob.size !== verified.fileSize ||
      !mediaSignatureMatches(extensionOf(verified.fileName), new Uint8Array(await blob.slice(0, 20).arrayBuffer()))) throw invalid();
  return blob;
}

export async function deleteMedia(request, id, signal) {
  if (!safeId(id)) throw new Error("Invalid media ID");
  const result = await request("/media/" + id, { method: "DELETE", signal });
  if (result !== null) throw invalid();
}

export async function checkMediaStorage(request, signal) {
  const result = await request("/media/storage/check", { signal });
  if (!["local", "vercel-blob"].includes(result?.provider) || result.connected !== true) throw invalid();
  return result.provider;
}

export async function cleanupMedia(request, signal) {
  const result = await request("/media/cleanup", { method: "POST", query: { limit: 10 }, signal });
  if (!nonnegative(result?.attempted) || !nonnegative(result.deleted) || !nonnegative(result.failed) ||
      result.attempted > 10 || result.deleted + result.failed !== result.attempted || !Array.isArray(result.items) ||
      result.items.length !== result.attempted || result.items.some(item => !safeId(item?.id) || typeof item.deleted !== "boolean") ||
      result.items.filter(item => item.deleted).length !== result.deleted) throw invalid();
  return { attempted: result.attempted, deleted: result.deleted, failed: result.failed };
}

export function mediaErrorMessage(error, operation) {
  if (error?.status === 404 || error?.code === "NOT_FOUND") {
    if (operation === "upload") return "The upload API returned 404 (Not Found). Check that the latest backend is running and that Studio is connected to it.";
    if (operation === "check") return "The storage check API was not found. Check the backend version and connection.";
    if (operation === "list") return "The media library API was not found. Check the backend version and connection.";
    if (operation === "cleanup") return "The cleanup API was not found. Check the backend version and connection.";
    return "This file no longer exists. Refresh the library.";
  }
  switch (error?.code) {
    case "INVALID_FILE":
    case "INVALID_FILE_NAME":
    case "UNSUPPORTED_FILE_TYPE":
    case "FILE_TOO_LARGE":
      // Use client validation messages only when they are explicitly authored above.
      return {
        INVALID_FILE: "Choose a readable, non-empty file that matches its extension.",
        INVALID_FILE_NAME: "Choose a valid filename of up to 200 characters without paths or hidden characters.",
        UNSUPPORTED_FILE_TYPE: "Choose a JPG, PNG, GIF, WebP or PDF with the matching file type.",
        FILE_TOO_LARGE: "The file exceeds the allowed upload size (default 10 MB).",
      }[error.code];
    case "STORAGE_NOT_CONFIGURED": return "Storage is not configured on the backend.";
    case "STORAGE_ACCESS_DENIED": return "Storage rejected the backend credentials. Check the configured Blob token.";
    case "STORAGE_UNAVAILABLE": return operation === "delete" ? "Storage could not confirm deletion. Retry deletion or run cleanup." : "Storage is temporarily unavailable. Try again later.";
    case "CONFLICT": return operation === "delete" ? "This file is referenced by portfolio content or is not yet eligible for deletion." : "This file is not ready or the operation conflicts with its current state.";
    case "UNAUTHORIZED": case "FORBIDDEN": return "Your session could not authorize this request. Try again after verification.";
  }
  if (error?.status === 413) return "The file exceeds the backend's upload limit.";
  if (error?.status === 415) return "This file type is not supported.";
  if (operation === "upload" && [0, 200, 201, 502, 503, 504].includes(error?.status)) {
    return "Upload could not be confirmed. Refresh the library before trying again.";
  }
  if (operation === "delete") return "Deletion could not be confirmed. Retry deletion or run cleanup.";
  if (operation === "cleanup") return "Cleanup could not be confirmed. Refresh the library before retrying.";
  return "Unable to " + (operation === "check" ? "check storage" : operation === "list" ? "load media" : operation === "download" ? "load this file" : "upload the file") + ". Check the backend connection and try again.";
}

// Only backend-validated image/PDF blobs reach the browser download helper.
export function saveMediaDownload(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  try {
    document.body.append(link);
    link.click();
  } finally {
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }
}
