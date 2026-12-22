import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";

const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const origin = "http://127.0.0.1:4174";
const root = "/api/v1/public/";
const png = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a1r0AAAAASUVORK5CYII=", "base64");
const fixtures = {
  profile: {fullName:"Live Portfolio Owner", designation:"Live Software Developer", bio:"A biography from the published API.", location:"Chennai", imageId:101, socialLinks:[{platform:"GitHub",url:"https://github.com/example",displayOrder:0}]},
  projects: [{id:1,title:"Live Inventory Project",slug:"inventory",description:"Live project description",githubUrl:"https://github.com/example/inventory",liveUrl:null,imageId:102,displayOrder:0,technologies:[{id:1,name:"PostgreSQL",iconKey:"postgresql",displayOrder:0}]}],
  technologies: [{id:1,name:"Live Database Tools",displayOrder:0,technologies:[{id:1,name:"PostgreSQL",iconKey:"postgresql",displayOrder:0}]}],
  certifications: [{id:1,name:"Live PDF Certificate",issuer:"Live Institute",issuedDate:"2026-12-01",documentId:104,credentialUrl:"https://example.test/verify"}, {id:2,name:"Live Image Certificate",issuer:"Live Institute",issuedDate:"2026-11-01",documentId:105},{id:3,name:"Certificate without upload",issuer:"Another Institute",issuedDate:"2026-01-01",documentId:null}],
  experiences:[
    {id:1,company:"Live Company",designation:"Live Engineer",startDate:"2026-01-01",currentJob:true,description:"Experience description\nSecond line"},
    {id:2,company:"Previous Company",designation:"Previous Role",startDate:"2024-01-01",endDate:"2025-12-31",currentJob:false,description:null},
  ],
  education:[{id:1,institution:"Live University",degree:"Live Degree",specialization:"Computer Science",startDate:"2021-01-01",endDate:"2025-01-01",description:"Education description"}],
  resume:{title:"Current resume",documentId:103},
};
let failedProjects = false;
let failedCertificate = false;
let emptyPortfolio = false;
const requests = [];
const errors = [];
const browser = await chromium.launch({headless:true});
try {
  const context = await browser.newContext({viewport:{width:1440,height:900},reducedMotion:"reduce",acceptDownloads:true});
  await context.route("**/*", async route => {
    const request = route.request(), url = new URL(request.url());
    if (url.origin !== origin) return route.abort();
    if (!url.pathname.startsWith(root)) return route.continue();
    assert.equal(request.method(),"GET");
    assert.equal(request.headers().authorization,undefined);
    assert.equal(request.headers()["x-csrf-token"],undefined);
    const resource = url.pathname.slice(root.length);
    requests.push(resource);
    if (resource.startsWith("media/")) {
      const id = Number(resource.slice(6));
      if (id === 105 && failedCertificate) return route.fulfill({status:503,contentType:"application/json",body:"{}"});
      if ([101,102,105].includes(id)) return route.fulfill({contentType:"image/png",body:png});
      if ([103,104].includes(id)) return route.fulfill({contentType:"application/pdf",body:"%PDF-1.4\n%%EOF",headers:{"content-disposition":'attachment; filename="certificate.pdf"'}});
      return route.fulfill({status:404});
    }
    assert.ok(Object.hasOwn(fixtures, resource), "Only public allow-listed resource requests");
    if (failedProjects && resource === "projects") return route.fulfill({status:503,contentType:"application/json",body:"{}"});
    if (emptyPortfolio && ["profile","resume"].includes(resource)) return route.fulfill({status:404,contentType:"application/json",body:"{}"});
    return route.fulfill({contentType:"application/json",body:JSON.stringify(emptyPortfolio ? [] : fixtures[resource])});
  });
  const page = await context.newPage();
  page.on("pageerror",error => errors.push(error.message));
  page.setDefaultTimeout(20000);
  await page.goto(origin);
  await page.locator("#about").getByText("A biography from the published API.").waitFor();
  await page.locator("#projects .deck-summary h3").filter({hasText:"Live Inventory Project"}).waitFor();
  await page.locator("#stack").getByText("Live Database Tools").waitFor();
  const experience = page.locator("#experience");
  await experience.getByText("Live Company",{exact:true}).waitFor();
  const entries = experience.locator(".experience-entry");
  assert.equal(await entries.count(),2);
  assert.deepEqual(await entries.locator(".experience-title").allTextContents(),["Live Engineer","Previous Role"],"Studio experience order is preserved");
  const currentRole = entries.filter({hasText:"Live Engineer"});
  const previousRole = entries.filter({hasText:"Previous Role"});
  assert.equal(await currentRole.getAttribute("data-current"),"true");
  assert.equal(await previousRole.getAttribute("data-current"),"false");
  assert.equal(await experience.getByText("Current role",{exact:true}).count(),1);
  assert.equal(await currentRole.locator(".experience-period").innerText(),"2026 – Present");
  assert.equal(await previousRole.locator(".experience-period").innerText(),"2024 – 2025");
  assert.equal(await currentRole.locator(".experience-description").textContent(),"Experience description\nSecond line");
  assert.equal(await previousRole.locator(".experience-description").count(),0);
  assert.equal(await currentRole.locator(".experience-description").evaluate(el=>getComputedStyle(el).whiteSpace),"pre-wrap");
  const assertJourneyLayout = async () => {
    const section = await experience.boundingBox();
    assert.ok(section);
    for (const entry of await entries.all()) {
      const marker = await entry.locator(".experience-marker").boundingBox();
      const card = await entry.locator(".experience-card").boundingBox();
      assert.ok(marker && card);
      assert.ok(marker.x >= section.x && marker.x + marker.width <= card.x,"Timeline marker stays left of its card");
      assert.ok(card.x + card.width <= section.x + section.width + 1,"Experience card stays within section");
    }
  };
  await assertJourneyLayout();
  await page.setViewportSize({width:390,height:844});
  await assertJourneyLayout();
  await page.setViewportSize({width:1440,height:900});
  console.log("PASS: professional timeline preserves published order, current and previous roles, dates, descriptions and desktop/mobile alignment.");
  const liveEducation = page.locator("#education[data-content-source=live]");
  await liveEducation.getByText("Live University").waitFor();
  await page.locator("#education .academic-score").waitFor({state:"detached"});
  assert.equal(await liveEducation.locator(".academic-score").count(),0);
  for (const id of ["home","about","projects","stack","experience","education","certifications","contact"]) {
    assert.equal(await page.locator("#"+id).count(),1,"Each public section must appear exactly once: "+id);
  }
  await page.setViewportSize({width:390,height:844});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
  await page.setViewportSize({width:1440,height:900});
  await page.locator('.sw-nav-resume[href="'+root+'media/103"]').waitFor();
  assert.equal(await page.locator(".sw-nav-resume").getAttribute("href"),root+"media/103");
  assert.equal(await page.locator("#contact").getByRole("link",{name:"GitHub"}).getAttribute("href"),"https://github.com/example");
  assert.equal(await page.locator(".editorial-portrait img").getAttribute("src"),root+"media/101");
  const certs = page.locator("#certifications");
  await certs.getByText("PDF certificate — download to view").waitFor();
  await certs.getByRole("link",{name:"Download",exact:true}).waitFor();
  const pdfDownload = page.waitForEvent("download");
  await certs.getByRole("link",{name:"Download",exact:true}).click();
  assert.ok((await pdfDownload).suggestedFilename().endsWith(".pdf"));
  await certs.getByRole("button",{name:/Live Image Certificate/}).click();
  const viewCertificate = certs.getByRole("button",{name:"View full certificate"});
  const downloadCertificate = certs.getByRole("link",{name:"Download",exact:true});
  await viewCertificate.waitFor();
  const assertCertificateActionLayout = async (desktop) => {
    const [card, image, view, download] = await Promise.all([
      certs.locator(".cert-preview").boundingBox(),
      certs.locator(".cert-document").boundingBox(),
      viewCertificate.boundingBox(),
      downloadCertificate.boundingBox(),
    ]);
    assert.ok(card && image && view && download, "Certificate preview and actions are visible");
    for (const action of [view, download]) {
      assert.ok(action.y - (image.y + image.height) >= 16, "Certificate actions have breathing room below the image");
      assert.ok(action.x >= card.x && action.x + action.width <= card.x + card.width + 1, "Certificate actions stay within the preview card");
    }
    if (desktop) {
      assert.ok(Math.abs(view.y - download.y) <= 1, "View and Download align on the same row");
      assert.ok(Math.abs(view.height - download.height) <= 1, "Certificate action heights match");
    }
  };
  await assertCertificateActionLayout(true);
  await page.setViewportSize({width:390,height:844});
  await assertCertificateActionLayout(false);
  await page.setViewportSize({width:1440,height:900});
  await viewCertificate.click();
  await certs.locator("dialog[open]").waitFor();
  await certs.getByRole("button",{name:"Close certificate"}).click();
  await certs.getByRole("button",{name:/Certificate without upload/}).click();
  await certs.getByText("Certificate preview unavailable").waitFor();
  assert.equal(await certs.getByRole("link",{name:"Download",exact:true}).count(),0);
  assert.equal(await certs.getByRole("button",{name:"Retry preview"}).count(),0);

  failedCertificate = true;
  await certs.getByRole("button",{name:/Live Image Certificate/}).click();
  await certs.getByRole("button",{name:"Retry preview"}).waitFor();
  assert.equal(await certs.getByRole("link",{name:"Download",exact:true}).count(),0);
  failedCertificate = false;
  await certs.getByRole("button",{name:"Retry preview"}).click();
  await certs.getByRole("button",{name:"View full certificate"}).waitFor();
  assert.equal(await certs.getByRole("button",{name:"Retry preview"}).count(),0);
  console.log("PASS: certificate media failure clears stale download, and retry restores the public image.");
  console.log("PASS: all public sections use live metadata, active resume, public images and PDF/image certificates.");

  failedProjects = true;
  await page.reload();
  const projects = page.locator("#projects");
  await projects.getByRole("button",{name:"Retry live data"}).waitFor();
  assert.equal(await projects.getByText("Live content is temporarily unavailable.",{exact:false}).count(),0);
  assert.equal(await page.getByText("Showing the previous public portfolio.",{exact:false}).count(),0);
  await projects.locator(".deck-summary h3").filter({hasText:"Employee Management System"}).waitFor();
  assert.equal(await page.locator("#stack").getByText("Live Database Tools").count(),1);
  failedProjects = false;
  await projects.getByRole("button",{name:"Retry live data"}).click();
  await projects.locator(".deck-summary h3").filter({hasText:"Live Inventory Project"}).waitFor();
  console.log("PASS: isolated failure falls back to original static projects, retry restores live data.");

  emptyPortfolio = true;
  const missingResume = page.waitForResponse(response => new URL(response.url()).pathname === root+"resume" && response.status() === 404);
  await page.reload();
  await missingResume;
  await page.waitForLoadState("networkidle");
  await projects.locator(".deck-summary h3").filter({hasText:"Employee Management System"}).waitFor();
  assert.equal(await page.getByText("No active resume available.",{exact:true}).count(),0);
  assert.equal(await page.getByText("Checking active resume…",{exact:true}).count(),0);
  assert.equal(await page.getByText("Active resume temporarily unavailable.",{exact:true}).count(),0);
  assert.equal(await page.locator("#home .editorial-footer a[download]").count(),0);
  assert.equal(await page.locator("a[href$='Sam_Resume.pdf']").count(),0);
  assert.equal(await page.locator(".sw-nav-resume").count(),0);
  await page.locator("#experience").waitFor({state:"detached"});
  assert.equal(await page.getByText("No live content yet.",{exact:false}).count(),0);
  assert.equal(await page.getByText("Showing the previous public portfolio.",{exact:false}).count(),0);
  assert.equal(await page.getByText("Loading current portfolio data.",{exact:false}).count(),0);
  await page.setViewportSize({width:390,height:844});
  await page.getByRole("button",{name:"Open navigation menu"}).click();
  await page.getByRole("navigation",{name:"Mobile navigation"}).getByRole("link",{name:"Projects"}).click();
  await page.waitForFunction(()=>location.hash==="#projects");
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true);
  assert.equal(errors.length,0,errors.join("\n"));
  assert.ok(Object.keys(fixtures).every(name=>requests.includes(name)));
  console.log("PASS: empty API silently uses the static fallback, inactive resume remains unavailable and mobile navigation works.");
} finally {
  await browser.close();
}
