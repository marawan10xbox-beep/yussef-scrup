# Architecture

## Compact navigation and records

Workspace projects a single list of authorized tools into eight groups for owners, fewer for staff. The drawer and sidebar share navigation and the active group has one horizontal tool list. Overview and reports share the analytics query. Records binds the existing schema and versioned write routes. Fieldsets distinguish read and edit states. Page-section templates select a typed variant from the server's oneOf schema and reset from the contract registry on confirmed type changes. There is no database migration or new role.

## Local preview after Phase 5

[Docker Compose](../compose.demo.yml) and the [direct Docker CLI script](../infra/windows/docker-run.ps1) use one development image for the three application processes plus separate MongoDB and Redis containers. Only the published app ports are bound to host loopback. The [demo Dockerfile](../infra/docker/demo.Dockerfile) includes the fictional images via its own allowlist. The release Dockerfile still excludes them. Next runs its production build and Nest runs in development with explicit container binding. Data preparation stays in [the API](../apps/api/src/docker-demo.ts). See [local modes](deployment/LOCAL.md).

## Phase 5 runtime
Local development uses two Next processes and Nest against native loopback services or the development Compose stack. Check [current process status](PROGRESS.md) separately. [Playwright readiness](../tests/ready.ts) probes the API, storefront and admin in that order, sharing a 60-second deadline. It starts none of those processes.

The following describes the configured target topology. Container execution and the public network path remain unverified. Each Next app has a nonce CSP proxy, /healthz and robots policy. The storefront shares React request-local reads across generateMetadata and the renderer. It reads public data directly over the internal network. The visual editor still uses an origin-restricted studio frame. Metrics require opt-in and a first-party server relay. An optional AWS SDK S3 mirror is confined to the public library. Nest remains the sole runtime database owner. Next production images use standalone output. Nginx is the sole public ingress and replaces forwarding headers. Single-node Mongo replica and Redis are private to Docker. [Deployment](DEPLOYMENT_AR.md) and [limitations](KNOWN_ISSUES.md) apply.

## Phase 4 runtime

Console login and session wrap Workspace. Desk context shares locale, API and navigation. Fields maps registry and protected input schemas to labeled controls. Records handles paging, expected digests, import preview and bulk operations. Builder uses dnd-kit, local history and revisioned saves. The storefront studio iframe receives validated content from the exact ADMIN_ORIGIN parent. The admin sends to STORE_ORIGIN only. An inert renderer mounts without shopper mutation. Next proxies public library bytes. Studio in Nest checks grants for reports, simulation, audit and media. Identity owns invitations, reauthentication and TOTP. Existing Orders and Management enforce transitions and writes. The following earlier descriptions are historical where superseded.

One pnpm workspace with Turborepo tasks. Next.js App Router serves two applications. One Nest modular monolith owns MongoDB, Redis and BullMQ. There are no separate business microservices.

| Location | Responsibility |
| --- | --- |
| apps/storefront | Dynamic Next server fetches published home and projected catalog. The client renders the registry, loads search and recommendations and synchronizes a Zustand view of the shopper API. |
| apps/admin | React Hook Form, Zod login, TanStack Query session and draft state, visual section editor, commerce forms, order review, media, reports and staff controls. |
| apps/api | Nest modules in src/main.ts, HTTP controllers, auth, content and catalog services, persistence adapter and trusted CLI. |
| packages/shared | Locale, safe URL, text, key and money primitives, price formatting. |
| packages/contracts | Zod request, response, CMS registry and derived TypeScript types. |
| packages/design-tokens | Theme defaults, contrast validation and CSS custom property mapping. |
| packages/ui | Shared CSS, bundled fonts, wordmark, shadcn/ui button adapted from New York and Radix dialog sheet. |
| packages/config | TypeScript strict base. Root owns ESLint, Prettier and Turbo configuration. |
| packages/i18n | Arabic and English next-intl message catalogs. |
| packages/testing | Deterministic CMS and catalog demo fixture for seed. |
| tests | Vitest contracts and Playwright integration, accessibility and browser tests. |
| infra/docker, infra/windows, infra/nginx | Development Compose, shared multi-stage Dockerfile, replica initialization, native restart and restore helpers, HTTPS proxy template. |
| docker-compose.production.yml, infra/ops, .github/workflows | Six-service target with three apps, MongoDB, Redis and Nginx. CI drill, manual release, monitoring, backup, isolated restore and rollback procedures. |
| docs/architecture, docs/decisions, docs/api, docs/deployment | Supporting notes, with continuity summaries directly under docs. |

## Boundaries

The API wires `PersistenceModule`, `IdentityModule`, `ContentModule`, `CatalogModule` and `CommerceModule` into `AppModule`. The root module registers Health and Studio. The Studio controller in `apps/api/src/studio.ts` currently combines HTTP handling with report queries, media validation and persistence, audit reads, provider availability and pricing simulation. The financial calculation in `report.ts` and the pricing rules in `domain/pricing.ts` are pure functions. The five schema groups in [Database](DATABASE.md) organize persistence. CommerceModule imports IdentityModule and exposes ShopController and OperationsController. Audit writes use the operations scope inside `Store`.

The domain exports Zod entities, domain membership, repository interfaces and provider ports. Store.scope restricts repository access by domain at compile time and runtime. The adapter instantiates a Mongoose model for each collection. CLI initialization can span scopes. Identity, CatalogService and ContentService expose the current use cases. Baskets, Customers, Orders and Management coordinate scoped repository operations. Order, payment, reservation, redemption, intent, notification and audit writes share Mongo sessions. The pricing function has no framework dependency.

The storefront uses no-store server fetches. Published responses are filtered again by locale and clock in the renderer. The browser never gets database credentials. Admin mutations go directly to the API with explicit CORS, a server session and a CSRF token. Redis stores session tokens, counters, BullMQ queue metadata and short-lived page snapshots. BullMQ remains connected for health. The API has a separate Mongo notification outbox and a timer for unpaid transfers.

## Code entry points

- The localized page and its catch-all route share server fetching and validation. The locale is checked before either fetch. Once both payloads are validated, `validRoute` checks the path, product, collection or brand against the loaded data. Unknown slugs then call `notFound()`. See the [fetch limits](architecture/REQUEST_FLOW.md). storefront.tsx coordinates the sticky header, Radix overlays and scheduling. shop.ts provides context and a Zod-checked Zustand projection of server sessions. purchase.tsx owns account, delivery, review, invoice and tracking screens. discovery.ts maps routes and query fields, retains local filter helpers and re-exports shared quiz rules. home.tsx owns CMS rendering, cinema.tsx and mascot.tsx handle the hero. routes.tsx, products.tsx and quiz.tsx implement the shopping surfaces. viewer.tsx is a lazy client chunk.
- `apps/admin/app/console.tsx` uses React Hook Form for login and TanStack Query for session and page requests. Builder keeps local undo state. `apps/admin/app/records.tsx` sends whole records with a revision digest. Operations dispatches explicit order actions. Both clients import shared contracts and UI source through Next's package transpilation.
- `apps/api/src/main.ts` registers Nest middleware, error handling and versioning. Services use the injected concrete `Store` in `store.ts`. The domain declares repository and provider interfaces in `src/domain/index.ts`. Use scoped repositories for application features. The CLI in `src/cli.ts` handles demo seed, first-owner bootstrap and the separately authorized role upgrade.
- The harnesses in `tests/publishing.spec.ts` and `tests/purchase.spec.ts` use direct MongoDB connections for disposable fixtures and cleanup. The third harness in `tests/production.spec.ts` checks Nest startup on an independent database with production restrictions and local transport. No frontend accesses the database.

See [request flow](architecture/REQUEST_FLOW.md), [decisions](DECISIONS.md) and [API contracts](API_CONTRACTS.md).

## Administration code map

| Source | Responsibility |
| --- | --- |
| apps/admin/app/workspace.tsx and control.tsx | Permission-aware navigation, page search, command palette, session feedback, report and CSV output, team management, public media and audit views |
| apps/admin/app/builder.tsx and fields.tsx | Three-panel section editor, typed fields, undo, revision history, theme and section presets, schedule and exact-origin preview messages |
| apps/storefront/app/[lang]/studio/page.tsx | Validate snapshots from the configured admin parent and render an inert Storefront. Card mode shows up to eight of the first 48 public products. |
| apps/admin/app/records.tsx and operations.tsx | Protected forms, pricing preview, CSV checks, calendar, review inbox, private proof display and order actions |
| packages/contracts/studio.ts | Site, card and motion types, grants, team commands, Cairo conversion, CSV escaping and metadata validation |
| apps/api/src/auth.ts and content.ts | Session epochs, invitation redemption, TOTP and sensitive rechecks, revision checks, schedule materialization and cache invalidation |

## Commerce code map

| Source under apps/api/src | Ownership |
| --- | --- |
| commerce/http.ts | Shopper dispatch, operator permission checks and response handling |
| commerce/customers.ts | Customer credentials and profile, sessions, recovery, support and outbound HTTPS adapter |
| commerce/cart.ts | Guest merge, lines, saved products, quote digest, rate selection, rule eligibility and redemption counters |
| domain/pricing.ts | Pure discount allocation in piastres, covered by tests/commerce.test.ts |
| commerce/orders.ts | Order access, transactional writes, replay handling, inventory changes, expiry and notification polling |
| commerce/proof.ts | Sharp validation and private receipt conversion |
| commerce/manage.ts | Resource allowlist, revision checks, reference validation and audited writes |

The domain ports describe integration boundaries. Current services inject the concrete Store. The Orders lifecycle starts and stops an in-process timer with a per-process overlap guard. MongoDB holds notification records and Redis leases individual delivery attempts. BullMQ queue readiness alone says nothing about provider delivery. There is no separate worker deployment.

## Browser state

The page under `apps/storefront/app/[lang]/page.tsx` also serves `[lang]/[...path]/page.tsx` via re-export. `Shop` context supplies the localized route, section list, selected variant and sheet callbacks. `SheetHost` owns overlay state. Shared next-intl messages, `labels.ts`, inline `tr(ar, en)` strings and bilingual CMS fields all contribute visible text.

The browser serializes writes and replaces the displayed bag with server state. Customer sessions use a separate HttpOnly cookie from admin. Up to six recent slugs (`ye.recent`), last order number and optional guest secret (`ye.lastOrder`), intro and announcement state are per tab. Never put guest secrets, transaction references or personal data in links. The operations panel uses the same admin API helper as the CMS. See [Commerce](COMMERCE.md) for provider and consistency boundaries.
