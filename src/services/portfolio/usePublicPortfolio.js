import { useCallback, useEffect, useState } from "react";
import { createPublicClient, resources, sectionState } from "./publicApi";

const demo = import.meta.env.VITE_PORTFOLIO_DATA_MODE === "demo";
const initial = () => Object.fromEntries(resources.map(name => [name, { status: demo ? "demo" : "loading", data: null }]));
let client;
try {
  client = createPublicClient({ base: import.meta.env.VITE_PORTFOLIO_API_BASE_URL });
} catch {
  // The UI remains usable even if deployment configuration is invalid.
}
const mediaUrl = id => client?.mediaUrl(id) ?? null;

export default function usePublicPortfolio() {
  const [sections, setSections] = useState(initial);
  const [attempt, setAttempt] = useState(0);
  const retry = useCallback(() => {
    setSections(initial());
    setAttempt(value => value + 1);
  }, []);

  useEffect(() => {
    if (demo) return;
    let active = true;
    const controllers = resources.map(resource => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 12000);
      Promise.resolve().then(() => {
        if (!client) throw new Error("Invalid public API configuration");
        return client.get(resource, controller.signal);
      }).then(data => {
        if (active) setSections(previous => ({ ...previous, [resource]: { status: sectionState(data), data } }));
      }).catch(() => {
        if (active) setSections(previous => ({ ...previous, [resource]: { status: "error", data: null } }));
      }).finally(() => clearTimeout(timer));
      return { controller, timer };
    });
    return () => {
      active = false;
      controllers.forEach(({ controller, timer }) => { clearTimeout(timer); controller.abort(); });
    };
  }, [attempt]);

  return { sections, mediaUrl, retry, demo };
}
