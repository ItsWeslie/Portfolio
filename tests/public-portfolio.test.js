import test from "node:test";
import assert from "node:assert/strict";
import {
  createPublicClient, resolvePublicApiBase, resources, sectionState, safeExternalUrl,
  adaptProjects, adaptEducation, adaptCertifications, dateRange,
} from "../src/services/portfolio/publicApi.js";

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

test("public API accepts only same-origin public path or configured HTTPS public endpoint", () => {
  assert.equal(resolvePublicApiBase(), "/api/v1/public");
  assert.equal(resolvePublicApiBase("https://api.example.test/api/v1/public/"), "https://api.example.test/api/v1/public");
  for (const invalid of ["http://api.example.test/api/v1/public","/api/v1/admin","//api.example.test/api/v1/public",
    "https://admin:password@api.example.test/api/v1/public","https://api.example.test/api/v1/public?private=1"]) {
    assert.throws(() => resolvePublicApiBase(invalid));
  }
});

test("all seven resources use anonymous no-store GETs on fixed public paths", async () => {
  const calls = [];
  const fixtures = { profile: { fullName: "Sam", socialLinks: [] }, resume: {title:"Current Resume",documentId:12} };
  const client = createPublicClient({fetcher: async (url, options) => {
    calls.push([url, options]);
    return json(fixtures[url.split("/").at(-1)] ?? []);
  }});
  for (const resource of resources) await client.get(resource);
  assert.equal(calls.length, 7);
  for (const [url, options] of calls) {
    assert.ok(url.startsWith("/api/v1/public/"));
    assert.equal(options.method,"GET");
    assert.equal(options.credentials,"omit");
    assert.equal(options.cache,"no-store");
    assert.equal(options.redirect,"error");
    assert.deepEqual(options.headers,{ Accept: "application/json" });
  }
  await assert.rejects(client.get("../admin/media"));
  assert.equal(client.mediaUrl(12),"/api/v1/public/media/12");
  for(const id of [null,0,-1,1.2,"1","../admin/12",Infinity]) assert.equal(client.mediaUrl(id),null);
});

test("empty profile/resume is distinct from connection failure and malformed data", async () => {
  const absent = createPublicClient({fetcher: async () => json({},404)});
  assert.equal(await absent.get("profile"),null);
  assert.equal(await absent.get("resume"),null);
  await assert.rejects(absent.get("projects"));
  assert.equal(sectionState([]),"empty");
  assert.equal(sectionState(null),"empty");
  assert.equal(sectionState([{id:1}]),"ready");
  for (const response of [json({},503),json({ unexpected: true }),json([{id:1,title:"Project",slug:"p",technologies:"wrong"}]), new Response("<html>SPA fallback</html>")]) {
    await assert.rejects(createPublicClient({fetcher: async () => response}).get("projects"));
  }
});

test("adapters construct approved media URLs and omit invalid or unavailable links", () => {
  const {mediaUrl} = createPublicClient();
  const projects = adaptProjects([{id:3,title:"Live Project",slug:"live",description:"Description",technologies:[{id:5,name:"Java"}],
    imageId:9,githubUrl:"javascript:alert(1)",liveUrl:"https://example.test/"}],mediaUrl);
  assert.equal(projects[0].github,null);
  assert.equal(projects[0].image,"/api/v1/public/media/9");
  assert.deepEqual(projects[0].stack,["Java"]);
  assert.equal(projects[0].liveUrl,"https://example.test/");
  assert.equal(safeExternalUrl("https://a:b@example.test"),null);
  const certs = adaptCertifications([{id:12,name:"Live Certificate",issuer:"Institute",documentId:null,issuedDate:"2026-12-21"}],mediaUrl);
  assert.equal(certs[0].document,null);
  assert.equal(certs[0].year,"2026");
  assert.equal(certs[0].category,"Institute");
  const education = adaptEducation([{id:4,degree:"Degree",institution:"Institute",startDate:"2021-01-01",endDate:"2024-01-01"}]);
  assert.equal(education[0].year,"2021 – 2024");
  assert.equal(education[0].meta,undefined);
  assert.equal(dateRange("2026-01-01",null,true),"2026 – Present");
});
