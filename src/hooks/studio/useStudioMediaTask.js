import { useCallback, useEffect, useRef, useState } from "react";
import { StudioApiError } from "@/services/studio/client.js";

// One action at a time; cancel on unmount and never automatically replay mutations.
export default function useStudioMediaTask() {
  const active = useRef(null);
  const [pending, setPending] = useState(false);
  const run = useCallback(async (task, timeout = 30000) => {
    if (active.current) return null;
    const controller = new AbortController();
    active.current = controller;
    setPending(true);
    const timer = setTimeout(() => controller.abort(), timeout);
    try {
      const value = await task(controller.signal);
      return active.current === controller ? { ok: true, value } : null;
    } catch (error) {
      if (active.current !== controller) return null;
      return { ok: false, error: controller.signal.aborted
        ? new StudioApiError(0, "TIMEOUT", "Media operation timed out.") : error };
    } finally {
      clearTimeout(timer);
      if (active.current === controller) {
        active.current = null;
        setPending(false);
      }
    }
  }, []);

  useEffect(() => () => {
    const controller = active.current;
    active.current = null;
    controller?.abort();
  }, []);
  return { pending, run };
}
