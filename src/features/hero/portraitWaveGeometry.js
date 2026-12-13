// The approved design lab's open, elliptical parametric wave.
// Preserve its geometry, including the different depths at the crown and base.
export function getPortraitFinPose(index, count = 46, time = 0, pointer = 0) {
  const u = count > 1 ? index / (count - 1) : 0.5;
  const i = u * 45;
  const angle = -Math.PI * 0.92 + u * Math.PI * 1.84;
  const ripple = Math.sin(i * 0.28 - time * 2.1) * 0.15;
  const localized = Math.exp(-Math.pow(u - (pointer + 1) / 2, 2) * 32) * pointer * 0.06;
  return {
    x: Math.sin(angle) * 1.73,
    y: -Math.cos(angle) * 1.66,
    z: 0.25 + 0.46 * Math.cos(angle) + ripple + localized,
    yaw: 0.7 * Math.sin(angle) + ripple,
    roll: -angle * 0.86 + Math.sin(i * 0.31 + time) * 0.15,
  };
}
export const isWineFin = index => index % 7 === 0;

// Triangles sampled from the same swept fin surface used in the working prototype.
export function buildPortraitFin(steps = 12) {
  const point = (s, t, side) => [(t - 0.5) * 0.15 + Math.sin(s * Math.PI) * 0.25, (s - 0.5) * 1.02, side * 0.035 + 0.14 * Math.sin(s * Math.PI)];
  const faces = [];
  const surface = (fn, n, m) => {
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
      const a = fn(i/n,j/m), b = fn((i+1)/n,j/m), c = fn((i+1)/n,(j+1)/m), d = fn(i/n,(j+1)/m);
      faces.push([a,b,c],[a,c,d]);
    }
  };
  for (const side of [-1,1]) surface((s,t) => point(s,t,side),steps,1);
  for (const edge of [0,1]) surface((s,t) => point(s,edge,2*t-1),steps,1);
  for (const end of [0,1]) surface((s,t) => point(end,s,2*t-1),1,1);
  return faces;
}
