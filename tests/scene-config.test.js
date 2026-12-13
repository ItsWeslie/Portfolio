import test from "node:test";
import assert from "node:assert/strict";
import { getSceneQuality, supportsWebGL2 } from "../src/components/three/sceneConfig.js";

test("desktop and mobile scene quality use bounded segment counts and DPR", () => {
  assert.equal(getSceneQuality().segments, 48);
  assert.equal(getSceneQuality({ mobile: true }).segments, 24);
  assert.deepEqual(getSceneQuality({ mobile: true }).dpr, [1, 1.25]);
});
test("reduced motion disables scene animation", () => {
  assert.equal(getSceneQuality({ reducedMotion: true }).animate, false);
});
test("WebGL support probe fails safely outside a browser", () => {
  assert.equal(supportsWebGL2(), false);
});
