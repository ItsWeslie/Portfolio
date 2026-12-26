import test from "node:test";
import assert from "node:assert/strict";
import { StudioApiError, createStudioClient } from "../src/services/studio/client.js";
import { createStudioAuth } from "../src/services/studio/auth.js";
import { restoreSession, signIn, signOut, validateCredentials, loginErrorMessage } from "../src/services/studio/session.js";

const admin = { email: "admin@example.org", role: "ADMIN" };
const credentials = { email: admin.email, password: "test-password" };
const denied = status => new StudioApiError(status, status === 401 ? "UNAUTHORIZED" : "FORBIDDEN", "Denied");
const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { "Content-Type": "application/json" },
});

test("restore checks the admin before loading CSRF and returns verified in-memory session", async () => {
  const calls = [];
  const signal = new AbortController().signal;
  const session = await restoreSession({
    async me(value) { assert.equal(value, signal); calls.push("me"); return admin; },
    async csrf(value) { assert.equal(value, signal); calls.push("csrf"); return "session-token"; },
  }, signal);
  assert.deepEqual(session, { admin, csrfToken: "session-token" });
  assert.deepEqual(calls, ["me", "csrf"]);
});

test("missing or revoked sessions are guests without allocating a new CSRF token", async () => {
  for (const status of [401, 403]) {
    assert.equal(await restoreSession({
      async me() { throw denied(status); },
      async csrf() { assert.fail("no csrf allocation for guests"); },
    }), null);
  }
});

test("a network error or invalid admin response does not become a signed-in session", async () => {
  for (const error of [new StudioApiError(0, "NETWORK_ERROR", "offline"),
    new StudioApiError(200, "INVALID_RESPONSE", "not an admin")]) {
    await assert.rejects(restoreSession({ async me() { throw error; } }), value => value === error);
  }
  const csrfError = new Error("csrf failure");
  await assert.rejects(restoreSession({ async me() { return admin; }, async csrf() { throw csrfError; } }),
    error => error === csrfError);
});

test("login uses the pre-auth CSRF, verifies the cookie via me, and returns only the rotated CSRF", async () => {
  let isSignedIn = false;
  const calls = [];
  const auth = createStudioAuth(createStudioClient({ fetcher: async (path, options) => {
    calls.push(path.split("/").at(-1));
    if (path.endsWith("/csrf")) return json({ headerName: "X-CSRF-TOKEN", token: isSignedIn ? "rotated" : "before" });
    if (path.endsWith("/login")) {
      assert.equal(options.credentials, "include");
      assert.equal(options.headers.get("X-CSRF-TOKEN"), "before");
      assert.deepEqual(JSON.parse(options.body), credentials);
      isSignedIn = true;
      return json(admin);
    }
    assert.equal(isSignedIn, true);
    return json(admin);
  } }));
  assert.deepEqual(await signIn(auth, credentials), { admin, csrfToken: "rotated" });
  assert.deepEqual(calls, ["csrf", "login", "me", "csrf"]);
});

test("login rejects invalid credentials without verifying or retrying the mutation", async () => {
  const error = new StudioApiError(401, "INVALID_CREDENTIALS", "Denied");
  let attempts = 0;
  await assert.rejects(signIn({
    async csrf() { return "token"; },
    async login() { attempts++; throw error; },
    async me() { assert.fail("do not verify failed login"); },
  }, credentials), value => value === error);
  assert.equal(attempts, 1);
});

test("a successful login response alone is not sufficient without a verified session cookie", async () => {
  await assert.rejects(signIn({
    async csrf() { return "token"; },
    async login() { return admin; },
    async me() { throw denied(401); },
  }, credentials), { code: "SESSION_NOT_ESTABLISHED" });
  await assert.rejects(signIn({
    async csrf() { return "token"; },
    async login() { return admin; },
    async me() { throw new Error("offline"); },
  }, credentials), { code: "SESSION_VERIFICATION_FAILED" });
});

test("logout uses a newly fetched token and does not need a guest CSRF token after logout", async () => {
  const calls = [];
  await signOut({
    async csrf() { calls.push("csrf"); return "fresh"; },
    async logout(token) { calls.push("logout"); assert.equal(token, "fresh"); },
    async me() { assert.fail("confirmed logout"); },
  });
  assert.deepEqual(calls, ["csrf", "logout"]);
});

test("denied logout may be treated as signed out only if me confirms denial", async () => {
  const error = denied(403);
  const auth = { async csrf() { return "token"; }, async logout() { throw error; } };
  await signOut({ ...auth, async me() { throw denied(401); } });
  await assert.rejects(signOut({ ...auth, async me() { return admin; } }), value => value === error);
  const offline = new StudioApiError(0, "NETWORK_ERROR", "offline");
  await assert.rejects(signOut({ ...auth, async me() { throw offline; } }), value => value === offline);
  await assert.rejects(signOut({ ...auth, async logout() { throw offline; } }), value => value === offline);
});

test("logout requires the backend no-content response", async () => {
  const auth = createStudioAuth(createStudioClient({ fetcher: async () => json({ ok: true }) }));
  await assert.rejects(auth.logout("fresh"), { code: "INVALID_RESPONSE" });
});

test("login validation matches backend size and nonblank password rules", () => {
  assert.equal(validateCredentials(" admin@example.org ", " password "), "");
  assert.equal(validateCredentials(admin.email, "a".repeat(72)), "");
  assert.notEqual(validateCredentials(admin.email, "é".repeat(37)), "");
  assert.notEqual(validateCredentials(admin.email, " "), "");
  assert.notEqual(validateCredentials("bad-email", "password"), "");
  assert.notEqual(validateCredentials("a".repeat(250) + "@example.org", "password"), "");
});

test("login errors use fixed user-facing text without exposing arbitrary backend messages", () => {
  assert.match(loginErrorMessage(new StudioApiError(401, "INVALID_CREDENTIALS", "sensitive")), /Incorrect/);
  assert.match(loginErrorMessage(new StudioApiError(429, "TOO_MANY_REQUESTS", "sensitive")), /Too many/);
  assert.match(loginErrorMessage(denied(403)), /expired or was denied/);
  assert.match(loginErrorMessage(new StudioApiError(401, "SESSION_NOT_ESTABLISHED", "sensitive")), /cookie/);
  assert.doesNotMatch(loginErrorMessage(new StudioApiError(500, "SERVER_ERROR", "sensitive")), /sensitive/);
});
