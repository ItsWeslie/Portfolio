import test from "node:test";
import assert from "node:assert/strict";
import { isStudioPath } from "../src/pages/studio/routing.js";
import { resolveStudioApiBase, STUDIO_API_PATH } from "../src/services/studio/config.js";
import { createStudioClient, StudioApiError } from "../src/services/studio/client.js";
import { createStudioAuth } from "../src/services/studio/auth.js";

const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { "Content-Type": "application/json" },
});

test("Studio routing matches only its dedicated path", () => {
  for (const path of ["/studio", "/studio/", "/studio/login", "/studio/projects"]) assert.equal(isStudioPath(path), true);
  for (const path of ["/", "/studio-other", "/studios", "/project/studio"]) assert.equal(isStudioPath(path), false);
});

test("Studio resolves a same-origin base or an explicit HTTPS admin API", () => {
  assert.equal(resolveStudioApiBase(), STUDIO_API_PATH);
  assert.equal(resolveStudioApiBase(STUDIO_API_PATH + "/"), STUDIO_API_PATH);
  assert.equal(resolveStudioApiBase("https://backend.example.org/api/v1/admin/"), "https://backend.example.org/api/v1/admin");
  for (const base of ["//other.example.org/api/v1/admin", "http://backend.example.org/api/v1/admin",
    "https://user:password@backend.example.org/api/v1/admin", "https://backend.example.org/api/v1",
    "https://backend.example.org/api/v1/admin?x=1", "https://backend.example.org/api/v1/admin#x"]) {
    assert.throws(() => resolveStudioApiBase(base));
  }
});

test("Studio reads use session cookies, safe request options and encoded pagination", async () => {
  const controller = new AbortController();
  const client = createStudioClient({ fetcher: async (url, options) => {
    assert.equal(url, "/api/v1/admin/projects?page=0&size=10&query=a+b%26c");
    assert.equal(options.method, "GET");
    assert.equal(options.credentials, "include");
    assert.equal(options.cache, "no-store");
    assert.equal(options.redirect, "error");
    assert.equal(options.signal, controller.signal);
    assert.equal(options.headers.get("Accept"), "application/json");
    assert.equal(options.headers.get("X-CSRF-TOKEN"), null);
    return json({ items: [], totalElements: 0 });
  } });
  assert.deepEqual(await client.request("/projects", {
    query: { page: 0, size: 10, query: "a b&c", omitted: null },
    signal: controller.signal,
  }), { items: [], totalElements: 0 });
});

test("mutations without CSRF and unsafe paths fail before fetch", async () => {
  const client = createStudioClient({ fetcher: async () => assert.fail("must not fetch") });
  await assert.rejects(client.request("/projects", { method: "POST", body: {} }), /CSRF token/);
  for (const path of ["https://other.example.org", "//other.example.org", "/../public", "/%2e%2e/public", "/projects?x=1"]) {
    await assert.rejects(client.request(path), /Invalid Studio API path/);
  }
});

test("JSON mutations send CSRF and the caller's payload without storing credentials", async () => {
  const client = createStudioClient({ fetcher: async (url, options) => {
    assert.equal(url, "/api/v1/admin/projects/2");
    assert.equal(options.method, "PUT");
    assert.equal(options.headers.get("X-CSRF-TOKEN"), "session-token");
    assert.equal(options.headers.get("Content-Type"), "application/json");
    assert.deepEqual(JSON.parse(options.body), { title: "Draft" });
    return json({ id: 2, title: "Draft" });
  } });
  assert.deepEqual(await client.request("/projects/2", {
    method: "PUT", csrfToken: "session-token", body: { title: "Draft" },
  }), { id: 2, title: "Draft" });
});

test("multipart uploads leave the boundary to the browser", async () => {
  const body = new FormData();
  body.append("file", new Blob(["%PDF-1.7"], { type: "application/pdf" }), "resume.pdf");
  const client = createStudioClient({ fetcher: async (url, options) => {
    assert.equal(url, "/api/v1/admin/media/uploads");
    assert.equal(options.body, body);
    assert.equal(options.headers.has("Content-Type"), false);
    assert.equal(options.headers.get("X-CSRF-TOKEN"), "csrf");
    return json({ id: 9, status: "READY" }, 201);
  } });
  assert.equal((await client.request("/media/uploads", { method: "POST", body, csrfToken: "csrf" })).id, 9);
});

test("JSON API failures preserve standardized error details", async () => {
  const client = createStudioClient({ fetcher: async () => json({
    status: 409, code: "CONFLICT", message: "Media is referenced.",
    fieldErrors: [{ field: "imageId", message: "Invalid" }], requestId: "request-123",
  }, 409) });
  await assert.rejects(client.request("/media/9", { method: "DELETE", csrfToken: "token" }), error => {
    assert.ok(error instanceof StudioApiError);
    assert.equal(error.status, 409);
    assert.equal(error.code, "CONFLICT");
    assert.equal(error.requestId, "request-123");
    assert.equal(error.fieldErrors[0].field, "imageId");
    return true;
  });
});

test("HTML, malformed JSON, and network failures have safe error states", async () => {
  const html = () => new Response("<html>proxy internals</html>", { headers: { "Content-Type": "text/html" } });
  const client = createStudioClient({ fetcher: async () => html() });
  await assert.rejects(client.request("/projects"), { code: "INVALID_RESPONSE" });
  const broken = createStudioClient({ fetcher: async () => new Response("not json", { headers: { "Content-Type": "application/json" } }) });
  await assert.rejects(broken.request("/projects"), { code: "INVALID_RESPONSE" });
  const upstream = createStudioClient({ fetcher: async () => new Response("<html>secret</html>", { status: 502 }) });
  await assert.rejects(upstream.request("/projects"), error => error.status === 502 && !error.message.includes("secret"));
  const offline = createStudioClient({ fetcher: async () => { throw new TypeError("internal network error"); } });
  await assert.rejects(offline.request("/projects"), { code: "NETWORK_ERROR" });
  const abort = new DOMException("aborted", "AbortError");
  const aborted = createStudioClient({ fetcher: async () => { throw abort; } });
  await assert.rejects(aborted.request("/projects"), error => error === abort);
});

test("downloads accept supported files and no-content requests return null", async () => {
  const client = createStudioClient({ fetcher: async () => new Response("%PDF-1.7", {
    headers: { "Content-Type": "application/pdf" },
  }) });
  const blob = await client.request("/media/1/download", { responseType: "blob" });
  assert.equal(await blob.text(), "%PDF-1.7");
  const html = createStudioClient({ fetcher: async () => new Response("<html>", { headers: { "Content-Type": "text/html" } }) });
  await assert.rejects(html.request("/media/1/download", { responseType: "blob" }), { code: "INVALID_RESPONSE" });
  const deleted = createStudioClient({ fetcher: async () => new Response(null, { status: 204 }) });
  assert.equal(await deleted.request("/media/1", { method: "DELETE", csrfToken: "token" }), null);
});

test("Auth service matches the backend CSRF, login, me and logout contracts", async () => {
  const calls = [];
  const auth = createStudioAuth(createStudioClient({ fetcher: async (url, options) => {
    calls.push([url, options.method, options.headers.get("X-CSRF-TOKEN")]);
    if (url.endsWith("/csrf")) return json({ headerName: "X-CSRF-TOKEN", token: "fresh" });
    if (url.endsWith("/login")) assert.deepEqual(JSON.parse(options.body), { email: "admin@example.org", password: "test-only" });
    if (url.endsWith("/logout")) return new Response(null, { status: 204 });
    return json({ email: "admin@example.org", role: "ADMIN" });
  } }));
  const token = await auth.csrf();
  assert.equal(token, "fresh");
  assert.equal((await auth.login({ email: "admin@example.org", password: "test-only" }, token)).role, "ADMIN");
  assert.equal((await auth.me()).email, "admin@example.org");
  assert.equal(await auth.logout("rotated"), null);
  assert.deepEqual(calls, [
    ["/api/v1/admin/auth/csrf", "GET", null],
    ["/api/v1/admin/auth/login", "POST", "fresh"],
    ["/api/v1/admin/auth/me", "GET", null],
    ["/api/v1/admin/auth/logout", "POST", "rotated"],
  ]);
});

test("unexpected role and CSRF header fail closed", async () => {
  const nonAdmin = createStudioAuth(createStudioClient({ fetcher: async () => json({ email: "user@example.org", role: "USER" }) }));
  await assert.rejects(nonAdmin.me(), { code: "INVALID_RESPONSE" });
  const csrf = createStudioAuth(createStudioClient({ fetcher: async () => json({ headerName: "Authorization", token: "test" }) }));
  await assert.rejects(csrf.csrf(), { code: "INVALID_RESPONSE" });
});
