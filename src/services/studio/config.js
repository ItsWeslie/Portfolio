// A dedicated API base keeps Studio independent of the existing WesMind endpoint.
export const STUDIO_API_PATH = "/api/v1/admin";

export function resolveStudioApiBase(value = STUDIO_API_PATH) {
  const raw = value?.trim() || STUDIO_API_PATH;
  if (raw === STUDIO_API_PATH || raw === STUDIO_API_PATH + "/") return STUDIO_API_PATH;

  let url;
  try {
    url = new URL(raw);
  } catch {
    throw new Error("VITE_STUDIO_API_BASE_URL must be an HTTPS admin API base or " + STUDIO_API_PATH);
  }
  if (/[\r\n\t\\]/.test(raw) || url.protocol !== "https:" || url.username || url.password ||
      url.search || url.hash || ![STUDIO_API_PATH, STUDIO_API_PATH + "/"].includes(url.pathname)) {
    throw new Error("Invalid VITE_STUDIO_API_BASE_URL");
  }
  return url.origin + STUDIO_API_PATH;
}
