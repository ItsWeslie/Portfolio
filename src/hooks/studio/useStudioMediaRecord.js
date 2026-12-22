import { useEffect, useState } from "react";
import useStudioSession from "./useStudioSession.js";
import { mediaMatchesKind, parseMedia } from "@/services/studio/media.js";

// Resolve only protected metadata. File bytes are requested by the preview or
// download component when needed, not while listing or editing records.
export default function useStudioMediaRecord(id, kind, selection = null) {
  const { request } = useStudioSession();
  const [result, setResult] = useState(null);
  const selected = selection?.id === id && mediaMatchesKind(selection, kind) ? selection : null;
  useEffect(() => {
    if (!id || selected) return;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    let active = true;
    request("/media/" + id, { signal: controller.signal }).then(response => {
      const media = parseMedia(response);
      if (media.id !== id || !mediaMatchesKind(media, kind)) throw new Error("Unavailable media");
      if (active) setResult({ id, kind, status: "ready", item: media });
    }).catch(() => { if (active) setResult({ id, kind, status: "error", item: null }); })
      .finally(() => clearTimeout(timer));
    return () => { active = false; clearTimeout(timer); controller.abort(); };
  }, [id, kind, selected, request]);

  if (!id) return { status: "idle", item: null };
  if (selected) return { status: "ready", item: selected };
  return result?.id === id && result.kind === kind ? result : { status: "loading", item: null };
}
