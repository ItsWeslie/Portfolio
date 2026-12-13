// One shared, deterministic wave model for rendering and regression tests.
const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

export function getFinTransform(index, count, time = 0, pointer = 0, strength = 0, motion = 1) {
  const u = count > 1 ? index / (count - 1) : 0.5;
  const x = (u - 0.5) * 6.5;
  const distance = u - (clamp(pointer, -1, 1) + 1) / 2;
  const ripple = Math.exp(-distance * distance * 28) * Math.sin(distance * 19 - time * 3.2) *
    clamp(strength, 0, 1) * 0.22 * motion;
  const phase = u * Math.PI * 2.15 - time * 0.72 * motion;
  return {
    x,
    y: Math.sin(phase) * 0.36 + ripple,
    z: Math.cos(phase + 0.8) * 0.62,
    height: 0.78 + 0.21 * Math.sin(phase + 0.6) + 0.09 * Math.cos(u * 8),
    depth: 0.86 + 0.16 * Math.cos(phase - 0.3),
    twist: Math.sin(phase + 0.25) * 0.27 + ripple * 0.5,
    lean: Math.cos(phase) * 0.085,
  };
}

export function isBurgundyFin(index) {
  return index % 9 === 0 || index % 9 === 1;
}
