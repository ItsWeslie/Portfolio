// Only public client configuration belongs in VITE_* variables.
const emailKeys = [
  "VITE_EMAILJS_SERVICE_ID",
  "VITE_EMAILJS_TEMPLATE_ID",
  "VITE_EMAILJS_PUBLIC_KEY",
];

export function resolveReleaseConfig(env = {}, command = "build") {
  const production = command === "build" &&
    (env.VERCEL_ENV === "production" || env.REQUIRE_PRODUCTION_CONFIG === "true");
  const showNotice = env.VITE_SHOW_DEVELOPMENT_NOTICE === "true" ||
    (env.VITE_SHOW_DEVELOPMENT_NOTICE !== "false" && !production);
  if (production) {
    const missing = ["VITE_WESMIND_API_URL", ...emailKeys].filter(key => !env[key]?.trim());
    if (missing.length) throw new Error("Missing production configuration: " + missing.join(", "));
    const api = env.VITE_WESMIND_API_URL.trim();
    if (api === "/__wesmind-smoke-api") throw new Error("CI-only WesMind endpoint is not permitted in production.");
    // Permit an HTTPS backend or an existing same-origin proxy. Never accept credentials in URLs.
    if (api.startsWith("/") && !api.startsWith("//") && !api.includes("\\") && !/[\r\n\t]/.test(api)) {
      // Same-origin endpoint.
    } else {
      let url;
      try { url = new URL(api); }
      catch { throw new Error("VITE_WESMIND_API_URL must be an HTTPS URL or same-origin path."); }
      if (url.protocol !== "https:" || url.username || url.password || url.hash) {
        throw new Error("VITE_WESMIND_API_URL must be an HTTPS URL without credentials or fragments.");
      }
    }
    if (emailKeys.some(key => ["service_ci_mock", "template_ci_mock", "ci_mock_public_key"].includes(env[key].trim()))) {
      throw new Error("CI-only EmailJS configuration is not permitted in production.");
    }
  }
  return { production, showNotice };
}
