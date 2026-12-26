# Staff permissions

Identity.require reloads enabled user, admin epoch and role permissions on each operation. State changes use an admin-origin session and CSRF. Production requires TOTP before permission-gated operations. Keep MFA_KEY as 32 random bytes encoded as 64 hex characters in the API secret store. Back up this key securely before enrollment. Rotation needs a migration. Redis holds pending encrypted setup for five minutes. Successful verification increments the epoch. OTP reuse is rejected on login. Invitation tokens expire after 24 hours and are stored as digests. Hand them over privately. The console does not email them.

| Role ID | Intended staff | Server grants |
|---|---|---|
| owner | Super Admin | All grants, including staff-manage, audit-read, settings-write and payments-manage |
| manager | Store Manager | cms-read, cms-publish, catalog-write, commerce-write, orders-write, analytics-read, marketing-write, support-write, media-write |
| product | Product Manager | catalog-write, media-write |
| editor | Content Editor | cms-read, cms-publish, media-write |
| orders | Order Manager | orders-write |
| reviewer | Payment Reviewer | payment-review |
| support | Customer Support | support-write |
| marketing | Marketing Manager | marketing-write, cms-read, cms-publish, media-write, analytics-read |
| analyst | Analyst | analytics-read |

Custom roles are additive permission sets. Include cms-read with cms-publish. The team API refuses owner assignments, owner suspension, self-demotion and custom staff-manage or payments-manage. Sessions can be revoked in bulk by staff account. No per-device list. Payment reviewers can approve, reject, collect, record refunds and retrieve evidence. The dedicated inbox lists UnderReview. Use an account with both order and review grants for other settlement actions via the full list. Staff changes, payment method and business settings writes require current password in X-Admin-Password over HTTPS. Never capture that header. Audit screen filters the last 200 matching records by action and actor, including login, login-failed, invalid-otp and staff operations. Failed anonymous login records do not contain email. Review reasons are stored in protected order history.

Fresh bootstrap creates nine roles. For a Phase 3 database a trusted operator can review the role definitions, verify the target and backups, then run `pnpm --filter @ye/api exec tsx --env-file-if-exists=../../.env src/cli.ts roles`. This manually adds missing roles and grants to an existing original owner role. Review collisions with custom names. It does not create an owner or overwrite existing non-owner roles. No automatic migration on startup.

## Existing databases

Run the migration only with explicit operator authorization. It checks the existing owner role for all six original Phase 3 permissions (cms-read, cms-publish, orders-write, payment-review, catalog-write and commerce-write). It stops on a CMS-only role. A fresh bootstrap and the migration are different commands. Neither is a normal restart step. Never export credentials, enrollment keys or invitation codes in handoff reports.

The staff list is limited to 500 admins and 500 roles. The password recheck counter allows up to eight attempts per account in a 60-second window, including valid attempts. The reviewer inbox covers pending manual reviews only. The full order list requires orders-write.

## Phase 5
GET /v1/auth/current is a session probe for the shell. Absent sessions receive 204, with no access to protected resources. The original session endpoint keeps 401. TOTP enrollment remains a privileged launch requirement in production. Never use the production fixture on a real host. Reviewed payment evidence is always separate from the public media mirror.
