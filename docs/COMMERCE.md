# Commerce operations · Phase 4

## Phase 4 operator changes

Use [owner guide](ADMIN_GUIDE_AR.md), [campaigns](CAMPAIGNS.md) and [permissions](PERMISSIONS.md). Protected form controls replace the technical JSON editor. Method and business changes require reauthentication. Approval and rejection require a reason. Private proof links remain one-use, short-lived and session bound. Settings can specify included tax without adding a surcharge. Notifications and templates depend on the existing external delivery adapter. Demo purchase prevention remains enabled.

Review [API contracts](API_CONTRACTS.md), [database](DATABASE.md) and [local setup](deployment/LOCAL.md) first. Use the authorized bootstrap procedure on a clean, separate non-demo deployment. Never reuse a demo database. The owner receives the [Phase 4 grants](PERMISSIONS.md). An existing CMS-only owner needs a separately authorized, audited role migration. No automatic privilege upgrade runs.

## Catalog

Select an entity in the admin navigation and use Edit or New. ID must match slug, SKU, code, promotion id or provider wherever defined. The form submits the complete record, preserving the revision digest. Refer to apps/api/src/domain/index.ts and packages/contracts/commerce.ts. A null value requests archival where allowed. Retired IDs cannot be reused. Disable products instead of deleting linked records. Record creation, update and archive require the relevant role, JSON, origin and CSRF.

Create brands and categories, collections and attributes, measurements, lensOptions, products, variants then inventory. Material, shape and color directories are managed separately. Product shape, material and variant color are bilingual values. Attach approved media URLs to products and variants. The media library stores public metadata and files in MongoDB and serves UUID paths through the storefront. Keep receipts in the private proof flow. Keep origin and manufacturing country distinct. One frame SKU per color and size can support multiple lens IDs. Keep product discovery prices in sync with the SKU assortment. Checkout uses variant price plus lens surcharge. Inventory IDs equal SKU. Initialize reserved to zero and preserve it on edits. Never modify holds directly.

## Shipping and payment

1. Add shippingZones with slug, bilingual name and governorates from the 27 region keys in packages/contracts/commerce.ts. For example, cairo and giza. Add shippingRates with zoneId, bilingual service, cost as an EGP money object, minDays, days (maximum), optional freeAt in piastres and enabled. Select the lowest base fee by default. Free threshold uses merchandise subtotal before discounts. Missing rate prevents checkout.
2. Under methods use ID and provider cod, vodafone or instapay. No method is seeded. COD requires enabled true and no QR or destination. For transfers configure enabled, recipient, destination (Egyptian mobile or InstaPay address as applicable), bilingual instructions, minutes (5–4320), proof (required, optional or disabled) and optional qr pointing to an approved local PNG, JPG or WebP. Confirm recipient, account and QR out of band before enabling. The WhatsApp support number is blocked. Never put credentials in these fields. The selected configuration is copied to the order and shown to its holder.
3. Customer reviews the quote, places the order, copies the details, transfers outside this application, and submits a reference and permitted proof. The exact amount remains in piastres. Check the transfer independently against the real statement including destination, amount and unique reference. A screenshot alone is insufficient. The reviewer opens the inbox or an authorized order, reads the private evidence, supplies a reason and confirms approval or rejection. Approval consumes reserved stock. Rejection cancels and releases the hold. A submitted order stays UnderReview until a human acts. Reconcile late or mismatched transfers manually.
4. COD confirms the order and consumes stock with Pending payment. Use process, pack, ship, deliver in order. Only record collect after actual collection on a delivered order. The operator may cancel before shipping or record a physical return after delivery. A customer request alone never restores stock. Do not restock damaged items for sale without checking and reconciling counts. Refund requires a real external disbursement first, an operator note/reference and a positive amount in piastres within the remaining balance. Partial and full refunds are ledger records. No automated debit, collection, payout or official payment API is enabled.
5. A 30-second API sweep (one second in tests) processes up to 100 overdue PendingPayment orders each pass. It checks state inside a Mongo transaction before release. Missed sweeps resume after startup. Monitor overdue holds and pending human reviews. Deadline checks also run at transfer submission. All stored timestamps use UTC. Enter UTC instants derived from Africa/Cairo wall time including daylight saving. The UI renders customer deadlines in Cairo time.

## Order transitions

| Event | Order and payment outcome | Inventory effect |
| --- | --- | --- |
| Manual order placed | PendingPayment / AwaitingTransfer | Hold until deadline |
| Valid reference and policy-compliant proof submission | AwaitingVerification / UnderReview | Keep hold pending human review |
| Reviewer approves or rejects | Confirmed / Approved or Cancelled / Rejected | Consume on approval, release on rejection |
| Deadline passes before submission or operator cancels PendingPayment | Cancelled / Expired | Release hold |
| COD order placed | Confirmed / Pending | Consume available stock directly |
| Process, pack, ship, deliver | Confirmed → Processing → Packed → Shipped → Delivered | No further deduction |
| COD collection recorded after delivery | Delivered / Approved | No change |
| Operator cancels Confirmed, Processing or Packed | Cancelled, existing payment state retained | Restore once |
| Operator accepts physical return after delivery | Returned, existing payment state retained | Restore once |
| Refund recorded on Delivered, Returned or Cancelled with Approved or PartiallyRefunded payment | Partial keeps order status and sets PartiallyRefunded. Full sets both to Refunded | No stock movement |

A customer may request cancellation through Packed, including during review, or a return after delivery. A request only records the note and request type. During review the operator must resolve the payment before using ordinary cancellation. A note does not change status. The application has no standalone decline-request action. Resolve exceptions manually and retain an audit trail.

## Pricing

Use campaigns with slug, bilingual name, enabled, kind (flash, ramadan, eid or standard), start and end. Reference the campaign ID from each promotion. Both windows are start inclusive and end exclusive. The CMS campaign section is independent. Each promotion has id, bilingual name, kind, value, enabled, start, end, priority, stack, minimum, brands, products, categories, exclude, first, maxUses, perCustomer, campaign and couponOnly as defined by the shared schema. Empty scope arrays cover all. Intersect scopes and remove excluded product IDs. The minimum tests pre-discount subtotal. Priority descends, then ID ascends. A non-stacking offer only applies when it is first to save money, then stops the calculation. Stacked offers operate on remaining amounts. No negative prices.

- percent rounds each unit to the nearest piastre, halves up. fixed consumes a single piastre budget from highest remaining unit prices first.
- bogo and second pair descending eligible units, discounting the cheaper of each pair by 100% or the configured percentage. Customers add both items.
- bundle subtracts a fixed amount per complete group of group units from the eligible pool. shipping waives the remaining fee.
- Coupons have an uppercase code, offerId targeting a couponOnly offer, active window, enabled and optional maxUses and perCustomer. One code at a time. If priority, scope, time or limits prevent a saving, reject it. A stale code blocks checkout until removed. First-order and per-customer rules require membership. Limits count placements including expired and cancelled orders. A zero payable total currently prevents submission.

## Privacy, delivery and recovery

Server authority uses exact origins, HttpOnly cookies and CSRF. An account can read only its orders. A guest needs their opaque session or number plus 256-bit secret. Keep the code private. Last order access in this tab is convenient on personal devices only. Do not share it over WhatsApp. Lost guest codes have no automated recovery. Receipts accept JPEG, PNG or WebP, up to 3 MiB, single frame, at least 48 pixels on each side, up to 16 megapixels. Sharp re-encodes to JPEG without metadata. An authorized reviewer obtains a session-bound single-use 60-second ticket. Configure no query logging at upstream proxies. Require encrypted private database storage, protected backups and approved deletion/retention procedures before release. Reference [OWASP file upload guidance](https://cheatsheetseries.owasp.org/cheatsheets/File_Upload_Cheat_Sheet.html).

Optional DELIVERY_URL and DELIVERY_TOKEN are API-only. Use an operator-approved HTTPS adapter accepting JSON POST with bearer authentication, no redirects, five-second timeout and a successful 2xx response. For password-reset the payload includes event, email and code. Deliver the one-time code privately and paste it into the account reset screen within 15 minutes. No public reset URL. The API returns a neutral response and invalidates old sessions via a customer epoch on reset. See [OWASP password recovery](https://cheatsheetseries.owasp.org/cheatsheets/Forgot_Password_Cheat_Sheet.html). No phone or email verification badge. Without a provider, recovery is unavailable.

Non-demo order events use a Mongo outbox with event, id, number and phone. Deduplicate by id in the adapter. The same API maintenance loop reads up to 20 pending jobs per pass. It takes a 60-second Redis lease per job and extends the lease to 300 seconds on failure. Pending jobs are retried. Only non-demo order saves with a configured adapter enqueue events, excluding notes. Password recovery dispatches directly, outside this outbox. A successful webhook acknowledges dispatch to the adapter, without asserting recipient delivery. A production provider must be provisioned and tested separately. No automated WhatsApp messages are sent. Support tickets are accessible through the tickets resource. The newsletter is separate and offline.

## Phase 5
Only public storefront reads can retry transient failures automatically. Checkout, refunds, cart and payment submissions never use this helper. Post-checkout session refresh failure no longer discards a successfully returned receipt. The consent relay checks authorized order access before reading an approved sale. It neither confirms payment nor sends a customer message. Keep protected proof images separate from the optional public S3 mirror.
