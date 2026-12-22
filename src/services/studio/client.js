import { resolveStudioApiBase } from "./config.js";

const METHODS = new Set(["GET", "POST", "PUT", "PATCH", "DELETE"]);
const CONTENT_TYPES = new Set(["application/pdf", "image/jpeg", "image/png", "image/gif", "image/webp"]);

export class StudioApiError extends Error {
  constructor(status, code, message, { fieldErrors = [], requestId = null } = {}) {
    super(message);
    this.name = "StudioApiError";
    this.status = status;
    this.code = code;
    this.fieldErrors = fieldErrors;
    this.requestId = requestId;
  }
}

function isJson(response) {
  const type = (response.headers.get("Content-Type") || "").split(";")[0].trim().toLowerCase();
  return type === "application/json" || type.endsWith("+json");
}

async function responseError(response) {
  let data;
  if (isJson(response)) {
    try {
      data = await response.json();
    } catch {
      // A proxy or invalid response must not expose arbitrary HTML or raw error content.
    }
  }
  return new StudioApiError(
    response.status,
    typeof data?.code === "string" ? data.code : "HTTP_" + response.status,
    typeof data?.message === "string" ? data.message : "Studio request failed.",
    {
      fieldErrors: Array.isArray(data?.fieldErrors) ? data.fieldErrors : [],
      requestId: response.headers.get("X-Request-ID") ?? (typeof data?.requestId === "string" ? data.requestId : null),
    },
  );
}

export function createStudioClient({ baseUrl, fetcher = fetch } = {}) {
  const base = resolveStudioApiBase(baseUrl);

  async function request(path, { method = "GET", query, body, csrfToken, signal, responseType = "json" } = {}) {
    // Only relative, segment-safe admin endpoints are accepted. Never follow caller-supplied URLs.
    if (typeof path !== "string" || !/^\/[a-zA-Z0-9-]+(?:\/[a-zA-Z0-9-]+)*$/.test(path)) {
      throw new Error("Invalid Studio API path");
    }
    const verb = method.toUpperCase();
    if (!METHODS.has(verb) || !["json", "blob"].includes(responseType)) {
      throw new Error("Unsupported Studio request options");
    }
    if (verb !== "GET" && (typeof csrfToken !== "string" || !csrfToken.trim())) {
      throw new Error("A CSRF token is required for Studio mutations");
    }
    if (verb === "GET" && body !== undefined) throw new Error("GET requests cannot contain a body");

    const search = new URLSearchParams();
    for (const [key, value] of Object.entries(query ?? {})) {
      if (value !== undefined && value !== null) search.set(key, String(value));
    }
    const url = base + path + (search.size ? "?" + search : "");
    const headers = new Headers({ Accept: responseType === "json" ? "application/json" : "*/*" });
    if (verb !== "GET") headers.set("X-CSRF-TOKEN", csrfToken);
    let payload;
    if (body !== undefined) {
      if (body instanceof FormData) {
        payload = body; // The browser generates the multipart boundary.
      } else {
        headers.set("Content-Type", "application/json");
        payload = JSON.stringify(body);
      }
    }

    let response;
    try {
      response = await fetcher(url, {
        method: verb,
        headers,
        body: payload,
        credentials: "include",
        cache: "no-store",
        redirect: "error",
        signal,
      });
    } catch (error) {
      if (error?.name === "AbortError" || signal?.aborted) throw error;
      throw new StudioApiError(0, "NETWORK_ERROR", "Unable to reach the Studio API.");
    }

    if (!response.ok) throw await responseError(response);
    if (response.status === 204) return null;
    if (responseType === "blob") {
      const type = (response.headers.get("Content-Type") || "").split(";")[0].trim().toLowerCase();
      if (CONTENT_TYPES.has(type)) return response.blob();
    } else if (isJson(response)) {
      try {
        return await response.json();
      } catch {
        // A malformed success response is not a successful API operation.
      }
    }
    throw new StudioApiError(response.status, "INVALID_RESPONSE", "The Studio API returned an unexpected response.");
  }

  return { request };
}
