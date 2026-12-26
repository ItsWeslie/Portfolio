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
  page.setDefaultTimeout(20000);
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
  const careerCommon = id => ({ id, createdAt: stamp, updatedAt: stamp });
  const certifications = [
    { ...careerCommon(10), name: "SAP Certified Associate", issuer: "SAP", issuedDate: "2026-02-01", expiryDate: null, credentialId: null, credentialUrl: null, documentId: 15 },
    { ...careerCommon(9), name: "Backend Development", issuer: "Example Academy", issuedDate: null, expiryDate: null, credentialId: null, credentialUrl: null, documentId: null },
  ];
  const experiences = [
    { ...careerCommon(1), company: "Example Company", designation: "Developer Intern", startDate: "2025-01-01", endDate: "2025-06-01", description: null, currentJob: false },
  ];
  const education = Array.from({ length: 12 }, (_, i) => ({
    ...careerCommon(i + 1), institution: "Example University", degree: "Degree " + (i + 1),
    specialization: null, startDate: null, endDate: null, description: null,
  }));
  const profiles = [
    { ...careerCommon(1), fullName: "Example Developer", designation: "Engineer", location: null, email: null, bio: null, imageId: null },
  ];
  const socialLinks = [
    { ...catalogCommon(1, 0), profileId: 1, platform: "LinkedIn", url: "https://linkedin.com/in/example" },
  ];
  const resumes = [
    { ...careerCommon(1), title: "Current resume", documentId: 15, active: true },
    { ...careerCommon(2), title: "Previous resume", documentId: 15, active: false },
  ];
  const catalog = { resumes, "technology-categories": categories, technologies, projects, certifications, experiences, education, profiles, "social-links": socialLinks };
  let catalogSequence = 100;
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
        if (certifications.some(value => value.documentId === id) || projects.some(value => value.imageId === id) || profiles.some(value => value.imageId === id) || resumes.some(value => value.documentId === id)) return fail(route, 409, "CONFLICT");
        mediaItems = mediaItems.filter(value => value.id !== id);
        mediaBytes.delete(id);
        return route.fulfill({ status: 204 });
      }
      const publicationMatch = /^(projects|resumes)\/(\d+)\/(publish|unpublish|activate|deactivate)$/.exec(contentPath);
      if (publicationMatch) {
        const [, kind, itemId, action] = publicationMatch;
        assert.equal(request.method(), "POST");
        assert.equal(request.postData(), null);
        const item = catalog[kind].find(record => record.id === Number(itemId));
        if (!item) return fail(route, 404, "NOT_FOUND");
        if (kind === "projects") {
          assert.ok(["publish", "unpublish"].includes(action));
          if (action === "publish" && item.imageId !== null && !mediaItems.some(asset => asset.id === item.imageId && asset.status === "READY" && asset.contentType.startsWith("image/"))) return fail(route, 409, "CONFLICT");
          item.status = action === "publish" ? "PUBLISHED" : "DRAFT";
        } else {
          assert.ok(["activate", "deactivate"].includes(action));
          if (action === "activate") {
            if (!mediaItems.some(asset => asset.id === item.documentId && asset.status === "READY" && asset.contentType === "application/pdf")) return fail(route, 409, "CONFLICT");
            for (const version of resumes) version.active = version.id === item.id;
          } else item.active = false;
        }
        return json(route, 200, item);
      }
      const catalogMatch = /^(technology-categories|technologies|projects|certifications|experiences|education|profiles|social-links|resumes)(?:\/(\d+))?$/.exec(contentPath);
      if (catalogMatch) {
        const kind = catalogMatch[1], records = catalog[kind], itemId = Number(catalogMatch[2]);
        const item = records.find(record => record.id === itemId);
        const method = request.method();
        const career = ["certifications", "experiences", "education"].includes(kind);
        const noOrder = career || kind === "profiles" || kind === "resumes";
        if (partialFailure?.endpoint === kind) return fail(route, partialFailure.status, "MOCK_FAILURE");
        if (method === "GET" && catalogMatch[2]) return item ? json(route, 200, item) : fail(route, 404, "NOT_FOUND");
        if (method === "POST" || method === "PUT") {
          assert.equal(method === "PUT", !!catalogMatch[2]);
          if (method === "PUT" && !item) return fail(route, 404, "NOT_FOUND");
          if ((item?.status && item.status !== "DRAFT") || (kind === "resumes" && item?.active)) return fail(route, 409, "CONFLICT");
          const body = request.postDataJSON();
          const keys = kind === "projects" ? ["title", "slug", "description", "githubUrl", "liveUrl", "imageId", "displayOrder", "technologyIds"]
            : kind === "technologies" ? ["name", "categoryId", "iconKey", "displayOrder"]
              : kind === "certifications" ? ["name", "issuer", "issuedDate", "expiryDate", "credentialId", "credentialUrl", "documentId"]
                : kind === "experiences" ? ["company", "designation", "startDate", "endDate", "description", "currentJob"]
                  : kind === "education" ? ["institution", "degree", "specialization", "startDate", "endDate", "description"]
                    : kind === "profiles" ? ["fullName", "designation", "email", "location", "bio", "imageId"]
                      : kind === "social-links" ? ["profileId", "platform", "url", "displayOrder"]
                        : kind === "resumes" ? ["title", "documentId"]
                          : ["name", "displayOrder"];
          assert.deepEqual(Object.keys(body).sort(), keys.sort());
          if (kind === "technologies" && !categories.some(value => value.id === body.categoryId)) return fail(route, 404, "NOT_FOUND");
          if (kind === "projects") {
            if (body.technologyIds.some(id => !technologies.some(value => value.id === id))) return fail(route, 404, "NOT_FOUND");
            if (body.imageId !== null && !mediaItems.some(value => value.id === body.imageId && value.status === "READY" && value.contentType.startsWith("image/"))) return fail(route, 400, "BAD_REQUEST");
            if (projects.some(value => value.id !== itemId && value.slug === body.slug)) return fail(route, 409, "CONFLICT");
          } else if (career) {
            const start = kind === "certifications" ? body.issuedDate : body.startDate;
            const end = kind === "certifications" ? body.expiryDate : body.endDate;
            if (start && end && end < start || kind === "experiences" && body.currentJob && end) return fail(route, 400, "BAD_REQUEST");
            if (kind === "certifications" && body.documentId !== null && !mediaItems.some(value => value.id === body.documentId && value.status === "READY" && (value.contentType.startsWith("image/") || value.contentType === "application/pdf"))) return fail(route, 409, "CONFLICT");
          } else if (kind === "profiles") {
            if (body.imageId !== null && !mediaItems.some(value => value.id === body.imageId && value.status === "READY" && value.contentType.startsWith("image/"))) return fail(route, 409, "CONFLICT");
          } else if (kind === "resumes") {
            const document = mediaItems.find(value => value.id === body.documentId);
            if (!document) return fail(route, 404, "NOT_FOUND");
            if (document.status !== "READY") return fail(route, 409, "CONFLICT");
            if (document.contentType !== "application/pdf") return fail(route, 400, "BAD_REQUEST");
          } else if (kind === "social-links") {
            if (!profiles.some(value => value.id === body.profileId)) return fail(route, 404, "NOT_FOUND");
            assert.ok(body.url.startsWith("https://") && body.platform && body.displayOrder >= 0);
          } else if (records.some(value => value.id !== itemId && value.name === body.name && (kind !== "technologies" || value.categoryId === body.categoryId))) return fail(route, 409, "CONFLICT");
          const recordId = item?.id ?? ++catalogSequence;
          const result = { ...(noOrder ? careerCommon(recordId) : catalogCommon(recordId, body.displayOrder)), ...body, ...(kind === "projects" ? { status: "DRAFT" } : kind === "resumes" ? { active: false } : {}) };
          if (item) records[records.indexOf(item)] = result;
          else records.push(result);
          return json(route, method === "POST" ? 201 : 200, result);
        }
        if (method === "DELETE") {
          if (!item) return fail(route, 404, "NOT_FOUND");
          if ((kind === "projects" && item.status !== "DRAFT") ||
              (kind === "resumes" && item.active) ||
              (kind === "technology-categories" && technologies.some(value => value.categoryId === itemId)) ||
              (kind === "technologies" && projects.some(value => value.technologyIds.includes(itemId))) ||
              (kind === "profiles" && socialLinks.some(value => value.profileId === itemId))) return fail(route, 409, "CONFLICT");
          records.splice(records.indexOf(item), 1);
          return route.fulfill({ status: 204 });
        }
        assert.equal(method, "GET");
        const size = Number(url.searchParams.get("size")), number = Number(url.searchParams.get("page"));
        assert.ok([1, 4, 10, 100].includes(size));
        assert.ok(Number.isInteger(number) && number >= 0);
        const items = emptyContent ? [] : [...records].sort((a, b) => noOrder ? b.id - a.id : a.displayOrder - b.displayOrder || a.id - b.id);
        return json(route, 200, { page: number, size, totalElements: items.length, totalPages: Math.ceil(items.length / size),
          items: items.slice(number * size, (number + 1) * size) });
      }
      assert.ok(contentPath === "media", "Unexpected content endpoint: " + endpoint);
      assert.equal(request.method(), "GET");
      const size = Number(url.searchParams.get("size"));
      const number = Number(url.searchParams.get("page"));
      assert.ok([4, 10].includes(size));
      assert.ok(Number.isInteger(number) && number >= 0);
      if (partialFailure?.endpoint === endpoint) return fail(route, partialFailure.status, "MOCK_FAILURE");
      const dataset = emptyContent ? { count: 0, items: [] } : { count: mediaItems.length, items: mediaItems };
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
  for (const path of ["/studio", "/studio/login", "/studio/projects", "/studio?preview=parametric-wave", "/studio/dashboard", "/studio/media", "/studio/certifications", "/studio/experiences", "/studio/education", "/studio/profiles", "/studio/social-links", "/studio/resumes"]) {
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
  await page.getByRole("heading", { name: "Education (12)", exact: true }).waitFor();
  await page.getByRole("button", { name: "Open navigation" }).click();
  await drawer.getByRole("link", { name: "Overview", exact: true }).click();
  await drawer.waitFor({ state: "hidden" });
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

  // Phase 6.6: career DTOs, date validation, certificate media and preservation.
  await navigate("Certifications");
  await page.getByRole("heading", { name: "Certifications (2)", exact: true }).waitFor();
  form = await openCatalogForm("Add certification", "Add certification");
  await form.getByRole("button", { name: "Create certification" }).click();
  await form.getByRole("alert").filter({ hasText: "Check the highlighted fields" }).waitFor();
  await form.getByLabel("Certification name").fill("Studio certification");
  await form.getByLabel("Issuer", { exact: true }).fill("Example Academy");
  await form.getByLabel("Issued date (optional)").fill("2026-02-01");
  await form.getByLabel("Expiry date (optional)").fill("2025-01-01");
  await form.getByRole("button", { name: "Create certification" }).click();
  await form.getByText("Expiry date must not precede the issued date.", { exact: true }).waitFor();
  await form.getByLabel("Expiry date (optional)").fill("2027-02-01");
  await form.getByLabel("Credential ID (optional)").fill("TEST-123");
  await form.getByLabel("Credential URL (optional)").fill("http://example.com/verify");
  await form.getByRole("button", { name: "Create certification" }).click();
  await form.getByText("Enter a valid HTTPS URL without credentials.", { exact: true }).waitFor();
  await form.getByLabel("Credential URL (optional)").fill("https://example.com/verify");
  await form.getByRole("button", { name: "Select document" }).click();
  await picker.getByRole("button", { name: "Select resume.pdf" }).waitFor();
  assert.equal(await picker.getByText("pending.png", { exact: true }).count(), 0);
  await page.screenshot({ path: "wave-screenshots/studio-certification-picker.png" });
  await picker.getByRole("button", { name: "Select resume.pdf" }).click();
  await form.waitFor();
  assert.equal(await form.getByLabel("Certification name").inputValue(), "Studio certification");
  await form.getByText("resume.pdf", { exact: true }).waitFor();
  await page.screenshot({ path: "wave-screenshots/studio-certification-form-light.png" });
  await form.getByRole("button", { name: "Create certification" }).click();
  await form.waitFor({ state: "hidden" });
  await page.getByRole("heading", { name: "Certifications (3)" }).waitFor();
  const createdCertificate = certifications.find(value => value.name === "Studio certification");
  assert.equal(createdCertificate.documentId, 15);
  assert.equal(createdCertificate.issuedDate, "2026-02-01");
  assert.equal(createdCertificate.expiryDate, "2027-02-01");
  assert.equal(createdCertificate.credentialId, "TEST-123");
  await page.screenshot({ path: "wave-screenshots/studio-certifications-light.png" });
  let careerDetails = await openCatalogForm("View Studio certification", "Studio certification");
  await careerDetails.getByText("resume.pdf", { exact: true }).waitFor();
  await careerDetails.getByRole("button", { name: "Preview document" }).click();
  await preview.getByRole("button", { name: "Download" }).waitFor();
  const careerDownload = page.waitForEvent("download");
  await preview.getByRole("button", { name: "Download" }).click();
  assert.deepEqual(await readFile(await (await careerDownload).path()), pdfBytes);
  await preview.getByRole("button", { name: "Close", exact: true }).click();
  await careerDetails.waitFor();
  await careerDetails.getByRole("button", { name: "Close", exact: true }).click();
  form = await openCatalogForm("Edit Studio certification", "Edit certification");
  await form.getByText("resume.pdf", { exact: true }).waitFor();
  await form.getByLabel("Expiry date (optional)").fill("");
  await form.getByRole("button", { name: "Change document" }).click();
  await picker.getByRole("button", { name: "Select architecture.png" }).click();
  await form.getByText("architecture.png", { exact: true }).waitFor();
  await form.getByLabel("Certification name").fill("Studio certification updated");
  await form.getByRole("button", { name: "Save changes" }).click();
  await form.waitFor({ state: "hidden" });
  await page.getByText("Studio certification updated", { exact: true }).waitFor();
  assert.equal(certifications.find(value => value.id === createdCertificate.id).expiryDate, null);
  assert.equal(certifications.find(value => value.id === createdCertificate.id).documentId, 13);
  await page.setViewportSize({ width: 320, height: 700 });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.screenshot({ path: "wave-screenshots/studio-certifications-mobile.png" });
  form = await openCatalogForm("Edit Studio certification updated", "Edit certification");
  assert.ok(await form.evaluate(element => element.getBoundingClientRect().width <= innerWidth && element.getBoundingClientRect().height <= innerHeight));
  await page.screenshot({ path: "wave-screenshots/studio-certification-form-mobile.png" });
  await form.getByRole("button", { name: "Cancel" }).click();
  await page.setViewportSize({ width: 1440, height: 900 });
  deletion = await openCatalogForm("Delete Studio certification updated", "Delete certification");
  await deletion.getByText("The certificate document will remain in the media library.").waitFor();
  await deletion.getByRole("button", { name: "Delete certification", exact: true }).click();
  await deletion.waitFor({ state: "hidden" });
  await page.getByRole("heading", { name: "Certifications (2)" }).waitFor();
  assert.ok(mediaItems.some(value => value.id === 13) && mediaItems.some(value => value.id === 15));

  await navigate("Experience");
  await page.getByRole("heading", { name: "Experience (1)" }).waitFor();
  form = await openCatalogForm("Add experience", "Add experience");
  await form.getByLabel("Company", { exact: true }).fill("Studio Test Company");
  await form.getByLabel("Designation", { exact: true }).fill("Backend Engineer");
  await form.getByLabel("Start date (optional)").fill("2026-09-01");
  await form.getByLabel("End date (optional)").fill("2025-01-01");
  await form.getByRole("button", { name: "Create experience" }).click();
  await form.getByText("End date must not precede the start date.", { exact: true }).waitFor();
  await form.getByRole("checkbox", { name: "Currently working here" }).check();
  assert.equal(await form.getByLabel("End date (optional)").inputValue(), "");
  assert.ok(await form.getByLabel("End date (optional)").isDisabled());
  await form.getByLabel("Description (optional)").fill("Building backend services.");
  await page.screenshot({ path: "wave-screenshots/studio-experience-form.png" });
  await form.getByRole("button", { name: "Create experience" }).click();
  await form.waitFor({ state: "hidden" });
  await page.getByRole("heading", { name: "Experience (2)" }).waitFor();
  const createdExperience = experiences.find(value => value.designation === "Backend Engineer");
  assert.equal(createdExperience.currentJob, true);
  assert.equal(createdExperience.endDate, null);
  await page.getByText("To: Present", { exact: true }).waitFor();
  await page.screenshot({ path: "wave-screenshots/studio-experience-light.png" });
  careerDetails = await openCatalogForm("View Backend Engineer", "Backend Engineer");
  await careerDetails.getByText("Building backend services.", { exact: true }).waitFor();
  await careerDetails.getByText("Present", { exact: true }).waitFor();
  await careerDetails.getByRole("button", { name: "Close", exact: true }).click();
  form = await openCatalogForm("Edit Backend Engineer", "Edit experience");
  assert.ok(await form.getByRole("checkbox", { name: "Currently working here" }).isChecked());
  await form.getByRole("checkbox", { name: "Currently working here" }).uncheck();
  assert.ok(await form.getByLabel("End date (optional)").isEnabled());
  await form.getByLabel("End date (optional)").fill("2026-12-01");
  await form.getByRole("button", { name: "Save changes" }).click();
  await form.waitFor({ state: "hidden" });
  await page.getByText("To: 1 Dec 2026", { exact: true }).waitFor();
  assert.equal(experiences.find(value => value.id === createdExperience.id).currentJob, false);
  assert.equal(experiences.find(value => value.id === createdExperience.id).endDate, "2026-12-01");
  deletion = await openCatalogForm("Delete Backend Engineer", "Delete experience");
  await deletion.getByRole("button", { name: "Delete experience", exact: true }).click();
  await deletion.waitFor({ state: "hidden" });
  await page.getByRole("heading", { name: "Experience (1)" }).waitFor();

  await navigate("Education");
  await page.getByRole("heading", { name: "Education (12)" }).waitFor();
  await page.getByText("1–10 of 12 education records", { exact: true }).waitFor();
  await page.getByRole("button", { name: "Next page", exact: true }).click();
  await page.getByText("11–12 of 12 education records", { exact: true }).waitFor();
  await page.getByRole("button", { name: "Previous page", exact: true }).click();
  await page.getByText("1–10 of 12 education records", { exact: true }).waitFor();
  form = await openCatalogForm("Add education record", "Add education record");
  await form.getByLabel("Institution", { exact: true }).fill("Studio Test University");
  await form.getByLabel("Degree", { exact: true }).fill("Computer Science Degree");
  await form.getByLabel("Specialization (optional)").fill("Software Engineering");
  await form.getByLabel("Start date (optional)").fill("2022-06-01");
  await form.getByLabel("End date (optional)").fill("2026-05-01");
  await form.getByLabel("Description (optional)").fill("Computer science and engineering.");
  await form.getByRole("button", { name: "Create education record" }).click();
  await form.waitFor({ state: "hidden" });
  await page.getByRole("heading", { name: "Education (13)" }).waitFor();
  await page.getByRole("button", { name: "Switch to dark theme" }).click();
  await page.waitForFunction(() => document.documentElement.dataset.theme === "dark");
  await page.screenshot({ path: "wave-screenshots/studio-education-dark.png" });
  careerDetails = await openCatalogForm("View Computer Science Degree", "Computer Science Degree");
  await careerDetails.getByText("Computer science and engineering.", { exact: true }).waitFor();
  await careerDetails.getByRole("button", { name: "Close", exact: true }).click();
  form = await openCatalogForm("Edit Computer Science Degree", "Edit education record");
  await form.getByLabel("Specialization (optional)").fill("Artificial Intelligence");
  await page.screenshot({ path: "wave-screenshots/studio-education-form-dark.png" });
  await form.getByRole("button", { name: "Save changes" }).click();
  await form.waitFor({ state: "hidden" });
  assert.equal(education.find(value => value.degree === "Computer Science Degree").specialization, "Artificial Intelligence");
  await page.getByRole("heading", { name: "Education (13)" }).waitFor();
  await page.getByText("Artificial Intelligence", { exact: true }).waitFor();
  await page.setViewportSize({ width: 320, height: 700 });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.screenshot({ path: "wave-screenshots/studio-education-mobile.png" });
  await page.setViewportSize({ width: 1440, height: 900 });
  deletion = await openCatalogForm("Delete Computer Science Degree", "Delete education record");
  await deletion.getByRole("button", { name: "Delete education record", exact: true }).click();
  await deletion.waitFor({ state: "hidden" });
  await page.getByRole("heading", { name: "Education (12)" }).waitFor();
  partialFailure = { endpoint: "education", status: 503 };
  await page.getByRole("button", { name: "Refresh records" }).click();
  await page.getByRole("alert").filter({ hasText: "Unable to load records" }).waitFor();
  partialFailure = null;
  await page.getByRole("button", { name: "Retry", exact: true }).click();
  await page.getByRole("heading", { name: "Education (12)" }).waitFor();
  await navigate("Overview");
  await waitDashboard();
  await waitTotals({ ...totals, media: 11 });
  console.log("PASS: Studio career CRUD, date validation, current-job end-date handling, private PDF preview/download, certificate attachment replacement, pagination, retry and responsive layout.");

  // Phase 6.7: profile CRUD, secure portraits and social-link associations.
  await navigate("Profile");
  await page.getByRole("heading", { name: "Profile (1)", exact: true }).waitFor();
  form = await openCatalogForm("Add profile", "Add profile");
  await form.getByRole("button", { name: "Create profile" }).click();
  await form.getByText("Full name is required (up to 150 characters).", { exact: true }).waitFor();
  await form.getByLabel("Full name").fill("Studio Developer");
  await form.getByLabel("Designation (optional)").fill("Backend Engineer");
  await form.getByLabel("Location (optional)").fill("Chennai");
  await form.getByLabel("Email (optional)").fill("bad-email");
  await form.getByLabel("Biography (optional)").fill("Building reliable software.");
  await form.getByRole("button", { name: "Create profile" }).click();
  await form.getByText("Enter a valid email address.", { exact: true }).waitFor();
  await form.getByLabel("Email (optional)").fill("studio@example.org");
  await form.getByRole("button", { name: "Select portrait" }).click();
  await picker.getByRole("button", { name: "Select architecture.png" }).waitFor();
  assert.equal(await picker.getByRole("button", { name: "Select resume.pdf" }).count(), 0);
  await picker.getByRole("button", { name: "Select architecture.png" }).click();
  await form.getByText("architecture.png", { exact: true }).waitFor();
  assert.equal(await form.getByLabel("Full name").inputValue(), "Studio Developer");
  await page.screenshot({ path: "wave-screenshots/studio-profile-form-dark.png" });
  await form.getByRole("button", { name: "Create profile" }).click();
  await form.waitFor({ state: "hidden" });
  await page.getByRole("heading", { name: "Profile (2)", exact: true }).waitFor();
  const createdProfile = profiles.find(value => value.fullName === "Studio Developer");
  assert.equal(createdProfile.imageId, 13);
  assert.equal(createdProfile.email, "studio@example.org");
  await page.screenshot({ path: "wave-screenshots/studio-profile-dark.png" });
  let profileDetails = await openCatalogForm("View Studio Developer", "Studio Developer");
  await profileDetails.getByText("Building reliable software.", { exact: true }).waitFor();
  await profileDetails.getByRole("button", { name: "Preview portrait" }).click();
  await preview.getByRole("button", { name: "Download" }).waitFor();
  const portraitDownload = page.waitForEvent("download");
  await preview.getByRole("button", { name: "Download" }).click();
  assert.deepEqual(await readFile(await (await portraitDownload).path()), pngBytes);
  await preview.getByRole("button", { name: "Close", exact: true }).click();
  await profileDetails.waitFor();
  await profileDetails.getByRole("button", { name: "Close", exact: true }).click();
  form = await openCatalogForm("Edit Studio Developer", "Edit profile");
  await form.getByText("architecture.png", { exact: true }).waitFor();
  await form.getByLabel("Designation (optional)").fill("Software Engineer");
  await form.getByRole("button", { name: "Remove", exact: true }).click();
  await form.getByText("No portrait selected", { exact: true }).waitFor();
  await form.getByRole("button", { name: "Select portrait" }).click();
  await picker.getByRole("button", { name: "Select architecture.png" }).click();
  await form.getByText("architecture.png", { exact: true }).waitFor();
  await page.setViewportSize({ width: 320, height: 700 });
  assert.ok(await form.evaluate(element => element.getBoundingClientRect().width <= innerWidth && element.getBoundingClientRect().height <= innerHeight));
  await page.screenshot({ path: "wave-screenshots/studio-profile-form-mobile.png" });
  await form.getByRole("button", { name: "Save changes" }).click();
  await form.waitFor({ state: "hidden" });
  await page.getByRole("heading", { name: "Profile (2)", exact: true }).waitFor();
  assert.equal(profiles.find(value => value.id === createdProfile.id).designation, "Software Engineer");
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.screenshot({ path: "wave-screenshots/studio-profile-mobile.png" });
  await page.setViewportSize({ width: 1440, height: 900 });

  await navigate("Social links");
  await page.getByRole("heading", { name: "Social links (1)", exact: true }).waitFor();
  form = await openCatalogForm("Add social link", "Add social link");
  await form.getByRole("button", { name: "Create social link" }).click();
  await form.getByText("Select an available profile.", { exact: true }).waitFor();
  await form.getByLabel("Profile", { exact: true }).selectOption(String(createdProfile.id));
  await form.getByLabel("Platform", { exact: true }).fill("GitHub");
  await form.getByLabel("Profile URL").fill("http://github.com/example");
  await form.getByRole("button", { name: "Create social link" }).click();
  await form.getByText("Enter a valid HTTPS URL without credentials.", { exact: true }).waitFor();
  await form.getByLabel("Profile URL").fill("https://github.com/example");
  await form.getByLabel("Display order").fill("2");
  await page.screenshot({ path: "wave-screenshots/studio-social-form-dark.png" });
  await form.getByRole("button", { name: "Create social link" }).click();
  await form.waitFor({ state: "hidden" });
  await page.getByRole("heading", { name: "Social links (2)", exact: true }).waitFor();
  assert.equal(socialLinks.find(value => value.platform === "GitHub").profileId, createdProfile.id);
  await page.getByRole("button", { name: "Switch to light theme" }).click();
  await page.waitForFunction(() => document.documentElement.dataset.theme === "light");
  await page.screenshot({ path: "wave-screenshots/studio-social-light.png" });
  profileDetails = await openCatalogForm("View GitHub", "GitHub");
  assert.equal(await profileDetails.getByRole("link", { name: "https://github.com/example" }).getAttribute("href"), "https://github.com/example");
  await profileDetails.getByRole("button", { name: "Close", exact: true }).click();
  form = await openCatalogForm("Edit GitHub", "Edit social link");
  await form.getByLabel("Display order").fill("0");
  await form.getByLabel("Profile URL").fill("https://github.com/example/updated");
  await form.getByRole("button", { name: "Save changes" }).click();
  await form.waitFor({ state: "hidden" });
  await page.getByRole("heading", { name: "Social links (2)", exact: true }).waitFor();
  assert.equal(socialLinks.find(value => value.platform === "GitHub").displayOrder, 0);
  assert.equal(socialLinks.find(value => value.platform === "GitHub").url, "https://github.com/example/updated");
  await page.setViewportSize({ width: 320, height: 700 });
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.screenshot({ path: "wave-screenshots/studio-social-mobile.png" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await navigate("Profile");
  await page.getByRole("heading", { name: "Profile (2)", exact: true }).waitFor();
  deletion = await openCatalogForm("Delete Studio Developer", "Delete profile");
  await deletion.getByRole("button", { name: "Delete profile", exact: true }).click();
  await deletion.getByRole("alert").filter({ hasText: "This record may be in use" }).waitFor();
  await deletion.getByRole("button", { name: "Cancel", exact: true }).click();
  await navigate("Social links");
  await page.getByRole("heading", { name: "Social links (2)", exact: true }).waitFor();
  deletion = await openCatalogForm("Delete GitHub", "Delete social link");
  await deletion.getByRole("button", { name: "Delete social link", exact: true }).click();
  await deletion.waitFor({ state: "hidden" });
  await page.getByRole("heading", { name: "Social links (1)", exact: true }).waitFor();
  await navigate("Profile");
  await page.getByRole("heading", { name: "Profile (2)", exact: true }).waitFor();
  deletion = await openCatalogForm("Delete Studio Developer", "Delete profile");
  await deletion.getByRole("button", { name: "Delete profile", exact: true }).click();
  await deletion.waitFor({ state: "hidden" });
  await page.getByRole("heading", { name: "Profile (1)", exact: true }).waitFor();
  assert.ok(mediaItems.some(value => value.id === 13));
  await navigate("Overview");
  await waitDashboard();
  await waitTotals({ ...totals, media: 11 });
  console.log("PASS: Studio profile and social-link CRUD, HTTPS and email validation, private portrait preview/download, relation conflict, media retention and responsive layout.");

  // Phase 6.8: resume versions, required PDF, active-record protection,
  // authenticated preview/download and document preservation.
  await navigate("Resume");
  await page.getByRole("heading", { name: "Resume (2)", exact: true }).waitFor();
  assert.ok(await page.getByRole("button", { name: "Edit Current resume", exact: true }).isDisabled());
  assert.ok(await page.getByRole("button", { name: "Delete Current resume", exact: true }).isDisabled());
  await page.getByText("Active", { exact: true }).waitFor();
  await page.getByText("Inactive", { exact: true }).waitFor();
  form = await openCatalogForm("Add resume", "Add resume");
  await form.getByRole("button", { name: "Create resume" }).click();
  await form.getByText("Title is required (up to 150 characters).", { exact: true }).waitFor();
  await form.getByText("Select a PDF resume from the media library.", { exact: true }).waitFor();
  await form.getByLabel("Resume title").fill("Backend Engineer 2026");
  await form.getByRole("button", { name: "Select PDF", exact: true }).click();
  await picker.getByRole("button", { name: "Select resume.pdf" }).waitFor();
  assert.equal(await picker.getByRole("button", { name: "Select architecture.png" }).count(), 0);
  assert.equal(await picker.getByRole("button", { name: "Select pending.png" }).count(), 0);
  await picker.getByRole("button", { name: "Select resume.pdf" }).click();
  await form.getByText("resume.pdf", { exact: true }).waitFor();
  assert.equal(await form.getByLabel("Resume title").inputValue(), "Backend Engineer 2026");
  await page.screenshot({ path: "wave-screenshots/studio-resume-form-light.png" });
  await form.getByRole("button", { name: "Create resume" }).click();
  await form.waitFor({ state: "hidden" });
  await page.getByRole("heading", { name: "Resume (3)", exact: true }).waitFor();
  const createdResume = resumes.find(value => value.title === "Backend Engineer 2026");
  assert.equal(createdResume.active, false);
  assert.equal(createdResume.documentId, 15);
  await page.screenshot({ path: "wave-screenshots/studio-resume-light.png" });

  let resumeDetails = await openCatalogForm("View Backend Engineer 2026", "Backend Engineer 2026");
  await resumeDetails.getByText("resume.pdf", { exact: true }).waitFor();
  await resumeDetails.getByRole("button", { name: "Preview PDF" }).click();
  await preview.getByRole("button", { name: "Download" }).waitFor();
  const resumeDownload = page.waitForEvent("download");
  await preview.getByRole("button", { name: "Download" }).click();
  assert.deepEqual(await readFile(await (await resumeDownload).path()), pdfBytes);
  await preview.getByRole("button", { name: "Close", exact: true }).click();
  await resumeDetails.waitFor();
  await resumeDetails.getByRole("button", { name: "Close", exact: true }).click();

  // Simulate a second uploaded PDF to test changing a resume's document.
  const replacementPdf = asset(++mediaSequence, "resume-updated.pdf", "application/pdf", pdfBytes.length);
  mediaItems.unshift(replacementPdf);
  mediaBytes.set(replacementPdf.id, pdfBytes);
  form = await openCatalogForm("Edit Backend Engineer 2026", "Edit resume");
  await form.getByText("resume.pdf", { exact: true }).waitFor();
  await form.getByRole("button", { name: "Change PDF" }).click();
  await picker.getByRole("button", { name: "Select resume-updated.pdf" }).click();
  await form.getByText("resume-updated.pdf", { exact: true }).waitFor();
  await form.getByLabel("Resume title").fill("Backend Engineer 2026 updated");
  await page.setViewportSize({ width: 320, height: 700 });
  assert.ok(await form.evaluate(element => element.getBoundingClientRect().width <= innerWidth && element.getBoundingClientRect().height <= innerHeight));
  await page.screenshot({ path: "wave-screenshots/studio-resume-form-mobile.png" });
  await form.getByRole("button", { name: "Save changes" }).click();
  await form.waitFor({ state: "hidden" });
  await page.getByText("Backend Engineer 2026 updated", { exact: true }).waitFor();
  assert.equal(resumes.find(value => value.id === createdResume.id).documentId, replacementPdf.id);
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.screenshot({ path: "wave-screenshots/studio-resume-mobile.png" });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.getByRole("button", { name: "Switch to dark theme" }).click();
  await page.waitForFunction(() => document.documentElement.dataset.theme === "dark");
  await page.screenshot({ path: "wave-screenshots/studio-resume-dark.png" });

  // An active state change on the server after opening an edit form is a conflict.
  form = await openCatalogForm("Edit Backend Engineer 2026 updated", "Edit resume");
  await form.getByText("resume-updated.pdf", { exact: true }).waitFor();
  const updatedResume = resumes.find(value => value.id === createdResume.id);
  resumes.find(value => value.id === 1).active = false;
  updatedResume.active = true;
  await form.getByRole("button", { name: "Save changes" }).click();
  await form.getByRole("alert").filter({ hasText: "An active resume cannot be edited" }).waitFor();
  await form.getByRole("button", { name: "Cancel", exact: true }).click();
  await page.getByRole("heading", { name: "Resume (3)", exact: true }).waitFor();
  assert.ok(await page.getByRole("button", { name: "Delete Backend Engineer 2026 updated", exact: true }).isDisabled());
  updatedResume.active = false;
  resumes.find(value => value.id === 1).active = true;
  await page.getByRole("button", { name: "Refresh records" }).click();
  await page.getByRole("heading", { name: "Resume (3)", exact: true }).waitFor();
  deletion = await openCatalogForm("Delete Backend Engineer 2026 updated", "Delete resume");
  await deletion.getByText("The PDF document will remain in the media library.").waitFor();
  await deletion.getByRole("button", { name: "Delete resume", exact: true }).click();
  await deletion.waitFor({ state: "hidden" });
  await page.getByRole("heading", { name: "Resume (2)", exact: true }).waitFor();
  assert.ok(mediaItems.some(value => value.id === replacementPdf.id));
  assert.ok(mediaItems.some(value => value.id === 15));
  // Remove the artificial second upload after verifying record deletion retained it.
  mediaItems = mediaItems.filter(value => value.id !== replacementPdf.id);
  mediaBytes.delete(replacementPdf.id);
  await page.getByRole("button", { name: "Switch to light theme" }).click();
  await page.waitForFunction(() => document.documentElement.dataset.theme === "light");
  await navigate("Overview");
  await waitDashboard();
  await waitTotals({ ...totals, media: 11 });
  console.log("PASS: Studio resume CRUD, required ready PDF, replacement, private preview/download, active-state protection and media retention.");

  // Phase 7.1: explicit publication controls, cancellation, status
  // refresh, failure handling and a single active resume.
  await navigate("Projects");
  await page.getByRole("heading", { name: "Projects (12)", exact: true }).waitFor();
  let publication = await openCatalogForm("Publish Project 2", "Publish project");
  await publication.getByRole("button", { name: "Cancel", exact: true }).click();
  assert.equal(projects.find(value => value.id === 2).status, "DRAFT");
  publication = await openCatalogForm("Publish Project 2", "Publish project");
  await publication.getByRole("button", { name: "Publish project", exact: true }).click();
  await publication.waitFor({ state: "hidden" });
  await page.getByRole("button", { name: "Unpublish Project 2", exact: true }).waitFor();
  assert.ok(await page.getByRole("button", { name: "Edit Project 2", exact: true }).isDisabled());
  assert.ok(await page.getByRole("button", { name: "Delete Project 2", exact: true }).isDisabled());
  assert.equal(projects.find(value => value.id === 2).status, "PUBLISHED");
  await page.screenshot({ path: "wave-screenshots/studio-publication-projects-light.png" });
  publication = await openCatalogForm("Unpublish Project 2", "Unpublish project");
  await publication.getByRole("button", { name: "Unpublish project", exact: true }).click();
  await publication.waitFor({ state: "hidden" });
  await page.getByRole("button", { name: "Publish Project 2", exact: true }).waitFor();
  assert.ok(await page.getByRole("button", { name: "Edit Project 2", exact: true }).isEnabled());

  await navigate("Resume");
  await page.getByRole("heading", { name: "Resume (2)", exact: true }).waitFor();
  const previous = resumes.find(value => value.id === 2);
  const current = resumes.find(value => value.id === 1);
  const pdf = mediaItems.find(value => value.id === previous.documentId);
  pdf.status = "PENDING";
  publication = await openCatalogForm("Activate Previous resume", "Activate resume");
  await publication.getByRole("button", { name: "Activate resume", exact: true }).click();
  await publication.getByRole("alert").filter({ hasText: "The attached file may not be ready" }).waitFor();
  assert.ok(current.active && !previous.active);
  pdf.status = "READY";
  await publication.getByRole("button", { name: "Cancel", exact: true }).click();
  await page.getByRole("button", { name: "Activate Previous resume", exact: true }).waitFor();
  await page.setViewportSize({ width: 320, height: 700 });
  publication = await openCatalogForm("Activate Previous resume", "Activate resume");
  assert.ok(await publication.evaluate(element => element.getBoundingClientRect().width <= innerWidth && element.getBoundingClientRect().height <= innerHeight));
  await page.screenshot({ path: "wave-screenshots/studio-publication-resume-mobile.png" });
  await publication.getByRole("button", { name: "Activate resume", exact: true }).click();
  await publication.waitFor({ state: "hidden" });
  await page.getByRole("button", { name: "Deactivate Previous resume", exact: true }).waitFor();
  assert.ok(previous.active && !current.active);
  assert.ok(await page.getByRole("button", { name: "Delete Previous resume", exact: true }).isDisabled());
  assert.ok(await page.getByRole("button", { name: "Edit Current resume", exact: true }).isEnabled());
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.getByRole("button", { name: "Switch to dark theme" }).click();
  await page.waitForFunction(() => document.documentElement.dataset.theme === "dark");
  await page.screenshot({ path: "wave-screenshots/studio-publication-resume-dark.png" });
  publication = await openCatalogForm("Deactivate Previous resume", "Deactivate resume");
  await publication.getByRole("button", { name: "Deactivate resume", exact: true }).click();
  await publication.waitFor({ state: "hidden" });
  await page.getByRole("button", { name: "Activate Previous resume", exact: true }).waitFor();
  assert.equal(resumes.filter(value => value.active).length, 0);
  publication = await openCatalogForm("Activate Current resume", "Activate resume");
  await publication.getByRole("button", { name: "Activate resume", exact: true }).click();
  await publication.waitFor({ state: "hidden" });
  await page.getByRole("button", { name: "Deactivate Current resume", exact: true }).waitFor();
  assert.ok(current.active && !previous.active);
  assert.ok(mediaItems.some(value => value.id === 15));
  await page.getByRole("button", { name: "Switch to light theme" }).click();
  await page.waitForFunction(() => document.documentElement.dataset.theme === "light");
  await navigate("Overview");
  await waitDashboard();
  console.log("PASS: Studio project publishing, resume activation switching, confirmation, conflict recovery, protected edits and responsive layout.");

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
