import test from "node:test";
import assert from "node:assert/strict";
import { StudioApiError, createStudioClient } from "../src/services/studio/client.js";
import {
  MEDIA_MAX_BYTES, validateMediaMetadata, validateMediaFile, mediaSignatureMatches,
  parseMedia, mediaMatchesKind, listMedia, uploadMedia, getMediaBlob, deleteMedia,
  checkMediaStorage, cleanupMedia, mediaErrorMessage,
} from "../src/services/studio/media.js";

const pdf = new File(["%PDF-1.7\nfixture"], "resume.pdf", { type: "application/pdf" });
const stamp = "2026-12-22T00:00:00Z";
const record = (overrides = {}) => ({
  id: 7, fileName: pdf.name, contentType: pdf.type, fileSize: pdf.size,
  status: "READY", visibility: "PRIVATE", createdAt: stamp, updatedAt: stamp, ...overrides,
});
const page = (items, totalElements, index = 0, size = 10) => ({
  items, page: index, size, totalElements, totalPages: Math.ceil(totalElements / size),
});
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json" } });

test("file metadata validation enforces the backend default size and allowed extensions", () => {
  assert.equal(validateMediaMetadata({ name: "IMAGE.JPG", type: "image/jpeg", size: MEDIA_MAX_BYTES }), "jpg");
  assert.equal(validateMediaMetadata({ name: "resume.pdf", type: "", size: 1 }), "pdf");
  assert.equal(validateMediaMetadata({ name: "resume.pdf", type: "application/octet-stream", size: 1 }), "pdf");
  assert.throws(() => validateMediaMetadata(null), { code: "INVALID_FILE" });
  assert.throws(() => validateMediaMetadata({ name: "a.pdf", type: "application/pdf", size: 0 }), { code: "INVALID_FILE" });
  assert.throws(() => validateMediaMetadata({ name: "a.pdf", type: "application/pdf", size: MEDIA_MAX_BYTES + 1 }), { code: "FILE_TOO_LARGE" });
  for (const name of ["a.svg", "a.html", "a.exe", "a.docx"]) {
    assert.throws(() => validateMediaMetadata({ name, type: "", size: 1 }), { code: "UNSUPPORTED_FILE_TYPE" });
  }
  assert.throws(() => validateMediaMetadata({ name: "a.jpg", type: "text/html", size: 4 }), { code: "UNSUPPORTED_FILE_TYPE" });
});

test("reject path-like, hidden-character and misleading filenames", () => {
  for (const name of ["../file.pdf", "a/b.pdf", "a\\b.pdf", "a:b.pdf", ".hidden.pdf", "a..pdf", "a\u200b.pdf",
    "a\u0000.pdf", "____.pdf", "Ａ／b.pdf", "a".repeat(201) + ".pdf"]) {
    assert.throws(() => validateMediaMetadata({ name, type: "", size: 1 }), { code: "INVALID_FILE_NAME" });
  }
});

test("header checks match all six backend extensions and reject mismatched bytes", async () => {
  const bytes = text => new TextEncoder().encode(text);
  assert.equal(mediaSignatureMatches("jpg", Uint8Array.of(255, 216, 255, 1)), true);
  assert.equal(mediaSignatureMatches("jpeg", Uint8Array.of(255, 216, 255, 1)), true);
  assert.equal(mediaSignatureMatches("png", Uint8Array.of(137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82, 0, 0, 0, 1)), true);
  assert.equal(mediaSignatureMatches("gif", bytes("GIF89a1234567")), true);
  assert.equal(mediaSignatureMatches("webp", bytes("RIFF1234WEBPVP8X1234")), true);
  assert.equal(mediaSignatureMatches("pdf", bytes("%PDF-1.7\n")), true);
  assert.equal(mediaSignatureMatches("pdf", bytes("%PDF-9.7\n")), false);
  assert.equal(mediaSignatureMatches("png", bytes("not an image")), false);
  await validateMediaFile(pdf);
  await assert.rejects(validateMediaFile(new File(["<html>wrong</html>"], "bad.png", { type: "image/png" })), { code: "INVALID_FILE" });
});

test("parse metadata accepts canonical fields only and rejects invalid server responses", () => {
  assert.deepEqual(parseMedia({ ...record(), objectKey: "private", url: "ignored" }), record());
  for (const invalid of [null, record({ id: 0 }), record({ fileSize: -1 }), record({ contentType: "text/html" }),
    record({ fileName: "../resume.pdf" }), record({ contentType: "image/png" }), record({ status: "UNKNOWN" }),
    record({ visibility: "UNKNOWN" }), record({ updatedAt: "invalid date" })]) {
    assert.throws(() => parseMedia(invalid), { code: "INVALID_RESPONSE" });
  }
});

test("server pagination validates totals, duplicates and out-of-range empty pages", async () => {
  const signal = new AbortController().signal;
  const expected = record();
  assert.deepEqual(await listMedia(async (path, options) => {
    assert.equal(path, "/media");
    assert.deepEqual(options.query, { page: 1, size: 10 });
    assert.equal(options.signal, signal);
    return page([expected], 11, 1);
  }, 1, signal), page([expected], 11, 1));
  assert.deepEqual(await listMedia(async () => page([], 10, 1), 1), page([], 10, 1));
  for (const bad of [page([], 1), page([expected, expected], 2), { ...page([expected], 1), totalPages: 99 },
    page([record({ status: "INVALID" })], 1), { ...page([], 0), size: 2 }]) {
    await assert.rejects(listMedia(async () => bad), { code: "INVALID_RESPONSE" });
  }
});

test("upload uses the protected multipart endpoint with only the file part", async () => {
  const client = createStudioClient({ fetcher: async (url, options) => {
    assert.equal(url, "/api/v1/admin/media/uploads");
    assert.equal(options.method, "POST");
    assert.equal(options.credentials, "include");
    assert.equal(options.headers.get("X-CSRF-TOKEN"), "test-csrf");
    assert.equal(options.headers.has("Content-Type"), false);
    assert.deepEqual([...options.body.keys()], ["file"]);
    assert.equal(options.body.get("file").name, pdf.name);
    assert.equal(await options.body.get("file").text(), await pdf.text());
    return json(record(), 201);
  } });
  const request = (path, options) => client.request(path, { ...options, csrfToken: "test-csrf" });
  assert.deepEqual(await uploadMedia(request, pdf), record());
  await assert.rejects(uploadMedia(async () => record({ visibility: "PUBLIC" }), pdf), { code: "INVALID_RESPONSE" });
  await assert.rejects(uploadMedia(async () => record({ status: "PENDING" }), pdf), { code: "INVALID_RESPONSE" });
  await assert.rejects(uploadMedia(async () => assert.fail("invalid file must not be sent"), new File(["bogus"], "bad.pdf", { type: "application/pdf" })), { code: "INVALID_FILE" });
});

test("preview and download use only authenticated bytes with matching size, type and signature", async () => {
  const blob = await getMediaBlob(async (path, options) => {
    assert.equal(path, "/media/7/download");
    assert.equal(options.responseType, "blob");
    return pdf;
  }, record());
  assert.equal(await blob.text(), await pdf.text());
  for (const result of [null, new Blob(["wrong"], { type: "application/pdf" }),
    new Blob([pdf], { type: "text/html" }), new Blob(["x".repeat(pdf.size)], { type: pdf.type })]) {
    await assert.rejects(getMediaBlob(async () => result, record()), { code: "INVALID_RESPONSE" });
  }
  await assert.rejects(getMediaBlob(async () => assert.fail("pending is not downloadable"), record({ status: "PENDING" })), { code: "CONFLICT" });
});

test("explicit delete, storage check and bounded cleanup use exact API contracts", async () => {
  const calls = [];
  const request = async (path, options) => {
    calls.push([path, options.method, options.query]);
    if (path.endsWith("/storage/check")) return { provider: "vercel-blob", connected: true };
    if (path.endsWith("/cleanup")) return { attempted: 2, deleted: 1, failed: 1, items: [{ id: 1, deleted: true }, { id: 2, deleted: false }] };
    return null;
  };
  await deleteMedia(request, 7);
  assert.equal(await checkMediaStorage(request), "vercel-blob");
  assert.deepEqual(await cleanupMedia(request), { attempted: 2, deleted: 1, failed: 1 });
  assert.deepEqual(calls, [["/media/7", "DELETE", undefined], ["/media/storage/check", undefined, undefined], ["/media/cleanup", "POST", { limit: 10 }]]);
  await assert.rejects(deleteMedia(async () => ({ ok: true }), 7), { code: "INVALID_RESPONSE" });
  await assert.rejects(checkMediaStorage(async () => ({ provider: "vercel-blob", connected: false })), { code: "INVALID_RESPONSE" });
  await assert.rejects(cleanupMedia(async () => ({ attempted: 1, deleted: 2, failed: 0, items: [] })), { code: "INVALID_RESPONSE" });
});

test("reusable picker respects backend image, certificate and resume compatibility", () => {
  const image = record({ fileName: "portrait.png", contentType: "image/png" });
  for (const kind of ["certificate", "any"]) {
    assert.equal(mediaMatchesKind(image, kind), true);
    assert.equal(mediaMatchesKind(record(), kind), true);
  }
  assert.equal(mediaMatchesKind(image, "image"), true);
  assert.equal(mediaMatchesKind(record(), "image"), false);
  assert.equal(mediaMatchesKind(record(), "resume"), true);
  assert.equal(mediaMatchesKind(image, "resume"), false);
  assert.equal(mediaMatchesKind(record({ status: "FAILED" }), "any"), false);
  assert.equal(mediaMatchesKind(image, "unknown"), false);
});

test("errors preserve actionable fixed messages without leaking raw server internals", () => {
  assert.match(mediaErrorMessage(new StudioApiError(409, "CONFLICT", "secret"), "delete"), /referenced/);
  assert.match(mediaErrorMessage(new StudioApiError(0, "TIMEOUT", "secret"), "upload"), /could not be confirmed/);
  assert.match(mediaErrorMessage(new StudioApiError(503, "STORAGE_NOT_CONFIGURED", "secret"), "check"), /not configured/);
  assert.doesNotMatch(mediaErrorMessage(new StudioApiError(500, "INTERNAL_SERVER_ERROR", "secret"), "download"), /secret/);
});

test("a missing upload API is not reported as a deleted file", async () => {
  for (const response of [
    json({ status: 404, code: "NOT_FOUND", message: "Resource not found" }, 404),
    new Response("Not found", { status: 404 }),
  ]) {
    const client = createStudioClient({ fetcher: async () => response });
    const request = (path, options) => client.request(path, { ...options, csrfToken: "test-csrf" });
    await assert.rejects(uploadMedia(request, pdf), error => {
      assert.match(mediaErrorMessage(error, "upload"), /upload API returned 404/);
      assert.doesNotMatch(mediaErrorMessage(error, "upload"), /file no longer exists/);
      return true;
    });
  }
  const notFound = new StudioApiError(404, "NOT_FOUND", "Resource not found");
  assert.match(mediaErrorMessage(notFound, "check"), /storage check API/);
  assert.match(mediaErrorMessage(notFound, "list"), /media library API/);
  assert.match(mediaErrorMessage(notFound, "cleanup"), /cleanup API/);
  assert.match(mediaErrorMessage(notFound, "download"), /file no longer exists/);
  assert.match(mediaErrorMessage(notFound, "delete"), /file no longer exists/);
});
