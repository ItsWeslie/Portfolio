import { removePortraitBackground } from "./portraitBackground.js";

self.onmessage = ({ data: { pixels, width, height } }) => {
  const output = removePortraitBackground(new Uint8ClampedArray(pixels), width, height);
  self.postMessage(output.buffer, [output.buffer]);
};
