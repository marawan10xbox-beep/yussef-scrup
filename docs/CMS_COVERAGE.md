# Storefront coverage · Phase 4

## Local compact UI update

Under Store design the first five tabs share the live draft. Saved themes and page sections have separate record tables. Section presets use the typed registry defaults. The mobile footer groups menu and help links into disclosures, shows configured social and newsletter destinations and includes a shared code-level credit. The permanent credit is not a CMS field.

Owner editing starts in [Admin](http://localhost:3001/ar). All website fields are under the home snapshot's content in [contracts](../packages/contracts/index.ts) and [site design](../packages/contracts/studio.ts). A separate CMS page document per URL is not required. Expand nested groups and add optional properties with +. A missing field inherits the storefront default. The preview at /ar/studio or /en/studio needs postMessage from the configured admin parent. It never requests a draft from the storefront origin.

| Surface | Editor or data path | Behavior and boundaries |
|---|---|---|
| Home | Studio → sections | Registry type, nickname, enabled, title, style, mobile style, locales, order, start and end. Arrow alternatives to drag. Up to 50 sections. |
| Header, identity | Site → name, logo, favicon, menu. Theme → header | Localized name or logo replaces default wordmark. Navigation and footer share links. |
| Mega menu | Site → megaImage and menu. Brands → links | The /brands entry triggers the mega menu. |
| Announcements | announcement.props.messages, link, until, ramadan | Fixed shell position. Dismissal is browser state. |
| Cinematic hero | hero.props.cinematic, primary, slides[0].title and action | One hero with no carousel. First title and action remain localized. The image, alt, focus and productSlug configure the optional single photo version. |
| Character | Motion → site.motion and character.props | Built-in SVG, frame color and thickness, offset and scale, phone scale or visibility, background, intro, replay, speed, eye tracking, idle, reduced mode, floating product slugs. Scroll toggle controls editorial motion. Alternative image replaces the illustration, disabling rig motion. |
| Product grids and cards | featured.props.limit and slugs, Cards → site.cards or site.collectionCards | Card preview uses real catalog items. Collection override is a complete design on that collection route. Aspect, fit, alternate image, badge, swatches, name above image, price below, controls, columns and mobile columns. Keep demo disclosure. |
| Categories and discovery | categories.props.links and images, collections and brands links, shapes.title, quiz.props.button | Quiz scoring and silhouette paths are code. |
| Banners | editorial.props, campaign.props, countdown.props.until, site.popup | Localized links and images, Ramadan artwork and timers. [Promotion rules](CAMPAIGNS.md) are independent. |
| Reviews and service | testimonials.props.quotes and verified, services.props.items | Require real consent and external verification. Never use fixture attribution as a real endorsement. |
| FAQ and rich content | faq.props.items and rich.props.blocks | Structured text only. FAQ page reads the first visible FAQ or a fallback. |
| Footer and newsletter | footer.props.links, newsletter and social, newsletter.props.action | Fixed shell slot, alternate stacked theme. Supply a real subscription destination. No subscriber backend. |
| About and contact | site.about, aboutImage, contact, address, hours, phone, whatsapp at content root | Existing section id about may also supply body. WhatsApp controls support links. |
| Legal | site.privacy, returns, terms, shipping | Published bilingual text at /policy/{key}. No legal text is assumed approved. |
| Search, collection, product | site.search, collection, product, detailLayout | Introductory text and product gallery reversal. Product fields and variants supply images, descriptions, video, GLB, lenses and prices. |
| Cart and checkout | site.cart, site.checkout, site.currency | Optional guidance in bag and checkout. Code currency display applies to product price. Calculations, required inputs and submission remain in commerce. |
| Theme | theme, site.seasonal | Typography, palette, action colors, space, radius, layout, edges, shadows, speed, intensity and responsive settings. Presets seed editable tokens. Seasonal has its own interval and full tokens. Theme contrast validated. Independently check badge, surface and motion colors. |
| Search metadata | site.seoTitle, seoDescription, favicon, product overrides | Noindex retained. No claims about authenticity or structured data. |
| Operational settings | Business, Methods, Shipping Zones and Rates | Included tax, transfer and notification settings are privileged data outside the public page. |

## Remaining fixed behavior

The iframe previews home and card grids. Other routes require verification after publication. Checkout, account, tracking, empty states, errors, consent prompts, system text, support message templates, FAQ fallback, quiz questions, product measurements and the default demo notices remain application copy. The image picker uses paths copied from Media. General HTML, code, CSS, scripts, font uploads and arbitrary checkout logic are unavailable. Catalog and public media edits can take effect immediately, independently of the draft.

## Asset contract

Use a trusted same-origin illustration in a transparent image or a reviewed static vector served through an image element. Match the 560 × 546 portrait viewBox and frame placement. For the animated fallback keep the SVG anatomy and selectors documented in [Assets](ASSETS.md). Do not inject uploaded SVG markup. The library accepts decoded JPEG, PNG and WebP, H.264 MP4 and bounded self-contained GLB v2 meshes without external URI or extensions. Use GLB only for the product viewer. A skinned mascot still needs a reviewed renderer and compatible rig. No arbitrary model is executed. Use a new URL for payment QR changes. Library objects are public immediately. Never upload a receipt.

## Phase 5
Page and product SEO data feed metadata, Open Graph and sharing links. Only public non-demo product pages emit SKU offers. Indexing and measurement require deployment settings. Direct locale-preserving redirects are operator managed in apps/storefront/redirects.json as an array of objects with from and to, for example /ar/old-frames to /ar/products. Both values must be literal local paths with language prefixes. Duplicates, chains and loops fail the build. No database redirect editor is exposed. Do not redirect sensitive routes. Consent and checkout safeguards stay outside section editing.
