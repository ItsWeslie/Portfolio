import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import process from "node:process";

const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const origin = "http://127.0.0.1:4173";
const browser = await chromium.launch({ headless: true });
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  const page = await context.newPage();
  const apiRequests = [], errors = [];
  page.on("pageerror", error => errors.push(error.message));
  await context.route("**/*", route => {
    const url = new URL(route.request().url());
    if (url.origin === origin && !url.pathname.startsWith("/api/")) return route.continue();
    apiRequests.push(url.origin + url.pathname);
    return route.abort();
  });

  for (const path of ["/studio", "/studio/login", "/studio/projects", "/studio?preview=parametric-wave"]) {
    await page.goto(origin + path);
    await page.waitForURL(origin + "/studio/login");
    await page.getByRole("heading", { name: "Admin access" }).waitFor();
    assert.equal(await page.title(), "Weslie Studio | Admin");
    assert.match(await page.locator('meta[name="robots"]').getAttribute("content"), /noindex/);
    assert.equal(await page.locator("#portfolio-structured-data").count(), 0);
    assert.equal(await page.locator(".sw-shell, .portfolio-loader, .wes-float, .dev-ticker").count(), 0);
  }
  await page.getByRole("button", { name: "Switch to light theme" }).click();
  await page.waitForFunction(() => document.documentElement.dataset.theme === "light");
  await page.reload();
  assert.equal(await page.locator("html").getAttribute("data-theme"), "light");
  await page.setViewportSize({ width: 320, height: 640 });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await mkdir("wave-screenshots", { recursive: true });
  await page.screenshot({ path: "wave-screenshots/studio-entry-mobile.png" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.screenshot({ path: "wave-screenshots/studio-entry-desktop.png" });
  assert.deepEqual(apiRequests, []);
  assert.deepEqual(errors, []);

  await page.getByRole("link", { name: "Back to portfolio" }).click();
  await page.waitForURL(origin + "/");
  await page.locator(".sw-shell").waitFor();
  console.log("PASS: Studio routing, direct refresh, theme, mobile layout, noindex and public navigation.");
} finally {
  await browser.close();
}
