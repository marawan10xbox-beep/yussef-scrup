# Project context

## December 23, 2026 · Owner corrections

The shared credit reads “created by eng. marwan elhusseiny”. Display the first hero only with the owner-selected Arabic tagline and the new locally modeled 3D portrait. Refer to [visual evidence](REVIEW.md), [fallback and regeneration](ASSETS.md) and [verification](PROGRESS.md).

## Local UI update · December 22, 2026

[Compact admin guide](ADMIN_GUIDE_AR.md) covers eight owner groups and 34 tools, permission-limited staff views, compact search and row actions. The storefront and admin share the requested credit. Existing APIs, storage, commercial restrictions and launcher modes are unchanged. See [latest checks](PROGRESS.md) before reusing older screenshots or test counts.

YOUSSEF EYEWEAR · يــوســف · “النضاره كما يجب ان تكون”

The goal is a production storefront for customers in Egypt, with a fully configurable administration system. Phase 1 of five delivered the local foundation and demonstration catalog. Phase 2 adds the cinematic storefront, responsive discovery, a five-question rule-based finder and non-operational commerce layouts. Phase 3 adds the transactional commerce flows described in [Commerce](COMMERCE.md). Both Next applications redirect `/` to `/ar` (Egyptian Arabic, RTL) and support `/en` (English, LTR). Use Africa/Cairo for display, UTC for schedules and integer EGP piastres for prices.

## Local release candidate · Phase 5

**Handoff on 22 December 2026.** All five briefs are represented in this working copy. The original business requirements still apply. Local verification covers the demo storefront, administration and isolated commerce flows. Neither an approved commercial catalog nor a deployed service was established. [Progress](PROGRESS.md) separates the final implementation tests from the later documentation check. [Next steps](NEXT_PHASE.md) defines the approval sequence.

**Workstation update, 22 December.** After the 18:20 offline check the existing workstation was restarted through the VS Code task. Public health, language direction and demo counts were verified again. The [local launcher](../README.md#one-command-local-demo) supports Windows and two isolated Docker modes. The Docker modes still require validation on a working Linux Engine. The source has no approved Git revision.

| Area | Phase 5 evidence | Open decision |
| --- | --- | --- |
| Site and staff | Bilingual pages, preview, protected edits and manual review exercised locally | Owner, MFA recovery, publication rights and actual brand assets |
| Commerce | Seven fictional products with eleven variants on the checked demo. Real sales blocked there | Merchant destinations, shipping, pricing, inventory, returns, invoicing and customer policies |
| Operations | Production templates, checks and recovery scripts in the workspace | Approved source revision, independent staging rehearsal, restore and rollback evidence, then explicit production approval |
| Experience | Nine widths in each locale in the Phase 5 review | Performance 73 and SEO 69 with demo indexing blocked. Real device and field evidence outstanding |

This is the final requested implementation phase. See [handover](FINAL_HANDOVER.md), [evidence](TEST_REPORT.md) and [business gates](PRODUCTION_CHECKLIST.md). No approved remote or domain. The working copy is a local demo. No genuine inventory or payment instructions were inferred.

## Administration · Phase 4

The owner now has a bilingual dashboard, reports, form-driven operations, staff and access controls, public media library, campaign tools and a visual editor over the existing snapshot. See [admin guide](ADMIN_GUIDE_AR.md), [coverage matrix](CMS_COVERAGE.md), [permissions](PERMISSIONS.md), [campaign rules](CAMPAIGNS.md) and [design intent](../specs/admin_design.md). The store is a local demo. The [latest checks](PROGRESS.md) distinguish the current repository state from earlier implementation checkpoints.

| Current surface | Implemented | Remaining constraint |
| --- | --- | --- |
| Operations | Database reports and comparisons, form editing, SKU and inventory updates, CSV preview, order timeline, manual verification and staff access | Linked IDs and some English labels remain. Bulk commits are per record. No live merchant or delivery onboarding. |
| Site design | Bilingual section tree, draft autosave, preview, history restore, scheduling, themes, cards, hero controls and public media | Preview covers homepage and cards. Other routes have selected presentation controls. Historical revisions do not freeze media bytes. |
| Storefront | Existing catalog, quiz, account, bag, checkout, tracking, protected proof and fulfillment flows | Demo purchase block stays enabled. Production inventory, photography, legal copy, terms, QR and recipients need approval. |

The separate Phase 5 brief authorized the readiness work recorded above. Further live actions depend on the release gates.

## Scope at the end of Phase 3

| Area | Delivered | Still open |
| --- | --- | --- |
| Publishing | Protected administrator sessions, permissions, draft editing, publication history and cache invalidation for the home snapshot | Dedicated form editors beyond the former Phase 3 JSON editor and order controls, media approvals and rollback UI |
| Discovery | API-backed products and variants, bilingual routes, scheduled sections, interactive hero, filters, quiz, galleries and contact | Load testing, real SKU assets and approved merchandising |
| Commerce | Guest and customer carts, accounts, shipping, rule pricing, order lifecycle, holds, manual verification, COD, tracking and invoices | Owner inputs, delivery credentials, official gateway if authorized and production review |

The historical open column records the input to Phase 4. Use the current table and [known issues](KNOWN_ISSUES.md) for remaining work. See [route coverage](REVIEW.md) and [architecture](ARCHITECTURE.md).

## Fresh session starting point

Use [local services](deployment/LOCAL.md) for existing processes and the environment, [stack](decisions/STACK.md) for pinned dependencies, [request flow](architecture/REQUEST_FLOW.md) for entry points and [commerce operations](COMMERCE.md) for order and payment rules. [Phase 3 design](../specs/commerce_design.md) records intent. The latest checkpoint in [Progress](PROGRESS.md) records observed behavior. This is a local implementation with fictional inventory. No production activation or authority to transact follows from passing tests.

## Business requirements to carry forward

- Administrators should eventually control the entire customer experience without source edits. The current editor controls the home page, including its navigation, content, section visibility and validated theme. Current editing scope is recorded in [the coverage matrix](CMS_COVERAGE.md).
- Keep the premium editorial identity and accessible bilingual interface described in [Design system](DESIGN_SYSTEM.md). Retain the Arabic spelling above, including the wordmark elongation and the default tagline unless the administrator changes it. Preserve a skippable introduction, immediately usable navigation and CTAs, reduced motion, mobile touch controls and static fallbacks.
- Preserve the distinction between brand origin and manufacturing country. Support eyewear variants, lens choices, frame measurements, SKU inventory and media. Keep prescription intent separate from sensitive clinical data and payment proofs private.
- Keep account creation optional. Support all 27 Egyptian governorates, normalized Egyptian mobile numbers, addresses, coupons, scheduled pricing, a server-repriced review step and protected guest tracking. Keep support, manual transfer verification and fulfillment separate. Vodafone Cash and InstaPay require approved payment details and human review. COD is opt-in. Refunds record completed external actions. Keep official gateways disabled until separately configured and approved.
- [Database](DATABASE.md) records the full domain inventory. Schema coverage does not imply an operational order, payment, shipment or notification workflow. Check [API contracts](API_CONTRACTS.md) for the implemented surface.

The illustrated mascot is original vector artwork. Photography is generated. Zamalek, Maadi, Dahab, Gouna, Soma, Siwa and Agami, their prices, inventory, badges and SKUs are fictional. Noindex remains in force. Fourteen brand names appear as references only. No affiliation, origin, delivery, sales ranking or genuine stock is asserted. Search reads the API projection. Favorites and bags are server-side. Recent frames stay in the tab. The demo cannot place orders outside isolated tests. The supplied public WhatsApp is [01007115292](https://wa.me/201007115292). Contact links never automatically send a message.

Start with [README](../README.md). The Windows working copy is at `%USERPROFILE%\Desktop\P1`. No credentials or production endpoints were supplied. No external deployment has been performed. See [verification and Git status](PROGRESS.md), [launch blockers](KNOWN_ISSUES.md) and [the Phase 5 boundary](NEXT_PHASE.md).
