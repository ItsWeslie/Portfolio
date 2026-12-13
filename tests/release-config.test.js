import test from "node:test";
import assert from "node:assert/strict";
import { resolveReleaseConfig } from "../scripts/release-config.mjs";

const configured = {
  VERCEL_ENV: "production",
  VITE_WESMIND_API_URL: "https://wesmind.example.invalid/chat",
  VITE_EMAILJS_SERVICE_ID: "service_release_check",
  VITE_EMAILJS_TEMPLATE_ID: "template_release_check",
  VITE_EMAILJS_PUBLIC_KEY: "release_check_public_key",
};

test("production requires all public integration settings", () => {
  assert.deepEqual(resolveReleaseConfig(configured), { production: true, showNotice: true });
  for (const key of ["VITE_WESMIND_API_URL", "VITE_EMAILJS_SERVICE_ID", "VITE_EMAILJS_TEMPLATE_ID", "VITE_EMAILJS_PUBLIC_KEY"]) {
    assert.throws(() => resolveReleaseConfig({...configured, [key]: " "}), new RegExp(key));
  }
});

test("production rejects unsafe URLs and CI mock settings", () => {
  for (const url of ["http://example.com/chat", "https://user:password@example.com/chat", "//example.com/chat", "javascript:alert(1)", "/__wesmind-smoke-api"]) {
    assert.throws(() => resolveReleaseConfig({...configured,VITE_WESMIND_API_URL:url}));
  }
  for (const [key,value] of [["VITE_EMAILJS_SERVICE_ID","service_ci_mock"],["VITE_EMAILJS_TEMPLATE_ID","template_ci_mock"],["VITE_EMAILJS_PUBLIC_KEY","ci_mock_public_key"]]) {
    assert.throws(() => resolveReleaseConfig({...configured,[key]:value}), /CI-only/);
  }
  assert.equal(resolveReleaseConfig({...configured,VITE_WESMIND_API_URL:"/api/wesmind"}).production,true);
});

test("preview and local development remain usable without live credentials", () => {
  assert.deepEqual(resolveReleaseConfig({VERCEL_ENV:"preview"}),{production:false,showNotice:true});
  assert.deepEqual(resolveReleaseConfig({VERCEL_ENV:"production"},"serve"),{production:false,showNotice:true});
  assert.equal(resolveReleaseConfig({...configured,VITE_SHOW_DEVELOPMENT_NOTICE:"true"}).showNotice,true);
  assert.equal(resolveReleaseConfig({...configured,VITE_SHOW_DEVELOPMENT_NOTICE:"false"}).showNotice,false);
  assert.equal(resolveReleaseConfig({VITE_SHOW_DEVELOPMENT_NOTICE:"false"}).showNotice,false);
  assert.throws(()=>resolveReleaseConfig({REQUIRE_PRODUCTION_CONFIG:"true"}),/Missing production configuration/);
});
