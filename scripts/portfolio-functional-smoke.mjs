import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";

const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const origin = "http://127.0.0.1:4173";
assert.equal(process.env.WESMIND_SMOKE_API, "/__wesmind-smoke-api", "Run against the mock-configured CI build only");
assert.equal(process.env.CONTACT_SMOKE, "true", "Contact testing requires CI-only dummy EmailJS configuration");
// Keep classic scrollbars enabled so desktop layout-shift regressions are observable.
const browser = await chromium.launch({headless:true,ignoreDefaultArgs:["--hide-scrollbars"]});
try {
  const context = await browser.newContext({viewport:{width:1440,height:900},reducedMotion:"reduce",acceptDownloads:true});
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  const errors = [];
  page.on("pageerror", error => errors.push(error.message));
  const emails = [], questions = [], blocked = [];
  let releaseMail;
  const mailGate = new Promise(resolve=>{releaseMail=resolve;});
  // Fail closed: never allow this suite to access a live service.
  await context.route("**/*", async route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin === "https://api.emailjs.com" && url.pathname === "/api/v1.0/email/send") {
      const headers = {"access-control-allow-origin":"*", "access-control-allow-methods":"POST, OPTIONS", "access-control-allow-headers":"content-type"};
      if(request.method()==="OPTIONS") return route.fulfill({status:204,headers});
      assert.equal(request.method(),"POST");
      emails.push(request.postDataJSON());
      if(emails.length===1) {
        await mailGate;
        return route.fulfill({status:503,headers,body:"Simulated delivery failure"});
      }
      return route.fulfill({status:200,headers,body:"OK"});
    }
    if (url.origin === origin && url.pathname === process.env.WESMIND_SMOKE_API) {
      questions.push(request.postDataJSON());
      return route.fulfill({status:200,contentType:"application/json",body:JSON.stringify({reply:"Mock reply number "+questions.length})});
    }
    if (url.origin === origin) return route.continue();
    blocked.push(url.origin + url.pathname);
    return route.abort();
  });
  await page.goto(origin);
  await page.locator(".editorial-portrait-image[data-ready='true']").waitFor();
  const nav = page.locator(".editorial-nav");
  const theme = page.locator("html");
  assert.equal(await theme.getAttribute("data-theme"),"dark");
  await nav.getByRole("button",{name:"Switch to light theme"}).click();
  await page.waitForFunction(()=>localStorage.getItem("sw-theme")==="light");
  const ticker = page.locator(".dev-ticker");
  const track = ticker.locator(".dev-ticker-track");
  assert.ok(await ticker.locator(".dev-ticker-static").isVisible(), "Reduced motion shows a stationary notice");
  assert.equal(await ticker.locator(".dev-ticker-viewport").isVisible(),false);
  await page.emulateMedia({reducedMotion:"no-preference"});
  await page.waitForFunction(()=>document.querySelector(".dev-ticker-track")?.dataset.motionActive==="true");
  assert.equal(await track.evaluate(el=>getComputedStyle(el).animationName),"dev-ticker-scroll");
  await ticker.getByRole("button",{name:"Pause development marquee"}).click();
  assert.equal(await track.evaluate(el=>getComputedStyle(el).animationPlayState),"paused");
  await ticker.getByRole("button",{name:"Resume development marquee"}).click();
  assert.equal(await track.evaluate(el=>getComputedStyle(el).animationPlayState),"running");
  await page.setViewportSize({width:320,height:568});
  assert.ok(await page.evaluate(()=>document.querySelector(".dev-ticker").getBoundingClientRect().right<=innerWidth));
  await page.setViewportSize({width:1440,height:900});
  await page.emulateMedia({reducedMotion:"reduce"});
  await page.getByRole("button",{name:"Dismiss portfolio status"}).click();
  await page.reload();
  await page.locator(".editorial-portrait-image[data-ready='true']").waitFor();
  assert.equal(await theme.getAttribute("data-theme"),"light");
  assert.equal(await page.locator(".dev-ticker").count(),0);
  await nav.getByRole("button",{name:"Switch to dark theme"}).click();
  await page.reload();
  await page.locator(".editorial-portrait-image[data-ready='true']").waitFor();
  assert.equal(await theme.getAttribute("data-theme"),"dark");
  console.log("PASS: theme and dismissed notice persist across reloads.");

  for (const id of ["home","about","projects","stack","education","certifications","contact"]) {
    const link = nav.locator('a[href="#'+id+'"]').first();
    await link.click();
    await page.waitForFunction(id=>location.hash==="#"+id,id);
    assert.equal(await page.locator("#"+id).count(),1);
  }
  const projects = page.locator("#projects");
  await projects.getByRole("searchbox",{name:"Search projects"}).fill("student result");
  assert.equal(await projects.locator(".deck-card").count(),1);
  assert.equal(await projects.getByRole("link",{name:"GitHub",exact:true}).getAttribute("href"),"https://github.com/ItsWeslie/StudentsResultManagementSystem");
  await projects.getByRole("button",{name:"Clear filters"}).click();
  assert.equal(await projects.locator(".deck-card").count(),4);
  console.log("PASS: navigation, project filtering and selected repository links.");

  const education = page.locator("#education");
  for (const [label,title,score] of [["MCA","Master of Computer Applications","73%"],["B.Sc Computer Science","Bachelor of Science in Computer Science","75%"],["HSC","Higher Secondary Certificate","74%"],["SSLC","Secondary School Leaving Certificate","81%"]]) {
    await education.locator(".education-entry").filter({hasText:label}).click();
    assert.equal(await education.locator("#academic-title").innerText(),title);
    assert.equal(await education.locator(".academic-score").innerText(),score);
  }
  const certs = page.locator("#certifications");
  const search = certs.getByRole("searchbox",{name:"Search certifications"});
  await certs.getByRole("button",{name:"Database",exact:true}).click();
  assert.equal(await certs.locator(".cert-row").count(),1);
  assert.equal(await certs.locator("#certificate-title").innerText(),"SQL");
  await search.fill("NPTEL");
  await certs.locator(".cert-empty").waitFor();
  await certs.getByRole("button",{name:"Clear filters"}).click();
  assert.equal(await certs.locator(".cert-row").count(),5);
  const sort = certs.getByRole("combobox",{name:"Sort by",exact:true});
  assert.equal(await sort.innerText(),"Newest");
  // Force a classic scrollbar just for this regression check, even on platforms
  // which use overlay scrollbars by default.
  const scrollbarStyle = await page.addStyleTag({content:"html::-webkit-scrollbar { width: 16px; } html::-webkit-scrollbar-thumb { background: #888; }"});
  await sort.scrollIntoViewIfNeeded();
  const readSortLayout = () => page.evaluate(() => ({
    viewport: document.documentElement.clientWidth,
    scrollbar: innerWidth - document.documentElement.clientWidth,
    shellWidth: document.querySelector(".sw-shell").getBoundingClientRect().width,
    sectionLeft: document.querySelector("#certifications").getBoundingClientRect().left,
    navLeft: document.querySelector(".editorial-nav").getBoundingClientRect().left,
    bodyMarginRight: getComputedStyle(document.body).marginRight,
  }));
  const beforeSort = await readSortLayout();
  assert.ok(beforeSort.scrollbar > 0, "Certification layout test requires a classic scrollbar");
  await sort.click();
  const sortMenu = page.getByRole("listbox");
  await sortMenu.waitFor();
  await page.waitForFunction(() => document.body.hasAttribute("data-scroll-locked"));
  assert.deepEqual(await readSortLayout(),beforeSort,"Opening certificate sort keeps the scrollbar and page alignment");
  await sortMenu.getByRole("option",{name:"Oldest",exact:true}).click();
  await sortMenu.waitFor({state:"hidden"});
  await page.waitForFunction(() => !document.body.hasAttribute("data-scroll-locked"));
  assert.deepEqual(await readSortLayout(),beforeSort,"Closing certificate sort keeps the page alignment");
  await scrollbarStyle.evaluate(el=>el.remove());
  assert.equal(await sort.innerText(),"Oldest");
  assert.match(await certs.locator(".cert-row").first().innerText(),/SQL/);
  await sort.press("Enter");
  await sortMenu.waitFor();
  await page.keyboard.press("Escape");
  await sortMenu.waitFor({state:"hidden"});
  assert.equal(await sort.innerText(),"Oldest");
  await page.setViewportSize({width:390,height:844});
  await sort.click();
  await sortMenu.getByRole("option",{name:"A–Z",exact:true}).click();
  await sortMenu.waitFor({state:"hidden"});
  assert.equal(await sort.innerText(),"A–Z");
  assert.match(await certs.locator(".cert-row").first().innerText(),/Certified Software Engineer/);
  await page.setViewportSize({width:1440,height:900});
  await certs.getByRole("button",{name:"Clear filters"}).click();
  assert.equal(await sort.innerText(),"Newest");
  await search.fill("NPTEL");
  assert.equal(await certs.locator("#certificate-title").innerText(),"Programming in Java");
  await certs.getByRole("button",{name:"View full certificate"}).click();
  const full = certs.locator(".cert-lightbox[open]");
  await full.waitFor();
  await page.waitForFunction(()=>{const img=document.querySelector(".cert-lightbox[open] img");return img?.complete && img.naturalWidth>0});
  await full.getByRole("button",{name:"Close certificate"}).click();
  await full.waitFor({state:"hidden"});
  const certificateDownload = page.waitForEvent("download");
  await certs.getByRole("link",{name:"Download",exact:true}).click();
  const certificate = await certificateDownload;
  assert.equal(await certificate.failure(),null);
  const certBytes = await readFile(await certificate.path());
  assert.equal(certBytes.subarray(0,8).toString("hex"),"89504e470d0a1a0a");
  const resumeDownload = page.waitForEvent("download");
  await nav.getByRole("link",{name:"Resume",exact:true}).click();
  const resume = await resumeDownload;
  assert.equal(resume.suggestedFilename(),"Sam_Resume.pdf");
  assert.equal(await resume.failure(),null);
  assert.equal((await readFile(await resume.path())).subarray(0,5).toString(),"%PDF-");
  console.log("PASS: education selection, certificate search/filter/sort, lightbox and real local downloads.");

  const contact = page.locator("#contact");
  const letter = contact.locator("form");
  await letter.getByLabel("From",{exact:true}).fill("  Test visitor  ");
  await letter.getByLabel("Email address").fill("invalid-email");
  await letter.getByLabel("Your letter").fill("  Simulated functional test  ");
  await letter.getByRole("button",{name:"Seal & send letter"}).click();
  assert.equal(emails.length,0);
  assert.equal(await letter.evaluate(el=>el.checkValidity()),false);
  await letter.getByLabel("Email address").fill("visitor@example.invalid");
  await letter.getByRole("button",{name:"Seal & send letter"}).click();
  await letter.getByRole("button",{name:"Sending your letter..."}).waitFor();
  assert.equal(await letter.getByRole("button",{name:"Sending your letter..."}).isDisabled(),true);
  // Even a second synthetic submission must not bypass the in-flight guard.
  await letter.evaluate(el=>el.dispatchEvent(new Event("submit",{bubbles:true,cancelable:true})));
  releaseMail();
  await letter.getByRole("alert").waitFor();
  assert.match(await letter.getByRole("alert").innerText(),/Unable to send/);
  assert.equal(emails.length,1);
  assert.deepEqual(emails[0].template_params,{name:"Test visitor",email:"visitor@example.invalid",message:"Simulated functional test"});
  assert.equal(emails[0].service_id,"service_ci_mock");
  assert.equal(emails[0].template_id,"template_ci_mock");
  assert.equal(await letter.getByLabel("Your letter").inputValue(),"  Simulated functional test  ");
  await letter.getByRole("button",{name:"Seal & send letter"}).click();
  await contact.getByRole("heading",{name:"Letter sent."}).waitFor();
  assert.equal(emails.length,2);
  await contact.getByRole("button",{name:"Write another letter"}).click();
  assert.equal(await letter.getByLabel("From",{exact:true}).inputValue(),"");
  assert.equal(await letter.getByLabel("Email address").inputValue(),"");
  assert.equal(await letter.getByLabel("Your letter").inputValue(),"");
  console.log("PASS: mocked EmailJS invalid form, failure, duplicate-submit protection, retry and success/reset.");

  await nav.getByRole("button",{name:"Open WesMind"}).click();
  const chat = page.locator("#wesmind-dialog[open]");
  const input = chat.getByRole("textbox",{name:"Your question for WesMind"});
  await input.fill("  What are Sam's skills?  ");
  await input.press("Enter");
  await chat.locator(".wes-message.bot").filter({hasText:"Mock reply number 1"}).waitFor();
  await chat.getByRole("button",{name:"Close WesMind"}).click();
  await chat.waitFor({state:"hidden"});
  await page.getByRole("button",{name:"Ask WesMind",exact:true}).click();
  await chat.locator(".wes-message.bot").filter({hasText:"Mock reply number 1"}).waitFor();
  await input.fill("Tell me about his projects");
  await chat.getByRole("button",{name:"Send question"}).click();
  await chat.locator(".wes-message.bot").filter({hasText:"Mock reply number 2"}).waitFor();
  assert.deepEqual(questions,[{message:"What are Sam's skills?"},{message:"Tell me about his projects"}]);
  await chat.getByRole("button",{name:"Clear conversation"}).click();
  await chat.locator(".wes-welcome").waitFor();
  assert.equal(await chat.locator(".wes-message").count(),0);
  await page.keyboard.press("Escape");
  await chat.waitFor({state:"hidden"});
  console.log("PASS: typed WesMind questions, single-message contract, close/reopen retention, clear conversation.");

  const links = await contact.locator(".contact-links a").evaluateAll(items=>items.map(el=>el.getAttribute("href")));
  assert.deepEqual(links,["mailto:itssamwesliehere@gmail.com","https://www.linkedin.com/in/samweslie14/","https://github.com/ItsWeslie"]);
  assert.deepEqual(errors,[]);
  assert.deepEqual(blocked,[],"Unexpected external requests were blocked; no live messages were sent");
  await context.close();
  console.log("PASS: all functional journeys; no real emails, AI requests or external navigation.");
} finally {
  await browser.close();
}
