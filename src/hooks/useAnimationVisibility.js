import { useEffect, useState } from "react";

// Continuous decorative motion runs only while its target is on screen and
// the document is visible. Content remains mounted, readable and interactive.
export default function useAnimationVisibility(ref) {
  const [active, setActive] = useState(false);
  useEffect(() => {
    const target = ref.current;
    if (!target) return;
    let inView = typeof IntersectionObserver === "undefined";
    const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setActive(inView && !document.hidden && !preference.matches);
    const observer = typeof IntersectionObserver === "undefined" ? null : new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting && entry.intersectionRatio > 0;
      sync();
    });
    observer?.observe(target);
    document.addEventListener("visibilitychange", sync);
    preference.addEventListener("change", sync);
    sync();
    return () => {
      observer?.disconnect();
      document.removeEventListener("visibilitychange", sync);
      preference.removeEventListener("change", sync);
    };
  }, [ref]);
  return active;
}
