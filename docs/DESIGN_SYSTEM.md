# Design system

## Compact layout · December 22, 2026

The storefront keeps the existing mark, hero animation and type families. Its denser masthead, titles and section rhythm lead to a two-row dark footer. At 800px and below native disclosures reveal Shop and Help. Keep the WhatsApp safe area clear and only show configured newsletter links. Both apps use the shared English credit in @ye/ui. Admin uses the same mark and type with a charcoal rail, orange selection, horizontal subnavigation, responsive metrics and row actions. At 900px and below a modal menu replaces the fixed rail. At 760px tables in Records condense into rows with labels. Admin refinements load from compact.css after globals.css. Previous full-page screenshot baselines below predate these changes.

## Phase 5 review

See the [RTL](screenshots/phase5-ar.webp) and [LTR](screenshots/phase5-en.webp) sheets and [asset status](ASSETS.md). The 126 cases are seven routes across nine widths in both languages. The admin panel in this matrix is sign-in and checkout is empty. Retest with approved photography and fonts, populated checkout, localized long copy and real phones before approval. The original illustrated mascot remains the default. The two [Phase 5 sheets](REVIEW.md) are saved evidence from the implementation run. The later documentation check did not render a new visual baseline.

Preserved bilingual typography, warm palette, exact default tagline and cinematic introduction. Empty checkout now has an explicit status and a browse button. Decorative category photos share the adjacent visible text label. Save-Data and devices reporting at most two logical processors use a static mascot. Consent uses equal-weight controls, safe-area spacing and a reopen action. See [visual checks](TEST_REPORT.md).

## Phase 4 admin surface

Mirrored rail, neutral work canvas, light and dark panels, orange primary actions, blue selection and tabular figures reuse the original fonts and palette. Narrow layouts move the rail behind a menu and stack the preview, structure and inspector. Ctrl K opens a native dialog. Reorder with arrows or drag. [Coverage](CMS_COVERAGE.md) lists customer theme, card and motion tokens. Desktop hero and vector fallback remain the defaults.

Preserve the combination of European luxury eyewear, Scandinavian editorial minimalism and playful Egyptian copy. Keep generous negative space, large type, asymmetry and restrained motion. Avoid repeated boxed layouts, decorative gradients, heavy shadows, glass effects and unnecessary rounded cards. Use the exact يــوســف wordmark and “النضاره كما يجب ان تكون” headline.

The primary composition pairs the original Youssef illustration with an oversized two-line headline, hand-drawn underline and orange CTA. A warm apricot disc frames the curls. Blue stars and orange glints echo the custom spectacles mark. The desktop reading order mirrors across languages. On compact screens the heading and controls precede the illustration. Original editorial slides and product hotspots remain available manually. Category portraits precede the seven custom illustrated silhouettes.

| Default semantic variable | Value | Foreground |
| --- | --- | --- |
| --paper | #F8F7F4 | --ink |
| --surface | #EAEAE8 | --ink |
| --ink | #202020 | --paper |
| --accent | #FF572F | --ink |
| --link | #2148DE | --paper |

packages/design-tokens validates six-digit hex colors and enforces at least 4.5 to 1 for the configured text pairs, including link on both light backgrounds. Check editorial photo contrast separately whenever replacing imagery. The page theme is saved and published with the document. Theme defaults also apply to the admin shell.

packages/ui/base.css defines local Alexandria Variable and Manrope Variable fonts, --unit, --gutter, --section, --display, --heading, --shadow, --ease and --fast. Validated database values drive --grid-gap, --card-radius, --card-bg, --button-radius, --container, --speed, --scale and colors. Structural responsive thresholds in the storefront CSS are 1100px for tablet grids and navigation, 980px for the narrow hero and 760px for compact layouts. A 370px rule adjusts the smallest hero layout. They are code-level breakpoints. The CMS exposes separate mobile tone, alignment and spacing. Motion respects prefers-reduced-motion. GSAP coordinates the 4.56-second optional intro and pauses offscreen idle motion. Three and R3F are only requested for optional model viewing.

## Editable theme

| Field | Default | Allowed setting |
| --- | --- | --- |
| radius | 0 | 0–32 px |
| gap | 18 | 8–40 px |
| width | 1680 | 1000–2200 px |
| speed | 250 | 0–600 ms |
| scale | 1 | 0.95–1.15 |
| button | pill | pill or square |
| card | studio | studio or flat |
| action and hover | accent and action | Six-digit colors checked against ink |
| font | brand | brand, system or alexandria |
| fontSize and weight | inherited | 14–21 px and 400–800 |
| lineHeight | inherited | 1.3–2 |
| spacing and mobileSpacing | responsive | 16–180 px and 12–90 px |
| border and shadow | 0 and off | 0–5 px and boolean |
| intensity | normal | normal, reduced or still |
| header and footer | sticky and columns | sticky or static, columns or stack |

Scale and lineHeight allow fractions. Other numeric theme fields are integers. The storefront applies published variables on `.shop`. Both root layouts initialize the default theme. The editor offers Youssef, Ramadan, Eid, Summer and Black Friday presets. Editorial, Studio and Compact card presets write site.cards. Font assets, breakpoints and hero structure remain in source. See [component paths](CMS_COVERAGE.md). Motion for React handles editorial parallax and heart feedback with reduced-motion checks. See [asset contract](ASSETS.md).

Use logical CSS properties, localized strings, bidirectional isolates for mixed text, meaningful alternate text, native controls, a skip link and focus-visible outlines. Radix manages focus and Escape in sheets. Check both directions and 200% zoom before launch. See [visual evidence](REVIEW.md).

## Hero behavior to preserve

The original six-year-old Egyptian mascot has warm skin, curls, round cheeks, neutral clothing and oversized glasses. The optional sequence reveals the Arabic wordmark, raises the character, draws the frames and bridge, adds temples, lenses and reflections, then shows a hand adjustment, wink and floating frames. Keep the navigation and both actions usable throughout. The default “يلا نختار نضارتك” opens the finder. “اكتشف الكولكشن” links to the localized Cairo collection. Preserve the official tagline unless the administrator edits it.

`useIntro` in `cinema.tsx` checks reduced motion, the `ye.intro` session marker and scroll position before automatic playback. Keep skip, pause and explicit replay available with motion enabled. The single-slide hero lazy-loads a Three.js portrait. A matching WebP poster is used during loading, reduced motion, pause or context loss. The original SVG remains available if the poster cannot load. Five independent finger poses follow the hand reach cue. The index lands first, the thumb follows, then the wrist and frame rise together. The remaining fingers curl in sequence. Preserve native scrolling, touch galleries, safe areas, the mobile sticky add control and space for the contact button. Test narrow screens in both directions.

## Phase 3 commerce

Keep the existing intro, mark, CMS theme and product photography. purchase.css applies logical spacing, native selectors, 44px actions and a stacked mobile summary. Show exact lens and color, separate shipping and each applied offer. Use a deliberate review step. Never conflate an order confirmation, manual review and payment approval. Printing isolates the invoice from tracking codes and controls. The demo banner remains in place.

At 760px and below, `apps/storefront/app/purchase.css` places the receipt before the form, makes primary flow actions full width and allows room for bottom controls. The print stylesheet hides everything outside `.invoice` and suppresses its buttons. Preserve Arabic and English labels, isolated reference text, Cairo deadlines and distinct payment and fulfillment states. Never include private evidence or guest access in screenshots. The [review images](REVIEW.md) predate the connected checkout.
