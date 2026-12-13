// Shared configuration for Phase 2 and later scenes. No GPU work on import.
export const SCENE_QUALITY = Object.freeze({
  desktop: Object.freeze({ segments: 48, dpr: [1, 1.5], shadows: false }),
  mobile: Object.freeze({ segments: 24, dpr: [1, 1.25], shadows: false }),
});

export function getSceneQuality({ mobile = false, reducedMotion = false } = {}) {
  return { ...SCENE_QUALITY[mobile ? "mobile" : "desktop"], animate: !reducedMotion };
}

export function supportsWebGL2() {
  try {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("webgl2", { failIfMajorPerformanceCaveat: true });
    if (!context) return false;
    context.getExtension("WEBGL_lose_context")?.loseContext();
    return true;
  } catch {
    return false;
  }
}
