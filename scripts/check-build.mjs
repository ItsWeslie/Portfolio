import assert from "node:assert/strict";
import { readFile, readdir, stat } from "node:fs/promises";
import { gzipSync } from "node:zlib";
import path from "node:path";

const manifest = JSON.parse(await readFile("dist/.vite/manifest.json", "utf8"));
const entry = Object.keys(manifest).find(key => manifest[key].isEntry);
assert.ok(entry, "Vite entry must be present");
const visited = new Set();
const initialFiles = new Set();
function visit(key) {
  if (visited.has(key)) return;
  visited.add(key);
  const chunk = manifest[key];
  if (!chunk) return;
  initialFiles.add(chunk.file);
  for (const css of chunk.css || []) initialFiles.add(css);
  for (const dependency of chunk.imports || []) visit(dependency);
}
visit(entry);
let js = 0, css = 0, gzip = 0;
for (const file of initialFiles) {
  const buffer = await readFile(path.join("dist", file));
  if (file.endsWith(".js")) js += buffer.length;
  if (file.endsWith(".css")) css += buffer.length;
  gzip += gzipSync(buffer).length;
}
const assets = await readdir("dist/assets");
assert.ok(!assets.some(file => file.startsWith("bg-gif-")), "Unused legacy GIF must not enter the production build");
const html = await readFile("dist/index.html", "utf8");
assert.ok(!html.includes("fonts.googleapis.com"), "Portfolio uses self-hosted fonts");
assert.ok(js <= 650000, "Initial JS must not exceed the pre-optimization bundle budget");
assert.ok(css <= 180000, "Initial CSS must not exceed the pre-optimization stylesheet budget");
const assetBytes = (await Promise.all(assets.map(file=>stat(path.join("dist/assets",file))))).reduce((total,file)=>total+file.size,0);
console.log(JSON.stringify({initialJsBytes:js,initialCssBytes:css,initialGzipBytes:gzip,assetBytes},null,2));
