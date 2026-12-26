# Local services

## VS Code launcher

The [Windows entry point](../../run.cmd) and [VS Code tasks](../../.vscode/tasks.json) call [run.ps1](../../infra/windows/run.ps1). It prefers the initialized workstation if the native WiredTiger marker and local environment file exist. A clean checkout selects [Compose demo](../../compose.demo.yml). The [standalone Docker path](../../infra/windows/docker-run.ps1) uses the CLI directly. These modes share the same application ports and use independent data. See [commands](../../README.md#one-command-local-demo). The older `pnpm infra:up` starts only the database services.

The Windows launcher handles inherited development NODE_ENV by clearing it in the launcher after local configuration checks. Next selects its build and server modes and Nest reads the local environment file. Corepack shims stay under ignored local storage. Do not change the system execution policy or the project lockfile to start the task.

## Phase 5

See [Arabic startup](../LOCAL_SETUP_AR.md). The third disposable API uses 4300 and Redis 12. The release guides cover [deployment](../DEPLOYMENT_AR.md) and [all settings](../ENVIRONMENT_VARIABLES.md).

## Phase 4

Set MFA_KEY outside version control in the API environment for TOTP. Production requires 64 hex characters from a secure random generator. Preserve it between restarts. STORE_ORIGIN and ADMIN_ORIGIN feed public peer origins at build time. Keep API_URL reachable from the storefront for public media. No new port. Follow [roles and invitation handling](../PERMISSIONS.md).

## This workstation

From the workspace root, check current listeners before starting anything. Prior sessions may have exited. The built apps need ports 3000, 3001 and 4000. Keep 4100, 4200 and 4300 free for the three fixtures. Reserve Redis 14, 13 and 12 respectively.

```powershell
node --version
pnpm --version
Get-NetTCPConnection -State Listen | Where-Object { $_.LocalPort -in 3000,3001,4000,4100,4200,4300,6379,27017 } |
  Select-Object LocalAddress,LocalPort,OwningProcess
```

At 18:20 Cairo on 22 December 2026, all eight ports above were idle. The [earlier Phase 5 run](../PROGRESS.md) used IPv6 loopback for Next and IPv4 loopback for the API, MongoDB and Redis. Use `localhost` in browser URLs. None of the three temporary test APIs was listening. Check again before restarting. If the listener command is unavailable, use `netstat -ano | Select-String ':(3000|3001|4000|4100|4200|4300|6379|27017) .*LISTEN'`.

Docker Engine and a Linux subsystem were unavailable. Local, loopback-only processes were used. No system-wide services were installed. MongoDB Community 8.0.40 was extracted from the vendor archive after checking the published SHA-256. The single rs0 member was initiated with host localhost:27017 using the MongoDB driver from the API. A community [Redis Windows build](https://github.com/redis-windows/redis-windows/releases/tag/8.12.2) 8.12.2 Cygwin was checked against its release SHA-256. It is a development substitute for the Linux Redis image. The binaries, DB files, AOF, logs and standalone Compose validator are ignored under .local. Keep this directory private. None of these binaries are required on a Docker host.

If the services are stopped, run the following from PowerShell at the project root with the existing .env and initialized data.

```powershell
.\infra\windows\start.ps1
pnpm start
```

In a second terminal, use the [public read checks](../api/EXAMPLES.md). Confirm `mongo`, `redis` and `queue` are true and inspect the published demo marker. The earlier demo had 13 enabled sections. A different count alone is no reason to seed. The native helper was also exercised from stopped processes during Phase 2. It verifies listeners only. It does not establish database readiness. An existing demo needs no new owner or seed for these checks.

Use pnpm dev instead for source editing or pnpm build first if dist or .next is missing. Use pnpm seed if bootstrapping a new local demo dataset. Stop foreground apps with Ctrl+C. Do not start a second copy on occupied ports. The helper checks executable identities and port availability. It does not install programs or create replica sets. The first run here already initialized the data. If pnpm is absent in a regular terminal, use Node Corepack with pnpm@11.25.0. The Codex session used its bundled pnpm launcher.

## Portable setup with a complete workspace

Follow the root README using Docker Compose. MongoDB uses a persistent named volume, an rs0 initiation healthcheck and directConnection from the host. Redis enables AOF and noeviction. Ports are bound on 127.0.0.1 only. pnpm infra:down stops the Compose stack and keeps its named volumes. Never share development data or network bindings with production. Standalone Compose config validation succeeded here. Container startup still requires verification on a Docker host.

## Environment

| Root .env key | Local setting |
| --- | --- |
| NODE_ENV | development for local API with Swagger |
| PORT | 4000 |
| MONGO_URL | mongodb://127.0.0.1:27017/youssef_dev?replicaSet=rs0&directConnection=true |
| REDIS_URL | redis://127.0.0.1:6379 |
| ADMIN_ORIGIN | http://localhost:3001 |
| STORE_ORIGIN | http://localhost:3000 |
| API_URL | http://localhost:4000 for storefront server |
| NEXT_PUBLIC_API_URL | http://localhost:4000 for admin and shopper browsers, embedded at build |
| ALLOW_DEMO | true for local demo seeding and reading demo records, false by default |

The table describes development defaults from `.env.example`. Preserve any existing private `.env`. Both `next.config.mjs` files load the root environment if present. The API scripts pass `--env-file-if-exists=../../.env` from `apps/api`. The API validates the environment in `apps/api/src/env.ts`. Admin and storefront origins must be distinct, without paths or trailing slashes. Production requires HTTPS for both, rejects demo mode, disables Swagger and binds the API to all interfaces. Development binds it to loopback. Both clients embed `NEXT_PUBLIC_API_URL`. Next also embeds `NEXT_PUBLIC_STORE_ORIGIN` in admin from STORE_ORIGIN and `NEXT_PUBLIC_ADMIN_ORIGIN` in storefront from ADMIN_ORIGIN. These public origins must be credential-free. Do not define the derived values as independent secrets. The public media rewrite uses API_URL at build time.

The nine-key example omits MFA_KEY and both optional delivery variables. For local use without an MFA key, enrollment is unavailable. Production startup requires the key. Keep its value out of examples and browser variables. After an origin change, stop the matching app processes before rebuilding. If changing peer origins through the shell alone, use `pnpm exec turbo run build --concurrency=1 --env-mode=loose --force` to bypass stale cached output. The build task now tracks API_URL, NEXT_PUBLIC_API_URL, both peer origins, indexing, site verification and metric flags plus the root environment file. First-owner variables are transient and described in the [operator procedure](../../README.md#first-administrator).

For deployment supply production environment variables separately, use HTTPS same-site admin and API origins, set ALLOW_DEMO=false, use authenticated encrypted private databases, scope network access, configure backups, provision a trusted first owner and test restore. Never use the local .env or development Compose stack as production infrastructure.

## Test isolation

`playwright.config.ts` runs a single worker and defaults to reduced motion. It has no server launcher. Start matching builds separately and use the [verification commands](../../README.md#verification). The [readiness check](../../tests/ready.ts) waits up to 60 seconds total for the API and both Next health paths. All three fixtures launch the built API using independent generated MongoDB databases on loopback. The first two fixtures redirect browser API traffic while storefront server rendering still reads the local demo on 4000. Keep the demo published and all three test ports free.

| Playwright fixture | API port | Redis logical DB | Scope |
| --- | --- | --- | --- |
| tests/publishing.spec.ts | 4100 | 14 | Isolated staff, TOTP, media, products, schedules, API restart and visual editor |
| tests/purchase.spec.ts | 4200 | 13 | Fictional orders, stock, payment review and material editing |
| tests/production.spec.ts | 4300 | 12 | Nest production settings on loopback, first owner, no Swagger, secure cookies and TOTP gate |

Reserve all three Redis databases exclusively for tests. Each fixture checks the generated database name before dropping its own temporary database. The purchase exception in `commerce/cart.ts` is restricted to test mode, demo enabled and the generated test database URL pattern. Do not point the suite at production or change the ordinary demo to accept orders.

## Optional delivery and live commerce

The existing root example remains sufficient for disabled-provider development. The optional API-only `DELIVERY_URL` (HTTPS) and `DELIVERY_TOKEN` (at least 24 characters) are absent from the nine-key development example. Supply both together through the deployment secret store or omit both. Omitting them disables recovery delivery and order notification dispatch. See [provider contract](../COMMERCE.md). Use different same-site origins over HTTPS and keep proxy access logs free of proof query strings. Require a transaction-capable replica set. No payment or shipping defaults ship with seed. A separate owner-approved catalog and published page are required for live checkout.
