# Storefront review · 21–22 December 2026

## December 27, 2026 · Right-hand adjustment

[Desktop, 1440](screenshots/single-hero-ar.webp) · [reduced motion, 360](screenshots/single-hero-mobile.webp) · [four reach poses](screenshots/finger-motion.webp). Updated these three captures. The child's right forearm enters on the viewer's left. The wrist arcs outside the cheek and the index finger and thumb settle on the outer rim. The elbow is below the portrait crop. The arm uses fixed-length segments with an elbow bend constraint. This is a procedural pose, not motion capture.

## Single hero · December 23, 2026

[Desktop at 1440](screenshots/single-hero-ar.webp) · [phone at 360](screenshots/single-hero-mobile.webp) · [four model poses](screenshots/finger-motion.webp). Chrome on the rebuilt localhost storefront showed one canvas, zero hero pager elements and «النضاره كما يجب ان تكون». Checked pause, replay, skip and a simulated WebGL context loss. The still stayed visible after loss. The English reduced-motion page used no portrait canvas. The four individual reach poses are model inspection frames, not a frame-rate measurement.

## Compact administration and footer · December 22, 2026

Reviewed Chrome captures from the native local preview with reduced motion. The sign-in and storefront captures are anonymous. The signed-in views use a disposable test owner and synthetic records only.

| Screen | Evidence |
|---|---|
| Overview with previous-period figures and stock | [Arabic phone](screenshots/compact-desk-ar.webp) · [English desktop](screenshots/compact-desk-en.webp) |
| Grouped navigation | [Arabic menu](screenshots/compact-menu-ar.webp) |
| Catalog with product photography and actions | [English table](screenshots/compact-catalog-en.webp) |
| Sign-in and footer | [Arabic phone](screenshots/compact-mobile.webp) |

At a 1440px viewport the old local Arabic home footer measured 454 CSS px. The compact revision measured 173px. The 360px footer measured 194px with Shop and Help folded. Expanded groups, edited links and custom themes can change this. Browser review caught and corrected a blocked thumbnail origin, wrapping date labels and extra details spacing on phones. The older screenshots below are historical.

See the [Phase 5 review](#phase-5-review) for the latest screenshot matrix. The [asset inventory](ASSETS.md) counts files. The 126 viewport cases are represented by two summary images. No browser capture was repeated during the evening handoff.

## Phase 4 administration review

Checked headless Chrome with synthetic data only. Arabic and English sign-in document widths matched 360, 390, 768, 1024, 1440 and 1920. Reviewed the [Arabic login](screenshots/admin-login-ar.webp), [mobile overview](screenshots/admin-desk-ar.webp), [English overview](screenshots/admin-desk-en.webp) and [editor](screenshots/admin-editor-en.webp). Adjusted the indicator grid and editor tree width after visual inspection. Playwright checked mobile menu access, command dialog keyboard access, English studio widths 360, 768 and 1440, Arabic overview at 390 and the live storefront iframe. No real admin, shopper or payment images are included. See [progress](PROGRESS.md) for coverage.


## Browser evidence

Playwright used the installed Chrome 159.0.8154.110 browser on Windows, local production builds with development data, CSS pixel viewport, no mobile network emulation. The full-page images use reduced motion with all image elements decoded for the capture. See [five frames of the introduction](screenshots/intro.webp) with motion enabled. These are synthetic measurements.

| Width | Arabic RTL | English LTR |
| --- | --- | --- |
| 360 | [Arabic 360](screenshots/ar360.webp) | [English 360](screenshots/en360.webp) |
| 390 | [Arabic 390](screenshots/ar390.webp) | [English 390](screenshots/en390.webp) |
| 768 | [Arabic 768](screenshots/ar768.webp) | [English 768](screenshots/en768.webp) |
| 1024 | [Arabic 1024](screenshots/ar1024.webp) | [English 1024](screenshots/en1024.webp) |
| 1440 | [Arabic 1440](screenshots/ar1440.webp) | [English 1440](screenshots/en1440.webp) |
| 1920 | [Arabic 1920](screenshots/ar1920.webp) | [English 1920](screenshots/en1920.webp) |

Additional screens include the [desktop catalog](screenshots/list.webp), [mobile catalog](screenshots/mobile-list.webp), [category](screenshots/category.webp), [filters](screenshots/filters.webp), [desktop product](screenshots/product.webp), [Arabic detail](screenshots/detail.webp), [English detail](screenshots/maadi.webp), [bag](screenshots/bag.webp) and [recommendation](screenshots/quiz.webp). Some secondary views were captured sequentially in the same tab and show a preview bag count. No orders were made.

The 22 files above are Phase 2 captures. They predate the final change to the order of session restoration and recording recent items. The subsequent browser suite includes a two-product regression in `tests/discovery.spec.ts` that checks the previous bag and recent history. The documentation handoff checked the existing files and public HTML. It did not recapture screenshots or repeat the motion and timing measurements.

## Measured experience

Measurements taken before the final recent-history hydration fix used Chrome Web Vitals observers from Next's bundled library with reportAllChanges, injected only into the local measurement browser. New context for each 900px high viewport. Wait for network idle, skip intro if offered, click search, type Maadi, Escape, open the quiz, answer once and dismiss. The first sample used Arabic 390 after local startup. Results vary with local load and order. No field percentile is available.

| View | LCP in ms | CLS | INP in ms |
| --- | ---: | ---: | ---: |
| Arabic 390 | 2028 | 0.0077 | **280** |
| Arabic 1440 | 556 | 0.0039 | 120 |
| English 390 | 556 | 0.0063 | 72 |
| English 1440 | 584 | 0.0028 | 128 |

All four interactive samples were within LCP 2500 ms and CLS 0.1. Arabic 390 exceeded the 200 ms INP target on the first search open. Event Timing reported 53 ms of click processing with most of the delay before paint. Earlier first samples were 288 ms, 352 ms and 264 ms while separating the sheet from the page render tree. Showing suggestions before typing reduced the initial result work. No reliable reduction in that first latency was established. Profile cold rendering, font paint and modal compositing on mobile hardware before launch.

## Motion review

| Before | After | Why |
| --- | --- | --- |
| RTL pager covered skip | Separate anchors and compact control row in stage.css, cinema.tsx around line 234 | The optional introduction must always be interruptible. |
| Tablet transform isolated the frame images | The composition uses grid dimensions | Removes white rectangles and leaves space for the floating images. |
| Opening overlays rerendered the CMS tree | SheetHost in storefront.tsx around line 381 owns panel state | Limits reconciliation to the active sheet. |
| One global refresh clock | Section boundary timer and countdown-local ticking | Avoids repeated renders of the full catalog. |

**Verdict** — Approved for local preview. Further performance validation is needed for commercial release. The drawing effect in cinema.tsx around line 88 changes SVG stroke offset deliberately for the rim trace. Hero groups use transforms and opacity. Sampled the wordmark, face, glasses, wink and final pose. One pre-final 290-frame desktop sample while capturing screenshots had eight frame intervals above 32 ms, a longest interval of 66.9 ms and a 137 ms long task. This is not a sustained device frame-rate guarantee. No scroll takeover. The static SVG remains available without the motion module. Idle motion pauses offscreen and can be stopped. Cleanup uses GSAP context reversion and removes listeners, observers and timers. No long-duration heap test or physical-device run.

## Accessibility and routing

- The Arabic carousel previously had a 703px document at width 360 while the body reported 360. The visually hidden swatch legend now has a local containing block in catalog.css around line 105. The mobile regression measures documentElement.
- Axe flagged footer landmarks, numeric button names and skipped listing headings. home.tsx around line 140 adds the footer landmark. Header counts in storefront.tsx around line 102 and heading levels in products.tsx were corrected. The repeat scans of the product, bag, listing and quiz returned empty violation lists. This does not constitute WCAG certification.
- Both locale roots support products, product/{slug}, category/{sun,optical,men,women,kids}, collection/cairo, brands, brand/{slug}, offers, search?q=, wishlist, checkout, account, tracking, contact, about, faq, newsletter and policy/{shipping,returns,privacy,terms}. Unknown product slugs give an HTTP 404 with localized navigation. The main drawer includes quick view, add, wishlist, search and zoom. Query filters and selected SKU are linkable.
- The campaign and service sections only make claims supplied through configuration. [Asset and rig requirements](ASSETS.md) and [commercial limits](KNOWN_ISSUES.md) remain part of the handoff.

## Phase 3 verification scope

The images above remain historical. Additional local Chrome inspection used 390px reduced-motion views of the drawer, blocked demo checkout and account. Both checkout document widths matched the viewport. The isolated purchase test exercises guest COD in English and a customer transfer and human approval in Arabic at 360px. No screenshots of personal checkout or private proof data are published. See [current results](PROGRESS.md).

## Phase 5 review
The [RTL contact sheet](screenshots/phase5-ar.webp) and [LTR contact sheet](screenshots/phase5-en.webp) show account, empty checkout, product, listing, tracking, admin sign-in and home. Columns from left to right are 320, 360, 390, 430, 768, 1024, 1280, 1440 and 1920 px. The backgrounds between scaled captures are padding. See [test notes](TEST_REPORT.md) and [performance](PERFORMANCE_REPORT.md).
