# Local read checks

The [later VS Code start](../PROGRESS.md) restored the demo after the 18:20 offline check. Check current listeners before using these requests. A timeout alone does not establish whether data exists.

After [local startup](../deployment/LOCAL.md), run these public requests in PowerShell. They require no owner, cookie or CSRF token.

```powershell
Invoke-RestMethod http://localhost:3000/healthz
Invoke-RestMethod http://localhost:3001/healthz
Invoke-RestMethod http://localhost:4000/v1/health
$catalog = Invoke-RestMethod 'http://localhost:4000/v1/products?category=sun&sort=price&limit=1'
$catalog.items | Select-Object slug,demo
$publishedPage = Invoke-RestMethod http://localhost:4000/v1/page
$publishedPage | Select-Object revision,demo
$publishedPage.content.sections | Sort-Object order | Select-Object id,type,enabled
$all = Invoke-RestMethod 'http://localhost:4000/v1/products?limit=48'
$variants = @($all.items | ForEach-Object { $_.variants })
$all | Select-Object total,page,limit
$variants | Group-Object available | Select-Object Name,Count
```

Health should return true for MongoDB, Redis and the queue. In the unchanged demonstration data the first sun frame by ascending price is `zamalek` with `demo=true`. The seeded page has 13 enabled sections. Services have no approved statements. Seven demo frames have eleven SKU choices. Edits can change the revision and sections. An unpublished non-demo home returns 404. See [API contracts](../API_CONTRACTS.md) and `tests/publishing.spec.ts` for the isolated authentication and publication flow.

At the Phase 3 handoff, ten demo SKUs were marked available and one unavailable. The example counts variants on the first page only. A successful health check verifies infrastructure. Verify published content separately by opening [Arabic](http://localhost:3000/ar) and [English](http://localhost:3000/en). A retry view can also return HTTP 200. Check for the demo catalog and the correct document direction.

## Discovery checks

```powershell
$facets = Invoke-RestMethod 'http://localhost:4000/v1/products/facets'
$facets | Format-List @{n='shapes';e={$_.shapes.Count}},@{n='colors';e={$_.colors.Count}}
$amber = Invoke-RestMethod 'http://localhost:4000/v1/products?color=Amber&limit=1'
$amber.items | Format-List slug,demo
$match = Invoke-RestMethod 'http://localhost:4000/v1/products/recommendation?face=Round&style=Bold&color=Black&budget=Under%20EGP%202%2C500&use=Sun'
$match.result | Format-List @{n='slug';e={$_.p.slug}},score
```

The earlier demo returned seven shapes, eight colors, Zamalek for the Amber query and a 5/5 Zamalek match. The quiz checks the available variants. The result may change with inventory or product edits.

Test authenticated operations only with authorized test users. The [isolated purchase journey](../../tests/purchase.spec.ts) exercises the real local API with generated credentials and dedicated fixture data. No external transfer, reset delivery or refund is performed.

## Administration verification

Phase 5 local Swagger has 30 path entries (29 in Phase 4). Production omits Swagger. GET /healthz is available on both Next origins. The production-mode API fixture needs port 4300 and Redis database 12. Only use generated accounts on disposable databases for mutation checks. The publishing fixture covers staff, media, catalog, the site snapshot, an API restart and browser editing. The purchase fixture covers settlement and fulfillment. See [staff security](../PERMISSIONS.md) before setting up an owner.
