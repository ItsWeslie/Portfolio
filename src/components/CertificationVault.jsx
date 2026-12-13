import { useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ChevronLeft, ChevronRight, Download, Maximize2, Search, X } from "lucide-react";
import coreJava from "../assets/coreJava.png";
import javaNptel from "../assets/javaNptel.png";
import sweCert from "../assets/SWECert.png";
import jsCert from "../assets/jsCert.png";
import sqlCert from "../assets/sqlCert.png";

const localCertifications = [
  {id:1,title:"Programming in Core Java",issuer:"T4TEQ Software Solutions",year:"2025",category:"Java",document:coreJava},
  {id:2,title:"Programming in Java",issuer:"NPTEL",year:"2025",category:"Java",document:javaNptel},
  {id:3,title:"Certified Software Engineer",issuer:"HackerRank",year:"2025",category:"Engineering",document:sweCert},
  {id:4,title:"JavaScript",issuer:"HackerRank",year:"2025",category:"Web",document:jsCert},
  {id:5,title:"SQL",issuer:"HackerRank",year:"2024",category:"Database",document:sqlCert},
];


const PAGE_SIZE = 5;

function filterCertifications(certifications, query, category, sort) {
  const q = query.trim().toLowerCase();
  return certifications
    .filter((certificate) => (category === "All" || certificate.category === category) &&
      (!q || [certificate.title, certificate.issuer, certificate.category, certificate.year].join(" ").toLowerCase().includes(q)))
    .sort((a, b) => sort === "newest" ? Number(b.year) - Number(a.year) :
      sort === "oldest" ? Number(a.year) - Number(b.year) : a.title.localeCompare(b.title));
}

function getCertificatePage(filtered, page, pageSize) {
  const pages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(Math.max(1, page), pages);
  const start = (safePage - 1) * pageSize;
  return { pages, safePage, start, visible: filtered.slice(start, start + pageSize) };
}

function selectVisible(visible, selectedId) {
  return visible.find((certificate) => certificate.id === selectedId) ?? visible[0] ?? null;
}

function paginationItems(page, pages) {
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

export default function CertificationVault({ certifications = localCertifications }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState(certifications[0]?.id ?? null);
  const dialogRef = useRef(null);
  const previewRef = useRef(null);
  const reduceMotion = useReducedMotion();

  const categories = useMemo(
    () => ["All", ...new Set(certifications.map((certificate) => certificate.category))],
    [certifications],
  );
  const filtered = useMemo(
    () => filterCertifications(certifications, query, category, sort),
    [certifications, query, category, sort],
  );
  const { pages, safePage, start, visible } = getCertificatePage(filtered, page, PAGE_SIZE);
  const selected = selectVisible(visible, selectedId);

  const updateFilters = (nextQuery, nextCategory, nextSort) => {
    const next = filterCertifications(certifications, nextQuery, nextCategory, nextSort);
    const { visible: nextVisible } = getCertificatePage(next, 1, PAGE_SIZE);
    setSelectedId(selectVisible(nextVisible, selected?.id)?.id ?? null);
    setQuery(nextQuery);
    setCategory(nextCategory);
    setSort(nextSort);
    setPage(1);
  };

  const goPage = (nextPage) => {
    const next = getCertificatePage(filtered, nextPage, PAGE_SIZE);
    setPage(next.safePage);
    setSelectedId(selectVisible(next.visible, selected?.id)?.id ?? null);
  };

  const openCertificate = () => {
    if (selected && !dialogRef.current?.open) dialogRef.current?.showModal();
  };
  const closeCertificate = () => dialogRef.current?.close();

  const chooseCertificate = (id) => {
    setSelectedId(id);
    if (window.matchMedia("(max-width: 760px)").matches) {
      previewRef.current?.scrollIntoView({ behavior: reduceMotion ? "instant" : "smooth", block: "start" });
    }
  };

  const hasFilters = Boolean(query.trim()) || category !== "All" || sort !== "newest";

  return (
    <div className="cert-vault">
      <div className="cert-toolbar">
        <label className="cert-search">
          <Search size={17} aria-hidden="true" />
          <input
            type="search"
            value={query}
            onChange={(event) => updateFilters(event.target.value, category, sort)}
            placeholder="Search certifications..."
            aria-label="Search certifications"
          />
        </label>
        <div className="cert-filters" role="group" aria-label="Filter certifications by category">
          {categories.map((item) => (
            <button
              type="button"
              key={item}
              className={category === item ? "active" : ""}
              aria-pressed={category === item}
              onClick={() => updateFilters(query, item, sort)}
            >
              {item}
            </button>
          ))}
        </div>
        <label className="cert-sort">
          Sort by
          <select value={sort} onChange={(event) => updateFilters(query, category, event.target.value)}>
            <option value="newest">Newest</option>
            <option value="oldest">Oldest</option>
            <option value="title">A–Z</option>
          </select>
        </label>
      </div>

      <div className="cert-results">
        <span role="status">
          {filtered.length
            ? `Showing ${start + 1}–${Math.min(start + PAGE_SIZE, filtered.length)} of ${filtered.length} credentials`
            : "0 credentials"}
        </span>
        {hasFilters && (
          <button type="button" className="cert-reset" onClick={() => updateFilters("", "All", "newest")}>
            Clear filters
          </button>
        )}
      </div>

      {selected ? (
        <div className="cert-vault-layout">
          <div className="cert-library">
            <div className="cert-list" role="group" aria-label="Select a certification">
              {visible.map((certificate) => (
                <button
                  type="button"
                  key={certificate.id}
                  className={`cert-row ${selected.id === certificate.id ? "active" : ""}`}
                  aria-pressed={selected.id === certificate.id}
                  aria-controls="certificate-preview"
                  onClick={() => chooseCertificate(certificate.id)}
                >
                  <span className="cert-row-copy">
                    <strong>{certificate.title}</strong>
                    <small>{certificate.issuer} · {certificate.year}</small>
                    <small>{certificate.category}</small>
                  </span>
                  <ChevronRight size={18} aria-hidden="true" />
                </button>
              ))}
            </div>
            {pages > 1 && (
              <nav className="cert-pagination" aria-label="Certification pages">
                <button type="button" disabled={safePage === 1} onClick={() => goPage(safePage - 1)} aria-label="Previous page">
                  <ChevronLeft size={16} aria-hidden="true" />
                </button>
                {paginationItems(safePage, pages).map((item) => typeof item === "number" ? (
                  <button type="button" key={item} aria-current={safePage === item ? "page" : undefined}
                    aria-label={`Page ${item}`} className={safePage === item ? "active" : ""} onClick={() => goPage(item)}>
                    {item}
                  </button>
                ) : <span key={item} aria-hidden="true">…</span>)}
                <button type="button" disabled={safePage === pages} onClick={() => goPage(safePage + 1)} aria-label="Next page">
                  <ChevronRight size={16} aria-hidden="true" />
                </button>
              </nav>
            )}
          </div>

          <div id="certificate-preview" ref={previewRef} className="cert-preview">
            <motion.article
              key={selected.id}
              initial={reduceMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.2 }}
              aria-labelledby="certificate-title"
            >
              <h3 id="certificate-title">{selected.title}</h3>
              <p className="cert-issuer">{selected.issuer} · {selected.year}</p>
              <button type="button" className="cert-document" onClick={openCertificate}
                aria-label={`Open ${selected.title} certificate`} aria-haspopup="dialog">
                <img src={selected.document} alt={`${selected.title} certificate`} loading="lazy" decoding="async" />
              </button>
              <p className="cert-category">{selected.category}</p>
              <div className="cert-actions">
                <button type="button" className="sw-btn primary" onClick={openCertificate} aria-haspopup="dialog">
                  <Maximize2 size={16} aria-hidden="true" /> View full certificate
                </button>
                <a className="sw-btn" href={selected.document} download>
                  <Download size={16} aria-hidden="true" /> Download
                </a>
              </div>
            </motion.article>
          </div>
        </div>
      ) : (
        <div className="cert-empty">
          <h3>No credentials found.</h3>
          <p>Try another search or clear the filters.</p>
        </div>
      )}

      <dialog
        ref={dialogRef}
        className="cert-lightbox"
        aria-label="Full certificate preview"
        onClick={(event) => { if (event.target === event.currentTarget) closeCertificate(); }}
      >
        {selected && (
          <div className="cert-lightbox-content">
            <div className="cert-lightbox-heading">
              <div>
                <strong>{selected.title}</strong>
                <p>{selected.issuer} · {selected.year}</p>
              </div>
              <button type="button" className="cert-lightbox-close" onClick={closeCertificate} aria-label="Close certificate">
                <X size={21} aria-hidden="true" />
              </button>
            </div>
            <img src={selected.document} alt={`${selected.title} full certificate`} loading="lazy" />
          </div>
        )}
      </dialog>
    </div>
  );
}
