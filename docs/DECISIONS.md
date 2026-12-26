# Architecture decisions

## Single hero and owner copy · December 23, 2026

Use the first slide only. Existing extra slides stay in storage. Retain cinema and single-photo modes, custom titles, the two actions and playback controls. The owner selected «النضاره كما يجب ان تكون» and corrected the shared credit to "created by eng. marwan elhusseiny". Match the old default only for demo rendering and editing, with no direct database rewrite. Keep the web portrait procedural and retain a static render for devices without WebGL.

## Compact administration · December 22, 2026

The navigation derives the rail, subnavigation and command palette from one permission-filtered grouping. Keep the five editing views on a shared Builder instance so tab changes preserve draft state. The API remains authoritative for authorization, record digests and references. Archive products by setting archived and clearing active, restore to draft only. Other permitted removals use the existing null-value archive with expected digest. Keep orders, reviews of payments, stock and audit evidence under their dedicated rules. The admin CSP includes its configured storefront peer in img-src for local catalog images.

## Local start · 22 December 2026

Keep native development on the existing initialized database. Use independent local volumes for Docker CLI and Docker Compose. Bind to loopback by default in development. Explicit BIND_HOST allows the container to accept forwarded connections. Publish only on 127.0.0.1. The [preview image](../infra/docker/demo.Dockerfile) is local only. Keep release images, provider secrets and commercial data out of the preview.

## Phase 5 · 2026-12-22

The release decision remains **NO-GO**. Treat local build success, the isolated Nest production fixture, static Compose validation and the Windows Mongo drill as four separate checks. None proves the assembled Linux services can be rolled back or recovered. Use [release gates](NEXT_PHASE.md) for the approval sequence. The documentation pass made no new application or infrastructure decisions.

For the next handoff, attach runtime evidence to the time of the check and attach approval evidence to a specific source revision. File counts and prior test summaries cannot establish the identity of a future release. The [manual workflow](../.github/workflows/release.yml) chains production to staging. Configure environment approval before dispatch and verify CI success separately.

Use explicit INDEX_STORE on real HTTPS catalogs and no social or analytics SDKs in checkout. Use a consent-gated server relay with verified order access and stable transaction identifiers. Keep private receipt storage independent of S3. Keep immutable public copies separate from the Mongo originals. Prefer bounded idempotent public-read recovery to retries of transactional actions. Run staging before production with explicit commit IDs and independent approval. Preserve the local database. A successful local build is insufficient for live sale.

## Phase 4 · 2026-12-21

Extend version 1 with validated snapshot properties. Reuse server validation for admin fields, pricing simulation and protected checkout. Reuse the actual renderer over a restricted frame channel. Store seasonal tokens on a bounded window, keep later drafts intact at scheduled release and require new publication after restore. Staff operations are audited. Sensitive destination writes require password recheck. Keep analytics based on confirmed order cohorts. See [scope](CMS_COVERAGE.md) and [tradeoffs](KNOWN_ISSUES.md).

- A modular monolith keeps stock, content and audit consistency within one MongoDB transaction boundary. The five domain groups share an adapter, with typed scope selection in services.
- Next App Router uses separate admin and storefront origins. Explicit /ar and /en roots select html direction. Language links intentionally navigate between localized routes. Admin access remains server-enforced.
- Choose exact versions and a pnpm lockfile. Node 24.19.0 is installed on the [Node 24 LTS line](https://nodejs.org/en/about/previous-releases). The registry peer check selected Next 16.5.3, React 19.3.1, Nest 12.7.3, Mongoose 9.13.6 and TypeScript 6.0.3. Nest Swagger and typescript-eslint did not both accept TypeScript 7. See [version notes](decisions/STACK.md).
- Use a shared discriminated CMS union and safe structured text. Theme and menu publish atomically with sections. Redis invalidation happens after commit. Re-check revision on refill races.
- Use Argon2id and opaque Redis sessions. Protect writes with exact Origin and a [session-bound CSRF token](https://cheatsheetseries.owasp.org/cheatsheets/Cross-Site_Request_Forgery_Prevention_Cheat_Sheet.html). Owner provisioning is an operator CLI with no default account.
- Ship disabled section defaults, no sensitive prescription fields, no public proof uploads, no seeded credentials and no live commerce adapters. The public demonstration is noindex and has no structured offers.
- Serve local optimized WebP files and bundled fonts. Phase 1 reserved GSAP and Three tooling for later motion and GLB work.

## Phase 4 handoff clarifications

- Treat the home snapshot as the publication unit for the bilingual shell, route content and presentation. Saved themes and section presets are separate reusable inputs. Publishing copies values. It does not freeze product data or asset bytes. A restore edits the draft and must be published to go live.
- Keep the preview on the storefront origin so it uses the real renderer. Allow only the configured parent and validate the payload again. The public page API never serves the editor draft. Publication and cache timing are described in [the registry](CMS_REGISTRY.md).
- Keep the owner bootstrap separate from the explicit role migration. A missing grant on an older account requires a review of its history. Do not seed a second owner. See [permissions](PERMISSIONS.md).
- Reuse the same pricing function for checkout and draft simulation. The simulator assumes eligibility. Financial reports group confirmed order totals by creation date and deduct recorded refunds. They do not reconcile bank deposits. See [metrics](CAMPAIGNS.md).
- Preserve server validation and expected digests when editing in bulk. The dry run is a point-in-time check. Each confirmed row has its own transaction and can fail independently.

## Phase 1 handoff decisions · 2026-12-21

- Keep `pages` as the source of truth for the home snapshot. One counter coordinates draft saves and publishes. Only published snapshots enter history. Audit writes occur inside the same content transaction. Redis deletion follows commit, so reload the current state if the response fails after a write.
- Use a validated Zod payload per collection inside a common Mongoose envelope. Preserve empty configuration objects and protect financial, audit and publication records from repository archival. Keep inventory reservations until an explicit state transition can release or consume them.
- Phase 1 kept demo interactions local to the page. Persistent carts, wishlists and stock allocation require approved business flows. Never interpret demo price or product visibility as sale authorization.
- Run sequential builds on the current workstation. Docker Compose is the portable development setup. The initialized native Windows processes are a workstation fallback. The [local procedure](deployment/LOCAL.md) records their different verification status.
- The Phase 1 handoff awaited the Phase 2 brief. The [original acceptance plan](../specs/foundation_design.md) and [observed results](PROGRESS.md) serve different purposes.

## Historical Phase 2 decisions · 2026-12-21

- Use a layered SVG hero with an optional 4.56s GSAP timeline. There was no professional character rig or Blender on this host. Keep the hero independent of WebGL. Import Three only if the customer selects a supplied variant GLB.
- The active demo is a CMS snapshot. Extend version 1 additively. Keep legacy slides and enabled flags. Use explicit operator verification flags for statements. A Ramadan theme requires opt-in. No live campaign or countdown claims were invented.
- Use batched catalog joins. Database-only identifiers, origin and stock counts stay private. Seven sample frames cover the seven shape links. The fourteen external brand references remain unassociated with fictional stock.
- Localized server routes support shareable GET queries. The demo uses a small catalog in memory after server projection. A scoring rule gives one point per preference, then prefers matching usage, then catalog order. It gives styling suggestions only.
- Persist the preview bag, wishlist, recent slugs, announcement dismissal and intro preference in sessionStorage for navigation within a tab. Never present them as an accepted order. Customer and admin workflows remain distinct.
- E2E runs against the three matching builds with the isolated publishing API. The document element width is part of mobile verification because an absolutely positioned legend previously overflowed RTL without changing body width.

## Phase 2 handoff clarifications

- Preserve the bilingual URL as the shareable route and filter state. The session bag, history and wishlist are separate from admin identity. Restore the stored lists before recording a view so navigation cannot replace the prior bag with an empty one.
- Score only available variant projections. Award one point each for face-to-shape match, style-to-shape match, exact English color, budget band and use. The split is below EGP 2,500 versus EGP 2,500 and above. The tie rule is recorded above. At that checkpoint the mappings lived in `apps/storefront/app/discovery.ts`.
- Only upgrade recognizable, unmodified legacy demo snapshots. Keep the earlier publication history. The [seed rules](DATABASE.md) protect custom drafts from silent replacement.
- Editorial approval is a human responsibility. Visibility and verification flags control display. Only publish content safe to disclose through the public API.

## Phase 3 · 2026-12-21

- Replace preview writes with guest and member sessions. Keep view history, temporary tracking access, intro and dismissal state in the tab. Guest checkout remains independent of registration. Existing preview keys are ignored.
- Group pricing by SKU and lens. Aggregate stock across lenses. Order total, quote digest, cart drain, holds, redemptions and audit use one transaction. Duplicate keys bind to actor, operation and payload. Coupon and first-order uses count placed orders even after cancellation.
- Reserve until transfer deadline, pause expiry during human review, consume on approval or COD confirmation. Restock once on accepted cancellation or physical return. A refund is an externally verified record.
- No fabricated provider calls. Keep payees and COD disabled until configured, reject the supplied support number and disallow sales in demo mode. Store re-encoded images separately with a one-use reviewer ticket. Use the API outbox for optional authenticated notification delivery. See [operating rules](COMMERCE.md).

## Phase 3 handoff clarifications

- Phase 3 supersedes the earlier preview storage and in-memory discovery decisions. Guest and member carts and saved products belong to the API. Registration and login merge those records. An earlier guest order retains its guest access requirements.
- The preference table and variant scoring now live in `packages/contracts/index.ts`. MongoDB searches beyond the initial storefront page. The browser fallback has a narrower candidate set. Keep the two implementations aligned when changing rules.
- Separate display, pricing and settlement. Campaign artwork follows CMS windows. The offers route uses product compareAt. The quote applies eligible promotion and coupon rules to SKU and lens prices. Approving a transfer requires the reviewer to check the external statement.
- Keep the [historical Phase 2 screenshots](REVIEW.md) for visual continuity. The [Phase 3 tests](PROGRESS.md) cover connected commerce using disposable records.
