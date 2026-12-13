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
  await fallback.getByRole("button",{name:"Pause motion"}).click();
  await fallback.waitForTimeout(200);
  const paused = await software.screenshot();
  await fallback.waitForTimeout(400);
  assert.deepEqual(paused,await software.screenshot(),"Paused software renderer remains static");
  await fallback.getByRole("button",{name:"Play motion"}).click();
  await fallback.waitForTimeout(400);
  assert.notDeepEqual(paused,await software.screenshot(),"Software renderer resumes after pause");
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
  await editorialNav.getByRole("link", {name:"Projects",exact:true}).click();
  const collection = page.locator("#projects .digital-collection");
  const deck = collection.locator(".deck-stage");
  await deck.waitFor({state:"visible"});
  await page.waitForFunction(() => document.querySelector(".deck-position.is-front .deck-picture img")?.naturalWidth > 0);
  assert.equal(await collection.locator(".deck-card").count(), 4);
  assert.match(await collection.locator(".deck-summary h3").innerText(), /Employee Management System/);
  await collection.getByRole("button", {name:"Next project",exact:true}).click();
  assert.match(await collection.locator(".deck-summary h3").innerText(), /Online Bus Pass/);
  await deck.focus();
  await page.keyboard.press("ArrowLeft");
  assert.match(await collection.locator(".deck-summary h3").innerText(), /Employee Management System/);
  await deck.scrollIntoViewIfNeeded();
  await page.waitForTimeout(800);
  const deckBounds = await deck.boundingBox();
  await page.mouse.move(deckBounds.x + deckBounds.width / 2, deckBounds.y + deckBounds.height / 2);
  await page.mouse.down();
  await page.mouse.move(deckBounds.x + deckBounds.width / 2 - 90, deckBounds.y + deckBounds.height / 2, {steps:8});
  await page.mouse.up();
  assert.match(await collection.locator(".deck-summary h3").innerText(), /Online Bus Pass/);
  await collection.getByRole("button", {name:"Explore project",exact:true}).click();
  await collection.locator(".deck-details").waitFor({state:"visible"});
  assert.match(await collection.locator("#project-detail-title").innerText(), /Online Bus Pass/);
  await collection.getByRole("button", {name:"Close project details"}).click();
  await collection.locator(".deck-details").waitFor({state:"hidden"});
  await collection.getByRole("searchbox", {name:"Search projects"}).fill("student result");
  assert.equal(await collection.locator(".deck-card").count(), 1);
  assert.equal(await collection.getByRole("button",{name:"Next project",exact:true}).isDisabled(), true);
  await collection.getByRole("searchbox", {name:"Search projects"}).fill("no-such-project");
  assert.equal(await collection.locator(".repository-empty").count(), 1);
  await collection.getByRole("button",{name:"Clear filters"}).click();
  await collection.getByRole("button",{name:"React",exact:true}).click();
  assert.equal(await collection.locator(".deck-card").count(), 1);
  await collection.getByRole("button",{name:"Clear filters"}).click();
  await deck.scrollIntoViewIfNeeded();
  await page.waitForTimeout(800);
  await page.screenshot({path:"wave-screenshots/project-deck-dark.png"});
  console.log("PASS: 3D deck, keyboard and drag navigation, project details, search and filters.");


  await editorialNav.getByRole("link", { name: "Sam Weslie Prabhakaran — Home" }).click();
  await page.waitForFunction(() => window.scrollY <= 2 && !document.querySelector(".editorial-nav")?.classList.contains("is-scrolled"));

  // Ensure editorial heading tiers and accent colors stay consistent.
  const design = await page.evaluate(() => {
    const read = selector => {
      const style = getComputedStyle(document.querySelector(selector));
      return {family:style.fontFamily,size:style.fontSize,weight:style.fontWeight,tracking:style.letterSpacing};
    };
    return {
      regular:["#stack h2","#education h2","#certifications h2"].map(read),
      feature:["#projects h2","#wesmind h2","#contact h2"].map(read),
      sectionLabels:[...document.querySelectorAll("main .sw-block .eyebrow, #contact .eyebrow")].map(el=>getComputedStyle(el).color),
    };
  });
  for (const tier of [design.regular, design.feature]) {
    assert.ok(tier[0].family.includes("Playfair Display"));
    assert.equal(tier[0].weight,"400");
    for (const heading of tier) assert.deepEqual(heading,tier[0]);
  }
  assert.equal(new Set(design.sectionLabels).size,1);
  console.log("PASS: shared editorial typography tiers and section accent colors.");

  // Validate the new letter layout before the separate WesMind animation checks.
  const contact = page.locator("#contact");
  const letter = contact.locator("form.contact-letter");
  await letter.scrollIntoViewIfNeeded();
  await page.waitForTimeout(500);
  assert.equal(await letter.locator('input[data-slot="input"]').count(), 2);
  assert.equal(await letter.locator('textarea[data-slot="textarea"]').count(), 1);
  assert.equal(await letter.locator(".contact-wax-seal").count(), 1);
  assert.equal(await letter.evaluate(el => el.checkValidity()), false);
  await letter.getByLabel("From", {exact:true}).fill("Preview visitor");
  await letter.getByLabel("Email address").fill("preview@example.com");
  await letter.getByLabel("Your letter").fill("Design validation only. No email will be submitted.");
  assert.equal(await letter.evaluate(el => el.checkValidity()), true);
  assert.equal(await letter.getByLabel("Your letter").evaluate(el => getComputedStyle(el).resize), "none");
  await page.screenshot({path:"wave-screenshots/contact-letter-dark.png"});
  await letter.getByLabel("From",{exact:true}).fill("");
  await letter.getByLabel("Email address").fill("");
  await letter.getByLabel("Your letter").fill("");
  await page.setViewportSize({width:390,height:844});
  await letter.scrollIntoViewIfNeeded();
  await page.waitForTimeout(400);
  const letterBounds = await letter.boundingBox();
  assert.ok(letterBounds.x >= 0 && letterBounds.x + letterBounds.width <= 390.5, "Digital letter fits the mobile viewport");
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
  await page.screenshot({path:"wave-screenshots/contact-letter-mobile.png"});
  await page.setViewportSize({width:1440,height:900});
  await page.evaluate(() => window.scrollTo({top:0,behavior:"instant"}));
  await page.waitForTimeout(350);
  console.log("PASS: digital letter fields, validation, wax seal and responsive layout (no email sent).");

  await page.locator("#home").getByRole("button",{name:"Meet WesMind"}).click();
  await page.locator("#wesmind-dialog[open]").waitFor();
  await page.keyboard.press("Escape");
  await page.locator("#wesmind-dialog[open]").waitFor({state:"hidden"});
  const wesShowcase = page.locator("#wesmind");
  await wesShowcase.locator(".wes-showcase-orb .wes-orb").waitFor({state:"visible"});
  assert.equal(await wesShowcase.locator(".wes-showcase-feature").count(), 3);
  const shimmer = wesShowcase.locator('[data-slot="shimmer-button"]');
  assert.equal(await shimmer.count(), 1);
  assert.equal(await shimmer.locator(".animate-shimmer-slide").evaluate(el => getComputedStyle(el).animationName), "shimmer-slide");
  assert.equal(await wesShowcase.locator('.wes-showcase-example [data-slot="border-beam"]').count(), 1);
  assert.equal(await wesShowcase.locator('[data-slot="border-beam"]').evaluate(el => getComputedStyle(el).pointerEvents), "none");
  const beam = wesShowcase.locator('[data-slot="border-beam"]');
  assert.match(await beam.evaluate(el => getComputedStyle(el).maskComposite), /exclude/);
  // Visibility gating: offscreen animation is paused without removing its content.
  await page.evaluate(()=>window.scrollTo({top:0,behavior:"instant"}));
  await page.waitForFunction(()=>document.querySelector("#wesmind .wes-orb")?.dataset.motionActive==="false" &&
    document.querySelector("#wesmind .wes-showcase-copy")?.dataset.motionActive==="false" &&
    document.querySelector("#wesmind [data-slot='border-beam']")?.dataset.motionActive==="false");
  assert.equal(await wesShowcase.locator(".wes-orb-outer").evaluate(el=>getComputedStyle(el).animationPlayState),"paused");
  assert.equal(await shimmer.locator(".animate-shimmer-slide").evaluate(el=>getComputedStyle(el).animationPlayState),"paused");
  await wesShowcase.locator(".wes-showcase-orb").scrollIntoViewIfNeeded();
  await page.waitForFunction(()=>document.querySelector("#wesmind .wes-orb")?.dataset.motionActive==="true");
  assert.equal(await wesShowcase.locator(".wes-orb-outer").evaluate(el=>getComputedStyle(el).animationPlayState),"running");
  await shimmer.scrollIntoViewIfNeeded();
  await page.waitForFunction(()=>document.querySelector("#wesmind .wes-showcase-copy")?.dataset.motionActive==="true");
  assert.equal(await shimmer.locator(".animate-shimmer-slide").evaluate(el=>getComputedStyle(el).animationPlayState),"running");
  await beam.scrollIntoViewIfNeeded();
  await page.waitForFunction(()=>document.querySelector("#wesmind [data-slot='border-beam']")?.dataset.motionActive==="true");
  await page.waitForTimeout(150);
  const beamOffset = await beam.locator("div").evaluate(el => getComputedStyle(el).offsetDistance);
  await page.waitForTimeout(300);
  assert.notEqual(await beam.locator("div").evaluate(el => getComputedStyle(el).offsetDistance), beamOffset);


  assert.equal(await page.locator(".wes-float .wes-orb").count(), 1);
  await wesShowcase.getByRole("button",{name:"Start a conversation"}).click();
  const wesDialog = page.locator("#wesmind-dialog[open]");
  await wesDialog.waitFor({state:"visible"});
  assert.equal(await wesDialog.locator(".wes-prompts button").count(), 4);
  assert.equal(await wesDialog.locator(".wes-welcome .wes-orb").count(), 1);
  assert.equal(await wesDialog.getByRole("button",{name:"Send question"}).isDisabled(), true);
  await wesDialog.getByRole("textbox",{name:"Your question for WesMind"}).fill("What projects has Sam built?");
  assert.equal(await wesDialog.getByRole("button",{name:"Send question"}).isEnabled(), true);
  await wesDialog.getByRole("textbox",{name:"Your question for WesMind"}).fill("");
  await page.screenshot({path:"wave-screenshots/wesmind-chat-dark.png"});
  await wesDialog.getByRole("button",{name:"Close WesMind"}).click();
  await page.locator("#wesmind-dialog[open]").waitFor({state:"hidden"});
  await wesShowcase.scrollIntoViewIfNeeded();
  await page.waitForTimeout(550);
  await page.screenshot({path:"wave-screenshots/wesmind-showcase-dark.png"});
  console.log("PASS: WesMind showcase, shared orb, existing dialog and composer controls.");

  // Mock only the CI preview endpoint; no real API calls or credentials.
  if (process.env.WESMIND_SMOKE_API) {
    const questions = [];
    let releaseFirst;
    const firstResponse = new Promise(resolve => { releaseFirst = resolve; });
    await page.route("**" + process.env.WESMIND_SMOKE_API, async route => {
      questions.push(route.request().postDataJSON());
      if (questions.length === 1) {
        await firstResponse;
        await route.fulfill({status:503, contentType:"application/json", body:JSON.stringify({error:"Preview failure"})});
      } else {
        await route.fulfill({status:200, contentType:"application/json", body:JSON.stringify({reply:"Preview reply from WesMind."})});
      }
    });
    await page.getByRole("button",{name:"Ask WesMind",exact:true}).click();
    await page.locator("#wesmind-dialog[open]").waitFor();
    assert.equal(await wesDialog.getAttribute("data-origin"),"launcher");
    await wesDialog.getByRole("button",{name:"What projects has Sam built?"}).click();
    await wesDialog.locator(".wes-brand .wes-orb.is-thinking").waitFor();
    assert.equal(await wesDialog.getByRole("button",{name:"Send question"}).isDisabled(), true);
    releaseFirst();
    await wesDialog.locator(".wes-brand .wes-orb.is-error").waitFor();
    await wesDialog.getByRole("alert").waitFor();
    await wesDialog.getByRole("button",{name:"Retry"}).click();
    await wesDialog.locator(".wes-message.bot").waitFor();
    assert.match(await wesDialog.locator(".wes-message.bot").innerText(), /Preview reply from WesMind/);
    assert.equal(await wesDialog.locator(".wes-orb-reply-pulse").count(),1);
    assert.equal(await wesDialog.locator(".wes-orb.is-error").count(),0);
    assert.deepEqual(questions,[{message:"What projects has Sam built?"},{message:"What projects has Sam built?"}]);
    await wesDialog.getByRole("button",{name:"Clear conversation"}).click();
    await wesDialog.locator(".wes-welcome").waitFor();
    await page.evaluate(() => document.querySelector('#wesmind-dialog button[aria-label="Close WesMind"]').click());
    await page.waitForFunction(() => document.querySelector("#wesmind-dialog")?.dataset.state === "closing");
    await page.locator("#wesmind-dialog[open]").waitFor({state:"hidden"});
    console.log("PASS: WesMind launcher transition, mocked error and retry, reply pulse and animated close.");
  }
  await page.setViewportSize({width:390,height:844});
  await page.getByRole("button",{name:"Ask WesMind",exact:true}).click();
  await wesDialog.waitFor({state:"visible"});
  const chatBounds = await wesDialog.boundingBox();
  assert.ok(chatBounds.width <= 390 && chatBounds.height <= 844);
  await page.screenshot({path:"wave-screenshots/wesmind-chat-mobile-dark.png"});
  await page.keyboard.press("Escape");
  await page.locator("#wesmind-dialog[open]").waitFor({state:"hidden"});
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.getByRole("button",{name:"Ask WesMind",exact:true}).click();
  await wesDialog.waitFor({state:"visible"});
  assert.equal(await wesDialog.evaluate(el=>getComputedStyle(el).animationName),"none");
  await wesDialog.getByRole("button",{name:"Close WesMind"}).click();
  await page.locator("#wesmind-dialog[open]").waitFor({state:"hidden"});
  await page.emulateMedia({reducedMotion:"no-preference"});
  await page.setViewportSize({width:1440,height:900});
  console.log("PASS: responsive WesMind dialog and reduced-motion behavior.");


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
  await deck.scrollIntoViewIfNeeded();
  await page.waitForTimeout(750);
  const mobileDeckBounds = await deck.boundingBox();
  const mobileCardBounds = await collection.locator(".deck-position.is-front").boundingBox();
  assert.ok(mobileCardBounds.x >= 0 && mobileCardBounds.x + mobileCardBounds.width <= 390, "Selected card fits mobile viewport");
  assert.ok(mobileDeckBounds.width <= 390);
  await collection.getByRole("button", {name:"Next project",exact:true}).click();
  assert.equal(await collection.locator(".deck-position.is-front").count(), 1);
  await deck.scrollIntoViewIfNeeded();
  await page.waitForTimeout(750);
  await page.screenshot({path:"wave-screenshots/project-deck-mobile-light.png"});

  await page.evaluate(() => document.querySelector("#about").scrollIntoView({behavior:"instant"}));
  await page.waitForTimeout(750);
  assert.equal(await about.locator(".about-avatar-sticky").evaluate(el => getComputedStyle(el).position), "static");
  const mobileAvatar = await about.locator(".about-avatar").boundingBox();
  const mobileFirstChapter = await chapters.nth(0).boundingBox();
  assert.ok(mobileAvatar.y + mobileAvatar.height <= mobileFirstChapter.y, "Avatar precedes the narrative on mobile");
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), true);
  await page.screenshot({path:"wave-screenshots/about-mobile-light.png"});


  // Exercise actual layout bounds, not just the root overflow (which is clipped).
  await page.emulateMedia({reducedMotion:"reduce"});
  const viewports = [
    [320,568], [360,640], [390,844], [620,800], [760,900],
    [768,1024], [844,390], [1024,768], [1120,768], [1121,768],
    [1280,720], [1440,900], [1920,1080],
  ];
  for (const [width,height] of viewports) {
    await page.setViewportSize({width,height});
    await page.evaluate(() => window.scrollTo({top:0,behavior:"instant"}));
    await page.waitForTimeout(180);
    const result = await page.evaluate(() => {
      const selectors = [
        ".editorial-nav", ".editorial-nav .sw-nav-actions",
        ".editorial-quote", ".editorial-role", ".editorial-actions",
        "#about .about-avatar-sticky", "#projects .deck-stage",
        "#projects .deck-position.is-front", "#projects .repo-actions",
        "#stack .stack-groups", "#education .education-layout",
        "#certifications .cert-vault-layout", "#certifications .cert-preview",
        "#wesmind .wes-showcase-grid", "#wesmind .wes-showcase-features",
        "#contact .contact-letter-stage", ".sw-footer-wordmark",
      ];
      const outside = selectors.filter(selector => {
        const el = document.querySelector(selector);
        if (!el) return true;
        const {left,right} = el.getBoundingClientRect();
        return left < -2 || right > window.innerWidth + 2;
      });
      const bounds = el => el.getBoundingClientRect();
      const actions = bounds(document.querySelector(".editorial-actions"));
      const role = bounds(document.querySelector(".editorial-role"));
      const quote = bounds(document.querySelector(".editorial-quote"));
      const stacked = window.innerWidth <= 760;
      const nav = document.querySelector(".sw-desktop-nav");
      return {
        outside,
        stackedOverlap: stacked && actions.top < Math.max(role.bottom,quote.bottom) - 2,
        desktopNav: getComputedStyle(nav).display !== "none",
        scrollWidth: document.documentElement.scrollWidth,
      };
    });
    assert.deepEqual(result.outside,[],`Responsive bounds at ${width}x${height}: ${result.outside.join(", ")}`);
    assert.equal(result.stackedOverlap,false,`Hero controls overlap text at ${width}x${height}`);
    assert.equal(result.desktopNav,width>1120);
    assert.ok(result.scrollWidth<=width);
    if ([320,768,1024,1280,1920].includes(width)) {
      await page.screenshot({path:`wave-screenshots/responsive-hero-${width}.png`});
    }
  }

  // All four existing project cards should retain their bottom link on a small phone.
  await page.setViewportSize({width:320,height:568});
  for (let i=0;i<4;i++) {
    await deck.scrollIntoViewIfNeeded();
    const front = collection.locator(".deck-position.is-front .deck-card");
    const fits = await front.evaluate(card => {
      const link = card.querySelector(".deck-card-link");
      return link && link.getBoundingClientRect().bottom <= card.getBoundingClientRect().bottom + 2;
    });
    assert.ok(fits,"Front project card content should not be clipped at 320px");
    await collection.getByRole("button",{name:"Next project",exact:true}).click();
  }
  await page.getByRole("button",{name:"Ask WesMind",exact:true}).click();
  await wesDialog.waitFor({state:"visible"});
  const compactDialog = await wesDialog.boundingBox();
  assert.ok(compactDialog.x>=0 && compactDialog.x+compactDialog.width<=320 && compactDialog.y+compactDialog.height<=568);
  const compactComposer = await wesDialog.locator(".wes-composer").boundingBox();
  assert.ok(compactComposer.x>=0 && compactComposer.x+compactComposer.width<=320 && compactComposer.y+compactComposer.height<=568);
  await page.screenshot({path:"wave-screenshots/wesmind-chat-320.png"});
  await page.keyboard.press("Escape");
  await page.locator("#wesmind-dialog[open]").waitFor({state:"hidden"});

  // An open mobile navigation must close automatically when switching to desktop.
  await menuToggle.click();
  await menu.waitFor({state:"visible"});
  await page.setViewportSize({width:1280,height:720});
  await page.waitForFunction(() => !document.querySelector("#sw-mobile-menu").open && document.querySelector(".editorial-nav .sw-mobile-menu-toggle")?.getAttribute("aria-expanded")==="false");
  await page.emulateMedia({reducedMotion:"no-preference"});
  console.log("PASS: 13 viewport sizes, narrow project cards, compact chat and navigation breakpoint.");
  
  // Accessibility: keyboard bypass, modal focus restoration, form feedback, theme contrast.
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.setViewportSize({width:1440,height:900});
  await page.evaluate(()=>window.scrollTo({top:0,behavior:"instant"}));
  const skip = page.getByRole("link",{name:"Skip to main content"});
  await skip.focus();
  assert.equal(await skip.evaluate(el=>getComputedStyle(el).opacity),"1");
  await page.keyboard.press("Enter");
  await page.waitForFunction(()=>document.activeElement?.id==="main-content");
  const launcher = page.getByRole("button",{name:"Ask WesMind",exact:true});
  await launcher.focus();
  await page.keyboard.press("Enter");
  await wesDialog.waitFor({state:"visible"});
  await page.keyboard.press("Tab");
  assert.ok(await wesDialog.evaluate(el=>el.contains(document.activeElement)));
  await page.keyboard.press("Escape");
  await page.locator("#wesmind-dialog[open]").waitFor({state:"hidden"});
  await page.waitForFunction(()=>document.activeElement?.classList.contains("wes-float"));

  await page.setViewportSize({width:390,height:844});
  await menuToggle.click();
  await menu.waitFor({state:"visible"});
  await menu.getByRole("link",{name:"Projects",exact:true}).click();
  await page.waitForFunction(()=>!document.querySelector("#sw-mobile-menu").open && document.activeElement?.id==="projects");
  await page.setViewportSize({width:1440,height:900});
  const certButton = page.getByRole("button",{name:"View full certificate"});
  await certButton.click();
  const certDialog = page.locator(".cert-lightbox[open]");
  await certDialog.waitFor({state:"visible"});
  await page.keyboard.press("Escape");
  await certDialog.waitFor({state:"hidden"});
  assert.ok(await certButton.evaluate(el=>document.activeElement===el));

  await letter.getByLabel("From",{exact:true}).fill(" ");
  await letter.getByLabel("Email address").fill("preview@example.com");
  await letter.getByLabel("Your letter").fill(" ");
  await letter.getByRole("button",{name:"Seal & send letter"}).click();
  assert.match(await letter.getByRole("alert").innerText(),/Please complete all three fields/);
  await letter.getByLabel("From",{exact:true}).fill("");
  await letter.getByLabel("Email address").fill("");
  await letter.getByLabel("Your letter").fill("");
  for (const theme of ["light","dark"]) {
    await page.evaluate(theme=>document.documentElement.dataset.theme=theme,theme);
    const ratios = await page.evaluate(()=>{
      const resolve = token => {
        const probe = document.createElement("span");
        probe.style.color = "var("+token+")";
        document.body.append(probe);
        const rgb = getComputedStyle(probe).color.match(/[\d.]+/g).slice(0,3).map(Number);
        probe.remove();
        const linear = rgb.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
        return linear[0]*.2126+linear[1]*.7152+linear[2]*.0722;
      };
      const pairs = [["--text","--bg"],["--muted","--bg"],["--gold-ink","--bg"],["--text","--surface2"],["--muted","--surface2"],["--gold-ink","--surface2"],["--on-accent","--accent"]];
      return pairs.map(([fg,bg])=>{
        const a=resolve(fg),b=resolve(bg);
        return {fg,bg,ratio:(Math.max(a,b)+.05)/(Math.min(a,b)+.05)};
      });
    });
    for (const {fg,bg,ratio} of ratios) assert.ok(ratio>=4.5,`${theme}: ${fg} against ${bg} contrast ${ratio.toFixed(2)}`);
  }
  await page.evaluate(()=>document.documentElement.dataset.theme="light");
  await page.emulateMedia({reducedMotion:"no-preference"});
  console.log("PASS: keyboard bypass, dialog focus restoration, accessible form validation and core theme contrast.");

  assert.deepEqual(errors,[]);
  console.log("PASS: portrait asset, hero actions, theme switching, centered portrait and mobile layout.");
} finally {
  await browser.close();
}
