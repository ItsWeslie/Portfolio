import { useEffect, useState } from "react";

const allowedTypes = new Set(["image/png", "image/jpeg", "image/webp", "image/gif", "application/pdf"]);
const maxBytes = 20 * 1024 * 1024;
// Allow the same request window as Studio previews for RDS and private Blob retrieval.
const previewTimeoutMs = 30000;

export default function useCertificateFile(source) {
  const [file, setFile] = useState(null);
  const [revision, setRevision] = useState(0);
  const retry = () => {
    setFile(null);
    setRevision(value => value + 1);
  };
  useEffect(() => {
    setFile(null);
    if (!source) return;
    let active = true;
    let url;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), previewTimeoutMs);
    async function load() {
      try {
        const response = await fetch(source, { cache: "no-store", credentials: "omit", redirect: "error", signal: controller.signal });
        const type = response.headers.get("content-type")?.split(";")[0].trim().toLowerCase();
        if (!response.ok || !allowedTypes.has(type) || Number(response.headers.get("content-length")) > maxBytes) {
          throw new Error("Unsupported certificate file");
        }
        const blob = await response.blob();
        if (!blob.size || blob.size > maxBytes) throw new Error("Unsupported certificate size");
        if (!active) return;
        url = URL.createObjectURL(blob);
        setFile({ source, status: "ready", url, type });
      } catch {
        if (active) setFile({ source, status: "error" });
      } finally {
        clearTimeout(timer);
      }
    }
    load();
    return () => {
      active = false;
      clearTimeout(timer);
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [source, revision]);
  if (!source) return { status: "empty" };
  return file?.source === source ? { ...file, retry } : { status: "loading" };
}
