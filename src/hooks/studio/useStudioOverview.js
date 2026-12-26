import { useCallback, useEffect, useState } from "react";
import useStudioSession from "./useStudioSession.js";
import { fetchOverviewResource, initialOverview, OVERVIEW_RESOURCES } from "@/services/studio/overview.js";

export default function useStudioOverview() {
  const { request } = useStudioSession();
  const [data, setData] = useState(initialOverview);
  const [revision, setRevision] = useState(0);
  const refresh = useCallback(() => setRevision(value => value + 1), []);

  useEffect(() => {
    const controller = new AbortController();
    let active = true;
    setData(initialOverview());
    const timeout = setTimeout(() => controller.abort(), 15000);
    const tasks = OVERVIEW_RESOURCES.map(async resource => {
      let next;
      try {
        const result = await fetchOverviewResource(request, resource, controller.signal);
        next = { status: "ready", ...result };
      } catch {
        next = { status: "error" };
      }
      if (active) setData(previous => ({ ...previous, [resource.key]: next }));
    });
    Promise.allSettled(tasks).then(() => clearTimeout(timeout));
    return () => {
      active = false;
      clearTimeout(timeout);
      controller.abort();
    };
  }, [request, revision]);

  return {
    data, refresh, loading: Object.values(data).some(item => item.status === "loading"),
    hasError: Object.values(data).some(item => item.status === "error"),
  };
}
