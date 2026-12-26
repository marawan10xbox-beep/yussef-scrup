# Database

## Local Docker preview

The Docker-only `docker-demo` CLI command checks the isolated URI, disabled external integrations, development mode and demo flag before handling rs0. Initialization targets mongo:27017 and the database youssef_docker_demo. Inside a transaction it checks the demo home and registered models. Existing demo home means reuse. Existing model data without a demo home stops startup. Only an empty set of registered models enters the fixture insert path. The Windows native task never calls seed or bootstrap. See [launcher](../README.md#one-command-local-demo).

## Phase 5

The 22 December source check counted 52 entries and 74 explicit index declarations in [the domain registry](../apps/api/src/domain/index.ts), excluding implicit MongoDB indexes. The evening recount confirmed those source counts. No database listener was present. Physical indexes, contents and replica status require a fresh runtime check. See the [source of the startup checks](../apps/api/src/store.ts) for the writable replica primary and demo exclusions. The [local restore exercise](BACKUP_RESTORE_AR.md) covered two synthetic collections and a unique index. Full encrypted recovery with oplog replay, protected receipt access and recovery of the separate MFA key remain staging gates. Never restore onto the working demo.

No automatic data migration. Production startup checks a writable replica primary and refuses demo page/product rows. files.objectHash is optional. A configured catalog mirror holds immutable public copies. The original body stays in Mongo backup. Private receipts never go through this adapter. Current page and catalog writes touch referenced public library records inside the transaction. Retain older revision assets manually. Use [backup drills](BACKUP_RESTORE_AR.md).

## Phase 4 persistence

Three additional collections bring the source total to 52. invitations holds one-time digest IDs, expiry, role and use state. business.store stores included tax and delivery preferences. files stores bounded public body and optional thumbnail separately from media metadata. It never stores private receipts. Existing admins gain optional encrypted OTP and epoch. Pages accept one scheduled snapshot. Revisions are append-only. themes and pageSections store named token sets and reusable sections. Products and variants add private cost. Product scheduling and archive flags gate discovery and cart. Order history stores timestamps, action, actor, status, payment and optional reason and amount. The public projection excludes history. Existing databases need operator review before [role migration](PERMISSIONS.md).

Source of truth is apps/api/src/domain/index.ts. apps/api/src/store.ts builds 52 separate Mongoose models. Each record has a string _id, data payload checked by its strict Zod definition, demo flag, createdAt, updatedAt and nullable deletedAt. Mongoose Mixed is confined to the validated payload. Empty objects are preserved. Use repository writes and full schema parsing. Direct database writes bypass the application checks.

| Scope | Collections |
| --- | --- |
| identity | users, customers, admins, roles, permissions, invitations |
| catalog | products, variants, categories, brands, collections, attributes, measurements, lensOptions, inventory, reservations, reviews, colors, materials, shapes |
| commerce | carts, wishlists, orders, orderItems, payments, paymentProofs, refunds, shippingZones, shippingRates, coupons, promotions, campaigns, methods, receipts, intents, redemptions, tickets |
| content | business, files, media, pages, pageSections, menus, themes, cardTemplates, settings, announcements, redirects, seo, revisions |
| operations | notifications, auditLogs |

The five scopes contain 52 models and 74 explicit index specifications. Invitations have an expiresAt index. Expiry is checked during acceptance and the index does not delete invitations. The embedded page snapshot owns the active theme and card settings. The themes and pageSections collections hold reusable presets. Media bytes and thumbnails are under files. Payment proof JPEGs stay in commerce.receipts.

An exclamation prefix in the index map declares uniqueness. User email, SKU, inventory SKU, slugs, role and permission codes, payment and refund idempotency keys, provider plus reference, page plus revision and several owner IDs are unique. Compound indexes support active category rank/price, reservation state and expiry, order line lookup and publication queries. Mongoose initializes indexes on startup. Review schema changes and plan index migrations on populated databases. Soft deletion retains unique identifiers. Repository archival is blocked for financial records, orders, proofs, revisions and audit logs.

Product and variant prices, lens surcharges, shipping costs, order item unitPrice, payment and refund amounts use `{minor, currency}` with nonnegative integer EGP piastres. Quote item `unit`, breakdown amounts, totals, `freeAt` and the operator refund input are integer piastres directly. Brand origin and product manufacturedIn are independent optional two-letter country identifiers. Leave unknown data absent. Variants reference frame dimensions in millimetres and lens options and own SKU, color, size, image list, price and optional video and GLB URLs. Inventory enforces reserved ≤ onHand. The Orders service releases overdue unpaid holds transactionally. A TTL deletion alone would lose accounting information. Only a prescription-later intent is supported. Clinical values and uploads are outside this model.

Seed uses transaction-safe insert-if-missing behavior with the guarded demo upgrade below and rejects non-demo collisions. The same input can be re-run without overwriting edits. Use separate databases for development and production. A single-node replica set supports local transactions. It does not provide failover. Bind local services to loopback only.

## Initialization and ownership

- `pnpm seed` requires demo mode and a non-production environment. A fresh database has one fictional brand, two categories, one Cairo collection, two lens options, seven products, seven measurements, eleven variants with inventory, a theme and the home page with its first revision. Product compareAt and localized badge are optional. The optional swatch is a strict hex color. Availability is computed per SKU.
- `pnpm admin:bootstrap` checks for an existing admin and creates a user, admin, nine [roles and grants](PERMISSIONS.md) and an audit event. With demo disabled and no existing home it creates an unpublished revision 0 draft with 18 disabled sections. The [operator procedure](../README.md#first-administrator) supplies credentials only for that invocation.
- `pages.home` refers to the document with `_id = home` in `pages`. Its `data.revision` is the optimistic concurrency counter. History in `revisions` records publications. Keep empty objects such as `shapes.props` intact with Mongoose `minimize: false`.
- The Phase 1 database inspection found 54 declared indexes plus 41 automatic `_id` indexes. This figure records that run. Recheck indexes after migrations. Schema validation alone does not verify referenced records or perform cross-collection transitions.

## Phase 2 demo update

The CLI recognizes an unchanged Phase 1 fixture using deep equality. Both draft and publication must match legacyPage to republish. The CLI preserves history, increments the counter, audits the update and clears Redis. It upgrades exactly matching old demo product and variant records and repairs the intermediate null manufacturer fixture from local verification. Other edits are left intact. Demo flags guard writes. Old demo brand origin may remain internal. Fresh seed omits both countries. No new indexes or collections. The working home upgraded from revision 2 to 3.

## Catalog and session boundaries

The fixture in `packages/testing/index.ts` supplies product fields. The seed in `apps/api/src/cli.ts` creates the related records. All seven belong to collection `cairo` and brand `demo`. The first four have a second color with a `-B` SKU. Soma, Siwa and Agami have one variant each. Agami exercises the unavailable state. Zamalek and Gouna exercise discount presentation. No brand directory reference creates a real supplier record.

Public availability is `onHand > reserved`, with missing inventory treated as unavailable. Carts and wishlists use a unique owner identifier. Guest IDs are tied to session cookies. Seed clears the Redis key `ye:home` after the transaction. It does not provision a user.

## Phase 3 persistence

The Phase 3 model map declared 49 entities and 70 explicit indexes, excluding _id. No existing production data was supplied. Previous unused commerce schema shapes require a migration before importing any legacy records. Check index builds before enabling writes. Validated JSON writes omit undefined properties to avoid Mixed BSON null round trips.

Orders keep line and address snapshots, method, delivery terms, payable amount, breakdown, deadline and internal notes. Payments carry the state and a provider-scoped unique reference. Proof metadata points to private re-encoded bytes in receipts. Neither is public media. Order items and reservations remain separate. Payment intents, receipts and usage counters are protected from generic archival. Permanent financial history and retention obligations need operator policy. Account orders, guest secret checks, limits and restore rules are in [Commerce](COMMERCE.md).

### Consistency and retention

- Cart and wishlist document IDs identify the guest or member. Merging combines identical SKU and lens lines up to nine units and takes the union of saved slugs. The member’s existing region and coupon take precedence. The guest cart and saved list are emptied. Cart `expiresAt` is indexed metadata. There is no automatic TTL cleanup for guest records.
- Orders and payments use the order number as document ID. Order snapshots include the selected method, shipping terms, address and priced lines. Guest access stores a digest. Transfer references are deduplicated per provider. Private proof metadata maps a payment to a separate receipt. Reviewer tickets live briefly in Redis.
- Reservations aggregate quantities by order and SKU across lens choices. A hold increases reserved stock. Release decrements reserved only. Consumption decrements both reserved and onHand for held transfers. COD consumes available onHand directly. A permitted return or cancellation after consumption restores onHand. State checks prevent a second restoration.
- The order deadline and PendingPayment status drive expiry. Manual review suspends expiry. The replay record, applicable usage counters, inventory, order, payment, cart drain and audit are committed together at placement. A later cancellation leaves usage counters intact.
- Phase 4 counted 73 explicit indexes. Phase 5 adds notifications.status for the outbox scan. A healthy API confirms connectivity. Verify the installed index set separately before production migration.
