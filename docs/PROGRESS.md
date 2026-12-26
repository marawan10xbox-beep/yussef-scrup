# Phase 5 release checkpoint · 2026-12-22, Cairo

## December 27, 2026 · Git handoff

The local branch `codex/ci-verification` extends `codex/store-platform` (279724f) with GitHub verification and manually gated release workflows. The Git index check passed, including a separate rejection test with a temporary Git repository. Ran Prettier on both workflows and checked shell syntax locally. Hosted CI, production deployment and a GitHub push are unverified. At preparation there was no Git remote, signed-in GitHub CLI, Credential Manager account or connected GitHub plugin. Commits use a command-scoped Codex identity because the workstation had no configured Git author. No global Git configuration changes. See [branch handoff](NEXT_PHASE.md).

## December 27, 2026 · Local arm rig and source snapshot

Rechecked the workstation after the earlier runs. The app ports were idle. The initialized native demo passed its configuration check. Ran `run.cmd native` with no seed or migration. The live local demo check passed with seven demo products. The right hand now follows the head and outer frame using a two-segment arm, separate wrist orientation and thickness-sensitive contact. Regenerated the still with Chrome and `node render-mascot.mjs`. See [test results](TEST_REPORT.md) and [visual review](REVIEW.md).

The initial snapshot on `codex/store-platform` contains the application, tests, templates, ops scripts and docs. The workstation had an empty Git index and no remote at inspection. Local installed skills, editor preferences, runtime data and private configuration are excluded. Keep skills-lock.json for provenance. Historical file counts include local tools. The automated workflow layer is separate. No launch approval or deployment.

## December 23, 2026 · 00:12 Cairo · Single hero and corrected credit

The native launcher rebuilt and served all three applications with existing local data. Chrome verified the owner-selected «النضاره كما يجب ان تكون» heading, first hero only, matching credit on both sites, five individually posed fingers, static fallback, pause, skip, replay and context loss. See [visual evidence](REVIEW.md). No live deployment, existing owner change, seed or migration. Check current listeners before restarting. The temporary preview on 3110 was stopped.

Final checks passed: frozen install, three builds with zero cache hits, lint, type checks after build, 36 Vitest tests, 29 Playwright tests in one 4.4 minute run. Earlier timing and preview issues are recorded in [test report](TEST_REPORT.md). No new Lighthouse or real device measurements. The commercial launch gates still apply.

Compared with 469 non-ignored files in the pre-correction SHA-256 snapshot, 30 files changed and six were added. The Git index remains empty. Files for this pass include

- `AGENTS.md`
- `apps/admin/app/fields.tsx`
- `apps/storefront/app/cinema.tsx`
- `apps/storefront/app/home.tsx`
- `apps/storefront/app/mascot.tsx`
- `apps/storefront/app/portrait-model.ts`
- `apps/storefront/app/stage.css`
- `apps/storefront/public/mascot.webp`
- `docs/ADMIN_GUIDE_AR.md`
- `docs/ASSETS.md`
- `docs/CMS_COVERAGE.md`
- `docs/CMS_REGISTRY.md`
- `docs/DECISIONS.md`
- `docs/DESIGN_SYSTEM.md`
- `docs/KNOWN_ISSUES.md`
- `docs/NEXT_PHASE.md`
- `docs/PRODUCTION_CHECKLIST.md`
- `docs/PROGRESS.md`
- `docs/PROJECT_CONTEXT.md`
- `docs/REVIEW.md`
- `docs/SKILLS_USED.md`
- `docs/TEST_REPORT.md`
- `docs/screenshots/compact-catalog-en.webp`
- `docs/screenshots/compact-desk-ar.webp`
- `docs/screenshots/compact-desk-en.webp`
- `docs/screenshots/compact-mobile.webp`
- `docs/screenshots/finger-motion.webp`
- `docs/screenshots/single-hero-ar.webp`
- `docs/screenshots/single-hero-mobile.webp`
- `packages/contracts/index.ts`
- `packages/testing/index.ts`
- `packages/ui/index.tsx`
- `render-mascot.mjs`
- `tests/compact.spec.ts`
- `tests/experience.test.ts`
- `tests/store.spec.ts`

## Compact dashboard and storefront · December 22, 2026, Cairo

**23:28 Cairo.** Chrome suite 28/29 in 4.1m, then the remaining isolated publishing spec passed in 1.5m after replacing a premature count with explicit waits for all 22 record screens. All 29 covered across runs. Rechecked lint and types. No fresh performance benchmark or full rerun after this test-only timing fix. The final local demo probe exited 0. Do not assume listeners persist across sessions.

**Latest local UI pass.** See [admin guide](ADMIN_GUIDE_AR.md), [visual review](REVIEW.md) and [verification](TEST_REPORT.md). Live sales remain blocked. This is a refinement of Phase 5. No deployment, migration, owner replacement, real payment or message. The existing initialized Windows demo was restarted through `run.cmd native` in a hidden command process for the refreshed build. Check listeners again before launching another task. Native MongoDB and Redis were left running. The earlier VS Code app process was replaced. No Docker validation was attempted in this pass.

- Eight permission-filtered navigation groups, 34 tools for the isolated owner, separate reports and summary with date shortcuts. Shared CMS editor state across tabs, mobile dialog and compact table layout. Added read-only views, edit from view, confirmed soft archive and restore of products as drafts. Storefront image origin allowed in admin CSP. Presets render their typed section fields. Existing workflow-specific restrictions remain.
- Short responsive footer and bilingual login, shared requested credit, preserved brand, existing CMS and checkout. The earlier 454px desktop footer now measures 173px on the local demo. The phone footer measures 194px at 360. No changes to the commercial gates in [next steps](NEXT_PHASE.md).
- Frozen install, all three builds, lint, typecheck, Vitest 35/35. Independent axe checks on Arabic and English home and sign-in passed at 390 and 1440. See the test report for browser coverage.

**Changed since the start of this UI pass.** Empty index, SHA-256 baseline of 462 non-ignored files. Git status still reports the workspace as untracked. 29 pre-existing files edited, 7 files added, no deletions. No changes to package manifests, lockfile, private configuration, database schemas or API code.

- `AGENTS.md`
- `apps/admin/app/[lang]/layout.tsx`
- `apps/admin/app/builder.tsx`
- `apps/admin/app/compact.css`
- `apps/admin/app/console.tsx`
- `apps/admin/app/control.tsx`
- `apps/admin/app/fields.tsx`
- `apps/admin/app/globals.css`
- `apps/admin/app/records.tsx`
- `apps/admin/app/workspace.tsx`
- `apps/admin/proxy.ts`
- `apps/storefront/app/globals.css`
- `apps/storefront/app/home.tsx`
- `docs/ADMIN_GUIDE_AR.md`
- `docs/ARCHITECTURE.md`
- `docs/ASSETS.md`
- `docs/CMS_COVERAGE.md`
- `docs/DECISIONS.md`
- `docs/DESIGN_SYSTEM.md`
- `docs/FINAL_HANDOVER.md`
- `docs/KNOWN_ISSUES.md`
- `docs/NEXT_PHASE.md`
- `docs/PROGRESS.md`
- `docs/PROJECT_CONTEXT.md`
- `docs/REVIEW.md`
- `docs/SKILLS_USED.md`
- `docs/TEST_REPORT.md`
- `docs/screenshots/compact-catalog-en.webp`
- `docs/screenshots/compact-desk-ar.webp`
- `docs/screenshots/compact-desk-en.webp`
- `docs/screenshots/compact-menu-ar.webp`
- `docs/screenshots/compact-mobile.webp`
- `packages/ui/index.tsx`
- `tests/compact.spec.ts`
- `tests/publishing.spec.ts`
- `tests/purchase.spec.ts`

**Resume here.** The final requested phase is implemented locally. Live launch is blocked. Start with [handover](FINAL_HANDOVER.md), [matrix](PRODUCTION_CHECKLIST.md), [test report](TEST_REPORT.md), [measurements](PERFORMANCE_REPORT.md) and [release boundary](NEXT_PHASE.md). Preserve the uncommitted working copy. Read the full [working agreement](../AGENTS.md). No live release or approvals were performed.

## VS Code local run · 22 December 2026, 21:31 Cairo

The authorized local start supersedes the 18:20 offline observation. **Live sales remain blocked.** The [one-command launcher](../README.md#one-command-local-demo) is available as `.\run.cmd` in the Windows project root. The [VS Code task](../.vscode/tasks.json) ran the initialized native demo with the existing database. Initial task attempts exposed a restricted default shell and an inherited development NODE_ENV. The launcher uses process-scoped RemoteSigned and clears inherited NODE_ENV for Next after verifying the local defaults. Native startup does not seed, bootstrap or migrate. Running the command again detected the healthy demo and exited 0.

- Node 24.19.0 and pnpm 11.25.0. Frozen install, build of all three apps, lint, root and nine workspace type checks passed. Vitest passed 35 cases across seven files. Playwright passed all 27 in 4.8 minutes. The new tests first failed before the launcher helpers existed. See [test evidence](TEST_REPORT.md).
- Local checks returned 200 and the expected direction for /ar and /en on both 3000 and 3001. Next health and Nest on 4000 verified MongoDB, Redis and queue. Public demo reads returned 13 sections, seven products and eleven variants. The app task remained running. Check listeners again before reuse.
- Both explicit Docker commands reached the missing-engine guard. No Docker Desktop or Docker CLI on PATH, firmware virtualization reported disabled and WSL status returned 50. Standalone Compose 5.8.1 validated the three-service preview and loopback-only ports. Verified YAML parsing, shell and PowerShell syntax and the VS Code tasks. No image build or container start was verified. The [hosted CI preview job](../.github/workflows/ci.yml) has not run. No remote, deployment, production configuration or lockfile changes.
- Next, verify the two isolated Docker modes on a supported local Linux engine. Keep approval requirements in [release gates](NEXT_PHASE.md).

### Local launcher change comparison

Git status before and after reported main without commits or tracked files. SHA-256 comparison of non-ignored files went from 449 to 462 with 13 additions, 23 changes and no deletions. Existing editor settings were preserved.

<details>
<summary>Names changed for local startup</summary>

```text
Added
.vscode/tasks.json
apps/api/src/docker-demo.ts
apps/api/src/local.ts
compose.demo.yml
infra/docker/check-demo.cjs
infra/docker/demo.Dockerfile
infra/docker/demo.Dockerfile.dockerignore
infra/docker/demo.sh
infra/windows/check-local.cjs
infra/windows/docker-run.ps1
infra/windows/run.ps1
run.cmd
tests/local-run.test.ts

Updated
.github/workflows/ci.yml
AGENTS.md
README.md
apps/api/src/cli.ts
apps/api/src/main.ts
docs/ADMIN_GUIDE_AR.md
docs/API_CONTRACTS.md
docs/ARCHITECTURE.md
docs/CMS_REGISTRY.md
docs/DATABASE.md
docs/DECISIONS.md
docs/ENVIRONMENT_VARIABLES.md
docs/FINAL_HANDOVER.md
docs/KNOWN_ISSUES.md
docs/LOCAL_SETUP_AR.md
docs/NEXT_PHASE.md
docs/PRODUCTION_CHECKLIST.md
docs/PROGRESS.md
docs/PROJECT_CONTEXT.md
docs/SKILLS_USED.md
docs/TEST_REPORT.md
docs/api/EXAMPLES.md
docs/deployment/LOCAL.md
```

</details>

## Documentation checkpoint · 22 December 2026 evening, Cairo

**NO-GO for live sales.** This was a read-only review of the application and a documentation update. No deployment, Git write, seed, migration, new owner, external notification or payment. No service was started or restarted.

| Evidence | What was checked |
| --- | --- |
| Workspace | Windows, Node 24.19.0, pnpm 11.25.0. Root manifest with 11 scripts, 3 apps and 7 shared packages. Nine development example keys and 16 in each release template. Docker CLI unavailable on PATH. |
| Listeners at 18:20 | No TCP listeners on 3000, 3001, 4000, 4100, 4200, 4300, 6379 or 27017. Requests to both Next /healthz endpoints and Nest /v1/health, /v1/page and /v1/products?limit=48 timed out without HTTP status. No conclusion about the database contents or current publication. Check [local services](deployment/LOCAL.md) and [read checks](api/EXAMPLES.md) before relying on earlier results. |
| Source and assets | Confirmed 52 domain entries and 74 explicit indexes in source. Reviewed production startup guards, read retry policy, request limits, sitemap conditions, test setup and release workflow. Counted 27 demo WebPs and 28 review images including the two Phase 5 sheets. |
| Prior results cross-checked | Saved aggregate results from the earlier run show 33 Vitest cases in six files, 27 Playwright cases in 3.2 minutes, nine successful Turbo type tasks and three successful builds. Eight type tasks and two builds used cache. A preceding uncached build also succeeded. The saved production dependency audit listed zero advisories. No fresh install, lint, typecheck, tests, builds, audit, screenshots, restore or Lighthouse run in this pass. |

The earlier [performance sample](PERFORMANCE_REPORT.md) missed the performance and SEO targets. Physical devices, traffic, delivery, access recovery and monitoring remain unverified. No approved release, infrastructure, commercial catalog, payees, operational policies or complete recovery rehearsal. Review the [P0 and P1 items](KNOWN_ISSUES.md) and [business approvals](PRODUCTION_CHECKLIST.md).

**Next decision.** Obtain owner authorization for a reviewed private source revision. Follow the [ordered release gates](NEXT_PHASE.md) for repeatable CI, separate staging, encrypted recovery, rollback, performance review and independent production approval. The manual release workflow can advance from staging to production. Never dispatch it as a staging-only rehearsal.

### Documentation file comparison

Ran `git status --short --branch --untracked-files=all` before and after the documentation pass. Branch main has no commit, tracked files or remote. SHA-256 comparison of 449 non-ignored files at both endpoints found 24 edited Markdown files and no additions or deletions. The opening inventory already included `.vscode/settings.json`. The earlier 448-file count is historical. There is no commit baseline to attribute changes between sessions. No source, dependency, lockfile, workflow, skill, image or editor setting changed during this comparison.

<details>
<summary>Files changed in this documentation pass</summary>

```text
AGENTS.md
README.md
docs/ADMIN_GUIDE_AR.md
docs/API_CONTRACTS.md
docs/ARCHITECTURE.md
docs/ASSETS.md
docs/CMS_REGISTRY.md
docs/DATABASE.md
docs/DECISIONS.md
docs/DEPLOYMENT_AR.md
docs/DESIGN_SYSTEM.md
docs/FINAL_HANDOVER.md
docs/KNOWN_ISSUES.md
docs/LOCAL_SETUP_AR.md
docs/NEXT_PHASE.md
docs/PERFORMANCE_REPORT.md
docs/PRODUCTION_CHECKLIST.md
docs/PROGRESS.md
docs/PROJECT_CONTEXT.md
docs/REVIEW.md
docs/SKILLS_USED.md
docs/TEST_REPORT.md
docs/api/EXAMPLES.md
docs/deployment/LOCAL.md
```

</details>

## Phase 5 implementation run · earlier on 22 December 2026

- Windows, Node 24.19.0, pnpm 11.25.0, local MongoDB rs0 and Redis. Both localized storefront and administration origins responded 200 on localhost ports 3000 and 3001, and API health passed on 4000. Development Swagger has 30 paths. Use [local commands](LOCAL_SETUP_AR.md) before starting more processes. No change to existing owner credentials, grants, payment destinations or production data.
- Added CSP, noindex rules, SSR read deduplication, health checks, production database and sign-in guards, opt-in event relay and optional public-media mirror. Optimized image selection, lazy loading and low-power motion. Added container packaging, Compose, Nginx, CI and manual release workflows, operational scripts, a local restore drill, bilingual route and admin tests. See [architecture](ARCHITECTURE.md), [database](DATABASE.md) and [deployment](DEPLOYMENT_AR.md).
- Passed frozen install, lint, 9 type tasks plus root, 33 Vitest cases, 3 builds and 27 Playwright tests in 3.2 min on the final run. Two final build tasks reused cache. Prior uncached build passed. Production dependency audit returned zero advisories. [Reviewed 126 viewport cases](REVIEW.md). Local restore of synthetic data and Compose configuration checks passed. No Docker Engine, Linux deployment, real provider calls, hosted workflows or encrypted production restore verified.
- Mobile lab Lighthouse on /ar recorded 73 performance, 100 accessibility, 100 best practices, 69 SEO with demo noindex, LCP 1.212 s and CLS 0. No field INP. Performance and commercial sign-off remain open. Browser transfer fell 45.4% in the two runs. No API latency improvement established.
- Next action requires an authorized release, approved content and staging infrastructure. Rehearse restore and rollback first. No Phase 6 defined.

## Phase 5 implementation file evidence

Git reported main with no commits, tracked files or remote. 448 non-ignored files compared with 391 at the Phase 4 handoff. The exact SHA-256 comparison below starts at the resumed Phase 5 checkpoint of 418 files, after the first portion of work. It covers 30 additions, 73 modifications including this log and no deletions. It is not a full historical diff. No staging or commit.

<details>
<summary>Names since the 418-file checkpoint</summary>

```text
Added
.github/workflows/ci.yml
.github/workflows/release.yml
apps/admin/instrumentation-client.ts
apps/storefront/app/notice.tsx
apps/storefront/app/read.ts
apps/storefront/instrumentation-client.ts
docs/BACKUP_RESTORE_AR.md
docs/DEPLOYMENT_AR.md
docs/ENVIRONMENT_VARIABLES.md
docs/FINAL_HANDOVER.md
docs/LOCAL_SETUP_AR.md
docs/PERFORMANCE_REPORT.md
docs/PRODUCTION_CHECKLIST.md
docs/ROLLBACK_AR.md
docs/TEST_REPORT.md
docs/screenshots/phase5-ar.webp
docs/screenshots/phase5-en.webp
infra/ops/backup.sh
infra/ops/ci-drill.sh
infra/ops/common.sh
infra/ops/deploy.sh
infra/ops/monitor.sh
infra/ops/restore.sh
infra/ops/smoke.sh
infra/ops/youssef.cron
infra/windows/restore-drill.cjs
tests/component.spec.ts
tests/production.spec.ts
tests/public-read.test.ts
tests/ready.ts

Modified
.dockerignore
AGENTS.md
README.md
apps/admin/app/[lang]/layout.tsx
apps/admin/app/console.tsx
apps/admin/app/healthz/route.ts
apps/admin/app/robots.ts
apps/admin/app/workspace.tsx
apps/admin/next.config.mjs
apps/admin/proxy.ts
apps/api/build.mjs
apps/api/src/auth.ts
apps/api/src/commerce/customers.ts
apps/api/src/commerce/http.ts
apps/api/src/commerce/manage.ts
apps/api/src/commerce/orders.ts
apps/api/src/content.ts
apps/api/src/domain/index.ts
apps/api/src/env.ts
apps/api/src/limits.ts
apps/api/src/main.ts
apps/api/src/objects.ts
apps/api/src/store.ts
apps/api/src/studio.ts
apps/storefront/app/[lang]/[...path]/page.tsx
apps/storefront/app/[lang]/layout.tsx
apps/storefront/app/[lang]/page.tsx
apps/storefront/app/cinema.tsx
apps/storefront/app/consent.tsx
apps/storefront/app/data.ts
apps/storefront/app/globals.css
apps/storefront/app/healthz/route.ts
apps/storefront/app/home.tsx
apps/storefront/app/mascot.tsx
apps/storefront/app/metrics.ts
apps/storefront/app/products.tsx
apps/storefront/app/purchase.tsx
apps/storefront/app/robots.ts
apps/storefront/app/routes.tsx
apps/storefront/app/seo.ts
apps/storefront/app/shop.ts
apps/storefront/app/sitemap.ts
apps/storefront/app/storefront.tsx
apps/storefront/next.config.mjs
apps/storefront/proxy.ts
docs/ADMIN_GUIDE_AR.md
docs/API_CONTRACTS.md
docs/ARCHITECTURE.md
docs/ASSETS.md
docs/CAMPAIGNS.md
docs/CMS_COVERAGE.md
docs/CMS_REGISTRY.md
docs/COMMERCE.md
docs/DATABASE.md
docs/DECISIONS.md
docs/DESIGN_SYSTEM.md
docs/KNOWN_ISSUES.md
docs/NEXT_PHASE.md
docs/PERMISSIONS.md
docs/PROGRESS.md
docs/PROJECT_CONTEXT.md
docs/REVIEW.md
docs/SKILLS_USED.md
docs/api/EXAMPLES.md
docs/architecture/REQUEST_FLOW.md
docs/decisions/STACK.md
docs/deployment/LOCAL.md
infra/docker/rs.js
playwright.config.ts
pnpm-lock.yaml
tests/launch.spec.ts
tests/launch.test.ts
tests/publishing.spec.ts
```

</details>

---

# Phase 4 documentation checkpoint · 2026-12-21, Cairo

**Historical record.** At this checkpoint Phase 4 was the last implemented phase and Phase 5 awaited its brief. The business goal remains a production store in Egypt. This workstation runs the local demonstration. See [working agreement](../AGENTS.md), [current scope](PROJECT_CONTEXT.md), [unresolved issues](KNOWN_ISSUES.md) and [next boundary](NEXT_PHASE.md).

## Fresh checks during documentation synchronization

| Check | Observed result |
| --- | --- |
| Workspace | Windows, Node 24.19.0, pnpm 11.25.0. Reviewed 11 manifests, 11 root scripts, nine example environment keys and 22 local skill files. See [stack](decisions/STACK.md) and [local start options](deployment/LOCAL.md). |
| Source | All five scope lists in DATABASE.md matched the exported models. 52 models, 73 explicit index specifications, 14 grants, nine default roles, 18 section types and 27 governorates. |
| Public reads | Existing services responded on 3000, 3001 and 4000. Both Next roots returned 307 to /ar. Both /ar and /en returned 200 with RTL and LTR respectively. Health reported MongoDB, Redis and queue available. MongoDB and Redis listeners used 27017 and 6379. Test ports 4100 and 4200 were free. |
| Demo | Public home revision 3 with 13 sections. Seven products, 11 variants, ten available for preview. Swagger listed 29 paths. Unauthenticated GETs for admin/page, admin/history, admin/inbox, admin/analytics, auth/team and admin/media returned 401. |
| pnpm lint | Passed. |
| pnpm typecheck | Root tsc passed. All nine Turbo package tasks reused successful cached results. |
| pnpm test | Vitest passed 26/26 in four files. |
| Build and browser suites | Last run in Phase 4 implementation below. The production build passed 3/3 and Chrome Playwright passed 21/21. Neither was repeated during this documentation-only pass. |

Reused running services. No install, restart, seed, owner setup, role migration, live payment, messages, production deployment or application changes. The [verification procedure](../README.md#verification) requires running matching builds and reserving isolated ports and Redis databases for browser fixtures.

## Documentation file comparison

Git reported main with no commits, no tracked files and no remote. SHA-256 comparisons before and after this handoff covered 391 non-ignored files. Only these 18 existing Markdown files changed. No additions, deletions, staging or commits. This list is separate from the earlier Phase 4 implementation comparison.

- `AGENTS.md`
- `README.md`
- `docs/API_CONTRACTS.md`
- `docs/ARCHITECTURE.md`
- `docs/CAMPAIGNS.md`
- `docs/CMS_REGISTRY.md`
- `docs/COMMERCE.md`
- `docs/DATABASE.md`
- `docs/DECISIONS.md`
- `docs/DESIGN_SYSTEM.md`
- `docs/KNOWN_ISSUES.md`
- `docs/NEXT_PHASE.md`
- `docs/PERMISSIONS.md`
- `docs/PROGRESS.md`
- `docs/PROJECT_CONTEXT.md`
- `docs/SKILLS_USED.md`
- `docs/decisions/STACK.md`
- `docs/deployment/LOCAL.md`

---

# Phase 4 administration implementation · 2026-12-21, Cairo

Local implementation only. Stop before Phase 5. Start with [AGENTS.md](../AGENTS.md), [admin guide](ADMIN_GUIDE_AR.md), [CMS coverage](CMS_COVERAGE.md), [permissions](PERMISSIONS.md), [campaigns](CAMPAIGNS.md) and [remaining limitations](KNOWN_ISSUES.md). No owner provisioning, role migration, reseed, real contact, monetary action, public release or production credential change on the working store.

## Implementation and checks

- Existing uncommitted workspace had partial Phase 4 contracts, schema updates, authentication, package dependencies, tests and design intent. Preserved them and extended the monolith, storefront renderer and admin app. Some pre-existing source files changed only in formatting.
- Windows, Node 24.19.0, pnpm 11.25.0. Native MongoDB rs0 and Redis reused. Frozen install succeeded for 11 workspace projects. No lockfile edits. Builds and starts run from the repository root. Built services on localhost 3000, 3001 and 4000. Previous test builds intentionally stopped to rebuild. Health returned mongo, redis and queue true. Home remained demo revision 3. Public demo had seven products. Observed 29 Swagger paths, 52 source schemas and 73 explicit index declarations.
- pnpm lint passed. pnpm typecheck passed root and 9 Turbo tasks, 2 cached in the final check. pnpm test passed 26/26 Vitest checks in four files. pnpm build passed 3/3 with a prior uncached build and 2 cached on the last build. Restored two formatting-only tsconfig changes after the last build. Reran type checks. pnpm start served the built apps. With BROWSER_CHANNEL=chrome, pnpm e2e passed 21/21 in 2.2 minutes.
- Initial failures included missing report module, missing revision endpoint, lint issues, old JSON and desktop-only selectors, missing decision reason and a test that assumed one slide. Fixed the underlying gaps and updated fixtures for the new workflow. No production fixture data used. Screens and viewport checks in [review](REVIEW.md).

| Workflow | Observed in isolated tests |
|---|---|
| Product creation and price | Created inactive product, SKU and stock via protected API. Activated, checked public projection, cost privacy and updated SKU price. Browser opened product form and created, reloaded and read a material. |
| Theme, card, tagline and structure | Edited actual studio with browser, verified iframe tagline and compact card layout, used reorder control, selected Summer, published, checked public theme, card and slide. Separate scheduled API snapshot checked order field, discount bar and private draft. |
| Campaign and media | Stored future Ramadan campaign, uploaded generated image, checked public retrieval and prevented removal while referenced. No real campaign activated. |
| Restore and persistence | Restarted isolated API, rechecked publication and price, republished prior revision. Refreshed admin. |
| Access | CSRF, wrong origin, stale writes, password recheck, analyst invitation and access denial, TOTP enrollment, session invalidation and denial without OTP. |
| Commerce | Guest and customer flow, concurrency, private proof display, manual verification in browser, reason enforcement, order state changes, cancellation, returns and refunds via API. No gateway or real transfer. |

## Phase 4 implementation file comparison

Git main has no commits or tracked files. SHA-256 comparison of non-ignored workspace files against the start of this phase found 53 changed files and 17 additions. No files staged or committed.

Added files

- `apps/admin/app/builder.tsx`
- `apps/admin/app/control.tsx`
- `apps/admin/app/fields.tsx`
- `apps/admin/app/records.tsx`
- `apps/admin/app/workspace.tsx`
- `apps/admin/public/look.webp`
- `apps/api/src/report.ts`
- `apps/api/src/studio.ts`
- `apps/storefront/app/[lang]/studio/page.tsx`
- `docs/ADMIN_GUIDE_AR.md`
- `docs/CAMPAIGNS.md`
- `docs/CMS_COVERAGE.md`
- `docs/PERMISSIONS.md`
- `docs/screenshots/admin-desk-ar.webp`
- `docs/screenshots/admin-desk-en.webp`
- `docs/screenshots/admin-editor-en.webp`
- `docs/screenshots/admin-login-ar.webp`

Modified files

- `AGENTS.md`
- `README.md`
- `apps/admin/app/console.tsx`
- `apps/admin/app/globals.css`
- `apps/admin/app/operations.tsx`
- `apps/admin/next.config.mjs`
- `apps/api/src/auth.ts`
- `apps/api/src/catalog.ts`
- `apps/api/src/cli.ts`
- `apps/api/src/commerce/cart.ts`
- `apps/api/src/commerce/http.ts`
- `apps/api/src/commerce/manage.ts`
- `apps/api/src/commerce/orders.ts`
- `apps/api/src/content.ts`
- `apps/api/src/domain/index.ts`
- `apps/api/src/domain/pricing.ts`
- `apps/api/src/env.ts`
- `apps/api/src/main.ts`
- `apps/api/src/store.ts`
- `apps/storefront/app/[lang]/page.tsx`
- `apps/storefront/app/cinema.tsx`
- `apps/storefront/app/globals.css`
- `apps/storefront/app/home.tsx`
- `apps/storefront/app/mascot.tsx`
- `apps/storefront/app/products.tsx`
- `apps/storefront/app/routes.tsx`
- `apps/storefront/app/storefront.tsx`
- `apps/storefront/next.config.mjs`
- `docs/API_CONTRACTS.md`
- `docs/ARCHITECTURE.md`
- `docs/ASSETS.md`
- `docs/CMS_REGISTRY.md`
- `docs/COMMERCE.md`
- `docs/DATABASE.md`
- `docs/DECISIONS.md`
- `docs/DESIGN_SYSTEM.md`
- `docs/KNOWN_ISSUES.md`
- `docs/NEXT_PHASE.md`
- `docs/PROGRESS.md`
- `docs/PROJECT_CONTEXT.md`
- `docs/REVIEW.md`
- `docs/SKILLS_USED.md`
- `docs/api/EXAMPLES.md`
- `docs/architecture/REQUEST_FLOW.md`
- `docs/decisions/STACK.md`
- `docs/deployment/LOCAL.md`
- `packages/contracts/commerce.ts`
- `packages/contracts/index.ts`
- `packages/contracts/studio.ts`
- `packages/design-tokens/index.ts`
- `tests/admin.test.ts`
- `tests/publishing.spec.ts`
- `tests/purchase.spec.ts`

---

# Historical Phase 3 commerce handoff · 2026-12-21, Cairo

At this earlier checkpoint Phase 3 was implemented locally and Phase 4 had not started. Read [commerce operations](COMMERCE.md), [remaining risks](KNOWN_ISSUES.md) and [the next phase](NEXT_PHASE.md). No production release, business destination, live transaction, real customer messaging, default credential or working-database owner was introduced.

## Historical documentation checkpoint · 2026-12-21

Resume in the current working directory with [AGENTS.md](../AGENTS.md). At this historical checkpoint Phase 3 was the last implemented phase and Phase 4 awaited its own brief. This synchronization changed documentation only. It did not reinstall dependencies, modify application data, provision an owner, reseed, restart services or deploy.

| Fresh check | Result |
| --- | --- |
| Environment | Windows, Node 24.19.0, pnpm 11.25.0, 22 local skills. Native MongoDB 27017, Redis 6379 and API 4000 listening on IPv4 loopback. Storefront 3000 and admin 3001 on IPv6 loopback. Test ports 4100 and 4200 free. Verify again on resume. |
| `pnpm lint` | Passed. |
| `pnpm typecheck` | Root TypeScript passed. All nine Turbo checks were cache hits. |
| `pnpm test` | Vitest passed all 21 cases in three files. Foundation 7, experience 5, commerce 9. |
| Public HTML | Both roots returned 307 to /ar. Both apps returned 200 with ar-EG/rtl and en/ltr. The storefront included the Arabic tagline and demo catalog. |
| Public API | Health returned true for MongoDB, Redis and queue. OpenAPI exposed 17 paths. Demo home revision 3 had 13 sections. Seven demo products, 11 variants, 10 available. Seven shapes and eight colors. The [discovery example](api/EXAMPLES.md#discovery-checks) returned Zamalek with 5/5. |
| Source exports | Five domain groups, 49 models, 70 explicit index declarations, 27 governorates and 18 section definitions, 13 enabled in the fixture. No live index audit. |
| Documentation and assets | Validated the continuity reading order, local links in 20 Markdown files, 11 root scripts, nine example keys and selected dependency versions across 11 manifests. Checked metadata of 27 demo WebPs and 22 historical captures including 12 home widths across both languages. |

**Previous implementation evidence.** The last build summary shows 3/3 tasks successful, zero cached, in 95.97 seconds. The last Chrome Playwright summary shows 21/21 passed in 1.4 minutes. The suite includes API (5), discovery (10), publishing (1), purchase (1) and store (4). The documentation pass did not repeat the build, browser journeys, screenshots or performance measurements. The [coverage limits](KNOWN_ISSUES.md) still apply.

### Files changed during documentation synchronization

`git status --short --branch --untracked-files=all` reported `main` with no commits. All 371 non-ignored files were untracked, including 196 under `.agents/`. The index was empty and no remote was configured. The private environment and local runtime remained ignored. A before-and-after SHA-256 comparison identified the following 18 modified Markdown files. No file was added, deleted, staged, committed or pushed.

```text
AGENTS.md
README.md
docs/API_CONTRACTS.md
docs/ARCHITECTURE.md
docs/CMS_REGISTRY.md
docs/COMMERCE.md
docs/DATABASE.md
docs/DECISIONS.md
docs/DESIGN_SYSTEM.md
docs/KNOWN_ISSUES.md
docs/NEXT_PHASE.md
docs/PROGRESS.md
docs/PROJECT_CONTEXT.md
docs/SKILLS_USED.md
docs/api/EXAMPLES.md
docs/architecture/REQUEST_FLOW.md
docs/decisions/STACK.md
docs/deployment/LOCAL.md
```

## Phase 3 implementation

- Expanded the existing monolith to 49 validated models and 70 explicit index declarations. Added controlled catalog, stock, media metadata, shipping, promotion, method and support changes with revision digests. Added API search, related products, global facets, paged SSR results and server quiz matching. Kept the existing CMS snapshot, animations, typographic system and bilingual navigation.
- Replaced the preview cart and favorites with server state. Added customer registration and settings, addresses, order history, support, provider-gated recovery, guest tracking, optional sign-in, Cairo time display, 27 governorates, delivery windows, coupons, six offer types, stock reservations and payment review. The console has JSON record controls and order actions. See [API contracts](API_CONTRACTS.md).
- Added independent session and CSRF protection, transactional checkout and order transitions, immutable price snapshots, human transfer review, COD collection, expiry, manual refund records, customer requests, protected proof tickets, printable invoices and optional notification delivery. The support phone is excluded from payment settings. External services remain unconfigured.

## Phase 3 implementation verification

| Check | Result |
| --- | --- |
| Environment | Windows, Node 24.19.0 and pnpm 11.25.0. Original native MongoDB and Redis processes reused. Rebuilt and restarted project applications with pnpm start. No reseed of the working catalog. |
| Installation | Added Sharp 0.35.6 as an API runtime dependency, refreshed the lockfile offline, then pnpm install --offline --frozen-lockfile passed across 11 projects. |
| pnpm lint and pnpm typecheck | Passed. Root TypeScript plus nine successful Turbo tasks, zero cached on the rebuild pass and nine cached after extending the test harness. |
| pnpm test | 21/21 across foundation, experience and commerce. |
| pnpm build | 3/3 successful, zero cached on final build (95.97s). Both Next webpack builds and Nest bundle passed. |
| BROWSER_CHANNEL=chrome and pnpm e2e | 21/21 passed after the final application build. The expanded isolated purchase test passed independently and the full 21/21 suite passed again in 1.4 minutes. |
| Public recheck | Storefront 3000 and admin 3001 both returned 307 to /ar, with /ar ar-EG RTL and /en LTR 200. API 4000 health reported Mongo, Redis and queue ready. OpenAPI listed 17 paths. Demo revision 3, 13 visible sections, 7 products, 11 variants, 10 available. |

Isolated Playwright setup uses a generated admin and temporary Mongo database per fixture with localhost API 4100 (publishing, Redis 14) and 4200 (purchases, Redis 13). Only isolated fixtures allow demo purchase tests. The browser routes its API calls to the test process. Storefront SSR uses the seeded local demo. Cleanup removes the disposable Mongo database. The working demo accepts cart changes but refuses orders. No real proof, transfer or automatic confirmation.

The purchase suite covers forged totals, stock conflicts, duplicate requests, simultaneous attempts at one SKU, expired holds, coupon contention, COD processing through return and partial/full refund, private proof re-encoding, unauthenticated access and role denial, guest access, customer merge and logout, address forms, support, receipt printing mode, admin approval, rejection and restock. Additional tests covered mixed lens pricing against one shared frame stock, threshold shipping, manual Vodafone Cash, stale writes, admin form creation, quantity changes, save for later and removal. Chromium tested English guest checkout, Arabic account transfer and admin proof review, with axe scoped to checkout main. [Review](REVIEW.md) distinguishes older screenshots and current device checks. No physical device, field metrics, full manual control matrix or configured external provider tests.

Fixes made after failures include explicitly restoring the default JSON parser alongside the larger transfer body limit, omitting undefined Mixed BSON values to avoid null corruption, waiting for the login form after logout, normalizing Arabic elongation, and pricing distinct lenses independently while aggregating stock. Tests use generated secrets scoped to disposable fixtures. Never publish browser failure traces or private runtime logs.

## Phase 3 implementation comparison before the documentation pass

The branch remains main with no initial commit. The initial SHA-256 snapshot covered 356 non-ignored files. 55 changed paths include 15 new files. No user content was removed. All 371 files remain untracked. The skills directory, private environment and local runtime remain outside the implementation change set. No stage, commit or push was performed. Documentation checks passed for 20 files, 123 links, the required reading sequence, 11 scripts, nine example environment keys and selected versions across 11 manifests.

```text
AGENTS.md
README.md
apps/admin/app/console.tsx
apps/admin/app/operations.tsx
apps/api/package.json
apps/api/src/auth.ts
apps/api/src/catalog.ts
apps/api/src/cli.ts
apps/api/src/commerce/cart.ts
apps/api/src/commerce/customers.ts
apps/api/src/commerce/http.ts
apps/api/src/commerce/manage.ts
apps/api/src/commerce/orders.ts
apps/api/src/commerce/proof.ts
apps/api/src/domain/index.ts
apps/api/src/domain/pricing.ts
apps/api/src/env.ts
apps/api/src/main.ts
apps/api/src/store.ts
apps/storefront/app/[lang]/page.tsx
apps/storefront/app/discovery.ts
apps/storefront/app/labels.ts
apps/storefront/app/products.tsx
apps/storefront/app/purchase.css
apps/storefront/app/purchase.tsx
apps/storefront/app/quiz.tsx
apps/storefront/app/routes.tsx
apps/storefront/app/shop.ts
apps/storefront/app/storefront.tsx
docs/API_CONTRACTS.md
docs/ARCHITECTURE.md
docs/ASSETS.md
docs/CMS_REGISTRY.md
docs/COMMERCE.md
docs/DATABASE.md
docs/DECISIONS.md
docs/DESIGN_SYSTEM.md
docs/KNOWN_ISSUES.md
docs/NEXT_PHASE.md
docs/PROGRESS.md
docs/PROJECT_CONTEXT.md
docs/REVIEW.md
docs/SKILLS_USED.md
docs/api/EXAMPLES.md
docs/architecture/REQUEST_FLOW.md
docs/decisions/STACK.md
docs/deployment/LOCAL.md
packages/contracts/commerce.ts
packages/contracts/index.ts
pnpm-lock.yaml
specs/commerce_design.md
tests/api.spec.ts
tests/commerce.test.ts
tests/discovery.spec.ts
tests/purchase.spec.ts
```

---

## Historical Phase 2 storefront handoff · 2026-12-21

## Documentation checkpoint · 2026-12-21, Cairo

Phase 2 was complete as a local preview. At that point Phase 3 of 5 awaited a separate brief. Only project documentation changed during this checkpoint. No seed, owner provisioning, dependency installation, restart or deployment was performed.

| Rechecked on this workstation | Result |
| --- | --- |
| Node and pnpm | 24.19.0 and 11.25.0. See [pinned stack](decisions/STACK.md) and [local environment](deployment/LOCAL.md). |
| `pnpm lint` | Passed. |
| `pnpm typecheck` | Root TypeScript passed. Turbo reused all nine successful checks. |
| `pnpm test` | 12/12 passed across foundation (7) and experience (5). |
| Storefront 3000 and admin 3001 | Both roots redirected to `/ar` with 307. Both applications returned 200 with ar-EG/rtl and en/ltr on their localized roots. The storefront HTML included demo catalog content. |
| Public API 4000 | Health reported MongoDB, Redis and queue ready. OpenAPI listed eight paths. Demo home revision 3 had 13 active sections. Seven fictional products had 11 variants, ten marked available. The first sun result by ascending price was Zamalek. |
| Other ports | 27017 and 6379 were listening. 4100 was free. Check live state again before starting applications. |

The documentation checks covered the eleven-file reading order, 105 internal links, eleven root scripts, nine example environment keys and selected versions across eleven workspace manifests. Reading the domain and registry exports confirmed five groups, 41 collections, 54 declared indexes and 18 section types with 13 enabled in the seed. Image metadata checks covered 27 demo WebPs and 22 review captures, including both languages at all six requested home widths.

**Earlier evidence.** The Phase 2 build and browser suites were not rerun during this documentation pass. The local build summaries show three successful tasks with zero cached on the full build and two cached on the final rebuild. The final Playwright run passed 16/16 in 55.8 seconds. The breakdown is API (1), publishing (1), store (4) and discovery (10). [Review](REVIEW.md) records the screenshot timing and Arabic mobile INP miss. Local logs under the ignored runtime directory stay private.

**Git and file scope.** `main` has no commits, tracked files, staged changes or configured remote. All 356 non-ignored files are untracked, including 196 under `.agents/` (three Python cache files). The private root environment and local runtime directory remain ignored. A normal Git diff omits these untracked files. A before-and-after SHA-256 comparison of the non-ignored workspace files identified only the 19 documentation changes listed below. Preserve the working directory when changing contexts.

### Changed files at this checkpoint

```text
AGENTS.md
README.md
docs/API_CONTRACTS.md
docs/ARCHITECTURE.md
docs/ASSETS.md
docs/CMS_REGISTRY.md
docs/DATABASE.md
docs/DECISIONS.md
docs/DESIGN_SYSTEM.md
docs/KNOWN_ISSUES.md
docs/NEXT_PHASE.md
docs/PROGRESS.md
docs/PROJECT_CONTEXT.md
docs/REVIEW.md
docs/SKILLS_USED.md
docs/api/EXAMPLES.md
docs/architecture/REQUEST_FLOW.md
docs/decisions/STACK.md
docs/deployment/LOCAL.md
```

## Phase 2 implementation and verification

Built on Phase 1. Egyptian Arabic defaults to RTL with an English LTR alternative. Added a bilingual mark, original layered child mascot, optional 4.56s GSAP intro with controls and idle motion, optional lazy model viewer, editorial photography, seven illustrated shapes and a five-answer recommendation quiz. The CMS now recognizes 18 types. Thirteen are enabled in the local demo. Only verified service statements and testimonials can render as claims.

The catalog API projects batched brand, SKU, availability and measurement data. Seven fictional products and eleven variants cover all shape filters. No new dependency installs or credentials. Mobile and desktop share dynamic listings, categories, collection, brand index, search, SKU galleries, measurement diagrams, sorting, recommendations, contact, wishlist, bag, recent frames and a localized 404. Customer account, checkout, tracking, policy and newsletter views preserve offline boundaries. See [review and screenshots](REVIEW.md) and [asset manifest](ASSETS.md).

### Actions and evidence

- Confirmed the initial 7 Vitest checks before extending contracts. Added failing CMS and browser behaviors first. Exercised the Windows infrastructure helper from stopped processes. MongoDB, Redis and queue checks returned true. The working demo matched both original snapshots. The guarded seed advanced it to revision 3. Repeated seed checks preserved history. Fixed a null manufacturing field caught on the actual API read.
- pnpm lint passed. pnpm typecheck passed the root and nine package tasks, eight cached on the last check. pnpm test passed 12/12. pnpm build passed all three applications, with admin and API reused on the final storefront rebuild after a clean three-task run. pnpm start served the production builds with the local demo API settings. Chrome E2E via BROWSER_CHANNEL=chrome and pnpm e2e passed 16/16 on the final run.
- Responsive Chrome inspection and 22 WebP files under docs/screenshots cover the six requested widths in both directions, five motion moments in one sheet and nine secondary views. Keyboard return, skip, reduced motion, drawer actions, localized 404, brand menu, swatches, filter bounds, no document overflow, wishlist, recommendation scoring, CTA separation, published changes and isolated authorization were exercised. Additional manual Playwright checks covered announcement dismissal across reload, mobile language access, image zoom and gallery step. No external message, subscription or purchase.
- Fixed overlapping skip controls, RTL document overflow, tablet blending, accessible landmark and label issues, a stale Phase 1 admin build and session hydration ordering. Opening a second frame originally overwrote the prior list before storage hydration. The new two-product browser regression passed with the prior bag intact. Performance results and the first Arabic mobile search INP miss are in REVIEW.md.
- Local URLs remain listed in README. Recheck listeners after any restart. Docker was not available. Git status reports main with no commits and 356 untracked files including pre-existing skills. Nothing staged. Runtime data and .env remain ignored. Main work touched apps/storefront, apps/api, packages/contracts, packages/ui, packages/testing, tests, AGENTS.md, README.md and docs. The admin source, dependency manifests and lockfile were preserved.
- No external release. At that checkpoint Phase 3 still required a separate brief.

---

# Historical Phase 1 verification log

## Handoff check · 2026-12-21

Phase 1 is complete locally. Phase 2 had not started at this checkpoint. This documentation pass changed no application, dependency, infrastructure or test source. No external release was made.

- Git reported `main` with no commits, no remote and an empty index. All 293 visible files were untracked, including 193 under the pre-existing `.agents/` and the original `skills-lock.json`. The other paths include the three apps, seven packages, workspace configuration, lockfile, infrastructure, tests, spec and documentation. A normal `git diff` cannot show these files. Use `git status --short --branch --untracked-files=all`. The root `.env` and `.local/` are ignored.
- Rechecked Node 24.19.0 and pnpm 11.25.0. Reran `pnpm lint`, `pnpm typecheck` and `pnpm test`. All passed. The root TypeScript check ran and Turbo reused all nine package checks. Vitest ran 7/7 tests.
- No listeners were detected on 3000, 3001, 4000, 27017 or 6379. HTTP checks were unavailable. The two native executables and all three build outputs were present. The handoff left services stopped and did not seed or bootstrap. Use [local startup](deployment/LOCAL.md) before checking runtime behavior.
- The earlier install, build, lint, typecheck, Vitest and Playwright exit codes were all zero in the ignored local verification record. Build and browser results below are from the original Phase 1 run. Neither was rerun for the documentation pass.
- Verified the eleven-file reading order, 49 internal links across 18 Markdown files, coverage of all eleven root scripts and the example environment keys, and version numbers in the stack table. Reading the domain definitions confirmed five groups, 41 collections and 54 declared indexes without connecting to a database.

The 17 files edited for handoff were `AGENTS.md`, `README.md`, all eleven continuity documents listed in `AGENTS.md`, and four supporting notes under `docs/` — `api/EXAMPLES.md`, `architecture/REQUEST_FLOW.md`, `decisions/STACK.md` and `deployment/LOCAL.md`. The original asset prompts and acceptance plan remain unchanged.

## Phase 1 implementation and verification · 2026-12-21

Three applications, seven shared packages, strict TypeScript workspace, local infrastructure, versioned API, scoped repository and service foundations for 41 collections, public catalog, identity and permissions, auditable CMS editing and publication, typed registry with 14 section types, shared design system, two languages, four demonstration products, synthetic photography and continuity files. Phase 2 had not started at this checkpoint.

| Command or check | Observed result |
| --- | --- |
| pnpm install --frozen-lockfile | Successful, 11 workspace projects including root. |
| pnpm seed | Successful transaction against local rs0. Four demo products. Seed also exercised against a disposable database. |
| MongoDB inspection | Writable primary, 41 collections, 95 indexes including _id, every collection has custom indexes. No default administrator. |
| pnpm lint | ESLint passed. |
| pnpm typecheck | Root TypeScript and nine Turbo tasks passed. The config-only package has no separate compile task. |
| pnpm test | Seven Vitest cases passed. Money, URLs, theme contrast, CMS types, schedule and ordering, domain isolation, inventory and prescription boundaries. |
| pnpm build | Three production builds passed. Next webpack builds plus the API bundle. |
| pnpm start | Built apps ran on localhost ports 3000, 3001 and 4000 with development API configuration. |
| pnpm e2e with BROWSER_CHANNEL=chrome | Six Playwright tests passed. Seeded API, isolated bootstrap and duplicate rejection, non-demo empty draft, CSRF and Origin denial, stale revision, cache invalidation, future content filtering, owner login and logout, Arabic and English, keyboard search, both admin states and axe. |
| Browser inspection | Store screenshots at 390 and 1440 and admin login visually reviewed. Axe reported zero violations on the two tested Arabic home views. Additional mobile menu, sun filter, favorites and bag interactions worked. English document width matched 320, 768, 1024 and 1280px. |
| GET /v1/health and /docs-json | Mongo, Redis and queue returned true. OpenAPI exposes eight paths, including one parameterized draft/publish path. |
| pnpm audit --prod --json | No reported advisories at the time of the check. This does not cover the application itself. |
| .local/compose.exe -f infra/docker/compose.yml config --quiet | Passed using the standalone Compose v5.8.1 validator. Engine unavailable, so the containers were not run. |
| infra/windows/start.ps1 | Executable hash and already-listening checks passed. Native services were started separately. |

The seven unit cases live in `tests/foundation.test.ts`. The six Playwright cases are split across `tests/api.spec.ts` (1), `tests/publishing.spec.ts` (1) and `tests/store.spec.ts` (4). Playwright uses a single worker and requests reduced motion. The [acceptance plan](../specs/foundation_design.md) describes intent. The checks above record the actual coverage.

## Corrections during verification

Initial network interruptions were resolved with package retries and verified downloads. The CMS round-trip test exposed Mongoose minimizing an empty props object. Models now preserve empty objects. An accessibility check caught a mismatch in the English selector label. The label and mobile photo crop were corrected. Strict checking now covers CSS imports on a clean checkout. Publication filtering was tightened after reproducing disabled section exposure. Demo revisions in this working copy include an updated footer order and slide metadata. Seed on a fresh database starts at revision 1.

See [known issues](KNOWN_ISSUES.md) and [handoff](NEXT_PHASE.md).
