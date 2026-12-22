export function filterCertifications(certifications, query, category, sort) {
  const q = query.trim().toLowerCase();
  const date = certificate => String(certificate.issuedDate || certificate.year || "");
  return certifications
    .filter((certificate) => (category === "All" || certificate.category === category) &&
      (!q || [certificate.title, certificate.issuer, certificate.category, certificate.year].join(" ").toLowerCase().includes(q)))
    .sort((a, b) => sort === "newest" ? date(b).localeCompare(date(a)) :
      sort === "oldest" ? date(a).localeCompare(date(b)) : a.title.localeCompare(b.title));
}

export function getCertificatePage(filtered, page, pageSize) {
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(Math.max(1, page), pages);
  const start = (safePage - 1) * pageSize;
  return { pages, safePage, start, visible: filtered.slice(start, start + pageSize) };
}

export function selectVisible(visible, selectedId) {
  return visible.find((certificate) => certificate.id === selectedId) ?? visible[0] ?? null;
}

export function paginationItems(page, pages) {
  if (pages <= 7) return Array.from({ length: pages }, (_, index) => index + 1);
  const items = [1];
  const first = Math.max(2, page - 1);
  const last = Math.min(pages - 1, page + 1);
  if (first > 2) items.push("left");
  for (let number = first; number <= last; number += 1) items.push(number);
  if (last < pages - 1) items.push("right");
  items.push(pages);
  return items;
}
