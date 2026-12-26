// The public portfolio never uses the authenticated Studio client or its credentials.
export const resources = ["profile", "projects", "technologies", "certifications", "experiences", "education", "resume"];
const publicPath = "/api/v1/public";
const single = new Set(["profile", "resume"]);

export function resolvePublicApiBase(value = publicPath) {
  const base = String(value || publicPath).trim().replace(/\/$/, "");
  if (base === publicPath) return base;
  const url = new URL(base);
  if (url.protocol !== "https:" || url.username || url.password || url.search || url.hash || url.pathname !== publicPath) {
    throw new Error("Configure an HTTPS public portfolio API ending in /api/v1/public.");
  }
  return url.origin + publicPath;
}

const validId = value => Number.isSafeInteger(value) && value > 0;
const requiredText = value => typeof value === "string" && !!value.trim();
const record = value => !!value && typeof value === "object" && !Array.isArray(value);
const technology = item => record(item) && validId(item.id) && requiredText(item.name);
const list = (items, check) => Array.isArray(items) && items.every(check) && new Set(items.map(item => item.id)).size === items.length;
const checks = {
  profile: value => record(value) && requiredText(value.fullName) && Array.isArray(value.socialLinks) &&
    value.socialLinks.every(link => record(link) && requiredText(link.platform) && requiredText(link.url)),
  resume: value => record(value) && requiredText(value.title) && validId(value.documentId),
  projects: value => list(value, item => record(item) && validId(item.id) && requiredText(item.title) &&
    requiredText(item.slug) && list(item.technologies, technology)),
  technologies: value => list(value, item => record(item) && validId(item.id) && requiredText(item.name) &&
    list(item.technologies, technology)),
  certifications: value => list(value, item => record(item) && validId(item.id) && requiredText(item.name) && requiredText(item.issuer)),
  experiences: value => list(value, item => record(item) && validId(item.id) && requiredText(item.company) && requiredText(item.designation)),
  education: value => list(value, item => record(item) && validId(item.id) && requiredText(item.degree) && requiredText(item.institution)),
};

export const optionalText = value => typeof value === "string" ? value.trim() : "";
export function safeExternalUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && !url.username && !url.password ? url.href : null;
  } catch {
    return null;
  }
}

export function createPublicClient({ base, fetcher = globalThis.fetch } = {}) {
  const root = resolvePublicApiBase(base);
  return {
    mediaUrl(id) {
      return validId(id) ? root + "/media/" + id : null;
    },
    async get(resource, signal) {
      if (!resources.includes(resource)) throw new Error("Unknown public resource");
      const response = await fetcher(root + "/" + resource, {
        method: "GET", credentials: "omit", cache: "no-store", redirect: "error",
        headers: { Accept: "application/json" }, signal,
      });
      if (response.status === 404 && single.has(resource)) return null;
      if (!response.ok || !response.headers.get("content-type")?.toLowerCase().includes("application/json")) {
        throw new Error("Public portfolio data is unavailable");
      }
      const value = await response.json();
      if (!checks[resource](value)) throw new Error("Invalid public portfolio response");
      return value;
    },
  };
}

export function sectionState(value) {
  return value == null || (Array.isArray(value) && value.length === 0) ? "empty" : "ready";
}

export function dateRange(start, end, current = false) {
  const date = value => typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value.slice(0, 4) : "";
  const from = date(start);
  const to = current ? "Present" : date(end);
  return from && to && from !== to ? from + " – " + to : from || to || "";
}

export function adaptProjects(items, mediaUrl) {
  return items.map(item => ({
    id: item.id, slug: item.slug, title: item.title, description: optionalText(item.description),
    github: safeExternalUrl(item.githubUrl), liveUrl: safeExternalUrl(item.liveUrl),
    stack: item.technologies.map(technology => technology.name),
    image: mediaUrl(item.imageId), category: "Project",
  }));
}

export function adaptCertifications(items, mediaUrl) {
  return items.map(item => ({
    id: item.id, title: item.name, issuer: item.issuer, category: item.issuer,
    year: optionalText(item.issuedDate).slice(0, 4), issuedDate: optionalText(item.issuedDate),
    expiryDate: optionalText(item.expiryDate), credentialUrl: safeExternalUrl(item.credentialUrl),
    document: mediaUrl(item.documentId),
  }));
}

export function adaptEducation(items) {
  return items.map(item => ({
    id: item.id, title: item.degree, fullTitle: item.degree, year: dateRange(item.startDate, item.endDate),
    institution: item.institution, specialization: optionalText(item.specialization), description: optionalText(item.description),
  }));
}
