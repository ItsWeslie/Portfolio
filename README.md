# Sam Weslie — Developer Portfolio

React / Vite portfolio with WesMind, an AI-powered portfolio assistant.

## SEO configuration

The default canonical origin is the repository's public homepage: https://portfolio-mu-dun-70.vercel.app/.

Set `VITE_SITE_URL` in the production build environment if the public domain changes (HTTPS origin only). The build produces static canonical, description, Open Graph, Twitter Card and JSON-LD tags, plus robots.txt and a single-page sitemap for production. Preview and CI builds use noindex without a sitemap. On non-Vercel staging hosts set `SEO_INDEXABLE=false`. Ensure Vercel's system environment variables are available to builds.

The share image reuses the existing hero portrait at `public/social-portrait-v1.png`. If replacing it, update the image and filename in `scripts/seo.mjs` and the hero reference together. The standalone wave lab is excluded from the sitemap and receives noindex on Vercel through a query-specific header.

After production deployment, validate the HTML source, robots.txt, sitemap.xml and image URL; submit the sitemap in Search Console. Live indexing and sharing-card caching are external to the application.

Run `npm test` and `npm run build` for validation.

## Production release

See [.env.example](.env.example) for public frontend settings and [the release checklist](docs/RELEASE.md) for deployment, live service validation and rollback. Production-mode builds validate required settings and reject the dedicated CI mocks. The development marquee is visible in production and preview by default; set `VITE_SHOW_DEVELOPMENT_NOTICE=false` to hide it.

## Weslie Studio / WesMind 2.0

[Phase 1 architecture and requirements](docs/architecture/WESLIE-STUDIO-PHASE-1.md): proposed CMS, cloud storage, publication contracts and deferred RAG architecture. No backend implementation or provider provisioning yet.
