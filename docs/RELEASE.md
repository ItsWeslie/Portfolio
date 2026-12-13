# Production release checklist

Branch: `feature/editorial-identity-hero`. Do not merge or promote a deployment until the repository owner approves the release.

## Before release

- [ ] Latest commit passes unit tests, ESLint, build budgets, production-mode checks, functional and browser smoke tests.
- [ ] Review light/dark screenshots, narrow phones, tablet and desktop layout. Verify on at least one real mobile device and with keyboard/screen reader.
- [ ] Confirm Vercel production domain and public frontend settings. See .env.example.
- [ ] Set VITE_WESMIND_API_URL to the real HTTPS backend endpoint or an existing same-origin proxy. Set the real EmailJS service ID, template ID and public key. Do not store server-side API keys or private keys in VITE_* variables; Vite embeds them into the browser bundle.
- [ ] Confirm backend CORS and EmailJS allowed origins include the intended frontend domain. Verify server-side abuse/rate limiting and email delivery configuration.
- [ ] Deploy this branch as a preview with real integration settings, and verify one authorized test question and one authorized contact message. Existing automated tests use simulated responses; they do not establish live delivery.
- [ ] Confirm resume/certificate downloads and outbound GitHub/LinkedIn links on the preview.
- [ ] Confirm the production canonical domain, social image and sitemap. Check that preview deployments remain noindex. Keep Vercel deployment protection configured appropriately.
- [ ] Verify actual device performance and accessibility manually. Image recompression and a full accessibility conformance audit have not been completed.

## Production promotion

Use the existing Vercel project and approved release process. The application requires Node 22 for CI; use the same Node major version in Vercel. Set the framework preset to Vite, install with npm ci, build with npm run build, and publish dist.

Production builds reject missing integration settings and the CI-only mock endpoint/EmailJS identifiers. Non-Vercel production builds must set REQUIRE_PRODUCTION_CONFIG=true and SEO_INDEXABLE=true. The development notice is hidden in production by default; VITE_SHOW_DEVELOPMENT_NOTICE=true restores it.

Only promote after approval and successful preview verification. Do not publish the isolated synthetic CI build.

## After deployment

- [ ] Verify the actual deployment serves HTML, fonts, images, worker scripts and PDFs correctly.
- [ ] Verify live WesMind and EmailJS with authorized test requests.
- [ ] Check production robots.txt, sitemap.xml, canonical metadata and social preview. Submit the production sitemap in Search Console.
- [ ] Monitor frontend errors and service failures in the existing hosting/backend dashboards.
- [ ] Record deployed commit and previous known-good deployment for rollback.

## Rollback

If the new release breaks key workflows, restore the previous known-good production deployment using Vercel's deployment controls and investigate the failing commit on a feature branch. Do not reset or force-push main.

CI uses fictional public integration settings for an isolated production-mode build and a separate mock-configured browser preview. Neither artifact is deployed by the validation workflow.
