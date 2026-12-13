import test from "node:test";
import assert from "node:assert/strict";
import { removePortraitBackground } from "../src/features/hero/portraitBackground.js";

test("removes edge-connected white pixels but retains enclosed highlights", () => {
  const width = 7;
  const height = 7;
  const pixels = new Uint8ClampedArray(width * height * 4);
  const set = (x, y, value) => pixels.set([value, value, value, 255], (y * width + x) * 4);
  const alpha = (x, y) => pixels[(y * width + x) * 4 + 3];
  for (let y=0; y<height; y++) {
    for (let x=0; x<width; x++) set(x,y,x===0||x===6||y===0||y===6 ? 255 : 70);
  }
  set(3,3,255);
  removePortraitBackground(pixels,width,height);
  assert.equal(alpha(0,0),0);
  assert.equal(alpha(6,4),0);
  assert.equal(alpha(1,1),255);
  assert.equal(alpha(3,3),255);
});
