# Weslie Studio / WesMind 2.0 — Phase 1: Architecture and requirements

Status: proposed foundation for review. No backend, cloud resources or database migrations are provisioned by this phase.

## Scope and baseline

The current Portfolio repository is a React/Vite frontend. The inspected feature branch contains four projects, ten technologies in four display groups, five certificates, four education records, an editorial hero/about and a static resume. The existing WesMind client posts {message} and expects {reply}; its backend is not present in the inspected repository. No changes to that API or the approved public design are required in Phase 1.

Weslie Portfolio: public site. Weslie Studio: private administration. WesMind: public knowledge assistant. Build the CMS and publication workflow first, then index the published knowledge for RAG.

Recommended topology: existing React frontend with a lazy-loaded /studio admin route (route split, not a security boundary), separate Spring Boot backend repository, one PostgreSQL database with pgvector enabled only when RAG is introduced, private cloud object storage. A modular monolith is sufficient for one administrator and moderate portfolio traffic. Repository creation, provider selection and deployment require owner approval.

## Modules and implementation boundaries

| Module | Responsibility |
| --- | --- |
| auth | Single administrator, session login/logout, authorization |
| profile | Hero/about content and social links |
| project | Projects and technology associations |
| technology | Technology categories, display order and allowlisted icon keys |
| education | Academic records |
| certification | Credentials and certificate assets |
| experience | Professional experience; later content module |
| resume | Versioned resume and published download |
| media | File metadata, validation, upload/download lifecycle, storage adapter |
| publication | Draft validation, revision history, public snapshots, publication events |
| knowledge | Approved knowledge documents, indexing queue, versioned retrieval |
| wesmind | Spring AI retrieval, model gateway, citations and conversation context |
| common | Errors, validation, security, configuration and observability |

Package by feature with controller/service/repository/entity/dto subdivisions where needed. Avoid generic factories and interfaces unless a real variation exists. Use Spring Data JPA, Flyway, Spring Security, Bean Validation, and later Spring AI. Choose compatible stable framework versions in Phase 2 against official compatibility documentation; do not pin speculative versions now.

## Data model

PostgreSQL is the authority for content and publication. Object storage is the authority for file bytes; pgvector is a rebuildable derived index. Use UUID primary keys, UTC timestamps, optimistic locking on editable records, and foreign keys. Dates must represent actual precision (year-only certificates must not invent dates).

### Content registry and draft tables

| Table | Main fields / constraints |
| --- | --- |
| admin_users | id, email unique, password_hash, enabled, created_at, updated_at |
| content_items | id, type, slug unique within type, published_revision_id nullable, archived_at nullable, draft_version, created_at, updated_at |
| profiles | content_id PK/FK, name, role, hero_quote, biography, avatar_asset_id, portrait_asset_id |
| profile_links | id, profile_id FK, label, url, display_order |
| about_chapters | id, profile_id FK, heading, accent, body, display_order |
| projects | content_id PK/FK, title, summary, description, category, project_status, featured, thumbnail_asset_id, github_url nullable, live_url nullable, display_order |
| technology_categories | id, name unique, display_order |
| technologies | content_id PK/FK, name, category_id FK, icon_key or icon_asset_id, display_order |
| project_technologies | project_id FK, technology_id FK, display_order; composite unique pair |
| education_records | content_id PK/FK, title, full_title, institution nullable, start_year, end_year nullable, score_label nullable, summary, display_order |
| education_focus | education_id FK, label, display_order |
| certifications | content_id PK/FK, title, issuer, issue_year, issue_date nullable, category, credential_url nullable, preview_asset_id nullable, document_asset_id, display_order |
| experiences | content_id PK/FK, organization, role, date range, summary, display_order |
| resumes | content_id PK/FK, title, document_asset_id, display_order; one active published resume |

The per-type tables contain the latest editable draft. A content item can exist without publication. Editing a published item's draft does not change the public site.

### Files, publication and knowledge

| Table | Main fields / constraints |
| --- | --- |
| media_assets | id, object_key unique, original_name, content_type, byte_size, checksum, visibility, upload_status, created_at |
| content_revisions | id, content_id FK, revision_no, public_payload JSONB, published_at, published_by FK; unique (content_id, revision_no); immutable after publication |
| revision_assets | revision_id FK, asset_id FK; tracks live and historical references |
| publication_state | singleton id, generation, updated_at; bumped transactionally for public changes |
| knowledge_documents | id, owner_content_id FK, asset_id nullable FK, title, audience, enabled, created_at |
| knowledge_jobs | id, content_id FK, target_revision_id nullable FK, operation, status, attempt_count, next_attempt_at, locked_until, last_error, created_at; unique idempotency key |
| knowledge_index_versions | id, content_id FK, revision_id FK, document_id nullable FK, embedding_model, state, indexed_at |
| vector_store | Spring AI-compatible chunk id, content, metadata, embedding; model dimensions set in Phase 9 |

Publication states are derived: DRAFT (no published revision), PUBLISHED (published pointer), UNPUBLISHED (previous revision but no live pointer), ARCHIVED (archived_at set). Indexing status is separate: NOT_INDEXED, PENDING, PROCESSING, INDEXED, FAILED, STALE, REMOVED. Keep historical revisions and assets according to a retention policy; do not delete referenced assets. The knowledge job and vector tables are implemented in the knowledge phase, not the initial foundation. Until then, publication works independently.

One published snapshot per content item contains only approved public fields, versioned asset IDs and technology IDs. Public responses resolve associated published technology records; draft data and internal storage keys are never serialized. Prevent unpublishing a technology or deleting a referenced asset while an active public record needs it. For new icons use a controlled frontend icon registry and safe fallback asset; never serialize JavaScript components or execute arbitrary uploaded SVG.

## Publication and freshness

1. Administrator creates/updates a draft using expected draft_version. Stale updates return 409.
2. Uploads reach READY after size/type/signature validation and object verification. Publish rejects missing/invalid assets and references to unpublished technologies.
3. Publish transaction writes an immutable approved revision, swaps the published pointer, bumps publication generation, and (once knowledge module exists) inserts a durable indexing job with the same transaction.
4. Public GET reads only current published snapshots, ordered by display_order and stable id. Aggregate read uses one consistent database snapshot. ETag uses publication generation. Successful empty lists are authoritative; the frontend must not resurrect static deleted content.
5. Edit drafts without affecting the public snapshot. Unpublish clears the pointer and bumps generation; archive preserves history. Never hard-delete active references.
6. On unpublish or replacement, invalidate the old public read-model cache and enqueue removal/reindex. Use conditional GET/revalidation; public data freshness is independent of AI indexing.

In Phase 7 migrate the existing public React components through mapping adapters rather than changing the approved presentation. Keep fallback static content only as an explicit migration/development mode, not silently on an authoritative empty response. On service failure show a controlled last-known-published cache/error state with freshness indication; avoid using private drafts.

## API conventions

Base /api/v1. Public GET endpoints require no login. /admin endpoints require admin authorization, server-side session verification, CSRF protection for mutations and strict CORS for explicitly approved origins. Prefer same-origin proxy or same-site custom domains for cookie sessions (HttpOnly, Secure in production, appropriate SameSite). No public signup. Use a one-time bootstrap mechanism for the first admin; never ship a default password. Rate limit login and public AI endpoints. Use JSON, ISO UTC timestamps, stable UUIDs, validated HTTPS outbound URLs, pagination for admin lists, and structured problem responses (status, code, message, fieldErrors, requestId). Never expose stack traces, credentials or raw index errors.

Public read endpoints:
- GET /portfolio — aggregate published profile, projects, technology groups, education, certificates, experience and current resume; ETag and conditional 304.
- GET /projects/{slug} — published project details; 404 for unknown/unpublished.
- GET /media/{id} — authorized public published file or short-lived redirect; use safe Content-Disposition.
- POST /wesmind/chat — existing {message} -> {reply} shape maintained until new assistant ships; extend additively with sessionId and sources later.

Admin endpoints:
- POST /admin/auth/login, POST /admin/auth/logout, GET /admin/auth/me; CSRF token bootstrap as required.
- GET /admin/{resource}, POST /admin/{resource}, GET /admin/{resource}/{id}, PATCH /admin/{resource}/{id} for projects, technologies, education, certifications, profiles, experiences, resumes; PATCH requires expected version.
- POST /admin/{resource}/{id}/publish, POST /admin/{resource}/{id}/unpublish, DELETE /admin/{resource}/{id} (archive, not destructive); publish validates revision and readiness.
- GET /admin/overview, GET /admin/{resource}/{id}/revisions, GET /admin/{resource}/{id}/preview.
- POST /admin/media/uploads (init), POST /admin/media/uploads/{id}/complete, GET /admin/media, GET /admin/media/{id}/download, DELETE /admin/media/{id} (only when unreferenced).
- Later: GET /admin/knowledge/jobs, POST /admin/knowledge/jobs/{id}/retry, POST /admin/knowledge/documents, POST /admin/wesmind/evaluate.

POST creates return 201; updates/publish return 200; archives return 204; 400 validation, 401 unauthenticated, 403 unauthorized, 404 absent, 409 conflicts, 413 too large, 415 unsupported media, 429 throttled. For large files use bounded upload sizes, quotas and a staged upload protocol.

Example public project DTO (illustrative):
```json
{
  "id": "uuid",
  "slug": "infyro-farms",
  "title": "Infyro Farms",
  "description": "Farm management application",
  "category": "Full Stack",
  "projectStatus": "Completed",
  "featured": true,
  "technologies": [{"id": "uuid", "name": "Spring Boot"}],
  "thumbnail": {"id": "uuid", "url": "/api/v1/media/uuid", "alt": "Project preview"},
  "githubUrl": "https://github.com/ItsWeslie/Infyro_farm_connect",
  "liveUrl": null,
  "displayOrder": 10
}
```

Do not confuse projectStatus (development progress) with publication state. Existing deck consumes image, github, stack and status; map thumbnail.url, githubUrl, technologies[].name and projectStatus. Make filter options dynamic. Certificate DTO exposes preview image and download URL separately; PDF documents require a thumbnail or PDF preview path, not an img src pointing at a PDF.

## Cloud storage

Recommend one managed PostgreSQL + pgvector provider, with either the same provider's storage (simplest initial operations) or S3-compatible object storage (portable). Supabase database/storage or Cloudflare R2 are candidates, not selected or provisioned. Validate current quotas/costs and SDK compatibility before Phase 4.

Use private buckets by default; expose only published assets explicitly approved for public access. Metadata contains opaque object keys, not expiring signed URLs. UUID names and immutable versioned object keys avoid collisions and stale cached images. Start with backend-controlled multipart uploads if volume is modest, or presigned direct uploads with finalize verification; never expose cloud credentials in the browser. Validate actual file signatures, size, allowed type, checksum, malicious files and processing time. Strip unsafe metadata where appropriate; restrict SVG and HTML. Separate public display files from knowledge-only files and private documents. Knowledge-only means eligible for public answer text only after explicit approval; it does not imply raw file download access. Never index private material. Use redacted excerpts/public citations for knowledge-only sources. Use cleanup jobs for orphan uploads and retention-safe deletion.

## RAG design (deferred until CMS is stable)

Knowledge sources: canonical published text (project, profile, tech, education, certificate, resume), plus explicitly approved documents. No automatic ingestion of arbitrary repository content. An uploaded file is NOT automatically authorized for WesMind.

Use durable PostgreSQL jobs, leased polling with bounded retries/backoff and idempotent version keys; commit publication and job together. Worker extracts text (PDF/TXT/Markdown/DOCX; OCR only for approved scanned sources if needed), normalizes and chunks it, generates embeddings using a configured embedding model, and writes staged vectors. Activate the index version only when all expected chunks are successfully stored and the target revision is still current. Retry partial failures without duplicate chunks; reconcile jobs after restart. Delete superseded vectors asynchronously.

Every retrieval candidate must match a currently published revision, enabled approved knowledge document (where relevant), and active index version. Filter metadata before retrieval where possible and validate results against authoritative publication state before assembling the prompt; overfetch or retry when stale candidates reduce recall. Check publication generation again before returning a non-streamed response; if changed, retry or return a safe unavailable response. When streaming later, define freshness at request snapshot time and do not promise revocation of already streamed tokens. No stale fallback for unpublished/deleted data. New content may be public before embeddings are ready; show indexing state in Studio. Embedding model changes require reindexing; never mix incompatible dimensions.

Use Spring AI ChatClient, vector retrieval, explicit context/citations, prompt injection defenses (retrieved text is untrusted data, not instructions), bounded context, insufficient-evidence response, and eventually session memory with retention and rate limits. Live structured queries may use read-only tools against published APIs, not unrestricted DB or private admin APIs. Cite only approved sources. Validate against known question sets and deletion/update scenarios. RAG is near-real-time after indexing; it is not model retraining.

## Roadmap and acceptance criteria

Phase 2: Spring Boot skeleton, Flyway migrations for registry and core CMS tables, PostgreSQL integration, validation, errors, health check, test baseline. No live AI or cloud credentials.
Phase 3: single-admin session security, CSRF/CORS, auth tests.
Phase 4: cloud adapter, uploads and safe serving.
Phase 5: CRUD and draft APIs.
Phase 6: Studio dashboard design and implementation (existing UI design system).
Phase 7: public dynamic data migration; preserve hero, animations and visual design.
Phase 8: publish/unpublish, previews, revision history, cache/revalidation.
Phase 9: extraction, embeddings, job tracking and pgvector.
Phase 10: WesMind RAG and citations; maintain compatibility.
Phase 11: reliable near-real-time synchronization, version checks and retries.
Phase 12: production security, performance and end-to-end tests.

Acceptance: admin can create/edit a draft without redeploy; publishing makes it visible via public API; unpublished content and private docs never enter public responses or RAG; old revision is no longer retrieved after unpublish/update; failed indexing is visible and retriable; existing portfolio UX remains intact. Tests cover unauthorized mutations, reference integrity, uploads, publish concurrency, empty lists, versioned cache, indexing idempotency and source citations.

## Decisions requiring approval before Phase 2

- Proposed separate backend repository name: Portfolio_backend (do not create automatically).
- PostgreSQL hosting and object storage provider remain open; local PostgreSQL via container first.
- Single-admin authentication via server-side session, rather than introducing OAuth/JWT prematurely.
- Core first release: projects, technologies, certifications, media, admin auth and public publication. Profile, education and resume follow in the same CMS expansion; experience is optional. RAG comes only after these are stable.
- Existing WesMind backend was not accessible in the inspected repo. Confirm whether to reuse it or replace/migrate its endpoint when implementing AI.
