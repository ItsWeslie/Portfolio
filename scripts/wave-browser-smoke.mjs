import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import process from "node:process";

const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const browser = await chromium.launch({ headless: true, args: ["--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--disable-gpu-sandbox"] });
const url = "http://127.0.0.1:4173/?preview=parametric-wave";
await mkdir("wave-screenshots", { recursive: true });
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const errors = [];
  page.on("pageerror", (error) => { errors.push(error.message); console.log("PAGE ERROR:",error.message); });
  page.on("console", msg => { if (msg.type() === "error" || msg.type() === "warning") console.log("BROWSER:",msg.text()); });
  await page.goto(url);
  const canvas = page.locator(".wave-scene canvas");
  await canvas.waitFor({ state: "visible", timeout: 25000 });
  await page.waitForFunction(() => {
    const canvas = document.querySelector(".wave-scene canvas");
    return canvas?.getContext("webgl2") && canvas.width > 0 && canvas.height > 0;
  });
  await page.waitForTimeout(1200);
  assert.equal(await page.locator(".software-wave:visible").count(), 0, "WebGL should render");
  const before = await canvas.screenshot();
  await page.waitForTimeout(650);
  const after = await canvas.screenshot();
  assert.notDeepEqual(before, after, "Animated scene should change pixels");
  const bounds = await canvas.boundingBox();
  await page.mouse.move(bounds.x + bounds.width * 0.7, bounds.y + bounds.height * 0.5);
  await page.waitForTimeout(300);
  await page.getByRole("button", { name: "Pause motion" }).click();
  assert.equal(await page.getByRole("button", { name: "Play motion" }).count(), 1);
  await page.screenshot({ path: "wave-screenshots/desktop-dark.png", fullPage: true });
  await page.getByRole("button", { name: "Switch to light mode" }).click();
  assert.equal(await page.locator("html").getAttribute("data-theme"), "light");
  await page.waitForTimeout(450);
  await page.screenshot({ path: "wave-screenshots/desktop-light.png", fullPage: true });
  await page.getByRole("button", { name: "Play motion" }).click();
  await page.locator('input[type="range"]').fill("1.5");
  assert.equal(await page.locator("output").innerText(), "1.50×");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(450);
  assert.match(await page.locator(".wave-stage-label").innerText(), /24 FINS/);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
  await page.screenshot({ path: "wave-screenshots/mobile-light.png", fullPage: true });
  assert.deepEqual(errors, []);
  console.log("PASS: animated WebGL scene, pause/resume, speed, theme, mobile layout.");

  const reduced = await browser.newPage({ reducedMotion: "reduce", viewport: { width: 1024, height: 768 } });
  await reduced.goto(url);
  await reduced.getByRole("button", { name: "Play motion" }).waitFor();
  assert.equal(await reduced.getByRole("button", { name: "Play motion" }).isDisabled(), true);
  await reduced.close();
  console.log("PASS: reduced-motion controls.");

  const fallback = await browser.newPage();
  await fallback.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (type, ...args) {
      return type === "webgl" || type === "webgl2" ? null : original.call(this, type, ...args);
    };
  });
  await fallback.goto(url);
  await fallback.locator(".software-wave canvas").waitFor();
  const software = fallback.locator(".software-wave canvas");
  await fallback.waitForTimeout(700);
  const first = await software.screenshot();
  await fallback.waitForTimeout(700);
  assert.notDeepEqual(first, await software.screenshot(), "Software renderer should animate");
  await fallback.screenshot({ path: "wave-screenshots/fallback.png", fullPage: true });
  await fallback.close();
  console.log("PASS: unavailable-WebGL interactive software renderer.");

  await page.goto("http://127.0.0.1:4173/");
  await page.locator("#home").waitFor();
  assert.equal(await page.locator(".wave-lab").count(), 0);
  console.log("PASS: normal portfolio remains separate from the design lab.");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.locator(".editorial-portrait-image").waitFor({state:"visible"});
  await page.waitForFunction(() => {
    const img = document.querySelector(".editorial-portrait-image");
    return img?.dataset.ready === "true" && img.width > 0;
  });
  assert.equal(await page.getByRole("heading", { name: "Sam Weslie Prabhakaran", level: 1 }).count(), 1);
  assert.equal(await page.locator("#home a[href='#projects']").count(),1);
  assert.equal(await page.locator("#home a[download]").count(),1);
  assert.equal(await page.locator(".hero-portrait-wave").count(), 0);
  assert.match(await page.locator(".editorial-quote").innerText(), /Where words end,/);
  const center = await page.locator(".editorial-portrait-image").boundingBox();
  assert.ok(Math.abs(center.x + center.width / 2 - 720) < 20);
  await page.waitForTimeout(1800);
  await page.waitForTimeout(500);
  await page.evaluate(()=>window.scrollTo({top:0,behavior:"instant"}));
  await page.waitForTimeout(350);
  await page.screenshot({path:"wave-screenshots/hero-light.png"});
  await page.getByRole("button",{name:"Switch to dark theme"}).click();
  await page.waitForTimeout(600);
  assert.equal(await page.locator("html").getAttribute("data-theme"),"dark");
  await page.evaluate(()=>window.scrollTo({top:0,behavior:"instant"}));
  await page.waitForTimeout(350);
  await page.screenshot({path:"wave-screenshots/hero-dark.png"});
  const editorialNav = page.locator(".editorial-nav");
  assert.equal(await editorialNav.evaluate(el => el.classList.contains("is-scrolled")), false);
  await editorialNav.getByRole("link", { name: "About", exact: true }).click();
  await page.waitForFunction(() => document.querySelector(".editorial-nav")?.classList.contains("is-scrolled") &&
    document.querySelector('.sw-desktop-nav a[href="#about"]')?.getAttribute("aria-current") === "location");
  await page.waitForTimeout(550);
  await page.screenshot({path:"wave-screenshots/editorial-nav-scrolled.png"});
  const about = page.locator("#about");
  const chapters = about.locator(".about-chapter");
  assert.equal(await chapters.count(), 3);
  assert.match(await chapters.nth(0).innerText(), /Curious by nature\./);
  assert.match(await chapters.nth(1).innerText(), /From ideas\s+to reality\./);
  assert.match(await chapters.nth(2).innerText(), /Beyond software\./);
  assert.equal(await about.locator(".about-avatar").count(), 1);
  assert.equal(await about.locator(".about-avatar-sticky").evaluate(el => getComputedStyle(el).position), "sticky");
  await page.waitForFunction(() => {
    const img = document.querySelector("#about .avatar-3d");
    return img?.complete && img.naturalWidth > 0;
  });
  await page.waitForTimeout(700);
  await page.screenshot({path:"wave-screenshots/about-dark.png"});
  await chapters.nth(1).evaluate(el => el.scrollIntoView({block:"center", behavior:"instant"}));
  await page.waitForFunction(() => document.querySelector(".about-progress-caption")?.textContent.includes("02 / 03"));
  const avatarBounds = await about.locator(".about-avatar-sticky").boundingBox();
  assert.ok(avatarBounds.y >= 0 && avatarBounds.y + avatarBounds.height <= 900, "Sticky avatar remains within desktop viewport");
  await page.waitForTimeout(700);
  await page.screenshot({path:"wave-screenshots/about-chapter-two.png"});
  await chapters.nth(2).evaluate(el => el.scrollIntoView({block:"center", behavior:"instant"}));
  await page.waitForFunction(() => document.querySelector(".about-progress-caption")?.textContent.includes("03 / 03"));
  console.log("PASS: editorial About chapters, original avatar and scroll progress.");

  await editorialNav.getByRole("link", { name: "Sam Weslie Prabhakaran — Home" }).click();
  await page.waitForFunction(() => window.scrollY <= 2 && !document.querySelector(".editorial-nav")?.classList.contains("is-scrolled"));

  await page.locator("#home").getByRole("button",{name:"Meet WesMind"}).click();
  await page.locator("#wesmind-dialog[open]").waitFor();
  await page.keyboard.press("Escape");
  await page.locator("#wesmind-dialog[open]").waitFor({state:"hidden"});
  await page.setViewportSize({width:390,height:844});
  await page.waitForTimeout(500);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
  await page.evaluate(()=>window.scrollTo({top:0,behavior:"instant"}));
  await page.waitForTimeout(350);
  await page.screenshot({path:"wave-screenshots/hero-mobile.png"});
  const menu = page.locator("#sw-mobile-menu");
  const menuToggle = page.getByRole("button", { name: "Open navigation menu" });
  await menuToggle.click();
  await menu.waitFor({state:"visible"});
  assert.equal(await menuToggle.getAttribute("aria-expanded"), "true");
  assert.equal(await menu.locator("nav a").count(), 7);
  await menu.getByRole("button", {name:"Switch to light theme"}).click();
  assert.equal(await page.locator("html").getAttribute("data-theme"), "light");
  await page.waitForTimeout(650);
  await page.screenshot({path:"wave-screenshots/editorial-mobile-menu.png"});
  await page.keyboard.press("Escape");
  await page.waitForFunction(() => !document.querySelector("#sw-mobile-menu").open);
  assert.equal(await menuToggle.getAttribute("aria-expanded"), "false");
  await menuToggle.click();
  await menu.getByRole("link", {name:"Projects",exact:true}).click();
  await page.waitForFunction(() => !document.querySelector("#sw-mobile-menu").open && location.hash === "#projects");
  console.log("PASS: editorial navbar scroll, section links, mobile dialog and theme switch.");
  await page.evaluate(() => document.querySelector("#about").scrollIntoView({behavior:"instant"}));
  await page.waitForTimeout(750);
  assert.equal(await about.locator(".about-avatar-sticky").evaluate(el => getComputedStyle(el).position), "static");
  const mobileAvatar = await about.locator(".about-avatar").boundingBox();
  const mobileFirstChapter = await chapters.nth(0).boundingBox();
  assert.ok(mobileAvatar.y + mobileAvatar.height <= mobileFirstChapter.y, "Avatar precedes the narrative on mobile");
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
  await page.screenshot({path:"wave-screenshots/about-mobile-light.png"});


  assert.deepEqual(errors,[]);
  console.log("PASS: portrait asset, hero actions, theme switching, centered portrait and mobile layout.");
} finally {
  await browser.close();
}
