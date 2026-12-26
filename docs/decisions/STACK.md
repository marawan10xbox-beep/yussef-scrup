# Stack verification

## Phase 5

Rechecked on 22 December 2026. The root and ten workspace manifests cover three applications and seven shared packages. Node 24.19.0 and pnpm 11.25.0 match the local pins. The API manifest includes the S3 client below. The development environment example has nine keys. See [all release settings](../ENVIRONMENT_VARIABLES.md) for the distinct staging and production templates. No packages changed during this documentation pass.

Added @aws-sdk/client-s3 3.1194.0 to the API and preserved the pinned pnpm toolchain. Production CLI and server bundles are dist/cli.cjs and dist/main.cjs. NEXT_PUBLIC_METRICS is a build input. Local Lighthouse 13.9.1 and MongoDB Database Tools 100.13.0 are isolated under ignored .local and not shipped.

## Administration dependencies

Phase 4 uses the existing lockfile additions @dnd-kit/core 6.3.1 and @dnd-kit/sortable 10.0.0, csv-parse 7.0.3, otpauth 9.6.0, mp4box 2.6.0 and Sharp. Use frozen install. No runtime CDN.

Read local Node and pnpm versions, npm registry engines and peer ranges for Next, Nest, Swagger, React Three Fiber, next-intl, Motion, Vitest, ESLint, TypeScript, Mongoose and BullMQ before installing. Consulted [Next installation](https://nextjs.org/docs/app/getting-started/installation), [Nest documentation](https://docs.nestjs.com/) and [Node lifecycle](https://nodejs.org/en/about/previous-releases). Locked all direct external dependencies at resolved versions. Strict peer resolution is enabled. Check package manifests and pnpm-lock.yaml for the complete graph.

Node 24.19.0, pnpm 11.25.0 and Turbo 2.11.17 were used on Windows. Builds run sequentially to reduce memory pressure. TypeScript runs independently across applications, packages and tests. API build uses esbuild and explicit Nest injection tokens to avoid depending on transpiler-generated metadata. Next production uses the supported webpack builder. Tailwind v4 runs through PostCSS. The shadcn/ui button is source-owned with its MIT notice in packages/ui.

Local MongoDB 8.0.40, Redis 8.12.2, ioredis 6.2.0 and BullMQ 6.9.0 were exercised together. Container image tags track Mongo 8.0 and Redis 8 for development. Pin reviewed digests before production rollout.

## Selected direct dependencies through Phase 4

Versions below were cross-checked against the workspace manifests on 2026-12-21. The root engine range is `>=24.19 <25`, with `.node-version` set to 24.19.0. The root `packageManager` pins pnpm 11.25.0. Keep strict peer checks and review the install script allowlist in `pnpm-workspace.yaml` before dependency changes.

| Area | Selected packages and versions |
| --- | --- |
| Both Next applications | Next 16.5.3, React and React DOM 19.3.1, next-intl 4.17.4, Tailwind CSS and its PostCSS plugin 4.3.5, PostCSS 8.5.35 |
| Shared UI | Source-owned shadcn/ui button, radix-ui 1.9.1, lucide-react 1.94.0, Alexandria 5.3.1, Manrope 5.3.2 |
| Storefront | Zustand 5.1.0, Motion 15.0.3, GSAP 3.15.1 for the timeline, Three 0.187.0 and React Three Fiber 9.8.2 for the optional lazy GLB viewer |
| Admin | TanStack React Query 5.108.9, React Hook Form 7.94.0, Hook Form resolvers 7.0.24, @dnd-kit/core 6.3.1, @dnd-kit/sortable 10.0.0, csv-parse 7.0.3 |
| API and validation | Nest common, core and platform-express 12.7.3, Nest Swagger 12.1.3, Express 5.3.0, Mongoose 9.13.6, Zod 4.6.7 shared across layers |
| API utilities | Argon2 0.45.3, Helmet 9.0.0, cookie-parser 1.4.7, Pino 10.4.0, Sharp 0.35.6, ioredis 6.2.0, BullMQ 6.9.0, esbuild 0.28.2, tsx 4.23.16, otpauth 9.6.0, mp4box 2.6.0 |
| Build and image tools | Turbo 2.11.17, Vite 8.4.4, Sharp 0.35.6 |
| Quality checks | TypeScript 6.0.3, ESLint 10.17.0, typescript-eslint 8.76.0, Prettier 3.10.3, Vitest 5.1.2, Playwright Test 1.66.1, axe-core/playwright 4.14.1 |

The TypeScript check is separate from `pnpm build`. The API bundle is `apps/api/dist/main.cjs` and each Next app produces its own `.next/` directory. Rebuild after changing public browser environment values. See [commands](../../README.md#verification) and [environment](../deployment/LOCAL.md#environment).

The root scripts run ESLint over apps, packages and tests. `pnpm typecheck` runs the root TypeScript project first and up to two Turbo tasks concurrently. `pnpm build` sets concurrency to one. `turbo.json` includes shared package sources, base configuration and the root environment in the global dependencies. The URL settings also affect the build cache. The Phase 4 documentation checkpoint compared local manifests and versions without upgrading dependencies or repeating the initial registry checks.

Phase 3 adds Sharp 0.35.6 to the API runtime for proof decoding. The same version was already installed at root. The pnpm lockfile reflects the new direct dependency. No payment gateway SDK was introduced. The handoff rechecked local versions across the root, three apps and seven shared packages. No dependency installation, update or registry check was performed during documentation synchronization.
