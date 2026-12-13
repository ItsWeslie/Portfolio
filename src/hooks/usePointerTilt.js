import { useEffect, useRef } from "react";

// Collapse multiple pointer events into a single transform update per frame.
export default function usePointerTilt(target, reduced, { xName, yName, xRange, yRange, swap = false, invertY = false, unit = "px" }) {
  const frame = useRef(0);
  const point = useRef(null);
  const cancel = () => {
    if (frame.current) window.cancelAnimationFrame(frame.current);
    frame.current = 0;
    point.current = null;
  };
  const reset = () => {
    cancel();
    target.current?.style.setProperty(xName, "0" + unit);
    target.current?.style.setProperty(yName, "0" + unit);
  };
  useEffect(() => {
    if (reduced) {
      target.current?.style.setProperty(xName, "0" + unit);
      target.current?.style.setProperty(yName, "0" + unit);
    }
    return () => {
      if (frame.current) window.cancelAnimationFrame(frame.current);
      frame.current = 0;
      point.current = null;
    };
  }, [target, reduced, xName, yName, unit]);
  const move = event => {
    if (reduced || event.pointerType !== "mouse") return;
    point.current = { x: event.clientX, y: event.clientY };
    if (frame.current) return;
    frame.current = window.requestAnimationFrame(() => {
      frame.current = 0;
      const el = target.current;
      const cursor = point.current;
      if (!el || !cursor) return;
      const rect = el.getBoundingClientRect();
      if (!rect.width || !rect.height) return;
      const x = Math.max(-.5, Math.min(.5, (cursor.x - rect.left) / rect.width - .5));
      const y = Math.max(-.5, Math.min(.5, (cursor.y - rect.top) / rect.height - .5)) * (invertY ? -1 : 1);
      el.style.setProperty(xName, (swap ? y : x) * xRange + unit);
      el.style.setProperty(yName, (swap ? x : y) * yRange + unit);
    });
  };
  return { move, reset };
}
