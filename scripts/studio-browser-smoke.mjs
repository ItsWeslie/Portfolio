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
  let partialFailure = null, contentDenied = false, emptyContent = false;
  const datasets = {
    projects: { count: 12, items: [{ id: 1, title: "Portfolio" }] },
    technologies: { count: 24, items: [{ id: 2, name: "Java" }] },
    certifications: { count: 2, items: [
      { id: 10, name: "SAP Certified Associate", issuer: "SAP" },
      { id: 9, name: "Backend Development", issuer: "Example Academy" },
    ] },
    media: { count: 7, items: [
      { id: 15, fileName: "resume.pdf", fileSize: 2048 },
      { id: 14, fileName: "portrait.webp", fileSize: 1024 ** 2 },
      { id: 13, fileName: "architecture.png", fileSize: 8192 },
      { id: 12, fileName: "project-cover-with-a-very-long-file-name-to-test-the-layout.png", fileSize: 4096 },
    ] },
  };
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
    if (url.origin !== origin || !url.pathname.startsWith("/api/v1/admin/")) {
      unexpected.push(url.origin + url.pathname);
      return route.abort();
    }
    const endpoint = url.pathname.split("/").at(-1);
    const headers = await request.allHeaders();
    const current = /(?:^|;\s*)STUDIO_SESSION=([^;]+)/.exec(headers.cookie || "")?.[1];
    const isAdmin = Boolean(authenticated && authenticated === current);
    const authRequest = url.pathname.startsWith("/api/v1/admin/auth/");
    calls.push({ endpoint, method: request.method(), csrf: headers["x-csrf-token"], isAdmin, authRequest });
    if (!authRequest) {
      assert.ok(Object.hasOwn(datasets, endpoint), "Unexpected content endpoint: " + endpoint);
      assert.equal(request.method(), "GET");
      if (!isAdmin || contentDenied) return fail(route, 401, "UNAUTHORIZED");
      assert.equal(headers["x-csrf-token"], undefined);
      const size = ["projects", "technologies"].includes(endpoint) ? 1 : 4;
      assert.equal(url.searchParams.get("page"), "0");
      assert.equal(url.searchParams.get("size"), String(size));
      if (partialFailure?.endpoint === endpoint) return fail(route, partialFailure.status, "MOCK_FAILURE");
      const dataset = emptyContent ? { count: 0, items: [] } : datasets[endpoint];
      return json(route, 200, { page: 0, size, totalElements: dataset.count,
        totalPages: Math.ceil(dataset.count / size), items: dataset.items });
    }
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
  const dashboardHeading = page.getByRole("heading", { name: "Overview", exact: true });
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
  const waitTotals = async expected => {
    for (const [key, value] of Object.entries(expected)) {
      await page.waitForFunction(({ key, value }) =>
        document.querySelector('[data-testid="studio-total-' + key + '"]')?.textContent.trim() === String(value),
        { key, value });
    }
  };
  const totals = { projects: 12, technologies: 24, certifications: 2, media: 7 };
  const checkSessionNotStored = async () => {
    const browserData = await page.evaluate(() => JSON.stringify({ local: { ...localStorage }, session: { ...sessionStorage }, cookies: document.cookie }));
    for (const secret of [admin.email, password, "STUDIO_SESSION", "before-guest", "after-admin"]) assert.ok(!browserData.includes(secret));
  };

  // Direct links, the old lab parameter and protected routes must not reveal
  // authenticated content, or load the portfolio UI.
  for (const path of ["/studio", "/studio/login", "/studio/projects", "/studio?preview=parametric-wave", "/studio/dashboard", "/studio/media"]) {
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
  assert.deepEqual(calls.slice(start).filter(call => call.authRequest).map(call => call.endpoint), ["csrf", "login", "me", "csrf"]);
  assert.ok(calls.filter(call => call.authRequest).at(-1).isAdmin);
  await waitTotals(totals);
  assert.ok((await context.cookies()).some(item => item.name === "STUDIO_SESSION" && item.httpOnly && item.value === authenticated));
  await checkSessionNotStored();
  await page.getByText("resume.pdf", { exact: true }).waitFor();
  await page.getByText("SAP Certified Associate", { exact: true }).waitFor();
  await page.screenshot({ path: "wave-screenshots/studio-dashboard-dark.png" });
  await page.getByRole("button", { name: "Switch to light theme" }).click();
  await page.waitForFunction(() => document.documentElement.dataset.theme === "light");
  await page.screenshot({ path: "wave-screenshots/studio-dashboard-light.png" });

  // Desktop navigation, the collapsed preference, active links, and deep links.
  await page.getByRole("button", { name: "Collapse sidebar" }).click();
  await page.getByRole("button", { name: "Expand sidebar" }).waitFor();
  await page.reload();
  await waitDashboard();
  await page.getByRole("button", { name: "Expand sidebar" }).waitFor();
  await waitTotals(totals);
  await page.screenshot({ path: "wave-screenshots/studio-dashboard-collapsed.png" });
  const sidebar = page.getByRole("navigation", { name: "Studio navigation" });
  await sidebar.getByRole("link", { name: "Projects", exact: true }).click();
  await page.waitForURL(origin + "/studio/projects");
  await page.getByRole("heading", { name: "Projects", exact: true }).waitFor();
  assert.equal(await sidebar.getByRole("link", { name: "Projects", exact: true }).getAttribute("aria-current"), "page");
  await page.goto(origin + "/studio/media");
  await page.getByRole("heading", { name: "Media library", exact: true }).waitFor();
  await page.getByRole("link", { name: "Back to overview" }).click();
  await waitDashboard();
  await page.getByRole("button", { name: "Expand sidebar" }).click();
  await waitTotals(totals);

  // Errors in one endpoint must not convert every count to zero or retry
  // indefinitely when the session is still valid.
  partialFailure = { endpoint: "media", status: 403 };
  const beforeForbidden = calls.filter(call => call.endpoint === "media").length;
  await page.getByRole("button", { name: "Refresh", exact: true }).click();
  await page.getByRole("alert").filter({ hasText: "Some content could not be loaded." }).waitFor();
  await waitTotals({ projects: 12, technologies: 24, certifications: 2, media: "Unavailable" });
  assert.equal(calls.filter(call => call.endpoint === "media").length, beforeForbidden + 1);
  assert.equal(await dashboardHeading.count(), 1);
  partialFailure = null;
  emptyContent = true;
  await page.getByRole("button", { name: "Refresh", exact: true }).click();
  await waitTotals({ projects: 0, technologies: 0, certifications: 0, media: 0 });
  await page.getByText("No media files uploaded yet.", { exact: true }).waitFor();
  await page.getByText("No certifications added yet.", { exact: true }).waitFor();
  emptyContent = false;
  await page.getByRole("button", { name: "Refresh", exact: true }).click();
  await waitTotals(totals);

  // Responsive overview and accessible mobile navigation.
  for (const width of [768, 390, 320]) {
    await page.setViewportSize({ width, height: 700 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), "No overflow at " + width);
  }
  await page.screenshot({ path: "wave-screenshots/studio-dashboard-mobile.png", fullPage: true });
  await page.getByRole("button", { name: "Open navigation" }).click();
  const drawer = page.getByRole("dialog", { name: "Weslie Studio" });
  await drawer.waitFor();
  assert.ok(await drawer.evaluate(element => element.contains(document.activeElement)));
  await page.screenshot({ path: "wave-screenshots/studio-mobile-navigation.png" });
  await page.keyboard.press("Escape");
  await drawer.waitFor({ state: "hidden" });
  await page.getByRole("button", { name: "Open navigation" }).click();
  await drawer.getByRole("link", { name: "Education", exact: true }).click();
  await drawer.waitFor({ state: "hidden" });
  await page.waitForURL(origin + "/studio/education");
  await page.getByRole("heading", { name: "Education", exact: true }).waitFor();
  await page.getByRole("link", { name: "Back to overview" }).click();
  await page.setViewportSize({ width: 1440, height: 900 });
  await waitDashboard();
  await waitTotals(totals);

  // An unauthorized content response clears protected UI immediately.
  contentDenied = true;
  authenticated = null;
  await page.getByRole("button", { name: "Refresh", exact: true }).click();
  await waitLogin();
  await page.getByRole("alert").filter({ hasText: "Your session has expired." }).waitFor();
  contentDenied = false;
  await login();
  await waitDashboard();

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
  console.log("PASS: Studio authentication, CSRF rotation, protected live-shaped overview totals, empty/error states, partial 403, content 401, sidebar persistence, routes, responsive dialog, logout/retry, expiry, themes and mobile.");
} finally {
  await browser.close();
}
