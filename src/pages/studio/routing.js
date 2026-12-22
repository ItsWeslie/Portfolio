export const STUDIO_BASE = "/studio";

export function isStudioPath(pathname) {
  return pathname === STUDIO_BASE || pathname.startsWith(STUDIO_BASE + "/");
}

export function prepareStudioDocument(doc) {
  doc.title = "Weslie Studio | Admin";
  let robots = doc.querySelector('meta[name="robots"]');
  if (!robots) {
    robots = doc.createElement("meta");
    robots.setAttribute("name", "robots");
    doc.head.append(robots);
  }
  robots.setAttribute("content", "noindex, nofollow");
  // Keep the portfolio's public search and share metadata out of the Studio view.
  doc.querySelectorAll('link[rel="canonical"], meta[name="description"], meta[name="author"], meta[property^="og:"], meta[name^="twitter:"], #portfolio-structured-data')
    .forEach(element => element.remove());
}
