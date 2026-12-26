# API contracts

## Local launcher

No routes changed. The VS Code start reverified both Next health paths and Nest dependency flags after the earlier timeout. Native listeners remain loopback by default. The preview container sets BIND_HOST explicitly and publishes app ports on host loopback. See [local commands](LOCAL_SETUP_AR.md).

## Phase 5

Earlier local checks on 22 December confirmed 200 for both Next health paths and Nest health, 204 for anonymous GET /v1/auth/current and 401 for anonymous GET /v1/auth/session and GET /v1/admin/page. The evening check timed out before HTTP responses were available. The statuses above are historical. See [read procedures](api/EXAMPLES.md).

Only the [server public read helper](../apps/storefront/app/read.ts) retries TypeError or HTTP 502–504 once within a single five-second deadline. This policy never covers cart, checkout, refunds or transfer writes.

- Both Next origins expose GET /healthz for process liveness. GET /v1/health checks dependencies and returns 503 if unavailable. Production has no Swagger.
- GET /v1/auth/current returns 204 to an anonymous admin shell or the existing session projection. GET /v1/auth/session still requires authorization. POST /v1/shop/metric requires shopper session, origin, CSRF, explicit consent and a configured relay. [Events and settings](ENVIRONMENT_VARIABLES.md).
- Limit authentication operations to 8 per IP and operation per 60 seconds. Shop and general buckets are 180 each. Non-production GETs to /v1/page, /v1/products and /v1/products/facets use a separate 1200 bucket. See [route matching](../apps/api/src/limits.ts). Direct private production catalog reads from Next are exempt behind the single trusted Nginx hop. Public requests are rate limited. Health is excluded. Do not expose Nest directly.

## Phase 4 additions under /v1

| Route | Operation |
|---|---|
| GET admin/history | cms-read. Current publication, schedule time and latest 40 revisions |
| PUT admin/page/schedule | cms-publish. Send {input, at} with snapshot and UTC timestamp or null for cancel |
| GET admin/schema/{kind}, POST admin/validate/{kind}/{id} | Same grant as manage. Input schema or dry run using expected digest and value |
| GET admin/analytics | analytics-read. UTC start and end. See [metrics](CAMPAIGNS.md) |
| GET admin/inbox | payment-review. UnderReview orders, 20 per page |
| POST admin/simulate | marketing-write. rules, fee, lines with SKU and quantity |
| GET admin/config | Authenticated. Boolean delivery and MFA availability |
| GET admin/audit | audit-read. Optional actor and action |
| GET and POST admin/media | media-write. Metadata or usage via id. Write info, optional id and base64 body or remove flag |
| GET library/{id} | Public UUID assets only. small=1 selects thumbnail |
| GET and POST auth/team, POST auth/accept | Staff list, protected actions or invitation redemption. See [permissions](PERMISSIONS.md) |

Login accepts optional otp. Methods require payments-manage and password recheck. Business settings require settings-write and recheck. Campaigns, coupons and promotions require marketing-write. Tickets require support-write. Themes and pageSections require cms-publish. Media uses its own routes. Other catalog and shipping permissions remain unchanged. Payment approval and rejection require note. The following tables combine the retained Phase 3 routes with their Phase 4 behavior. Swagger route annotations are partial.

Base http://localhost:4000/v1. Interactive development reference at [/docs](http://localhost:4000/docs), JSON at [/docs-json](http://localhost:4000/docs-json). Definitions live in packages/contracts and apps/api/src/openapi.ts. Production disables Swagger. Responses carry X-Request-Id. Failures use {error:{status,code,requestId}}. Logs contain request ID, method, path, duration and status.

| Method and route | Behavior |
| --- | --- |
| GET /health | Mongo ping, Redis PONG and BullMQ queue read. Unavailable services return 503. |
| GET /products | page 1–10000, limit 1–48 with default 24, optional category key, sort editorial, price or -price. Returns items, page, limit and total. |
| GET /page | Current published home with enabled in-window sections, theme, menu, optional content.whatsapp, revision, demo and optional nextStart. Missing content returns 404. |
| POST /auth/login | JSON email, password and OTP for enrolled accounts, exact admin Origin. Returns email, permissions, MFA and demo flags, CSRF token and HttpOnly session cookie. |
| GET /auth/session | Current admin details and CSRF token. |
| POST /auth/logout | Send {} with session and CSRF header. Revokes session and clears cookie, returns 204. |
| GET /admin/page | Requires cms-read. Returns draft {revision,content,demo}. |
| PUT /admin/page/draft | Requires cms-publish and a complete draft snapshot. Increments the revision. |
| PUT /admin/page/publish | Same input, also updates the public snapshot, saves a revision, writes audit and invalidates cache. |

## Client behavior

- Browser CORS admits ADMIN_ORIGIN and STORE_ORIGIN with credentials. Each identity boundary checks its own origin. The storefront server reads the public API directly. Admin mutations require JSON and the admin origin. Authenticated writes require `X-CSRF-Token` from login or session. Use `credentials: 'include'` in the admin browser. Never log cookies or session responses.
- The admin HttpOnly SameSite Strict cookie and Redis session have a fixed eight-hour lifetime. Production sets Secure and the `__Host-` prefix. Use same-site HTTPS domains. User enablement and role grants are checked against MongoDB on protected requests. Argon2id protects stored passwords. Admin registration requires a one-use invitation or an authorized server bootstrap.
- Catalog items contain slug, name, category, price, image, shape, material, demo, gender, collection keys, optional brand name and slug, optional badge and compareAt and a variants array. Each variant has sku, size, localized color, price, images, available, optional swatch, optional dimensions (lensWidth, bridge, temple in mm) and optional glb. No stock counts or country claims. Only active products qualify. CatalogService batches brand, variant, measurement and inventory reads per page. Missing inventory is unavailable. The API excludes both demo flags when demo mode is off and uses `_id` to break sort ties.
- OpenAPI groups both writes as `PUT /admin/page/{mode}`. A save sends the full `{revision, content, demo}` snapshot. The persisted row determines demo status. Draft and publish both return the new revision. A public page can have an updated revision while still rendering the previous publication. See [CMS semantics](CMS_REGISTRY.md).
- Responses use `Cache-Control: no-store`. Redis caching of content inside the API is independent of browser caching.

400 input, 401 missing or invalid session, 403 origin/CSRF/permission, 404 missing, 409 stale revision, 429 rate, 503 unavailable. Redis counts requests per IP for 60 seconds from the first hit. Login, registration, invitation acceptance, forgot and reset each have a separate normalized path limit of 8. Other `/v1/shop/` calls share a 180 limit. General traffic has a separate 180 limit. OPTIONS bypasses counting. JSON limits are `100kb` by default and `4200kb` on transfer, `512kb` on admin page writes and `14mb` on admin media. The decoded proof limit applies separately. Do not retry writes blindly. After a timeout reload the draft and verify the revision. See [examples](api/EXAMPLES.md).

## Phase 3 · HTTP and storefront contracts

Phase 5 development Swagger lists 30 path entries (29 in Phase 4), grouping shop operations and protected management routes. See packages/contracts/index.ts and commerce.ts for Zod fields and [commerce procedures](COMMERCE.md) for rules. All amounts are integer piastres unless a storefront query explicitly uses EGP.

| Method and route under /v1 | Contract |
| --- | --- |
| GET /products | Also supports slug, comma-separated slugs, related, q, shape, color, material, gender, brand, category, collection, sale=true, inclusive min/max in EGP. 12 items per listing in the storefront. asc and desc map to price and -price. Variants include lens IDs, names and surcharge. |
| GET /products/facets | Global active product materials, shapes, categories, collections and brands. Colors are distinct variant values queried independently of active products. |
| GET /products/recommendation | face, style, color, budget and use from quizInput. Returns `{result: {p, v, criteria, score}}` or `{result: null}`. |
| GET /shop/session | Storefront Origin. Issues or recovers shopper cookie and returns csrf, optional profile, resetAvailable, saved slugs, cart and quote. Guests last 30 days, customers 24 hours. |
| POST /shop/register, login, logout | All shop POSTs require storefront Origin, JSON, shopper cookie and X-CSRF-Token. Register takes name, email, password and optional locale. Login takes email/password. Logout takes {}. Replace CSRF after rotation. |
| POST /shop/profile, support, forgot, reset | Member name, optional phone and addresses, or support body. Recovery takes email, then code and new password. Disabled without delivery configuration. |
| POST /shop/cart | One of sku/by/optional lens, save/optional lens, wish, region/optional rateId, coupon (empty clears). `by` is a delta from −9 to 9. Resulting quantities below 1 remove the line. Limit 9 per SKU and lens, 60 lines, 100 saved product slugs. Non-idempotent. |
| POST /shop/checkout | UUID key, 64 lowercase hex secret generated by a secure random source, address, provider and current quote digest. Reprices transactionally. Returns orderView. Never supply amounts or payment state. |
| POST /shop/orders, track, request | Member history by page (20). Track takes number and optional guest secret. Request also takes type cancel or return and note. |
| POST /shop/transfer | Order access fields, UUID key, reference and optional base64 image without a data URI prefix. Maximum 3 MiB decoded. |
| GET /admin/manage/{kind} | Permission selected by resource in commerce/manage.ts. Optional id and page, 25 rows. Each row includes expected revision digest. |
| PUT /admin/manage/{kind}/{id} | expected null for create or current digest, value full validated entity or null to archive where allowed. See Management for the allowlist. |
| GET /admin/orders | orders-write, page of 20. Transaction references and proof indicator require payment-review. |
| POST /admin/orders/{number} | UUID key and action. Require note on approve, reject, refund and note. Refund also requires amount in piastres. Payment actions require payment-review. Other actions require orders-write. |
| GET /admin/proof | Supply the single-use ticket within 60 seconds under the same payment-review session. Returns image/jpeg, no-store. |

Send `key` as a UUID in the JSON body for checkout, transfer and operator commands. The first two have separate intent scopes. All mutating operator commands share the actor’s `manage` scope and bind the order number and action in the payload. Reuse the same key and exact input after an ambiguous response. A committed replay returns current order state. A different payload or stale quote returns 409. Proof reads issue fresh tickets. Do not blindly repeat cart deltas, wishlist toggles or requests.

Both locales support /search?q=, /products?shape=Round&sort=asc, /product/zamalek?sku=DEMO-ZAMALEK-B, /wishlist, /checkout, /tracking and /account. Never include customer details, proof or guest codes in a storefront URL.

## Staff requests

Use the [role matrix](PERMISSIONS.md) before assigning access. Login and invitation acceptance require the exact admin origin and JSON. Authenticated mutations also require the current CSRF token. Team actions and writes to methods and business require a fresh password in the protected reauthentication header. Do not log this header. Enrollment is the one-time setup path for an authenticator. Stored MFA secrets and provider tokens are excluded from ordinary responses. The frontend uses /admin/inbox for UnderReview and /admin/orders for full fulfillment.

## Interpretation and permissions

- Search considers up to eight terms. Price ranges and listing sort use product price. Men and women filters include unisex frames. The offers route selects products with a higher compareAt. Read the authoritative SKU, lens, shipping and promotion breakdown from the shopper quote.
- Use the storefront Origin and credentials even to open a shopper session. After login, registration or logout, use the returned identity and CSRF token. Member sessions are invalidated on the next check after a password reset. The browser should reload session state after a 401 or 409.
- Follow the current [permissions](PERMISSIONS.md) and Phase 4 additions above for catalog, media, marketing and settings.
- `orders-write` grants listing, fulfillment, cancel, return and note. `payment-review` grants proof retrieval, approve, reject, collect and refund. An operator listing orders with payment details needs both permissions. See [order transitions](COMMERCE.md#order-transitions).
