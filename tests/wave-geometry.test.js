import test from "node:test";
import assert from "node:assert/strict";
import { getFinTransform, isBurgundyFin } from "../src/components/three/waveGeometry.js";

test("wave geometry is finite across desktop/mobile counts, animation and pointer input", () => {
  for (const count of [1, 24, 48]) for (const time of [0, 1, 100]) for (let i = 0; i < count; i++) {
    const pose = getFinTransform(i, count, time, -0.4, 1);
    assert.ok(Object.values(pose).every(Number.isFinite));
    assert.ok(pose.height > 0 && pose.depth > 0);
  }
});
test("wave spans a consistent width for mobile and desktop", () => {
  for (const count of [24, 48]) assert.equal(getFinTransform(count - 1, count).x - getFinTransform(0, count).x, 6.5);
});
test("animation changes geometry and pointer generates localized displacement", () => {
  assert.notDeepEqual(getFinTransform(12, 48, 0), getFinTransform(12, 48, 1));
  const base = getFinTransform(12, 48, 1, -0.5, 0);
  const near = getFinTransform(12, 48, 1, -0.5, 1);
  assert.notEqual(base.y, near.y);
  assert.ok(Math.abs(near.y - base.y) <= 0.22);
});
test("reduced motion is independent of time and pointer strength", () => {
  assert.deepEqual(getFinTransform(12, 48, 0, -1, 0, 0), getFinTransform(12, 48, 20, 1, 1, 0));
});
test("gold and burgundy fins are both present at each quality level", () => {
  for (const count of [24, 48]) {
    const wine = Array.from({ length: count }, (_, i) => i).filter(isBurgundyFin).length;
    assert.ok(wine > 0 && wine < count);
  }
});
