import assert from "node:assert/strict";
import { readFile, readdir, stat } from "node:fs/promises";
import { gzipSync } from "node:zlib";
import path from "node:path";
import process from "node:process";

const outDir = process.argv.slice(2).find(arg => !arg.startsWith("--")) || "dist";
const fromBuild = file => path.join(outDir, file);

const manifest = JSON.parse(await readFile(fromBuild(".vite/manifest.json"), "utf8"));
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
  const buffer = await readFile(fromBuild(file));
  if (file.endsWith(".js")) js += buffer.length;
  if (file.endsWith(".css")) css += buffer.length;
  gzip += gzipSync(buffer).length;
}
const assets = await readdir(fromBuild("assets"));
assert.ok(!assets.some(file => file.startsWith("bg-gif-")), "Unused legacy GIF must not enter the production build");
const html = await readFile(fromBuild("index.html"), "utf8");
assert.ok(!html.includes("fonts.googleapis.com"), "Portfolio uses self-hosted fonts");
assert.ok(js <= 650000, "Initial JS must not exceed the pre-optimization bundle budget");
assert.ok(css <= 180000, "Initial CSS must not exceed the pre-optimization stylesheet budget");
const assetBytes = (await Promise.all(assets.map(file=>stat(fromBuild(path.join("assets",file)))))).reduce((total,file)=>total+file.size,0);
console.log(JSON.stringify({initialJsBytes:js,initialCssBytes:css,initialGzipBytes:gzip,assetBytes},null,2));

const canonical = html.match(/<link[^>]+rel="canonical"[^>]+href="([^"]+)"/)?.[1];
assert.ok(canonical && new URL(canonical).protocol === "https:", "Static canonical must be an absolute HTTPS URL");
assert.match(html, /property="og:title"/);
assert.match(html, /name="twitter:card"/);
assert.match(html, /property="og:image" content="https:\/\//);
assert.match(html, /<meta name="description"/);
const schema = html.match(/<script[^>]+type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/)?.[1];
assert.ok(schema, "Static structured data must exist");
assert.ok(JSON.parse(schema)["@graph"].some(node => node["@type"] === "ProfilePage"));
const robots = await readFile(fromBuild("robots.txt"), "utf8");
const files = await readdir(outDir);
const indexable = !/<meta name="robots" content="noindex/.test(html);
if (process.argv.includes("--expect-indexable")) assert.ok(indexable, "Production-mode build must be indexable");
if (indexable) {
  assert.ok(files.includes("sitemap.xml"));
  assert.ok((await readFile(fromBuild("sitemap.xml"), "utf8")).includes("<loc>" + canonical + "</loc>"));
  assert.ok(robots.includes("Sitemap: " + new URL("sitemap.xml", canonical).href));
} else {
  assert.ok(!files.includes("sitemap.xml"));
  assert.ok(!robots.includes("Sitemap:"));
}
const image = await readFile(fromBuild("social-portrait-v1.png"));
assert.equal(image.subarray(0,8).toString("hex"),"89504e470d0a1a0a");
if (process.argv.includes("--expect-demo")) {
  const resume = await readFile(fromBuild("Sam_Resume.pdf"));
  assert.equal(resume.subarray(0,5).toString(), "%PDF-");
} else {
  assert.ok(!files.includes("Sam_Resume.pdf"), "Live build must not publish the previous static resume");
}
console.log("PASS: static SEO metadata, JSON-LD, robots, sitemap policy, sharing image and resume policy.");
