# Request flow

## Administration

Read [current API contracts](../API_CONTRACTS.md). The admin shell probes GET /v1/auth/current and treats anonymous 204 as signed out. Protected reads still require a session. The local production-mode test uses a separate loopback API. It does not exercise Nginx or a browser TLS connection. Draft preview messages stay between admin and storefront frame. Public page reads can materialize a due scheduled snapshot before evaluating visibility. Public media uses the storefront /library proxy and separate records. Receipts never enter that path.

- Each localized home or nested route runs two parallel no-store server requests for `/v1/page` and `/v1/products?limit=48`. Reads share request-local memoization. Each server GET through publicRead has a five-second total budget and one retry for TypeError or 502–504 only. Listing and facet reads start alongside the initial pair. The responses are parsed using shared schemas. A failed read or schema mismatch gives the localized retry view. Its link retries the same localized path without the query string. Route validation follows loading, so this can mask a missing slug during an outage.
- The Nest API and its trusted CLI own application persistence. Each isolated integration fixture uses its own disposable database for setup and cleanup. Public product projection retains the demo marker and exposes selected variant details, strips internal flags and omits origin and manufacturer fields. Inventory counts stay private.
- `CatalogService.list` fetches brands and variants in parallel for one product page, then inventory and dimensions in parallel for those variants, followed by lens options. Instant search reads the product endpoint. The quiz aggregates availability and match criteria in MongoDB with the shared recommendation policy and a local fallback.
- A login creates a random Redis session. The admin reads the current draft. A save carries the last observed revision. The API checks the user, roles, origin and CSRF token, validates the entire content tree and compares the revision inside a MongoDB transaction.
- A draft save advances the shared page counter and preserves existing public content. A publish additionally inserts a protected history record. Both writes create audit events and invalidate Redis after commit. Reads compare the cached revision and demo marker against MongoDB to avoid serving stale refills. Database reads still occur on hits.
- The API removes disabled, future and expired sections on every public read. It returns the earliest future start as `nextStart` when available. The client schedules a server refresh and applies locale and display order through `visible()`. See the [CMS registry](../CMS_REGISTRY.md).
- See [commerce flows](../COMMERCE.md). Cart, checkout, payment, human review, optional notification outbox and expiry share the monolith.

## Additional reads

| Route or control | Behavior |
| --- | --- |
| Home | Fetch up to 48 missing hero and featured references in one additional slug query. |
| Products, search, offers, category, brand, collection | Fetch a 12-item filtered page, then global facets. Merge products by slug. Use facets alongside built-in routes, loaded products and CMS brand links to recognize valid paths. |
| Product | Look up a valid slug missing from the initial page, then up to four other products in its category. |
| Search sheet and filter drawer | Debounce search by 150 ms and the filtered count by 200 ms. |
| Wishlist | Hydrate saved slugs from the shopper session in requests of up to 48 products. |

The quiz calls `CatalogService.score`. The Mongo aggregation selects an available frame by score, intended use, rank, slug and variant ID. Shared `recommend` scores the projected variants of that product. On a request or parse failure, the browser can score only the loaded products. A valid null response means no match.

## Shopper writes

The browser obtains its session and CSRF token separately from the public server reads. `shop.ts` serializes requests and reloads session state after a conflict or expired identity. Registration and login merge guest data in a transaction and rotate the cookie. Checkout recomputes the quote inside the order transaction. A successful placement clears the cart. Subsequent transfer submission and approval are distinct transactions. See [state transitions](../COMMERCE.md#order-transitions).
