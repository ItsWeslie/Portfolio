import { useEffect, useRef } from "react";
import { removePortraitBackground } from "./portraitBackground";

const portrait = import.meta.env.BASE_URL + "social-portrait-v1.png";

export default function HeroPortrait() {
  const canvasRef = useRef(null);
  useEffect(() => {
    let active = true;
    let worker = null;
    const photo = new Image();
    photo.fetchPriority = "high";
    photo.decoding = "async";
    photo.onload = () => {
      if (!active) return;
      const canvas = canvasRef.current;
      const w = photo.naturalWidth, h = photo.naturalHeight;
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext("2d", { willReadFrequently: true });
      if (!ctx) return;
      ctx.drawImage(photo, 0, 0);
      const pixels = ctx.getImageData(0, 0, w, h);
      const render = data => {
        if (!active) return;
        ctx.putImageData(new ImageData(data, w, h), 0, 0);
        canvas.dataset.ready = "true";
      };
      const fallback = () => {
        if (!active || canvas.dataset.ready === "true") return;
        worker?.terminate();
        worker = null;
        // Transfer detaches the first buffer, so recover pixels from the original.
        ctx.drawImage(photo, 0, 0);
        render(removePortraitBackground(ctx.getImageData(0, 0, w, h).data, w, h));
      };
      try {
        worker = new Worker(new URL("./portrait.worker.js", import.meta.url), { type: "module" });
        worker.onmessage = event => {
          worker?.terminate();
          worker = null;
          render(new Uint8ClampedArray(event.data));
        };
        worker.onerror = fallback;
        worker.postMessage({ pixels: pixels.data.buffer, width: w, height: h }, [pixels.data.buffer]);
      } catch {
        fallback();
      }
    };
    photo.src = portrait;
    return () => {
      active = false;
      photo.onload = null;
      worker?.terminate();
    };
  }, []);
  return (
    <figure className="editorial-portrait">
      <canvas ref={canvasRef} className="editorial-portrait-image"
        role="img" aria-label="Portrait of Sam Weslie Prabhakaran" />
    </figure>
  );
}
