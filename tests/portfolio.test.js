import test from "node:test";
import assert from "node:assert/strict";
import { filterProjects, resolveSelection } from "../src/features/projects/projectFilters.js";
import { filterCertifications, getCertificatePage, selectVisible, paginationItems } from "../src/features/certifications/certificateFilters.js";
import { getActiveSection } from "../src/features/navigation/activeSection.js";
import { requestWesMindReply } from "../src/features/wesmind/wesmindService.js";

const projects = [
  { id: 1, title: "Employee Management", slug: "ems", description: "Workforce", stack: ["React", "Java"], category: "Full Stack" },
  { id: 2, title: "Bus Pass", slug: "bus-pass", description: "Student travel", stack: ["Java"], category: "Full Stack" },
  { id: 3, title: "Student Results", slug: "results", description: "Publishing results", stack: ["Java", "MySQL"], category: "Full Stack" },
];

test("project search switches hidden selection", () => {
  assert.equal(resolveSelection(filterProjects(projects, " BUS ", "All"), 1).id, 2);
});
test("project filter retains a visible selection", () => {
  assert.equal(resolveSelection(filterProjects(projects, "", "Java"), 3).id, 3);
});
test("project filter and query return no stale detail", () => {
  assert.equal(resolveSelection(filterProjects(projects, "Bus", "React"), 1), null);
  assert.equal(resolveSelection([], 1), null);
});
test("project category filter retains all matching items", () => {
  assert.equal(filterProjects(projects, "", "Full Stack").length, 3);
});

const certificates = [
  { id: 1, title: "Core Java", issuer: "T4TEQ", year: "2025", category: "Java" },
  { id: 2, title: "Programming in Java", issuer: "NPTEL", year: "2025", category: "Java" },
  { id: 3, title: "SQL", issuer: "HackerRank", year: "2024", category: "Database" },
];
test("certificate filters cannot display an excluded credential", () => {
  assert.equal(selectVisible(filterCertifications(certificates, "", "Database", "newest"), 1).id, 3);
  assert.equal(selectVisible(filterCertifications(certificates, " NPTEL ", "Java", "newest"), 1).id, 2);
  assert.equal(selectVisible(filterCertifications(certificates, "NPTEL", "Database", "newest"), 1), null);
});
test("certificate sorting and search are stable and do not mutate data", () => {
  assert.equal(filterCertifications(certificates, "", "All", "oldest")[0].id, 3);
  assert.equal(filterCertifications(certificates, "2025", "All", "title").length, 2);
  assert.equal(certificates[0].id, 1);
});
test("certificate pagination clamps invalid pages and selects from the current page", () => {
  const entries = Array.from({ length: 13 }, (_, i) => ({ id: i + 1 }));
  const second = getCertificatePage(entries, 2, 5);
  assert.equal(second.safePage, 2);
  assert.equal(selectVisible(second.visible, 1).id, 6);
  assert.equal(getCertificatePage(entries, 99, 5).safePage, 3);
  assert.equal(getCertificatePage(entries, -1, 5).safePage, 1);
  assert.equal(selectVisible([], 1), null);
});
test("pagination produces bounded page controls", () => {
  assert.deepEqual(paginationItems(5, 10), [1, "left", 4, 5, 6, "right", 10]);
  assert.deepEqual(paginationItems(1, 3), [1, 2, 3]);
});
test("navigation highlights the visible section and last section at page bottom", () => {
  const sections = [{ id: "home", top: -200 }, { id: "about", top: 80 }, { id: "contact", top: 900 }];
  assert.equal(getActiveSection(sections, 110, false), "about");
  assert.equal(getActiveSection(sections, 0, false), "home");
  assert.equal(getActiveSection(sections, 110, true), "contact");
  assert.equal(getActiveSection([], 0, false), "home");
});

const api = "https://example.invalid/wesmind";
const signal = new AbortController().signal;
test("WesMind keeps the backend request contract and validates successful replies", async () => {
  const reply = await requestWesMindReply(api, "Hello", signal, async (url, options) => {
    assert.equal(url, api);
    assert.equal(options.method, "POST");
    assert.equal(options.headers["Content-Type"], "application/json");
    assert.deepEqual(JSON.parse(options.body), { message: "Hello" });
    assert.equal(options.signal, signal);
    return { ok: true, json: async () => ({ reply: " Hello " }) };
  });
  assert.equal(reply, "Hello");
});
test("WesMind rejects HTTP failures, missing configuration and network failures", async () => {
  await assert.rejects(requestWesMindReply(api, "Hi", signal, async () => ({ ok: false, status: 503 })), /503/);
  await assert.rejects(requestWesMindReply("", "Hi", signal, async () => assert.fail("unexpected network call")), /not configured/);
  await assert.rejects(requestWesMindReply(api, "Hi", signal, async () => { throw new Error("network"); }), /network/);
});
test("WesMind rejects malformed JSON and invalid or empty replies", async () => {
  for (const reply of [null, 123, " "]) {
    await assert.rejects(requestWesMindReply(api, "Hi", signal, async () => ({ ok: true, json: async () => ({ reply }) })), /invalid reply/);
  }
  await assert.rejects(requestWesMindReply(api, "Hi", signal, async () => ({ ok: true, json: async () => { throw new Error("bad JSON"); } })), /bad JSON/);
});
test("WesMind forwards request cancellation to fetch", async () => {
  const controller = new AbortController();
  controller.abort();
  await assert.rejects(requestWesMindReply(api, "Hi", controller.signal, async (_, options) => {
    assert.equal(options.signal, controller.signal);
    options.signal.throwIfAborted();
  }), { name: "AbortError" });
});
