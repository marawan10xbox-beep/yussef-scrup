# يــوســف · YOUSSEF EYEWEAR

## One-command local demo

Open this folder in VS Code. Run **Tasks → Run Task → Youssef: Install and run** or use the integrated Windows terminal at the repository root.

```powershell
.\run.cmd
```

On the initialized Windows workstation this checks the local demo configuration, installs the pinned dependencies, starts the existing native databases, builds and serves all three apps. It needs Node 24.19+ on the 24 line and Corepack or pnpm 11.25.0. Keep the terminal open. Use [store](http://localhost:3000/ar), [admin](http://localhost:3001/ar) and [health](http://localhost:4000/v1/health). No default owner credentials.

On a clean checkout the same command selects the Docker Compose demo. A running Linux Docker Engine is required. Choose **one** mode at a time.

| Mode | From Windows | Data |
|---|---|---|
| Existing Windows demo | `.\run.cmd native` | Existing private local data, no seed |
| Compose demo | `.\run.cmd compose` | Compose project `youssef-preview` with its own named volumes |
| Docker CLI without Compose | `.\run.cmd docker` | Separate `ye-preview-mongo` and `ye-preview-redis` volumes |

With Compose on another host use `docker compose -f compose.demo.yml up --build` from the root. Use a local Docker context with BuildKit. Each container path builds the demo image, initializes the isolated replica and adds fictional fixtures only on an empty demo model set. It never imports the host database. MongoDB and Redis have no published ports. Stop the foreground task with Ctrl+C. For Compose, `docker compose -f compose.demo.yml down` keeps named volumes. [Arabic setup and troubleshooting](docs/LOCAL_SETUP_AR.md) covers all modes. The production deployment is separate.

Phase 5 of five. Local release candidate, blocked for live sales. Arabic-first storefront, visual CMS, staff dashboard and modular API. The collection is fictional and cannot be purchased.

For a fresh Codex session, start with [AGENTS.md](AGENTS.md). See [verified results](docs/PROGRESS.md), [local services](docs/deployment/LOCAL.md) and [Phase 5 boundary](docs/NEXT_PHASE.md). On the existing Windows workstation, check [public endpoints](docs/api/EXAMPLES.md) and listeners first. Reuse healthy processes. The native restart instructions assume the existing initialized data under the ignored `.local/` directory. The current workspace has no initial commit, so a clone cannot recover this handoff.

See [pinned dependencies](docs/decisions/STACK.md) and [the environment table](docs/deployment/LOCAL.md#environment). The API needs MongoDB with transaction support and Redis even for public page reads.

At the 22 December 2026 evening check, none of the local project ports had a listener. The addresses below are local targets. Recheck listeners and use the [public checks](docs/api/EXAMPLES.md) once the apps are running. The [verification log](docs/PROGRESS.md) distinguishes fresh checks from the last full build and purchase run. A healthy demo requires neither an owner login nor a payment method. Keep the working database separate from the three test fixtures.

## تسليم المرحلة الخامسة

**قرار 22 ديسمبر 2026 هو إيقاف البيع الفعلي.** [آخر فحص محلي](docs/PROGRESS.md) بيفصل بين فحص الروابط ونتائج اختبارات التنفيذ السابقة. راجع [ترتيب الخطوات المتبقية](docs/NEXT_PHASE.md) قبل أي تشغيل على خادم. مفيش نشر أو تغيير بيانات مطلوب لاستعادة سياق المشروع.

[التشغيل المحلي](docs/LOCAL_SETUP_AR.md) · [دليل الإدارة](docs/ADMIN_GUIDE_AR.md) · [التسليم](docs/FINAL_HANDOVER.md) · [مصفوفة الجاهزية](docs/PRODUCTION_CHECKLIST.md) · [الاختبارات](docs/TEST_REPORT.md) · [القياس](docs/PERFORMANCE_REPORT.md)

[النشر](docs/DEPLOYMENT_AR.md) · [الإعدادات](docs/ENVIRONMENT_VARIABLES.md) · [النسخ](docs/BACKUP_RESTORE_AR.md) · [الرجوع](docs/ROLLBACK_AR.md)

Playwright waits for API and UI health and now also reserves localhost:4300 and Redis 12 for an isolated production-mode check. Keep 4100/14 and 4200/13 free as before. Only use private local test infrastructure.

## Administration

Read the [Egyptian Arabic guide](docs/ADMIN_GUIDE_AR.md), [coverage](docs/CMS_COVERAGE.md), [role migration and MFA](docs/PERMISSIONS.md) and [campaigns](docs/CAMPAIGNS.md). Production requires MFA_KEY in the API environment. Use the original bootstrap on an empty installation only. The admin and storefront read exact peer origins at build time. Rebuild after origin changes.

## Development

Use Node 24.19+ within the 24 LTS line and pnpm 11.25.0. If pnpm is missing, use Corepack with the pinned packageManager. Run commands in the repository root. On a clean Windows checkout with Docker Engine and Compose v2 or later, run the following in PowerShell.

```powershell
if (-not (Test-Path -LiteralPath .env)) { Copy-Item -LiteralPath .env.example -Destination .env }
pnpm install --frozen-lockfile
pnpm infra:up
pnpm seed
pnpm dev
```

Preserve an existing .env. The API reads the root file directly. Next reads the URL settings at build and runtime. The API process needs the MongoDB replica set and Redis before startup. See [local services](docs/deployment/LOCAL.md) for this Windows machine, where the two native services replace Compose. Do not run both sets on the same ports.

| Local service | Address |
| --- | --- |
| Arabic storefront | http://localhost:3000/ar |
| English storefront | http://localhost:3000/en |
| Admin | http://localhost:3001/ar |
| English admin | http://localhost:3001/en |
| API health | http://localhost:4000/v1/health |
| API reference in development | http://localhost:4000/docs |
| OpenAPI JSON | http://localhost:4000/docs-json |

Use localhost consistently in the browser. The admin login checks the exact configured origin. The storefront and admin both redirect their root path to `/ar`. The [public API checks](docs/api/EXAMPLES.md) need no credentials. Use `pnpm infra:down` only for the Compose setup. It keeps the named volumes.

## First administrator

Only a trusted operator with shell access and write privileges on the intended database should run this once. Verify the connection target. Use an actual address and a unique 12–128 character password. No seeded account exists.

```powershell
$env:ADMIN_EMAIL = Read-Host 'Owner email'
$secret = Read-Host 'Owner password' -AsSecureString
try {
  $env:ADMIN_PASSWORD = [System.Net.NetworkCredential]::new('', $secret).Password
  pnpm admin:bootstrap
} finally {
  Remove-Item Env:ADMIN_PASSWORD, Env:ADMIN_EMAIL -ErrorAction SilentlyContinue
  $secret.Dispose()
}
```

This creates the owner, role, permissions and audit event transactionally. With demo disabled it also creates an unpublished empty home draft on a fresh database. Use the admin editor to enable valid sections and publish. With demo enabled, seed first. Further bootstrap attempts fail. For an existing owner, check [migration prerequisites](docs/PERMISSIONS.md#existing-databases). The Phase 3 role upgrade refuses a CMS-only role. Keep the working database intact during handoff.

## Verification

The [Phase 5 checkpoint](docs/PROGRESS.md) records the [browser review](docs/REVIEW.md) and [verification results](docs/TEST_REPORT.md). Read the [release boundary](docs/NEXT_PHASE.md) before staging.

```powershell
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm start
```

Stop the corresponding foreground Next processes before switching between dev and build modes. They share build output directories. Run the commands above from the root with the local services already available. In a second terminal, use `pnpm exec playwright install chromium` then `pnpm e2e`. With installed Chrome instead, run `$env:BROWSER_CHANNEL='chrome'` and `pnpm e2e`. Run E2E only on a local demo system after building the API. It uses 3000, 3001 and 4000, creates a disposable ye_test_* database, runs a separate API on 4100 and uses Redis logical database 14 for the isolated test. The purchase suite uses a second disposable database, port 4200 and Redis database 13. Reserve all three test ports and Redis databases including 4300 and 12. Cleanup drops only the corresponding generated Mongo database. Redis session and rate keys expire. No real credentials are required.

`pnpm start` runs the built apps using local settings. A production build alone does not provision production infrastructure. See [known issues](docs/KNOWN_ISSUES.md) and [continuity](AGENTS.md).

## Storefront preview

See [screenshots and checks](docs/REVIEW.md), [asset readiness](docs/ASSETS.md) and [CMS controls](docs/CMS_REGISTRY.md). Use /ar/products, /en/product/zamalek or the home quiz. Carts and favorites use the API. Recent views stay in the tab. Accounts, checkout, manual transfer review and tracking are connected. The newsletter stays offline. Use fictional data on this development installation. Checkout blocks demo products outside the disposable test harness. [Commerce setup and operator actions](docs/COMMERCE.md) explain the required shipping, payee and delivery settings. The WhatsApp link opens an external conversation only on request. Use pnpm seed on a demo database to add the new records. Read [upgrade rules](docs/DATABASE.md) before reusing older seed data. Rebuild all three apps together when changing shared contracts.
