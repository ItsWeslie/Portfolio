export const TITLE = "Sam Weslie Prabhakaran | Software Engineer";
export const DESCRIPTION = "Explore Sam Weslie's software engineering portfolio, full-stack projects, technical skills, professional credentials and WesMind, his AI-powered portfolio assistant.";
export const DEFAULT_SITE_URL = "https://portfolio-mu-dun-70.vercel.app/";
export const SOCIAL_IMAGE = "social-portrait-v1.png";

export function resolveSeoConfig(env = {}, command = "build") {
  const site = new URL(env.VITE_SITE_URL || DEFAULT_SITE_URL);
  if (site.protocol !== "https:" || site.username || site.password || site.search || site.hash || site.pathname !== "/") {
    throw new Error("VITE_SITE_URL must be an HTTPS origin without credentials, a path, query or fragment.");
  }
  const indexable = command === "build" && env.SEO_INDEXABLE !== "false" &&
    (env.VERCEL_ENV ? env.VERCEL_ENV === "production" : env.SEO_INDEXABLE === "true" || !env.CI);
  return { siteUrl: site.href, indexable, imageUrl: new URL(SOCIAL_IMAGE, site).href };
}

// Static HTML metadata is visible even to crawlers that do not execute React.
export function seoTags({ siteUrl, indexable, imageUrl }) {
  const meta = (name, content) => ({ tag: "meta", attrs: { name, content }, injectTo: "head" });
  const og = (property, content) => ({ tag: "meta", attrs: { property, content }, injectTo: "head" });
  const person = {
    "@type": "Person", "@id": siteUrl + "#person",
    name: "Sam Weslie Prabhakaran", alternateName: "Sam Weslie",
    jobTitle: "Software Engineer", url: siteUrl, image: imageUrl,
    sameAs: ["https://github.com/ItsWeslie", "https://www.linkedin.com/in/samweslie14/"],
    knowsAbout: ["Software engineering", "Java", "Spring Boot", "React", "MySQL", "Artificial intelligence"],
  };
  const data = {
    "@context": "https://schema.org",
    "@graph": [
      { "@type": "WebSite", "@id": siteUrl + "#website", url: siteUrl, name: TITLE, inLanguage: "en", publisher: { "@id": person["@id"] } },
      { "@type": "ProfilePage", "@id": siteUrl + "#profile", url: siteUrl, name: TITLE, description: DESCRIPTION, inLanguage: "en", isPartOf: { "@id": siteUrl + "#website" }, mainEntity: { "@id": person["@id"] } },
      person,
    ],
  };
  return [
    { tag: "link", attrs: { rel: "canonical", href: siteUrl }, injectTo: "head" },
    meta("description", DESCRIPTION),
    meta("author", person.name),
    meta("robots", indexable ? "index, follow, max-image-preview:large" : "noindex, follow"),
    og("og:type", "profile"),
    og("og:locale", "en_IN"),
    og("og:site_name", "Sam Weslie | Portfolio"),
    og("og:title", TITLE),
    og("og:description", DESCRIPTION),
    og("og:url", siteUrl),
    og("og:image", imageUrl),
    og("og:image:type", "image/png"),
    og("og:image:alt", "Portrait of Sam Weslie Prabhakaran"),
    meta("twitter:card", "summary"),
    meta("twitter:title", TITLE),
    meta("twitter:description", DESCRIPTION),
    meta("twitter:image", imageUrl),
    meta("twitter:image:alt", "Portrait of Sam Weslie Prabhakaran"),
    { tag: "script", attrs: { id: "portfolio-structured-data", type: "application/ld+json" }, children: JSON.stringify(data).replaceAll("<", "\\u003c"), injectTo: "head" },
  ];
}
export function seoAssets({ siteUrl, indexable }) {
  const assets = { "robots.txt": "User-agent: *\nDisallow:\n" + (indexable ? "Sitemap: " + new URL("sitemap.xml", siteUrl).href + "\n" : "") };
  if (indexable) {
    assets["sitemap.xml"] = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>' + siteUrl + '</loc></url></urlset>\n';
  }
  return assets;
}
export function portfolioSeo(config) {
  return {
    name: "portfolio-seo",
    transformIndexHtml(html) {
      return { html: html.replace(/<title>[^<]*<\/title>/, "<title>" + TITLE + "</title>"), tags: seoTags(config) };
    },
    generateBundle() {
      for (const [fileName, source] of Object.entries(seoAssets(config))) {
        this.emitFile({ type: "asset", fileName, source });
      }
    },
  };
}
