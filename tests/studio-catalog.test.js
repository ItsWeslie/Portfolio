import test from "node:test";
import assert from "node:assert/strict";
import { StudioApiError, createStudioClient } from "../src/services/studio/client.js";
import {
  catalogForm, validateCatalogForm, makeSlug, validHttps, parseCatalogItem, listCatalog, catalogOptions,
  saveCatalog, removeCatalog, editableCatalogItem, catalogError,
  validLocalDate, formatCatalogDate, catalogTitle,
  catalogPublicationAction, changeCatalogPublication, publicationError,
} from "../src/services/studio/catalog.js";

const stamp = "2026-12-22T00:00:00Z";
const common = { id: 1, displayOrder: 0, createdAt: stamp, updatedAt: stamp };
const category = (extra = {}) => ({ ...common, name: "Backend", ...extra });
const technology = (extra = {}) => ({ ...common, name: "Java", categoryId: 1, iconKey: "java", ...extra });
const project = (extra = {}) => ({ ...common, title: "Example", slug: "example", description: null, githubUrl: null,
  liveUrl: null, imageId: null, technologyIds: [], status: "DRAFT", ...extra });
const page = (items, totalElements, index = 0, size = 10) => ({ items, page: index, size, totalElements, totalPages: Math.ceil(totalElements / size) });

test("form normalization matches the three request DTOs and does not submit status", () => {
  assert.deepEqual(validateCatalogForm("categories", { name: " Backend ", displayOrder: "0" }), {
    errors: {}, body: { name: "Backend", displayOrder: 0 },
  });
  assert.deepEqual(validateCatalogForm("technologies", { name: "Java", categoryId: "2", iconKey: " ", displayOrder: "7" }), {
    errors: {}, body: { name: "Java", categoryId: 2, iconKey: null, displayOrder: 7 },
  });
  const values = { ...catalogForm("projects"), title: " Example ", slug: "example", githubUrl: "https://github.com/example/demo",
    imageId: 1, technologyIds: [1, 3] };
  assert.deepEqual(validateCatalogForm("projects", values), {
    errors: {}, body: { displayOrder: 0, title: "Example", slug: "example", description: null, githubUrl: "https://github.com/example/demo",
      liveUrl: null, imageId: 1, technologyIds: [1, 3] },
  });
  assert.equal(Object.hasOwn(catalogForm("projects", project()), "status"), false);
  assert.deepEqual(catalogForm("projects", project({ technologyIds: [3, 4], imageId: 7 })).technologyIds, [3, 4]);
});

test("reject invalid values, ID associations, slug and URL types before mutation", () => {
  const badCategory = validateCatalogForm("categories", { name: " ", displayOrder: "-1" });
  assert.deepEqual(Object.keys(badCategory.errors).sort(), ["displayOrder", "name"]);
  const badTech = validateCatalogForm("technologies", { displayOrder: "2147483648", name: "a".repeat(151), categoryId: "", iconKey: "x".repeat(151) });
  assert.deepEqual(Object.keys(badTech.errors).sort(), ["categoryId", "displayOrder", "iconKey", "name"]);
  const badProject = validateCatalogForm("projects", { ...catalogForm("projects"), title: " ", slug: "Bad Slug",
    githubUrl: "http://example.com", liveUrl: "https://user:pass@example.com", imageId: 0, technologyIds: [1, 1], description: "a".repeat(20001) });
  assert.deepEqual(Object.keys(badProject.errors).sort(), ["description", "githubUrl", "imageId", "liveUrl", "slug", "technologyIds", "title"]);
  assert.equal(makeSlug("  Café / Spring AI!  "), "cafe-spring-ai");
  assert.equal(makeSlug("A".repeat(160)).length, 150);
  for (const url of ["javascript:alert(1)", "http://example.com", "https://evil@example.com", "https://@example.com", "https://a b", "https://example.com\\a"]) assert.equal(validHttps(url), false);
  assert.equal(validHttps("https://example.com/path?q=value#section"), true);
  assert.ok(validateCatalogForm("projects", { ...catalogForm("projects", project()), technologyIds: Array.from({ length: 101 }, (_, i) => i + 1) }).errors.technologyIds);
});

test("normalize complete response records and fail closed for malformed IDs, timestamps and statuses", () => {
  assert.deepEqual(parseCatalogItem("categories", { ...category(), secret: "ignore" }), category());
  assert.deepEqual(parseCatalogItem("technologies", technology()), technology());
  assert.deepEqual(parseCatalogItem("projects", project()), project());
  for (const bad of [project({ id: 0 }), project({ displayOrder: -1 }), project({ createdAt: "not a timestamp" }),
    project({ technologyIds: [1, 1] }), project({ imageId: 0 }), project({ status: "draft" }), project({ githubUrl: "http://example.com" })]) {
    assert.throws(() => parseCatalogItem("projects", bad), { code: "INVALID_RESPONSE" });
  }
  assert.throws(() => parseCatalogItem("technologies", technology({ categoryId: null })), { code: "INVALID_RESPONSE" });
  assert.throws(() => parseCatalogItem("categories", category({ name: "" })), { code: "INVALID_RESPONSE" });
  assert.equal(editableCatalogItem("projects", project({ status: "PUBLISHED" })), false);
  assert.equal(editableCatalogItem("projects", project()), true);
});

test("server-side pagination uses the real paths and validates totals and unique records", async () => {
  assert.deepEqual(await listCatalog(async (path, options) => {
    assert.equal(path, "/technology-categories");
    assert.deepEqual(options.query, { page: 1, size: 10 });
    return page([category()], 11, 1);
  }, "categories", 1), page([category()], 11, 1));
  for (const result of [page([], 1), page([technology(), technology()], 2), { ...page([technology()], 1), totalPages: 9 }]) {
    await assert.rejects(listCatalog(async () => result, "technologies"), { code: "INVALID_RESPONSE" });
  }
});

test("lookup collection reads beyond the first 100 and rejects changed or duplicated pages", async () => {
  const records = Array.from({ length: 101 }, (_, index) => category({ id: index + 1 }));
  const calls = [];
  const request = async (_, { query }) => {
    calls.push(query.page);
    return page(records.slice(query.page * query.size, (query.page + 1) * query.size), records.length, query.page, query.size);
  };
  assert.deepEqual(await catalogOptions(request, "categories"), records);
  assert.deepEqual(calls, [0, 1]);
  await assert.rejects(catalogOptions(async (_, { query }) => query.page ? page([records[0]], 101, 1, 100) : page(records.slice(0, 100), 101, 0, 100), "categories"), { code: "INVALID_RESPONSE" });
});

test("CRUD uses exact protected methods and JSON DTOs and never modifies non-drafts", async () => {
  const calls = [];
  let expected = category();
  const client = createStudioClient({ fetcher: async (url, options) => {
    calls.push([url, options.method, options.body ? JSON.parse(options.body) : null]);
    assert.equal(options.credentials, "include");
    assert.equal(options.headers.get("X-CSRF-TOKEN"), "csrf");
    if (options.method === "DELETE") return new Response(null, { status: 204 });
    return new Response(JSON.stringify(expected), { headers: { "Content-Type": "application/json" }, status: options.method === "POST" ? 201 : 200 });
  } });
  const request = (path, options) => client.request(path, { ...options, csrfToken: "csrf" });
  const catBody = { name: "Backend", displayOrder: 0 };
  await saveCatalog(request, "categories", null, catBody);
  expected = technology();
  const techBody = { name: "Java", displayOrder: 0, categoryId: 1, iconKey: "java" };
  await saveCatalog(request, "technologies", technology(), techBody);
  expected = project();
  const projectBody = validateCatalogForm("projects", catalogForm("projects", expected)).body;
  await saveCatalog(request, "projects", null, projectBody);
  await removeCatalog(request, "projects", expected);
  assert.deepEqual(calls, [
    ["/api/v1/admin/technology-categories", "POST", catBody],
    ["/api/v1/admin/technologies/1", "PUT", techBody],
    ["/api/v1/admin/projects", "POST", projectBody],
    ["/api/v1/admin/projects/1", "DELETE", null],
  ]);
  const published = project({ status: "PUBLISHED" });
  await assert.rejects(saveCatalog(request, "projects", published, projectBody), /Invalid catalog mutation/);
  await assert.rejects(removeCatalog(request, "projects", published), /Invalid catalog deletion/);
  assert.equal(calls.length, 4);
  await assert.rejects(saveCatalog(async () => published, "projects", null, projectBody), { code: "INVALID_RESPONSE" });
  await assert.rejects(removeCatalog(async () => ({ ok: true }), "categories", category()), { code: "INVALID_RESPONSE" });
});

test("mutation errors avoid exposing arbitrary backend messages and describe conflicts", () => {
  assert.match(catalogError(new StudioApiError(409, "CONFLICT", "sensitive"), "categories", "delete"), /in use/);
  assert.match(catalogError(new StudioApiError(409, "CONFLICT", "sensitive"), "projects", "update"), /draft/);
  assert.doesNotMatch(catalogError(new StudioApiError(500, "INTERNAL_SERVER_ERROR", "sensitive"), "projects", "create"), /sensitive/);
  assert.match(catalogError(new StudioApiError(404, "NOT_FOUND", "sensitive"), "technologies", "create"), /selected item/);
});

const careerCommon = { id: 12, createdAt: stamp, updatedAt: stamp };
const certification = (extra = {}) => ({ ...careerCommon, name: "SAP Certified Associate", issuer: "SAP", issuedDate: "2025-02-28",
  expiryDate: null, credentialId: "credential", credentialUrl: "https://example.com/credential", documentId: 15, ...extra });
const experience = (extra = {}) => ({ ...careerCommon, company: "Example Company", designation: "Software Engineer", startDate: "2025-09-01",
  endDate: null, description: null, currentJob: true, ...extra });
const education = (extra = {}) => ({ ...careerCommon, institution: "Example University", degree: "B.E.", specialization: "Computer Science",
  startDate: "2021-06-01", endDate: "2025-05-01", description: null, ...extra });

test("career form payloads preserve optional dates, nullable metadata, and never include display order", () => {
  for (const [kind, fixture] of [["certifications", certification()], ["experiences", experience()], ["education", education()]]) {
    const { errors, body } = validateCatalogForm(kind, catalogForm(kind, fixture));
    const { id: _id, createdAt: _createdAt, updatedAt: _updatedAt, ...dto } = fixture;
    assert.deepEqual(errors, {});
    assert.deepEqual(body, dto);
    assert.deepEqual(parseCatalogItem(kind, { ...fixture, arbitrary: "ignored" }), fixture);
    assert.equal(Object.hasOwn(body, "displayOrder"), false);
    assert.equal(Object.hasOwn(body, "status"), false);
    assert.ok(catalogTitle(kind, fixture));
  }
  const empty = validateCatalogForm("certifications", { ...catalogForm("certifications"), name: " A ", issuer: " B " });
  assert.deepEqual(empty, { errors: {}, body: { name: "A", issuer: "B", issuedDate: null, expiryDate: null, credentialId: null, credentialUrl: null, documentId: null } });
  const current = validateCatalogForm("experiences", { ...catalogForm("experiences"), company: "Company", designation: "Engineer" });
  assert.equal(current.body.currentJob, false);
  assert.equal(current.body.endDate, null);
});

test("calendar validation handles leap days and formats date-only values without local timezone shifts", () => {
  assert.equal(validLocalDate("2024-02-29"), true);
  assert.equal(validLocalDate("2025-02-29"), false);
  assert.equal(validLocalDate("2025-04-31"), false);
  assert.equal(validLocalDate("2025-2-01"), false);
  assert.equal(validLocalDate("0000-01-01"), false);
  assert.equal(validLocalDate("2025-01-01T00:00:00Z"), false);
  assert.match(formatCatalogDate("2025-09-01"), /^1 Sep[t]? 2025$/);
  assert.equal(formatCatalogDate(null), "—");
});

test("career validators reject impossible dates, reversed ranges, current-job end dates, invalid URLs and IDs", () => {
  const cert = validateCatalogForm("certifications", { ...catalogForm("certifications", certification()), expiryDate: "2024-01-01",
    credentialUrl: "http://example.com", documentId: -1, name: "", credentialId: "x".repeat(256) });
  assert.deepEqual(Object.keys(cert.errors).sort(), ["credentialId", "credentialUrl", "documentId", "expiryDate", "name"]);
  const role = validateCatalogForm("experiences", { ...catalogForm("experiences", experience()), endDate: "2026-10-01", designation: "x".repeat(151) });
  assert.deepEqual(Object.keys(role.errors).sort(), ["designation", "endDate"]);
  const school = validateCatalogForm("education", { ...catalogForm("education", education()), startDate: "2025-02-29", endDate: "2020-01-01" });
  assert.ok(school.errors.startDate);
  assert.ok(validateCatalogForm("education", { ...catalogForm("education", education()), endDate: "2020-01-01" }).errors.endDate);
  assert.ok(validateCatalogForm("experiences", { ...catalogForm("experiences", experience()), currentJob: "true" }).errors.currentJob);
});

test("parse career responses strictly, including correct document IDs, HTTPS URLs and chronological attributes", () => {
  for (const item of [certification({ documentId: 0 }), certification({ expiryDate: "2024-01-01" }),
    certification({ credentialUrl: "http://example.com" }), certification({ name: " " })]) {
    assert.throws(() => parseCatalogItem("certifications", item), { code: "INVALID_RESPONSE" });
  }
  assert.throws(() => parseCatalogItem("experiences", experience({ endDate: "2026-01-01" })), { code: "INVALID_RESPONSE" });
  assert.throws(() => parseCatalogItem("experiences", experience({ currentJob: "false" })), { code: "INVALID_RESPONSE" });
  assert.throws(() => parseCatalogItem("education", education({ endDate: "2020-01-01" })), { code: "INVALID_RESPONSE" });
});

test("career records use exact protected Spring DTO paths, pagination, PUT and DELETE", async () => {
  for (const [kind, item] of [["certifications", certification()], ["experiences", experience()], ["education", education()]]) {
    const endpoints = [];
    const body = validateCatalogForm(kind, catalogForm(kind, item)).body;
    const request = async (path, options) => {
      endpoints.push([path, options.method ?? "GET"]);
      if (options.method === "DELETE") return null;
      if (options.method) { assert.deepEqual(options.body, body); return item; }
      assert.deepEqual(options.query, { page: 0, size: 10 });
      return page([item], 1);
    };
    assert.deepEqual((await listCatalog(request, kind)).items, [item]);
    assert.deepEqual(await saveCatalog(request, kind, null, body), item);
    assert.deepEqual(await saveCatalog(request, kind, item, body), item);
    await removeCatalog(request, kind, item);
    assert.deepEqual(endpoints, [["/" + kind, "GET"], ["/" + kind, "POST"], ["/" + kind + "/12", "PUT"], ["/" + kind + "/12", "DELETE"]]);
  }
  assert.match(catalogError(new StudioApiError(409, "CONFLICT", "secret"), "certifications", "update"), /document may not be ready/);
});

const profile = (extra = {}) => ({ ...careerCommon, fullName: "Example Developer", designation: "Software Engineer",
  email: "dev@example.org", location: "Chennai", bio: "Building software.", imageId: 13, ...extra });
const socialLink = (extra = {}) => ({ ...common, profileId: 12, platform: "GitHub", url: "https://github.com/example", ...extra });

test("profile DTO keeps personal fields and optional portrait without display order or publishing state", () => {
  const item = profile();
  const { id: _id, createdAt: _createdAt, updatedAt: _updatedAt, ...body } = item;
  assert.deepEqual(validateCatalogForm("profiles", catalogForm("profiles", item)), { errors: {}, body });
  assert.deepEqual(parseCatalogItem("profiles", { ...item, arbitrary: true }), item);
  assert.equal(catalogTitle("profiles", item), item.fullName);
  assert.deepEqual(validateCatalogForm("profiles", { ...catalogForm("profiles"), fullName: " Example " }), {
    errors: {}, body: { fullName: "Example", designation: null, location: null, email: null, bio: null, imageId: null },
  });
});

test("profile validation enforces length, email and positive portrait ID", () => {
  const { errors } = validateCatalogForm("profiles", { ...catalogForm("profiles"), fullName: " ", designation: "a".repeat(151),
    email: "bad address", location: "a".repeat(256), bio: "a".repeat(20001), imageId: 0 });
  assert.deepEqual(Object.keys(errors).sort(), ["bio", "designation", "email", "fullName", "imageId", "location"]);
  assert.throws(() => parseCatalogItem("profiles", profile({ imageId: -1 })), { code: "INVALID_RESPONSE" });
  assert.throws(() => parseCatalogItem("profiles", profile({ fullName: "" })), { code: "INVALID_RESPONSE" });
});

test("social link form matches backend profile relationship and display order", () => {
  const item = socialLink();
  const { id: _id, createdAt: _createdAt, updatedAt: _updatedAt, ...body } = item;
  assert.deepEqual(validateCatalogForm("socialLinks", catalogForm("socialLinks", item)), { errors: {}, body });
  assert.deepEqual(parseCatalogItem("socialLinks", item), item);
  assert.equal(catalogTitle("socialLinks", item), "GitHub");
  assert.deepEqual(validateCatalogForm("socialLinks", { profileId: "12", platform: " LinkedIn ", url: " https://linkedin.com/in/example ", displayOrder: "5" }),
    { errors: {}, body: { profileId: 12, platform: "LinkedIn", url: "https://linkedin.com/in/example", displayOrder: 5 } });
});

test("social links reject missing profile, unsafe URLs, invalid ordering and platform limits", () => {
  const { errors } = validateCatalogForm("socialLinks", { profileId: "", platform: "x".repeat(81), url: "javascript:alert(1)", displayOrder: "-1" });
  assert.deepEqual(Object.keys(errors).sort(), ["displayOrder", "platform", "profileId", "url"]);
  for (const item of [socialLink({ profileId: 0 }), socialLink({ platform: "" }), socialLink({ url: "http://example.com" }),
    socialLink({ url: "https://user@example.com" }), socialLink({ displayOrder: -1 })]) {
    assert.throws(() => parseCatalogItem("socialLinks", item), { code: "INVALID_RESPONSE" });
  }
});

test("profile and social CRUD use exact API paths and preserve backend conflict handling", async () => {
  for (const [kind, path, item] of [["profiles", "/profiles", profile()], ["socialLinks", "/social-links", socialLink()]]) {
    const calls = [];
    const body = validateCatalogForm(kind, catalogForm(kind, item)).body;
    const request = async (url, options) => {
      calls.push([url, options.method ?? "GET"]);
      if (options.method === "DELETE") return null;
      if (options.method) { assert.deepEqual(options.body, body); return item; }
      return page([item], 1);
    };
    assert.deepEqual((await listCatalog(request, kind)).items, [item]);
    assert.deepEqual(await saveCatalog(request, kind, null, body), item);
    assert.deepEqual(await saveCatalog(request, kind, item, body), item);
    await removeCatalog(request, kind, item);
    assert.deepEqual(calls, [[path, "GET"], [path, "POST"], [path + "/" + item.id, "PUT"], [path + "/" + item.id, "DELETE"]]);
  }
  assert.match(catalogError(new StudioApiError(409, "CONFLICT", "secret"), "profiles", "delete"), /in use/);
  assert.match(catalogError(new StudioApiError(409, "CONFLICT", "secret"), "profiles", "update"), /portrait may not be ready/);
});

const resume = (extra = {}) => ({ ...careerCommon, title: "Backend Engineer — 2026", documentId: 15, active: false, ...extra });

test("resume form sends only title and required PDF document ID, never the active flag", () => {
  const item = resume();
  assert.deepEqual(catalogForm("resumes", item), { title: item.title, documentId: 15 });
  assert.deepEqual(validateCatalogForm("resumes", { ...catalogForm("resumes", item), title: " Resume ", active: true }), {
    errors: {}, body: { title: "Resume", documentId: 15 },
  });
  const bad = validateCatalogForm("resumes", catalogForm("resumes"));
  assert.deepEqual(Object.keys(bad.errors).sort(), ["documentId", "title"]);
  for (const invalidId of [0, -1, "15", 1.5, undefined]) {
    assert.ok(validateCatalogForm("resumes", { title: "Resume", documentId: invalidId }).errors.documentId);
  }
  assert.ok(validateCatalogForm("resumes", { title: "a".repeat(151), documentId: 15 }).errors.title);
});

test("resume response requires a valid document and boolean active state", () => {
  const item = resume({ active: true });
  assert.deepEqual(parseCatalogItem("resumes", { ...item, unexpected: "ignore" }), item);
  assert.equal(catalogTitle("resumes", item), item.title);
  assert.equal(editableCatalogItem("resumes", item), false);
  assert.equal(editableCatalogItem("resumes", resume()), true);
  for (const bad of [resume({ title: " " }), resume({ documentId: null }), resume({ active: "false" }), resume({ active: undefined })]) {
    assert.throws(() => parseCatalogItem("resumes", bad), { code: "INVALID_RESPONSE" });
  }
});

test("resume CRUD uses protected paths and rejects active mutations or unexpected active responses", async () => {
  const item = resume();
  const body = { title: item.title, documentId: item.documentId };
  const requests = [];
  const request = async (path, options) => {
    requests.push([path, options.method ?? "GET"]);
    if (options.method === "DELETE") return null;
    if (options.method) { assert.deepEqual(options.body, body); return item; }
    return page([item], 1);
  };
  assert.deepEqual((await listCatalog(request, "resumes")).items, [item]);
  await saveCatalog(request, "resumes", null, body);
  await saveCatalog(request, "resumes", item, body);
  await removeCatalog(request, "resumes", item);
  const active = resume({ active: true });
  await assert.rejects(saveCatalog(request, "resumes", active, body), /Invalid catalog mutation/);
  await assert.rejects(removeCatalog(request, "resumes", active), /Invalid catalog deletion/);
  await assert.rejects(saveCatalog(async () => active, "resumes", null, body), { code: "INVALID_RESPONSE" });
  assert.deepEqual(requests, [["/resumes", "GET"], ["/resumes", "POST"], ["/resumes/12", "PUT"], ["/resumes/12", "DELETE"]]);
  assert.match(catalogError(new StudioApiError(409, "CONFLICT", "secret"), "resumes", "delete"), /active resume cannot be deleted/);
});

test("publication actions derive only from known project and resume states", () => {
  assert.equal(catalogPublicationAction("projects", project()), "publish");
  assert.equal(catalogPublicationAction("projects", project({ status: "PUBLISHED" })), "unpublish");
  assert.equal(catalogPublicationAction("resumes", resume()), "activate");
  assert.equal(catalogPublicationAction("resumes", resume({ active: true })), "deactivate");
  assert.equal(catalogPublicationAction("projects", project({ id: 0 })), null);
  assert.equal(catalogPublicationAction("projects", project({ status: "OTHER" })), null);
  assert.equal(catalogPublicationAction("resumes", resume({ active: "false" })), null);
  assert.equal(catalogPublicationAction("technologies", technology()), null);
});

test("publication uses authenticated CSRF POST without a body and confirms the exact resulting state", async () => {
  for (const [kind, input, next, action] of [
    ["projects", project(), project({ status: "PUBLISHED" }), "publish"],
    ["projects", project({ status: "PUBLISHED" }), project(), "unpublish"],
    ["resumes", resume(), resume({ active: true }), "activate"],
    ["resumes", resume({ active: true }), resume(), "deactivate"],
  ]) {
    const client = createStudioClient({ fetcher: async (url, options) => {
      assert.equal(url, "/api/v1/admin/" + kind + "/" + input.id + "/" + action);
      assert.equal(options.method, "POST");
      assert.equal(options.body, undefined);
      assert.equal(options.credentials, "include");
      assert.equal(options.headers.get("X-CSRF-TOKEN"), "csrf");
      return new Response(JSON.stringify(next), { headers: { "Content-Type": "application/json" }, status: 200 });
    } });
    const request = (path, options) => client.request(path, { ...options, csrfToken: "csrf" });
    assert.deepEqual(await changeCatalogPublication(request, kind, input, action), next);
    await assert.rejects(changeCatalogPublication(async () => input, kind, input, action), { code: "INVALID_RESPONSE" });
    await assert.rejects(changeCatalogPublication(async () => ({ ...next, id: input.id + 1 }), kind, input, action), { code: "INVALID_RESPONSE" });
  }
  const never = () => assert.fail("Invalid action must not send a request");
  await assert.rejects(changeCatalogPublication(never, "projects", project(), "activate"), /Invalid publication action/);
  await assert.rejects(changeCatalogPublication(never, "projects", project({ id: 0 }), "publish"), /Invalid publication action/);
  await assert.rejects(changeCatalogPublication(never, "technologies", technology(), "publish"), /Invalid publication action/);
  await assert.rejects(changeCatalogPublication(never, "projects", project(), null), /Invalid publication action/);
  assert.match(publicationError(new StudioApiError(403, "FORBIDDEN", "internal")), /authorized/);
  assert.match(publicationError(new StudioApiError(409, "CONFLICT", "internal")), /not be ready/);
  assert.doesNotMatch(publicationError(new StudioApiError(500, "UNKNOWN", "internal")), /internal/);
});
