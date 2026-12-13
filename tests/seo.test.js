import test from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_SITE_URL, resolveSeoConfig, seoTags, seoAssets } from "../scripts/seo.mjs";

test("production SEO uses the configured HTTPS canonical and absolute social image", () => {
  const config = resolveSeoConfig({ VITE_SITE_URL: "https://example.com", VERCEL_ENV: "production", CI: "true" });
  assert.equal(config.siteUrl, "https://example.com/");
  assert.equal(config.imageUrl, "https://example.com/social-portrait-v1.png");
  assert.equal(config.indexable, true);
  const tags = seoTags(config);
  assert.equal(tags.find(t => t.attrs.rel === "canonical").attrs.href, config.siteUrl);
  assert.equal(tags.find(t => t.attrs.property === "og:url").attrs.content, config.siteUrl);
  assert.equal(tags.find(t => t.attrs.property === "og:image").attrs.content, config.imageUrl);
  const schema = JSON.parse(tags.find(t => t.attrs.type === "application/ld+json").children);
  assert.ok(schema["@graph"].some(n => n["@type"] === "Person" && n.name === "Sam Weslie Prabhakaran"));
  assert.match(seoAssets(config)["sitemap.xml"], /<loc>https:\/\/example\.com\/<\/loc>/);
  assert.match(seoAssets(config)["robots.txt"], /Sitemap: https:\/\/example\.com\/sitemap\.xml/);
});

test("preview, CI and development are noindex without a sitemap", () => {
  for (const config of [resolveSeoConfig({ VERCEL_ENV: "preview" }), resolveSeoConfig({ CI: "true" }), resolveSeoConfig({}, "serve"), resolveSeoConfig({ SEO_INDEXABLE: "false" })]) {
    assert.equal(config.indexable, false);
    assert.equal(seoTags(config).find(t => t.attrs.name === "robots").attrs.content, "noindex, follow");
    assert.equal(seoAssets(config)["sitemap.xml"], undefined);
  }
  assert.equal(resolveSeoConfig({}).siteUrl, DEFAULT_SITE_URL);
  assert.throws(() => resolveSeoConfig({ VITE_SITE_URL: "https://example.com/?preview=parametric-wave" }));
});
