import { useCallback, useEffect, useState } from "react";
import useStudioSession from "./useStudioSession.js";
import { CATALOG_PAGE_SIZE, catalogError, catalogOptions, listCatalog } from "@/services/studio/catalog.js";

export default function useStudioCatalogPage(kind) {
  const { request } = useStudioSession();
  const [query, setQuery] = useState({ page: 0, revision: 0 });
  const [state, setState] = useState({ status: "loading", data: null, categories: [], technologies: [], profiles: [], error: "" });

  const goTo = useCallback(page => {
    setState(previous => ({ ...previous, status: "loading", error: "" }));
    setQuery(previous => ({ page: Math.max(0, page), revision: previous.revision + 1 }));
  }, []);
  const refresh = useCallback((reset = false) => {
    setState(previous => ({ ...previous, status: "loading", error: "" }));
    setQuery(previous => ({ page: reset ? 0 : previous.page, revision: previous.revision + 1 }));
  }, []);

  useEffect(() => {
    let active = true;
    const controller = new AbortController();
    const { signal } = controller;
    const timeout = setTimeout(() => controller.abort(), 20000);
    Promise.all([
      listCatalog(request, kind, query.page, CATALOG_PAGE_SIZE, signal),
      ["technologies", "projects"].includes(kind) ? catalogOptions(request, "categories", signal) : [],
      kind === "projects" ? catalogOptions(request, "technologies", signal) : [],
      kind === "socialLinks" ? catalogOptions(request, "profiles", signal) : [],
    ]).then(([data, categories, technologies, profiles]) => {
      if (!active) return;
      if (query.page > Math.max(0, data.totalPages - 1)) goTo(Math.max(0, data.totalPages - 1));
      else setState({ status: "ready", data, categories, technologies, profiles, error: "" });
    }).catch(error => {
      if (active) setState({ status: "error", data: null, categories: [], technologies: [], profiles: [], error: catalogError(error, kind, "list") });
    }).finally(() => { clearTimeout(timeout); controller.abort(); });
    return () => { active = false; clearTimeout(timeout); controller.abort(); };
  }, [kind, query, request, goTo]);

  return { ...state, goTo, refresh };
}
