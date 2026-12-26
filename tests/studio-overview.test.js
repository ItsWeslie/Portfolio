import test from "node:test";
import assert from "node:assert/strict";
import { fetchOverviewResource, formatFileSize, initialOverview, OVERVIEW_RESOURCES } from "../src/services/studio/overview.js";
import { STUDIO_SECTIONS, getStudioSection } from "../src/pages/studio/navigation.js";

const resource = key => OVERVIEW_RESOURCES.find(item => item.key === key);
const page = (items, totalElements, size) => ({ items, totalElements, size, page: 0, totalPages: Math.ceil(totalElements / size) });

test("all overview resources correspond to protected backend management routes", () => {
  assert.deepEqual(OVERVIEW_RESOURCES.map(r => r.path), ["/projects", "/technologies", "/certifications", "/media"]);
  assert.ok(OVERVIEW_RESOURCES.every(r => getStudioSection(r.path)));
  assert.equal(STUDIO_SECTIONS.length, 11);
  assert.equal(new Set(STUDIO_SECTIONS.map(section => section.path)).size, STUDIO_SECTIONS.length);
  assert.equal(getStudioSection("/unknown"), undefined);
});

test("overview totals use server pagination metadata, not page length", async () => {
  const signal = new AbortController().signal;
  const result = await fetchOverviewResource(async (path, options) => {
    assert.equal(path, "/projects");
    assert.deepEqual(options.query, { page: 0, size: 1 });
    assert.equal(options.signal, signal);
    return page([{ id: 1 }], 102, 1);
  }, resource("projects"), signal);
  assert.deepEqual(result, { count: 102, items: [] });
});

test("recent certifications use only safe fields from the first backend page", async () => {
  const records = [{ id: 8, name: "SAP Certification", issuer: "SAP", credentialUrl: "untrusted-other-field" }];
  const result = await fetchOverviewResource(async (path, options) => {
    assert.equal(path, "/certifications");
    assert.deepEqual(options.query, { page: 0, size: 4 });
    return page(records, 1, 4);
  }, resource("certifications"));
  assert.deepEqual(result, { count: 1, items: [{ id: 8, name: "SAP Certification", detail: "SAP" }] });
});

test("media overview uses metadata only, including formatted file size", async () => {
  const result = await fetchOverviewResource(async (path, options) => {
    assert.equal(path, "/media");
    assert.deepEqual(options.query, { page: 0, size: 4 });
    return page([{ id: 9, fileName: "resume.pdf", fileSize: 2048, privateUrl: "ignored" }], 1, 4);
  }, resource("media"));
  assert.deepEqual(result, { count: 1, items: [{ id: 9, name: "resume.pdf", detail: "2.0 KB" }] });
});

test("zero is a legitimate total, not a network error or loading placeholder", async () => {
  assert.deepEqual(await fetchOverviewResource(async () => page([], 0, 4), resource("media")), { count: 0, items: [] });
  assert.ok(Object.values(initialOverview()).every(item => item.status === "loading"));
  const connectionError = new Error("offline");
  await assert.rejects(fetchOverviewResource(async () => { throw connectionError; }, resource("media")), error => error === connectionError);
});

test("missing, negative, unsafe or inconsistent pagination metadata fails closed", async () => {
  const spec = resource("projects");
  for (const response of [null, {}, page([], -1, 1), page([], 1, 1), page([{ id: 1 }], "1", 1),
    page([{ id: 1 }], Number.MAX_SAFE_INTEGER + 1, 1), { ...page([], 0, 1), page: 1 }, page([], 0, 2)]) {
    await assert.rejects(fetchOverviewResource(async () => response, spec), { code: "INVALID_RESPONSE" });
  }
});

test("invalid or duplicate recent entries are never rendered as real records", async () => {
  for (const entries of [[{ id: 1, name: "Valid", issuer: "" }],
    [{ id: 1, name: "A", issuer: "Issuer" }, { id: 1, name: "B", issuer: "Issuer" }],
    [{ id: 0, name: "Valid", issuer: "Issuer" }], [null]]) {
    await assert.rejects(fetchOverviewResource(async () => page(entries, entries.length, 4), resource("certifications")),
      { code: "INVALID_RESPONSE" });
  }
  await assert.rejects(fetchOverviewResource(async () => page([{ id: 2, fileName: "file", fileSize: -1 }], 1, 4), resource("media")),
    { code: "INVALID_RESPONSE" });
});

test("file size formatting remains readable for small and large uploads", () => {
  assert.equal(formatFileSize(0), "0 B");
  assert.equal(formatFileSize(512), "512 B");
  assert.equal(formatFileSize(1536), "1.5 KB");
  assert.equal(formatFileSize(2 * 1024 ** 2), "2.0 MB");
  assert.equal(formatFileSize(1024 ** 3), "1.0 GB");
});
