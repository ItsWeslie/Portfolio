import { useCallback, useEffect, useState } from "react";
import useStudioSession from "./useStudioSession.js";
import { listMedia, mediaErrorMessage } from "@/services/studio/media.js";

export default function useStudioMediaPage() {
  const { request } = useStudioSession();
  const [query, setQuery] = useState({ page: 0, revision: 0 });
  const [state, setState] = useState({ status: "loading", data: null, error: "" });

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
    const timeout = setTimeout(() => controller.abort(), 20000);
    listMedia(request, query.page, controller.signal).then(data => {
      if (!active) return;
      const lastPage = Math.max(0, data.totalPages - 1);
      if (query.page > lastPage) goTo(lastPage);
      else setState({ status: "ready", data, error: "" });
    }).catch(error => {
      if (active) setState({ status: "error", data: null, error: mediaErrorMessage(error, "list") });
    }).finally(() => clearTimeout(timeout));
    return () => { active = false; clearTimeout(timeout); controller.abort(); };
  }, [query, request, goTo]);

  return { ...state, page: query.page, goTo, refresh };
}
