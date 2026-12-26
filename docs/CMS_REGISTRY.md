# CMS registry

## Local run

After restarting the native demo through VS Code, the public home again returned a demo marker and 13 sections. The launcher left the existing publication and drafts alone. Docker previews use independent volumes and cannot show edits made to the Windows database.

## Phase 5

The earlier local read on 22 December returned 13 enabled sections and a demo marker. The 18:20 check could not reach the API. The current revision, schedules and draft contents remain unverified. This describes one published snapshot, not a minimum section count. Do not reseed or republish to reproduce it. Production requires a separate approved publication. [SEO logic](../apps/storefront/app/seo.ts) requires an HTTPS store origin plus explicit indexing for discovery. The sitemap stays empty for demo content. Review localized metadata, redirects and media before allowing indexing.

The renderer remains driven by published revisions. Page copy and product SEO override generated fallbacks. Storefront /studio and private routes stay noindex. Navigation and image sources must be rights-cleared. Direct redirects are build-time operator configuration in apps/storefront/redirects.json, not the database redirect collection. Published library references are validated on save. Legacy revisions may require replacement media. A missing newsletter target shows an unavailable label.

## Phase 4 visual editing

Use [coverage](CMS_COVERAGE.md) for site, themes, cards and sections. Valid edits autosave after 1.5 seconds. Local undo and redo keep 60 snapshots. Restoring or discarding changes draft content through the same revision check. Publish clears pending schedules and invalidates Redis. A due snapshot is promoted on a subsequent API page read. Start and end boundaries drive client refresh. Use the section inspector and site, cards, motion and theme tabs.

packages/contracts/index.ts owns the discriminated union and safe disabled defaults. apps/storefront/app/home.tsx owns the exhaustive renderer. Schema version 1 requires a unique section id within its page, type, version, enabled, order, localized title, typed props, style, mobile overrides, locales and optional UTC start and end. The start is inclusive and the end exclusive. Section limits are 50 per page. Draft and published page snapshots retain independent full section versions. Publication history lives in revisions.

| Type | Props |
| --- | --- |
| hero | Only slides[0] is displayed and edited. Older records can contain 1–5 slides. Localized title and alt, image, action, optional productSlug, focus percentage, cinematic flag and localized primary quiz label. |
| announcement | optional link, messages, UTC until, ramadan flag |
| featured | limit 1–24, optional slugs, with a bounded extra home lookup for missing items |
| collections, brands, categories | localized navigation links and optional category images by position |
| editorial | image, alt, action |
| countdown | UTC until |
| character | image, alt, effect float or still |
| testimonials | localized quotes with explicit verified flag |
| faq | localized question and answer pairs |
| newsletter | action link to a configured destination |
| footer | links, optional social links and newsletter action |
| shapes | built-in illustrated filter links |
| quiz | localized button |
| campaign | action, ramadan flag, optional UTC until |
| services | localized text and verified flag per item |
| rich | structured paragraph, strong or emphasis text blocks |

The admin edits the homepage via a visual section tree and schema-driven properties. Use separate Arabic and English fields. Draft saves do not change public content. Publish validates the page and writes it transactionally. On conflict reload before editing again. The page theme and menu embedded in the snapshot are authoritative. Theme presets use themes and reusable sections use pageSections. Active card designs live in site.cards and site.collectionCards.

Safe links allow local root paths, simple fragment IDs and validated HTTPS URLs without credentials. Rich content rejects markup and uses escaped React text. No HTML insertion, script strings as code or raw CSS. Style options are restricted to tone, alignment and spacing. Check the destination and media rights before publishing any third-party link. Reserved demo fragments are #frames, #sun, #optical and #about.

The API caches snapshots for up to 300 seconds, compares revisions on read, deletes the cache on save and projects the publication window after cache retrieval. Disabled, future and expired sections are withheld. The renderer respects locale and order, updates timed sections and requests fresh server content at nextStart. New schema versions require explicit migration, a renderer and tests before publishing.

## Editing and publication

1. Load the `home` draft from the protected endpoint. The editor loads `content` with `sections`, `theme`, `menu` and optional `whatsapp` and `site`. The client wraps it in the full snapshot for writes.
2. Both save modes increment the page's shared revision counter and update the draft. The conditional write and audit entry share a transaction. A stale counter returns 409. Publishing additionally replaces the public content and inserts a history record. Draft-only saves can create gaps between publication numbers.
3. The public endpoint reads the MongoDB record, verifies the cached revision and demo flag, and applies the time window. It returns localized fields in both languages. Locale visibility is a renderer rule, so it cannot protect confidential information. A fresh, unpublished home returns 404.

4. Scheduling supplies the full snapshot and a future UTC instant. Later draft saves preserve the scheduled content. A direct publish or schedule cancellation clears it. A page load checks for due work and verifies the author is still enabled with cms-publish. A successful scheduled release retains the latest draft. The history endpoint reads the current publication, scheduled time and most recent 40 revisions.
5. The client receives the active seasonal theme and currently eligible popup. The next refresh boundary can be a section start, a theme or popup boundary, or scheduled publication. The preview validates posted snapshots locally. It does not run the API's seasonal projection or fetch a private draft independently.

The seed enables 13 of 18 definitions. In display order these are `announcement`, `hero`, `categories`, `shapes`, `featured`, `brands`, `editorial`, `quiz`, `campaign`, `testimonials`, `services`, `rich` and `footer`. Services with no verified items render nothing. An empty demo reviews section explains the absence of verified quotes. Keep FAQ, newsletter, countdown, character and collections disabled until configured. The original 14 types still parse. The demo homepage upgrade rules are in [Database](DATABASE.md).

## Storefront configuration

- Publish optional content.whatsapp as 201007115292 or omit to hide the floating button, contact-page destination and footer phone. Update footer social links separately. The floating button opens an external draft with the selected SKU on a product page. No automatic send.
- The announcement and footer occupy shell slots across routes. Other sections respect order within main. Local paths such as /category/kids are locale-prefixed. An explicit /ar or /en path stays fixed. Legacy #sun and #optical link to the new routes. #frames and #about address home sections. Keep the brands section enabled for demo brand detail links.
- The first slide supplies the title and secondary link. The primary CTA opens the quiz. With cinematic disabled, only the first photo renders. The editor preserves older additional slides in the record. New demo stores use one slide. Only the exact legacy demo headline is projected to the owner-approved «النضاره كما يجب ان تكون». Custom titles and production records are not rewritten.
- Set campaign or announcement ramadan to true for a crescent and evening lighting. Use section start/end in UTC to schedule visibility. until controls countdown. Dismissal uses the tab key `ye.dismiss.<id>.<revision>`. Even a draft save advances this revision and can bring the announcement back on the next read. Campaign timers control display only. Payment, fulfillment, coupon and discount settings belong to the separate commerce domain.
- Verify business statements and customer consent externally before setting verified. No reviews, policy approvals or live newsletter provider are seeded. Empty-state copy is localized in the app. Use the corresponding typed section properties and retain unapproved claims in the draft.
- The standalone `character` image section is independent of the cinematic hero. The footer newsletter link defaults to the offline `/newsletter` page when its own action is absent, even when the standalone newsletter section is disabled.
- The renderer checks one `verified` flag for the complete testimonial list and one per service item. The API filters whole sections by time and enabled state. Text inside those sections may still be present in public JSON even if the renderer hides it. Keep unapproved material out of published snapshots.

Phase 3 retains the 18 version-one section definitions. An administrator must separately align any published marketing windows and terms with commerce campaigns. The public support number is never a fallback payment address. Carry no address, order reference, guest secret or proof URL in click-to-chat links.

The home route combines the initial 48 products with one lookup for up to 48 missing slide and featured references. Review [request limits](architecture/REQUEST_FLOW.md) when merchandising larger catalogs. A featured position or promotional badge does not change a SKU price. The offers listing compares product prices against compareAt. Cart discounts use the separate [pricing rules](COMMERCE.md#pricing).
