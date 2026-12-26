import { filterCertifications, getCertificatePage, selectVisible, paginationItems } from "../features/certifications/certificateFilters";
import { lazy, Suspense, useMemo, useRef, useState } from "react";
import { motion, useReducedMotion } from "framer-motion";
import { ChevronDown, ChevronLeft, ChevronRight, Download, Maximize2, Search, X, FileText, ExternalLink } from "lucide-react";
import { Button } from "./ui/button";
import { Input } from "./ui/input";
import useCertificateFile from "../features/public/useCertificateFile";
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
// Keep the Radix menu out of the portfolio’s initial JavaScript budget.
const CertificateSort = lazy(() => import("../features/certifications/CertificateSort"));

export default function CertificationVault({ certifications = localCertifications, live = false }) {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("All");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState(certifications[0]?.id ?? null);
  const dialogRef = useRef(null);
  const previewRef = useRef(null);
  const reduceMotion = useReducedMotion();

  const categories = useMemo(
    () => ["All", ...new Set(certifications.map((certificate) => certificate.category).filter(category => category !== "All"))],
    [certifications],
  );
  const filtered = useMemo(
    () => filterCertifications(certifications, query, category, sort),
    [certifications, query, category, sort],
  );
  const { pages, safePage, start, visible } = getCertificatePage(filtered, page, PAGE_SIZE);
  const selected = selectVisible(visible, selectedId);
  const file = useCertificateFile(live ? selected?.document : null);
  const documentUrl = live ? file.url : selected?.document;
  const canPreview = !!documentUrl && (!live || file.type?.startsWith("image/"));
  const extension = file.type === "application/pdf" ? "pdf" : file.type?.split("/")[1]?.replace("jpeg", "jpg");
  const filename = live && extension ? selected.title.replace(/[^a-zA-Z0-9 _-]/g, "_") + "." + extension : undefined;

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
    if (canPreview && !dialogRef.current?.open) dialogRef.current?.showModal();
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
          <Input
            type="search"
            value={query}
            onChange={(event) => updateFilters(event.target.value, category, sort)}
            placeholder="Search certifications..."
            aria-label="Search certifications"
          />
        </label>
        <div className="cert-filters" role="group" aria-label={live ? "Filter certifications by issuer" : "Filter certifications by category"}>
          {categories.map((item) => (
            <Button
              variant="outline"
              type="button"
              key={item}
              className={category === item ? "active" : ""}
              aria-pressed={category === item}
              onClick={() => updateFilters(query, item, sort)}
            >
              {item}
            </Button>
          ))}
        </div>
        <div className="cert-sort">
          <span id="certificate-sort-label">Sort by</span>
          <Suspense fallback={
            <button type="button" className="cert-sort-trigger flex items-center justify-between gap-2" aria-labelledby="certificate-sort-label" disabled>
              {{ newest: "Newest", oldest: "Oldest", title: "A–Z" }[sort]}
              <ChevronDown size={16} className="text-muted-foreground" aria-hidden="true" />
            </button>
          }>
            <CertificateSort value={sort} onValueChange={(value) => updateFilters(query, category, value)} />
          </Suspense>
        </div>
      </div>

      <div className="cert-results">
        <span role="status">
          {filtered.length
            ? `Showing ${start + 1}–${Math.min(start + PAGE_SIZE, filtered.length)} of ${filtered.length} credentials`
            : "0 credentials"}
        </span>
        {hasFilters && (
          <Button variant="ghost" type="button" className="cert-reset" onClick={() => updateFilters("", "All", "newest")}>
            Clear filters
          </Button>
        )}
      </div>

      {selected ? (
        <div className="cert-vault-layout">
          <div className="cert-library">
            <div className="cert-list" role="group" aria-label="Select a certification">
              {visible.map((certificate, index) => (
                <Button
                  variant="ghost"
                  type="button"
                  key={certificate.id}
                  className={`cert-row ${selected.id === certificate.id ? "active" : ""}`}
                  aria-pressed={selected.id === certificate.id}
                  aria-controls="certificate-preview"
                  onClick={() => chooseCertificate(certificate.id)}
                >
                  <span className="cert-row-number" aria-hidden="true">{String(start + index + 1).padStart(2, "0")}</span>
                  <span className="cert-row-copy">
                    <strong>{certificate.title}</strong>
                    <small>{[certificate.issuer, certificate.year].filter(Boolean).join(" · ")}</small>
                    {!live && <small>{certificate.category}</small>}
                  </span>
                  <ChevronRight size={18} aria-hidden="true" />
                </Button>
              ))}
            </div>
            {pages > 1 && (
              <nav className="cert-pagination" aria-label="Certification pages">
                <Button variant="outline" type="button" disabled={safePage === 1} onClick={() => goPage(safePage - 1)} aria-label="Previous page">
                  <ChevronLeft size={16} aria-hidden="true" />
                </Button>
                {paginationItems(safePage, pages).map((item) => typeof item === "number" ? (
                  <Button variant="outline" type="button" key={item} aria-current={safePage === item ? "page" : undefined}
                    aria-label={`Page ${item}`} className={safePage === item ? "active" : ""} onClick={() => goPage(item)}>
                    {item}
                  </Button>
                ) : <span key={item} aria-hidden="true">…</span>)}
                <Button variant="outline" type="button" disabled={safePage === pages} onClick={() => goPage(safePage + 1)} aria-label="Next page">
                  <ChevronRight size={16} aria-hidden="true" />
                </Button>
              </nav>
            )}
          </div>

          <div id="certificate-preview" ref={previewRef} className="cert-preview" aria-live="polite" aria-atomic="true">
            <motion.article
              key={selected.id}
              initial={reduceMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.35 }}
              aria-labelledby="certificate-title"
            >
              <h3 id="certificate-title">{selected.title}</h3>
              <p className="cert-issuer">{[selected.issuer, selected.year].filter(Boolean).join(" · ")}</p>
              {canPreview ? <button type="button" className="cert-document" onClick={openCertificate}
                aria-label={`Open ${selected.title} certificate`} aria-haspopup="dialog">
                <img src={documentUrl} alt={`${selected.title} certificate`} loading="lazy" decoding="async" />
              </button> : <div className="cert-document portfolio-file-state" role="status">
                <FileText size={32} aria-hidden="true" />
                <span>{file.type === "application/pdf" ? "PDF certificate — download to view" : file.status === "loading" ? "Loading certificate…" : "Certificate preview unavailable"}</span>
              </div>}
              {!live && <p className="cert-category">{selected.category}</p>}
              {live && selected.expiryDate && <p className="cert-category">Expires {selected.expiryDate}</p>}
              <div className="cert-actions">
                {live && file.status === "error" && <Button type="button" variant="outline" onClick={file.retry}>Retry preview</Button>}
                {canPreview && <Button type="button" className="cert-primary" onClick={openCertificate} aria-haspopup="dialog">
                  <Maximize2 size={16} aria-hidden="true" /> View full certificate
                </Button>}
                {documentUrl && <Button asChild variant="outline"><a href={documentUrl} download={filename || true}>
                  <Download size={16} aria-hidden="true" /> Download
                </a></Button>}
                {selected.credentialUrl && <Button asChild variant="outline"><a href={selected.credentialUrl} target="_blank" rel="noreferrer">
                  <ExternalLink size={16} aria-hidden="true" /> Verify credential
                </a></Button>}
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
        aria-labelledby={selected ? "cert-lightbox-title" : undefined}
        aria-label={selected ? undefined : "Full certificate preview"}
        onClick={(event) => { if (event.target === event.currentTarget) closeCertificate(); }}
      >
        {selected && canPreview && (
          <div className="cert-lightbox-content">
            <div className="cert-lightbox-heading">
              <div>
                <strong id="cert-lightbox-title">{selected.title}</strong>
                <p>{[selected.issuer, selected.year].filter(Boolean).join(" · ")}</p>
              </div>
              <Button variant="outline" size="icon-lg" type="button" className="cert-lightbox-close" onClick={closeCertificate} aria-label="Close certificate">
                <X size={21} aria-hidden="true" />
              </Button>
            </div>
            <img src={documentUrl} alt={`${selected.title} certificate, issued by ${selected.issuer}${selected.year ? " in " + selected.year : ""}`} loading="lazy" decoding="async" />
          </div>
        )}
      </dialog>
    </div>
  );
}
