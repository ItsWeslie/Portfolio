import assert from "node:assert/strict";
import { mkdir, readFile } from "node:fs/promises";
import { Buffer } from "node:buffer";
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
  let failUpload = false, missingUpload = false, storageOffline = false;
  const pngBytes = Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAPAAAACgCAIAAAC9uXYyAAAFEklEQVR4nO3du20UURSA4WOLAgid0gCRCyAlsuQGaIDEkSMiR0TU4AaQiFwDEiUgOV0yl0AwaDzMzs7Onfs6j/+LCEAa7v11dPZhuPjz+6cAXlz2fgCgJIKGKwQNVwgarhA0XCFouELQcIWg4QpBw5U3vR8AaX79+Jb6R65v7mo8iU4XfPSt1o52t/NaOUHrUjXiUzzFTdAqdOn4mIOyCbonJR0fs1t2WtBvr97Ve5QcL4fn3o+QQG3Hx8yVzbscTRlKeTA8sKGsCboFcx3PjM+vv2yCrst6yjP6BzZB1+Is5SnNWfPRdxWOax7p/DsyoQvTec2VKBzVBF1MqJSnVGXNylFG2JpHSk6AoAtQcpfdaTgHVo4sGq5Qle7rBxN6P2o+pePJEPRO1Lyu1/mwciQj5Y26rB9M6DTUnKrxiRF0Amrep+W5EfRW1Jyj2ekR9CbUnK/NGRL0edRcSoOTJOgzqLms2udJ0GuouYaqp0rQJ1FzPfXOlqCXUXNtlU6YoOEKQS9gPLdR45wJeo6aWyp+2gT9H2pur+yZEzRcIehXjOdeCp48Qf9DzX2VOn+CFqFmHYrcAkHDFYJmPCuSfxcEDVeiB8141ibzRkIHTc065dxL6KDhT9ygGc+a7b6duEHDpaBBM57123dHQYOGVwQNVyIGzb5hxY6bihg0HAsXNOPZltT7Chc0fCNouBIraPYNi5JuLVbQcI+g4UqgoNk37Np+d2n/C9bL4Tn9YYB2Ak1oRBAlaPYN6zbeYJSgEQRBwxWChishgmaB9mHLPYYIGnEQNFwhaLhC0HCFoOEKQcMV/0Hznp0nZ2/Tf9AIhaDhCkHDFYKGKwQNVwgarhA0XCFouELQcIWg4crlw+1972cAirkUkYfbe7KGD68rB1nDgfk/BTY2/eX71+YPA+Q6+aKQgQ2LzrzLQdaw5eLz+w8bf6vdJYTv+LtxfXO3/hsS3odmWkO/tH8fWnjVCN32f1LIwIZCuR99kzVUKfNdDrKGEsk79ArWa3SX8LZdKlVZ886dA2ffs5OqXx9lD0F71b8PTdZoqdEX/MkabVTcoVd0Wa9Zo03bskBLrx/BYmCjkp4/U0jWKK7PynGszRLC1mHUxn1D9PzUN9MaRZT8pDAfnzUik5aVY1GNrNk6zNm+b4ielWMRewhSqQ56QNbYTvXKsSh/D2HrMCRp3xATE3qGgY0V9ib01O5pzZA2IXU8i8UJPcW0xoztoAdkjZHtlWPRxj2ErUO5HfuG+JjQMwzsyBxO6Kn1ac2QVmvfeBaXE3qKaR2N8wk9tTitGdIK7R7PEiro0axsmlYlp2Zxv3IsYg9xLOKEnhqmNUNaiczxLNq+4N/eMKo/frrq/SAoI3rQg6fHw/ALyu4ofzxLzB16xdPjYYwbLRWpWQh6EVk3VqpmIegVZG0RQZ9B1rUVHM/Ci8KNeNVYSdmahQmdioFdUPGahaD3IWu1CHo/ss5RYzwLQecj6x0q1Sy8KCyFV43b1atZmNDFMbDXVa1ZCLoSsl5Uu2Yh6KrIeqpBzcIO3QDrtbSqWZjQLYUd2M1qFoJuL1rWLWsWVo5ehqZ9LyGNUx4woXtyPK271CxMaA38vWrsVbMQtCoO9pCOKQ9YOdSxu4d0r1kIWi1zWWuoWVg5lDOxhChJeUDQBqh91agq5QErhyWq9hCFNQsT2qLue4jOlAcEbVWXrDWnPCBo29qs1/o7HhG0E5UGtqGUB38BToHtIa9WN/AAAAAASUVORK5CYII=", "base64");
  const pdfBytes = (() => {
    const stream = "BT /F1 18 Tf 40 100 Td (Studio test document) Tj ET";
    const objects = [
      "<< /Type /Catalog /Pages 2 0 R >>",
      "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
      "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 180] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
      "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>",
      "<< /Length " + stream.length + " >>\nstream\n" + stream + "\nendstream",
    ];
    let result = "%PDF-1.4\n";
    const offsets = objects.map((object, index) => {
      const offset = result.length;
      result += (index + 1) + " 0 obj\n" + object + "\nendobj\n";
      return offset;
    });
    const xref = result.length;
    result += "xref\n0 6\n0000000000 65535 f \n" + offsets.map(offset => String(offset).padStart(10, "0") + " 00000 n \n").join("") +
      "trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n" + xref + "\n%%EOF\n";
    return Buffer.from(result);
  })();
  const stamp = "2026-12-20T00:00:00Z";
  const asset = (id, fileName, contentType, fileSize, status = "READY") => ({
    id, fileName, contentType, fileSize, status, visibility: "PRIVATE", createdAt: stamp, updatedAt: stamp,
  });
  let mediaSequence = 15;
  let mediaItems = [
    asset(15, "resume.pdf", "application/pdf", pdfBytes.length),
    asset(14, "portrait.webp", "image/webp", 1024 ** 2),
    asset(13, "architecture.png", "image/png", pngBytes.length),
    asset(12, "project-cover-with-a-very-long-file-name-to-test-the-layout.png", "image/png", 4096),
    asset(11, "pending.png", "image/png", 1000, "PENDING"),
    asset(10, "failed.png", "image/png", 2000, "FAILED"),
    ...Array.from({ length: 6 }, (_, index) => asset(9 - index, "image-" + (9 - index) + ".png", "image/png", pngBytes.length)),
  ];
  const mediaBytes = new Map([[15, pdfBytes], [13, pngBytes], ...Array.from({ length: 6 }, (_, index) => [9 - index, pngBytes])]);
  const catalogCommon = (id, displayOrder) => ({ id, displayOrder, createdAt: stamp, updatedAt: stamp });
  const categories = [
    { ...catalogCommon(1, 1), name: "Backend" },
    { ...catalogCommon(2, 2), name: "Frontend" },
  ];
  const technologies = Array.from({ length: 24 }, (_, i) => ({
    ...catalogCommon(i + 1, i + 1), name: i === 0 ? "Java" : i === 1 ? "React" : "Technology " + (i + 1),
    categoryId: i % 2 + 1, iconKey: i === 0 ? "java" : null,
  }));
  const projects = Array.from({ length: 12 }, (_, i) => ({
    ...catalogCommon(i + 1, i + 1), title: i === 0 ? "Published portfolio" : "Project " + (i + 1),
    slug: "project-" + (i + 1), description: "Sample portfolio project.", githubUrl: null, liveUrl: null,
    imageId: null, technologyIds: [1], status: i === 0 ? "PUBLISHED" : "DRAFT",
  }));
  const catalog = { "technology-categories": categories, technologies, projects };
  let catalogSequence = 100;
  const datasets = {
    certifications: { count: 2, items: [
      { id: 10, name: "SAP Certified Associate", issuer: "SAP" },
      { id: 9, name: "Backend Development", issuer: "Example Academy" },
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
      const contentPath = url.pathname.slice("/api/v1/admin/".length);
      if (!isAdmin || contentDenied) return fail(route, 401, "UNAUTHORIZED");
      if (request.method() === "GET") assert.equal(headers["x-csrf-token"], undefined);
      else assert.equal(headers["x-csrf-token"], "after-" + authenticated);
      if (contentPath === "media/storage/check") {
        assert.equal(request.method(), "GET");
        return storageOffline ? fail(route, 503, "STORAGE_NOT_CONFIGURED") : json(route, 200, { provider: "vercel-blob", connected: true });
      }
      if (contentPath === "media/uploads") {
        assert.equal(request.method(), "POST");
        assert.match(headers["content-type"], /^multipart\/form-data; boundary=/i);
        const form = await new Response(request.postDataBuffer(), { headers: { "Content-Type": headers["content-type"] } }).formData();
        assert.deepEqual([...form.keys()], ["file"]);
        const file = form.get("file");
        assert.equal(file.name, "studio-test.png");
        assert.equal(file.type, "image/png");
        assert.deepEqual(Buffer.from(await file.arrayBuffer()), pngBytes);
        if (missingUpload) return fail(route, 404, "NOT_FOUND");
        if (failUpload) return fail(route, 503, "STORAGE_UNAVAILABLE");
        const item = asset(++mediaSequence, file.name, file.type, file.size);
        mediaItems.unshift(item);
        mediaBytes.set(item.id, pngBytes);
        return json(route, 201, item);
      }
      if (contentPath === "media/cleanup") {
        assert.equal(request.method(), "POST");
        assert.equal(url.searchParams.get("limit"), "10");
        const failed = mediaItems.filter(item => item.status === "FAILED");
        mediaItems = mediaItems.filter(item => item.status !== "FAILED");
        return json(route, 200, { attempted: failed.length, deleted: failed.length, failed: 0, items: failed.map(item => ({ id: item.id, deleted: true, errorCode: null })) });
      }
      const pathMatch = /^media\/(\d+)(\/download)?$/.exec(contentPath);
      if (pathMatch) {
        const id = Number(pathMatch[1]);
        const item = mediaItems.find(value => value.id === id);
        if (pathMatch[2]) {
          assert.equal(request.method(), "GET");
          if (!item) return fail(route, 404, "NOT_FOUND");
          assert.equal(item.status, "READY");
          assert.ok(mediaBytes.has(id), "Missing mock fixture");
          return route.fulfill({ status: 200, contentType: item.contentType, body: mediaBytes.get(id) });
        }
        if (request.method() === "GET") return item ? json(route, 200, item) : fail(route, 404, "NOT_FOUND");
        assert.equal(request.method(), "DELETE");
        if (id === 15) return fail(route, 409, "CONFLICT");
        mediaItems = mediaItems.filter(value => value.id !== id);
        mediaBytes.delete(id);
        return route.fulfill({ status: 204 });
      }
      const catalogMatch = /^(technology-categories|technologies|projects)(?:\/(\d+))?$/.exec(contentPath);
      if (catalogMatch) {
        const kind = catalogMatch[1], records = catalog[kind], itemId = Number(catalogMatch[2]);
        const item = records.find(record => record.id === itemId);
        const method = request.method();
        if (partialFailure?.endpoint === kind) return fail(route, partialFailure.status, "MOCK_FAILURE");
        if (method === "GET" && catalogMatch[2]) return item ? json(route, 200, item) : fail(route, 404, "NOT_FOUND");
        if (method === "POST" || method === "PUT") {
          assert.equal(method === "PUT", !!catalogMatch[2]);
          if (method === "PUT" && !item) return fail(route, 404, "NOT_FOUND");
          if (item?.status && item.status !== "DRAFT") return fail(route, 409, "CONFLICT");
          const body = request.postDataJSON();
          const keys = kind === "projects" ? ["title", "slug", "description", "githubUrl", "liveUrl", "imageId", "displayOrder", "technologyIds"]
            : kind === "technologies" ? ["name", "categoryId", "iconKey", "displayOrder"] : ["name", "displayOrder"];
          assert.deepEqual(Object.keys(body).sort(), keys.sort());
          if (kind === "technologies" && !categories.some(value => value.id === body.categoryId)) return fail(route, 404, "NOT_FOUND");
          if (kind === "projects") {
            if (body.technologyIds.some(id => !technologies.some(value => value.id === id))) return fail(route, 404, "NOT_FOUND");
            if (body.imageId !== null && !mediaItems.some(value => value.id === body.imageId && value.status === "READY" && value.contentType.startsWith("image/"))) return fail(route, 400, "BAD_REQUEST");
            if (projects.some(value => value.id !== itemId && value.slug === body.slug)) return fail(route, 409, "CONFLICT");
          } else if (records.some(value => value.id !== itemId && value.name === body.name && (kind !== "technologies" || value.categoryId === body.categoryId))) return fail(route, 409, "CONFLICT");
          const result = { ...catalogCommon(item?.id ?? ++catalogSequence, body.displayOrder), ...body, ...(kind === "projects" ? { status: "DRAFT" } : {}) };
          if (item) records[records.indexOf(item)] = result;
          else records.push(result);
          return json(route, method === "POST" ? 201 : 200, result);
        }
        if (method === "DELETE") {
          if (!item) return fail(route, 404, "NOT_FOUND");
          if ((kind === "projects" && item.status !== "DRAFT") ||
              (kind === "technology-categories" && technologies.some(value => value.categoryId === itemId)) ||
              (kind === "technologies" && projects.some(value => value.technologyIds.includes(itemId)))) return fail(route, 409, "CONFLICT");
          records.splice(records.indexOf(item), 1);
          return route.fulfill({ status: 204 });
        }
        assert.equal(method, "GET");
        const size = Number(url.searchParams.get("size")), number = Number(url.searchParams.get("page"));
        assert.ok([1, 10, 100].includes(size));
        assert.ok(Number.isInteger(number) && number >= 0);
        const items = emptyContent ? [] : [...records].sort((a, b) => a.displayOrder - b.displayOrder || a.id - b.id);
        return json(route, 200, { page: number, size, totalElements: items.length, totalPages: Math.ceil(items.length / size),
          items: items.slice(number * size, (number + 1) * size) });
      }
      assert.ok(contentPath === "media" || Object.hasOwn(datasets, endpoint), "Unexpected content endpoint: " + endpoint);
      assert.equal(request.method(), "GET");
      const size = Number(url.searchParams.get("size"));
      const number = Number(url.searchParams.get("page"));
      if (endpoint === "media") assert.ok([4, 10].includes(size));
      else assert.equal(size, 4);
      assert.ok(Number.isInteger(number) && number >= 0);
      if (partialFailure?.endpoint === endpoint) return fail(route, partialFailure.status, "MOCK_FAILURE");
      const dataset = emptyContent ? { count: 0, items: [] }
        : endpoint === "media" ? { count: mediaItems.length, items: mediaItems } : datasets[endpoint];
      return json(route, 200, { page: number, size, totalElements: dataset.count,
        totalPages: Math.ceil(dataset.count / size), items: dataset.items.slice(number * size, (number + 1) * size) });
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
  const totals = { projects: 12, technologies: 24, certifications: 2, media: 12 };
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
  await page.getByRole("heading", { name: "Projects", exact: true, level: 1 }).waitFor();
  assert.equal(await sidebar.getByRole("link", { name: "Projects", exact: true }).getAttribute("aria-current"), "page");
  await page.goto(origin + "/studio/media");
  await page.getByRole("heading", { name: "Media library", exact: true }).waitFor();
  await page.getByRole("heading", { name: "Files (12)", exact: true }).waitFor();
  await sidebar.getByRole("link", { name: "Overview", exact: true }).click();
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

  // Media library: protected pagination, storage checks, validation, upload,
  // on-demand preview/download, conflict handling and confirmed cleanup.
  await sidebar.getByRole("link", { name: "Media library", exact: true }).click();
  await page.waitForURL(origin + "/studio/media");
  await page.getByRole("heading", { name: "Files (12)", exact: true }).waitFor();
  await page.getByText("1–10 of 12 files", { exact: true }).waitFor();
  await page.getByRole("button", { name: "Next media page" }).click();
  await page.getByText("11–12 of 12 files", { exact: true }).waitFor();
  await page.getByRole("button", { name: "Previous media page" }).click();
  await page.getByText("1–10 of 12 files", { exact: true }).waitFor();

  storageOffline = true;
  await page.getByRole("button", { name: "Check storage" }).click();
  await page.getByRole("alert").filter({ hasText: "Storage is not configured" }).waitFor();
  storageOffline = false;
  await page.getByRole("button", { name: "Check storage" }).click();
  await page.getByRole("status").filter({ hasText: "Storage check passed · Vercel Blob" }).waitFor();

  await page.screenshot({ path: "wave-screenshots/studio-media-light.png" });
  await page.getByRole("button", { name: "Switch to dark theme" }).click();
  await page.waitForFunction(() => document.documentElement.dataset.theme === "dark");
  await page.screenshot({ path: "wave-screenshots/studio-media-dark.png" });
  await page.getByRole("button", { name: "Upload file" }).click();
  const uploadDialog = page.getByRole("dialog", { name: "Upload file" });
  await uploadDialog.waitFor();
  const fileInput = uploadDialog.getByLabel("Select media file");
  await fileInput.setInputFiles({ name: "wrong.svg", mimeType: "image/svg+xml", buffer: Buffer.from("<svg/>") });
  await uploadDialog.getByRole("alert").filter({ hasText: "Choose a JPG" }).waitFor();
  assert.ok(await uploadDialog.getByRole("button", { name: "Upload", exact: true }).isDisabled());
  const beforeUpload = calls.filter(call => call.endpoint === "uploads").length;
  await fileInput.setInputFiles({ name: "wrong.png", mimeType: "image/png", buffer: Buffer.from("not an image") });
  await uploadDialog.getByRole("button", { name: "Upload", exact: true }).click();
  await uploadDialog.getByRole("alert").filter({ hasText: "matches its extension" }).waitFor();
  assert.equal(calls.filter(call => call.endpoint === "uploads").length, beforeUpload);
  await fileInput.setInputFiles({ name: "studio-test.png", mimeType: "image/png", buffer: pngBytes });
  await uploadDialog.getByText("studio-test.png", { exact: true }).waitFor();
  // Returning from a native picker may dispatch focus. Preserve the selected file.
  await page.evaluate(() => window.dispatchEvent(new Event("focus")));
  await uploadDialog.getByText("studio-test.png", { exact: true }).waitFor();
  await page.screenshot({ path: "wave-screenshots/studio-media-upload.png" });
  missingUpload = true;
  await uploadDialog.getByRole("button", { name: "Upload", exact: true }).click();
  await uploadDialog.getByRole("alert").filter({ hasText: "upload API returned 404" }).waitFor();
  await uploadDialog.getByText("studio-test.png", { exact: true }).waitFor();
  missingUpload = false;
  failUpload = true;
  await uploadDialog.getByRole("button", { name: "Upload", exact: true }).click();
  await uploadDialog.getByRole("alert").filter({ hasText: "Storage is temporarily unavailable" }).waitFor();
  failUpload = false;
  await uploadDialog.getByRole("button", { name: "Upload", exact: true }).click();
  await uploadDialog.waitFor({ state: "hidden" });
  await page.getByRole("status").filter({ hasText: "studio-test.png uploaded." }).waitFor();
  await page.getByRole("heading", { name: "Files (13)", exact: true }).waitFor();

  await page.getByRole("button", { name: "Preview studio-test.png" }).click();
  const preview = page.getByRole("dialog", { name: "File preview" });
  await preview.waitFor();
  const image = preview.getByRole("img", { name: "studio-test.png" });
  await image.waitFor();
  await page.waitForFunction(() => document.querySelector('img[alt="studio-test.png"]')?.naturalWidth > 0);
  const previewUrl = await image.getAttribute("src");
  assert.ok(previewUrl.startsWith("blob:"));
  await page.screenshot({ path: "wave-screenshots/studio-media-preview.png" });
  const imageDownload = page.waitForEvent("download");
  await preview.getByRole("button", { name: "Download", exact: true }).click();
  const downloadedImage = await imageDownload;
  assert.equal(downloadedImage.suggestedFilename(), "studio-test.png");
  assert.deepEqual(await readFile(await downloadedImage.path()), pngBytes);
  await preview.getByRole("button", { name: "Close", exact: true }).click();
  await preview.waitFor({ state: "hidden" });
  await page.waitForFunction(async url => { try { await fetch(url); return false; } catch { return true; } }, previewUrl);

  await page.getByRole("button", { name: "Preview resume.pdf" }).click();
  await preview.waitFor();
  await preview.getByRole("button", { name: "Download", exact: true }).waitFor();
  const pdfDownload = page.waitForEvent("download");
  await preview.getByRole("button", { name: "Download", exact: true }).click();
  const downloadedPdf = await pdfDownload;
  assert.equal(downloadedPdf.suggestedFilename(), "resume.pdf");
  assert.deepEqual(await readFile(await downloadedPdf.path()), pdfBytes);
  await preview.getByRole("button", { name: "Close", exact: true }).click();
  await preview.waitFor({ state: "hidden" });

  assert.ok(await page.getByRole("button", { name: "Preview pending.png" }).isDisabled());
  assert.ok(await page.getByRole("button", { name: "Download pending.png" }).isDisabled());
  assert.ok(await page.getByRole("button", { name: "Delete pending.png" }).isDisabled());
  await page.getByRole("button", { name: "Delete resume.pdf" }).click();
  const deleteDialog = page.getByRole("dialog", { name: "Delete file?" });
  await deleteDialog.getByRole("button", { name: "Delete permanently" }).click();
  await deleteDialog.getByRole("alert").filter({ hasText: "referenced by portfolio content" }).waitFor();
  await deleteDialog.getByRole("button", { name: "Cancel" }).click();
  await deleteDialog.waitFor({ state: "hidden" });
  await page.getByRole("button", { name: "Delete studio-test.png" }).click();
  await deleteDialog.getByRole("button", { name: "Delete permanently" }).click();
  await deleteDialog.waitFor({ state: "hidden" });
  await page.getByRole("status").filter({ hasText: "File deleted." }).waitFor();
  await page.getByRole("heading", { name: "Files (12)", exact: true }).waitFor();
  assert.equal(await page.getByText("studio-test.png", { exact: true }).count(), 0);

  await page.getByRole("button", { name: "Cleanup", exact: true }).click();
  const cleanupDialog = page.getByRole("dialog", { name: "Clean up failed media?" });
  await cleanupDialog.getByRole("button", { name: "Run cleanup" }).click();
  await cleanupDialog.waitFor({ state: "hidden" });
  await page.getByRole("status").filter({ hasText: "Cleanup: 1 removed, 0 failed out of 1 attempted." }).waitFor();
  await page.getByRole("heading", { name: "Files (11)", exact: true }).waitFor();
  assert.equal(await page.getByText("failed.png", { exact: true }).count(), 0);

  partialFailure = { endpoint: "media", status: 503 };
  await page.getByRole("button", { name: "Refresh media" }).click();
  await page.getByRole("alert").filter({ hasText: "Unable to load media" }).waitFor();
  partialFailure = null;
  await page.getByRole("button", { name: "Retry", exact: true }).click();
  await page.getByRole("heading", { name: "Files (11)", exact: true }).waitFor();
  await page.setViewportSize({ width: 320, height: 700 });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.screenshot({ path: "wave-screenshots/studio-media-mobile.png" });
  await page.getByRole("button", { name: "Upload file" }).click();
  await uploadDialog.waitFor();
  assert.ok(await uploadDialog.evaluate(element => element.getBoundingClientRect().width <= innerWidth));
  await page.screenshot({ path: "wave-screenshots/studio-media-upload-mobile.png" });
  await uploadDialog.getByRole("button", { name: "Cancel" }).click();
  await page.setViewportSize({ width: 1440, height: 900 });
  await sidebar.getByRole("link", { name: "Overview", exact: true }).click();
  await waitDashboard();
  await waitTotals({ ...totals, media: 11 });
  console.log("PASS: Studio media pagination, storage checks, file validation, multipart private uploads, authenticated previews/downloads, deletion conflict, cleanup, retry and mobile layout.");

  // Phase 6.5: create, update, associate, view and safely delete catalog content.
  const navigate = async label => {
    await sidebar.getByRole("link", { name: label, exact: true }).click();
  };
  const openCatalogForm = async (label, title) => {
    await page.getByRole("button", { name: label, exact: true }).click();
    const form = page.getByRole("dialog", { name: title, exact: true });
    await form.waitFor();
    return form;
  };
  await navigate("Tech categories");
  await page.getByRole("heading", { name: "Technology categories (2)", exact: true }).waitFor();
  let form = await openCatalogForm("Add category", "Add category");
  await form.getByRole("button", { name: "Create category" }).click();
  await form.getByRole("alert").filter({ hasText: "Check the highlighted fields" }).waitFor();
  await form.getByLabel("Category name").fill("Backend");
  await form.getByRole("button", { name: "Create category" }).click();
  await form.getByRole("alert").filter({ hasText: "name may already exist" }).waitFor();
  await form.getByLabel("Category name").fill("Test Platform");
  await form.getByRole("button", { name: "Create category" }).click();
  await form.waitFor({ state: "hidden" });
  await page.getByRole("heading", { name: "Technology categories (3)" }).waitFor();
  form = await openCatalogForm("Edit Test Platform", "Edit category");
  await form.getByLabel("Category name").fill("Test Platform tools");
  await form.getByRole("button", { name: "Save changes" }).click();
  await form.waitFor({ state: "hidden" });
  await page.getByText("Test Platform tools", { exact: true }).waitFor();
  await page.screenshot({ path: "wave-screenshots/studio-categories.png" });

  await navigate("Technologies");
  await page.getByRole("heading", { name: "Technologies (24)" }).waitFor();
  await page.getByText("1–10 of 24 technologies", { exact: true }).waitFor();
  await page.getByRole("button", { name: "Next page", exact: true }).click();
  await page.getByText("11–20 of 24 technologies", { exact: true }).waitFor();
  await page.getByRole("button", { name: "Previous page", exact: true }).click();
  form = await openCatalogForm("Add technology", "Add technology");
  await form.getByLabel("Technology name").fill("Testing Framework");
  await form.getByLabel("Category", { exact: true }).selectOption({ label: "Test Platform tools" });
  await form.getByLabel("Icon key (optional)").fill("test-framework");
  await form.getByRole("button", { name: "Create technology" }).click();
  await form.waitFor({ state: "hidden" });
  await page.getByRole("heading", { name: "Technologies (25)" }).waitFor();
  form = await openCatalogForm("Edit Testing Framework", "Edit technology");
  assert.equal(await form.getByLabel("Icon key (optional)").inputValue(), "test-framework");
  await form.getByLabel("Technology name").fill("Testing Framework v2");
  await form.getByRole("button", { name: "Save changes" }).click();
  await form.waitFor({ state: "hidden" });
  await page.getByText("Testing Framework v2", { exact: true }).waitFor();
  await page.screenshot({ path: "wave-screenshots/studio-technologies.png" });

  await navigate("Tech categories");
  await page.getByText("Test Platform tools", { exact: true }).waitFor();
  let deletion = await openCatalogForm("Delete Test Platform tools", "Delete category");
  await deletion.getByRole("button", { name: "Delete category", exact: true }).click();
  await deletion.getByRole("alert").filter({ hasText: "may be in use" }).waitFor();
  await deletion.getByRole("button", { name: "Cancel" }).click();

  await navigate("Projects");
  await page.getByRole("heading", { name: "Projects (12)" }).waitFor();
  assert.ok(await page.getByRole("button", { name: "Edit Published portfolio" }).isDisabled());
  assert.ok(await page.getByRole("button", { name: "Delete Published portfolio" }).isDisabled());
  form = await openCatalogForm("Add project", "Add project");
  await form.getByLabel("Project title").fill("Studio Sample");
  assert.equal(await form.getByLabel("Slug", { exact: true }).inputValue(), "studio-sample");
  await form.getByLabel("Description (optional)").fill("A test project with linked technology and image.");
  await form.getByLabel("GitHub URL (optional)").fill("http://github.com/example/demo");
  await form.getByRole("button", { name: "Create draft" }).click();
  await form.getByText("Enter a valid HTTPS URL", { exact: false }).waitFor();
  await form.getByLabel("GitHub URL (optional)").fill("https://github.com/example/demo");
  await form.getByLabel("Live URL (optional)").fill("https://example.com/demo");
  await form.getByRole("checkbox", { name: /Testing Framework v2/ }).check();
  await form.getByLabel("Search technologies").fill("Java");
  await form.getByRole("checkbox", { name: /Java/ }).check();
  await form.getByLabel("Search technologies").fill("");
  await form.getByRole("button", { name: "Select image" }).click();
  const picker = page.getByRole("dialog", { name: "Select media" });
  await picker.waitFor();
  await picker.getByRole("button", { name: "Select architecture.png" }).waitFor();
  assert.equal(await picker.getByText("resume.pdf", { exact: true }).count(), 0);
  assert.equal(await picker.getByText("pending.png", { exact: true }).count(), 0);
  await page.screenshot({ path: "wave-screenshots/studio-project-media-picker.png" });
  await picker.getByRole("button", { name: "Select architecture.png" }).click();
  await form.waitFor();
  assert.equal(await form.getByLabel("Project title").inputValue(), "Studio Sample");
  await form.getByText("architecture.png", { exact: true }).waitFor();
  assert.ok(await form.getByRole("checkbox", { name: /Testing Framework v2/ }).isChecked());
  assert.ok(await form.getByRole("checkbox", { name: /Java/ }).isChecked());
  await page.screenshot({ path: "wave-screenshots/studio-project-form.png" });
  await form.getByRole("button", { name: "Create draft" }).click();
  await form.waitFor({ state: "hidden" });
  await page.getByRole("heading", { name: "Projects (13)" }).waitFor();
  const createdProject = projects.find(value => value.title === "Studio Sample");
  assert.equal(createdProject.status, "DRAFT");
  assert.equal(createdProject.imageId, 13);
  assert.deepEqual(new Set(createdProject.technologyIds), new Set([1, technologies.find(value => value.name === "Testing Framework v2").id]));
  await page.screenshot({ path: "wave-screenshots/studio-projects-dark.png" });

  const details = await openCatalogForm("View Studio Sample", "Studio Sample");
  await details.getByText("A test project with linked technology and image.", { exact: true }).waitFor();
  await details.getByText("architecture.png", { exact: true }).waitFor();
  await details.getByRole("button", { name: "Close", exact: true }).click();
  form = await openCatalogForm("Edit Studio Sample", "Edit project");
  assert.equal(await form.getByLabel("Slug", { exact: true }).inputValue(), "studio-sample");
  await form.getByText("architecture.png", { exact: true }).waitFor();
  await form.getByLabel("Project title").fill("Studio Sample Updated");
  assert.equal(await form.getByLabel("Slug", { exact: true }).inputValue(), "studio-sample");
  await form.getByRole("button", { name: "Save changes" }).click();
  await form.waitFor({ state: "hidden" });
  await page.getByText("Studio Sample Updated", { exact: true }).waitFor();
  await page.getByRole("button", { name: "Switch to light theme" }).click();
  await page.waitForFunction(() => document.documentElement.dataset.theme === "light");
  await page.screenshot({ path: "wave-screenshots/studio-projects-light.png" });
  await page.setViewportSize({ width: 320, height: 700 });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.screenshot({ path: "wave-screenshots/studio-projects-mobile.png" });
  form = await openCatalogForm("Edit Studio Sample Updated", "Edit project");
  assert.ok(await form.evaluate(element => element.getBoundingClientRect().width <= innerWidth && element.getBoundingClientRect().height <= innerHeight));
  await page.screenshot({ path: "wave-screenshots/studio-project-form-mobile.png" });
  await form.getByRole("button", { name: "Cancel" }).click();
  await page.setViewportSize({ width: 1440, height: 900 });

  await navigate("Technologies");
  await page.getByText("Testing Framework v2", { exact: true }).waitFor();
  deletion = await openCatalogForm("Delete Testing Framework v2", "Delete technology");
  await deletion.getByRole("button", { name: "Delete technology", exact: true }).click();
  await deletion.getByRole("alert").filter({ hasText: "may be in use" }).waitFor();
  await deletion.getByRole("button", { name: "Cancel" }).click();

  await navigate("Projects");
  await page.getByText("Studio Sample Updated", { exact: true }).waitFor();
  deletion = await openCatalogForm("Delete Studio Sample Updated", "Delete project");
  await deletion.getByRole("button", { name: "Delete project", exact: true }).click();
  await deletion.waitFor({ state: "hidden" });
  await page.getByRole("heading", { name: "Projects (12)" }).waitFor();
  assert.ok(mediaItems.some(value => value.id === 13));
  await navigate("Technologies");
  await page.getByText("Testing Framework v2", { exact: true }).waitFor();
  deletion = await openCatalogForm("Delete Testing Framework v2", "Delete technology");
  await deletion.getByRole("button", { name: "Delete technology", exact: true }).click();
  await deletion.waitFor({ state: "hidden" });
  await page.getByRole("heading", { name: "Technologies (24)" }).waitFor();
  await navigate("Tech categories");
  await page.getByText("Test Platform tools", { exact: true }).waitFor();
  deletion = await openCatalogForm("Delete Test Platform tools", "Delete category");
  await deletion.getByRole("button", { name: "Delete category", exact: true }).click();
  await deletion.waitFor({ state: "hidden" });
  await page.getByRole("heading", { name: "Technology categories (2)" }).waitFor();
  await navigate("Overview");
  await waitDashboard();
  await waitTotals({ ...totals, media: 11 });
  console.log("PASS: Studio categories, technologies and projects CRUD, validation, draft protection, image picker, relationships, conflicts and responsive layout.");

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
