import assert from "node:assert/strict";
import { mkdir } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import process from "node:process";

const { chromium } = await import(pathToFileURL(process.env.PLAYWRIGHT_MODULE).href);
const origin = "http://127.0.0.1:4173";
const browser = await chromium.launch({ headless: true });
try {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" });
  const page = await context.newPage();
  const calls = [], unexpected = [], errors = [];
  const admin = { email: "admin@example.org", role: "ADMIN" };
  const password = "test-only-password";
  let anonymous = null, authenticated = null, sequence = 0;
  let offline = false, logoutOffline = false, rateLimited = false, role = "ADMIN", loseCookie = false, forbidden = false;
  const cookie = (value, maxAge = "") => "STUDIO_SESSION=" + value + "; Path=/; HttpOnly; SameSite=Lax" + maxAge;
  const json = (route, status, data, setCookie) => route.fulfill({
    status, contentType: "application/json", body: JSON.stringify(data),
    ...(setCookie ? { headers: { "Set-Cookie": setCookie } } : {}),
  });
  const fail = (route, status, code) => json(route, status, { status, code, message: "Mock error" });
  page.on("pageerror", error => errors.push(error.message));

  await context.route("**/*", async route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin === origin && !url.pathname.startsWith("/api/")) return route.continue();
    if (url.origin !== origin || !url.pathname.startsWith("/api/v1/admin/auth/")) {
      unexpected.push(url.origin + url.pathname);
      return route.abort();
    }
    const endpoint = url.pathname.split("/").at(-1);
    const headers = await request.allHeaders();
    const current = /(?:^|;\s*)STUDIO_SESSION=([^;]+)/.exec(headers.cookie || "")?.[1];
    const isAdmin = Boolean(authenticated && authenticated === current);
    calls.push({ endpoint, method: request.method(), csrf: headers["x-csrf-token"], isAdmin });
    if (offline) return route.abort();
    if (endpoint === "me") {
      if (forbidden) return fail(route, 403, "FORBIDDEN");
      if (!isAdmin) return fail(route, 401, "UNAUTHORIZED");
      return json(route, 200, { ...admin, role });
    }
    if (endpoint === "csrf") {
      if (isAdmin) return json(route, 200, { headerName: "X-CSRF-TOKEN", token: "after-" + authenticated });
      if (!anonymous || anonymous !== current) anonymous = "guest-" + (++sequence);
      return json(route, 200, { headerName: "X-CSRF-TOKEN", token: "before-" + anonymous }, cookie(anonymous));
    }
    if (endpoint === "login") {
      assert.equal(request.method(), "POST");
      assert.equal(headers["x-csrf-token"], isAdmin ? "after-" + authenticated : "before-" + anonymous);
      assert.equal(current, isAdmin ? authenticated : anonymous);
      if (rateLimited) return fail(route, 429, "TOO_MANY_REQUESTS");
      const body = request.postDataJSON();
      if (body.email !== admin.email || body.password !== password) return fail(route, 401, "INVALID_CREDENTIALS");
      authenticated = "admin-" + (++sequence);
      anonymous = null;
      return json(route, 200, admin, loseCookie ? undefined : cookie(authenticated));
    }
    if (endpoint === "logout") {
      assert.equal(request.method(), "POST");
      if (logoutOffline) return route.abort();
      if (!isAdmin) return fail(route, 403, "FORBIDDEN");
      assert.equal(headers["x-csrf-token"], "after-" + authenticated);
      authenticated = null;
      return route.fulfill({ status: 204, headers: { "Set-Cookie": cookie("", "; Max-Age=0") } });
    }
    unexpected.push(url.pathname);
    return route.abort();
  });

  const loginHeading = page.getByRole("heading", { name: "Welcome back." });
  const dashboardHeading = page.getByRole("heading", { name: "Studio dashboard" });
  const waitLogin = async () => {
    await page.waitForURL(origin + "/studio/login");
    await loginHeading.waitFor();
  };
  const login = async (value = password) => {
    await page.getByLabel("Email address").fill(admin.email);
    await page.getByLabel("Password", { exact: true }).fill(value);
    await page.getByRole("button", { name: "Sign in", exact: true }).click();
  };
  const waitDashboard = async () => {
    await page.waitForURL(origin + "/studio/dashboard");
    await dashboardHeading.waitFor();
    assert.equal(await page.getByText(admin.email, { exact: true }).count(), 1);
  };
  const checkSessionNotStored = async () => {
    const browserData = await page.evaluate(() => JSON.stringify({ local: { ...localStorage }, session: { ...sessionStorage }, cookies: document.cookie }));
    for (const secret of [admin.email, password, "STUDIO_SESSION", "before-guest", "after-admin"]) assert.ok(!browserData.includes(secret));
  };

  // Direct links, the old lab parameter and protected routes must not reveal
  // authenticated content, or load the portfolio UI.
  for (const path of ["/studio", "/studio/login", "/studio/projects", "/studio?preview=parametric-wave", "/studio/dashboard"]) {
    await page.goto(origin + path);
    await waitLogin();
    assert.equal(await dashboardHeading.count(), 0);
    assert.equal(await page.title(), "Weslie Studio | Admin");
    assert.match(await page.locator('meta[name="robots"]').getAttribute("content"), /noindex/);
    assert.equal(await page.locator("#portfolio-structured-data").count(), 0);
    assert.equal(await page.locator(".sw-shell, .portfolio-loader, .wes-float, .dev-ticker").count(), 0);
  }
  assert.ok(calls.every(call => call.endpoint === "me"));
  await page.getByRole("button", { name: "Switch to light theme" }).click();
  await page.waitForFunction(() => document.documentElement.dataset.theme === "light");
  await page.reload();
  await waitLogin();
  assert.equal(await page.locator("html").getAttribute("data-theme"), "light");
  await page.setViewportSize({ width: 320, height: 640 });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await mkdir("wave-screenshots", { recursive: true });
  await page.screenshot({ path: "wave-screenshots/studio-login-mobile.png" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.screenshot({ path: "wave-screenshots/studio-login-desktop.png" });
  await page.getByRole("button", { name: "Switch to dark theme" }).click();
  await page.waitForFunction(() => document.documentElement.dataset.theme === "dark");
  await page.screenshot({ path: "wave-screenshots/studio-login-dark.png" });

  await page.getByLabel("Password", { exact: true }).fill("test");
  await page.getByRole("button", { name: "Show password" }).click();
  assert.equal(await page.getByLabel("Password", { exact: true }).getAttribute("type"), "text");
  await page.getByRole("button", { name: "Hide password" }).click();
  assert.equal(await page.getByLabel("Password", { exact: true }).getAttribute("type"), "password");
  await login("wrong-password");
  await page.getByRole("alert").filter({ hasText: "Incorrect email or password." }).waitFor();
  assert.equal(await page.getByLabel("Password", { exact: true }).inputValue(), "");
  rateLimited = true;
  await login();
  await page.getByRole("alert").filter({ hasText: "Too many sign-in attempts." }).waitFor();
  rateLimited = false;

  loseCookie = true;
  await login();
  await page.getByRole("alert").filter({ hasText: "Sign-in could not establish a session." }).waitFor();
  loseCookie = false;
  const start = calls.length;
  await login();
  await waitDashboard();
  assert.deepEqual(calls.slice(start).map(call => call.endpoint), ["csrf", "login", "me", "csrf"]);
  assert.ok(calls.at(-1).isAdmin);
  assert.ok((await context.cookies()).some(item => item.name === "STUDIO_SESSION" && item.httpOnly && item.value === authenticated));
  await checkSessionNotStored();
  await page.screenshot({ path: "wave-screenshots/studio-authenticated.png" });

  await page.reload();
  await waitDashboard();
  await page.goto(origin + "/studio/login");
  await waitDashboard();

  // Logout errors lock content without claiming that the server logged out.
  logoutOffline = true;
  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await page.getByRole("heading", { name: "Sign-out incomplete" }).waitFor();
  assert.equal(await dashboardHeading.count(), 0);
  assert.ok(authenticated);
  logoutOffline = false;
  await page.getByRole("button", { name: "Retry sign out" }).click();
  await waitLogin();
  await page.getByRole("status").filter({ hasText: "You have signed out." }).waitFor();
  assert.equal(authenticated, null);
  assert.equal((await context.cookies()).some(item => item.name === "STUDIO_SESSION"), false);
  await page.goto(origin + "/studio/dashboard");
  await waitLogin();

  // Session expiry while away from the tab causes a new login requirement.
  await login();
  await waitDashboard();
  authenticated = null;
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await waitLogin();
  await page.getByRole("alert").filter({ hasText: "Your session has expired." }).waitFor();
  assert.equal(await dashboardHeading.count(), 0);

  // Disabled admin access and malformed/non-admin responses fail closed.
  await login();
  await waitDashboard();
  forbidden = true;
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await waitLogin();
  forbidden = false;
  role = "USER";
  await page.goto(origin + "/studio/dashboard");
  await page.getByRole("heading", { name: "Session unavailable" }).waitFor();
  assert.equal(await dashboardHeading.count(), 0);
  role = "ADMIN";
  offline = true;
  await page.getByRole("button", { name: "Retry session check" }).click();
  await page.getByRole("heading", { name: "Session unavailable" }).waitFor();
  offline = false;
  await page.getByRole("button", { name: "Retry session check" }).click();
  await waitDashboard();

  await page.getByRole("button", { name: "Sign out", exact: true }).click();
  await waitLogin();
  await checkSessionNotStored();
  await page.getByRole("link", { name: "Back to portfolio" }).click();
  await page.waitForURL(origin + "/");
  await page.locator(".sw-shell").waitFor();
  assert.deepEqual(unexpected, []);
  assert.deepEqual(errors, []);
  console.log("PASS: Studio login, actual HttpOnly mock cookies, CSRF rotation, invalid credentials, rate limiting, missing cookie, reload, logout/retry, expiry, role enforcement, offline recovery, themes and mobile.");
} finally {
  await browser.close();
}
