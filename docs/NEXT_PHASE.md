# After Phase 5 of 5

## December 27, 2026 · GitHub handoff

Keep the two local branches together. The complete version is `codex/ci-verification`, based on `codex/store-platform`. Confirm the owner and repository URL, sign in to the authorized account with Git Credential Manager and inspect remote refs. If there is existing history, check ancestry and agree on the integration base before requesting a merge. Do not overwrite unrelated work.

For a confirmed destination without conflicting branch names, set `origin` to its HTTPS clone URL without credentials. Run these from the complete branch.

```powershell
git status --short --branch
node infra/ops/check-index.mjs
git ls-remote --symref origin HEAD 'refs/heads/*'
git push --dry-run --atomic origin codex/store-platform codex/ci-verification
git push --atomic -u origin codex/store-platform codex/ci-verification
git ls-remote --heads origin codex/store-platform codex/ci-verification
git branch -v --no-abbrev
```

Stop on any error. Verify both full commit IDs remotely and inspect the hosted checks. No force push, automatic merge, release, or main update. On a new empty remote, the first pushed branch may become its default. The launch gates below remain in effect.

## December 23, 2026 · Local single hero

Use the [latest hero review](REVIEW.md). The stored demo may still contain the old title and extra slides. The approved display text and first-slide-only behavior are covered in [CMS registry](CMS_REGISTRY.md). Do not reseed to update it. Verify the portrait on the owner's physical phone before any live release. No deployment was requested.

## Local UI handoff · December 22, 2026

The later compact dashboard and footer pass keeps the existing launch gates. Read the [updated admin guide](ADMIN_GUIDE_AR.md) and [visual review](REVIEW.md). Check local health and open /ar on 3001. Reload an older tab before reviewing the grouped navigation. Keep the existing owner and demo. For design changes, rerun the compact, publishing and purchase specs on isolated fixtures plus the complete browser suite before using the screenshots as a baseline.

No sixth implementation phase is defined. The working copy is a local release candidate, not an authorized live store. Keep the phase 1–4 history and follow [AGENTS](../AGENTS.md). Start with [final handover](FINAL_HANDOVER.md), [launch matrix](PRODUCTION_CHECKLIST.md), [test evidence](TEST_REPORT.md), [performance](PERFORMANCE_REPORT.md) and [known issues](KNOWN_ISSUES.md).

## Where to resume · 22 December 2026

**Stop at the local demo.** No deployment is authorized. Check `git status --short --branch --untracked-files=all`, [listeners](deployment/LOCAL.md) and the [public reads](api/EXAMPLES.md). Preserve the untracked work, data and current owner.

The VS Code run supersedes the earlier offline observation. For an authorized local start, use `.\run.cmd` from the Windows project root. When a suitable local Linux container engine is available, stop the native app task, verify Docker Compose and Docker CLI modes separately, check the seeded demo and restart persistence, then stop each mode without deleting its volumes. These demos have their own data. See [local commands](LOCAL_SETUP_AR.md).

## Conditional release sequence

1. **Identify the release.** Obtain the owner's authorization to preserve a reviewed source snapshot in a private repository. Exclude runtime data, logs, credentials and private test artifacts. Pin reviewed image digests before finalizing the candidate. Record the full approved commit SHA. The local branch has no commit or remote. Review [business gates](PRODUCTION_CHECKLIST.md) with the named owners before enabling any commercial function.
2. **Reproduce quality checks on that SHA.** Follow the [local commands](LOCAL_SETUP_AR.md) on dedicated development services. Run frozen install, lint, typecheck, Vitest, production builds and Playwright. Repeat checks on any new revision. Require CI success, including the [Linux drill](../infra/ops/ci-drill.sh), and review the production dependency audit. Resolve failures before continuing.
3. **After staging authorization**, prepare a dedicated Ubuntu LTS host and independent DNS, TLS, protected environment and off-host backup destination. Use [staging settings](ENVIRONMENT_VARIABLES.md) and the [deployment guide](DEPLOYMENT_AR.md). Verify that the image digests match the reviewed revision. Keep indexing, tracking and real delivery off. Use provision only on an empty target. Never copy the workstation database or run demo seed. Enroll a test owner with MFA, publish approved test content and verify both locales, permissions, payment review, stock, expiry and persistence.
4. **Prove recovery and performance.** Run the [isolated restore](BACKUP_RESTORE_AR.md) including encryption and oplog replay. Rehearse [rollback](ROLLBACK_AR.md) between two known compatible staging revisions. Verify alert delivery, incident procedures and MFA recovery. Resolve any P0/P1 findings, profile actual devices with representative traffic and rerun the [performance checks](PERFORMANCE_REPORT.md). Record evidence for the chosen SHA. Repeat affected checks after changes.
5. **Request a separate production decision.** Require approved staff access, catalog, pricing, shipping, policies, taxes, payment destinations, support, provider configuration and operating procedures. Get explicit approval for the exact SHA, target, backup and rollback plan. Until then keep live sales blocked.

**Release control.** The [manual workflow](../.github/workflows/release.yml) is for updates to existing deployments. It offers no staging-only switch. Its production job depends on staging success. Verify protected environments, required reviewers, restricted runners and CI results for the exact SHA before dispatch. Use the [staging procedure](DEPLOYMENT_AR.md) separately for the first rehearsal. Check that the clean checkout, RELEASE and approved full SHA agree. The [deployment script](../infra/ops/deploy.sh) runs a backup before release or rollback and requires existing images for rollback. Do not change DNS, send customer notifications, activate paid resources, migrate roles or deploy based on these instructions alone.
