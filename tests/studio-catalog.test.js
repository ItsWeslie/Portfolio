import test from "node:test";
import assert from "node:assert/strict";
import { StudioApiError, createStudioClient } from "../src/services/studio/client.js";
import {
  catalogForm, validateCatalogForm, makeSlug, validHttps, parseCatalogItem, listCatalog, catalogOptions,
  saveCatalog, removeCatalog, editableCatalogItem, catalogError,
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
