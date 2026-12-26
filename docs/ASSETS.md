# Asset manifest · Phase 2

## December 27, 2026 · Arm pose refresh

Re-rendered the existing mascot WebP from the revised local Three.js model. The desktop, phone and finger-motion review images at the paths below were refreshed. No new external media. The model remains subject to owner approval.

## Single hero update · December 23, 2026

The WebP in apps/storefront/public/mascot.webp comes from the procedural portrait in apps/storefront/app/portrait-model.ts via render-mascot.mjs. The model owns the new shorter hair, forearm and hand surface with independent finger poses. The still and runtime hero share geometry. See [review](REVIEW.md) for the additional local screenshot evidence (single-hero-ar, single-hero-mobile and finger-motion). Commercial approval remains open.

## Compact review assets

Five additional local WebP captures with the compact- prefix bring the screenshot count to 33. [Review index](REVIEW.md) links the new evidence. These are QA captures of the anonymous demo and isolated fixtures. No production photography, brand permissions or catalog data changed.

## Administration asset

apps/admin/public/look.webp copies the existing generated storefront demo/look0.webp for the sign-in panel. Same demo permission and review requirements. For upload limits and the character replacement contract see [coverage](CMS_COVERAGE.md).
Paths starting with demo/ and mark.svg are relative to apps/storefront/public. Code and evidence paths are repository-relative. Generated photos are local AI-created development fixtures. These are not photographs of real stock. There is no independent commercial, trademark or model clearance on file. Approve or replace them with rights-cleared, SKU-accurate imagery before public release.

| Local asset | Source and status | Use and replacement |
| --- | --- | --- |
| demo/sun.webp, demo/optical.webp | Phase 1 imagegen, synthetic adult portraits | Manual slides, editorial, menu and about imagery. Supply approved campaign photography. |
| demo/0.webp to demo/3.webp | Phase 1 imagegen sheet, synthetic products | Main angled views in rank order, also used for floating interactive frames. Verify materials and sizes before replacing. |
| demo/look0.webp to demo/look2.webp | Phase 2 imagegen triptych | Women, men and children category tiles. Replace with cleared campaign portraits. |
| demo/front0.webp to demo/front8.webp | Phase 2 imagegen sheet | Zamalek black and amber, Maadi honey and black, Dahab gold and silver, Gouna crystal and navy, Soma red. Alternate front views. |
| demo/angle0.webp to demo/angle8.webp | Phase 2 imagegen sheet | Alternate colors for first four frames, Soma red, Siwa angled and front, Agami front and angled. Renders may differ between views. |
| mark.svg, packages/ui/index.tsx, apps/storefront/app/products.tsx | Original project SVG, wordmark and seven frame illustrations | Site icon, bilingual signature, silhouettes and measurement schematic. Review trademark and final lockup. |
| apps/storefront/app/portrait-model.ts, mascot.tsx, cinema.tsx and public/mascot.webp | Original procedural Three.js geometry and locally rendered fallback. | Five finger morph targets, eye and head movement, acetate frame formation and wink. Run `node render-mascot.mjs` at the workspace root with BROWSER_CHANNEL=chrome for the installed browser. Preserve the layered SVG as a last fallback. No third-party character model. |
| packages/ui/base.css | Bundled Fontsource Alexandria and Manrope variable fonts, OFL packages | Arabic and Latin. Retain upstream license notices. Lucide supplies interface icons. WhatsApp contact glyph is inline vector artwork. Review brand usage. |
| docs/screenshots/*.webp | Local browser captures of this demo | Development evidence only. Re-capture after design changes. |

The handoff inventory contains 27 WebP fixtures under `apps/storefront/public/demo/` and 28 review images under `docs/screenshots/` as of 22 December 2026. These comprise 22 earlier storefront images, four administration images and two Phase 5 summary sheets. No binary assets changed in the documentation pass. See [the screenshot index](REVIEW.md).

No hotlinked photography. No third-party brand logos. The names in the directory are text references and carry no authorization or manufacturing claim. Generated contact sheets were split into local WebP tiles using Sharp. Avoid using image filenames to infer verification.

## Replacement interfaces
- Product viewer reads the optional variant glb URL alongside its gallery. Supply a vetted self-contained glTF binary at a same-origin path, front facing +Z, upright +Y, centered and scaled consistently. The viewer frames its bounds and uses OrbitControls on demand. Validate material, resource budget and external references before ingestion. Missing models omit the control. A load error restores the gallery. Only allow approved asset hosts in production.
- The hero slot uses a 560 × 546 view and separate orbit buttons. The model loads only for motion-capable cinematic views. For replacement, implement createPortrait(canvas, width, color, thickness), returning render(pose) and dispose(). Preserve eye, blink, smile, reach, frame, glint and breathing cues, playback controls and WebGL loss recovery. The poster is rendered from the neutral pose at 1120 × 1092. A CMS custom character is still an image override, not an arbitrary executable rig.
- The demo collection has no real product GLB. Validate a licensed model on real devices before enabling the viewer for sale.

## New generation prompts

Fashion eyewear photo contact sheet for a premium store. Large landscape 3:2 canvas. EXACTLY 3 rows by 3 columns. 9 separate single pairs of luxury glasses, centered in equal cells with plenty of margins. NO dividing lines. Continuous seamless soft near-white warm pale gray studio backdrop, tiny soft shadows, editorial high resolution photorealistic studio light. View almost front-on from very slightly above, temples visible receding. Row one left: thick rectangular black sunglasses, middle: same rectangular shape tortoiseshell amber sunglasses, right: honey tortoiseshell acetate round optical clear glasses. Row two left: black round optical clear glasses, middle: gold metal aviator sunglasses olive tinted lenses, right: silver metal aviator sunglasses smoked grey lenses. Row three left: crystal transparent grey square acetate optical clear glasses, middle: navy blue square acetate optical clear glasses, right: bold upswept cat eye red acetate auburn sunglasses. No text, logos, symbols, borders or labels.

Luxury eyewear summer lookbook in Cairo. Single wide 3:2 photograph sheet of THREE equally wide vertical edge-to-edge campaign images side by side, three equal columns, no gutters or borders. Each is a confident expressive close up fashion portrait, real tactile film texture, directed sunlight, unexpected poses. Left third: Egyptian young adult woman 28, polished dark hair in bun, bold burnt red cat-eye sunglasses, chunky gold earrings, cream blazer, soft seafoam blue background, gaze up toward sun. Middle third: an elegant Egyptian man 28 short curly dark hair, very subtle stubble, dark brown acetate optical eyeglasses with clear lenses, terracotta shirt, warm sand monochrome studio backdrop, close up slight three quarter profile, feels relaxed. Right third: laughing 8 year old Egyptian boy with short black hair and big navy optical square glasses and bright tangerine polo, candid head tilt, against powder blue sky. Eyewear at center of each column about 40% down. Magazine top quality, rich believable analog color. No logos, no text. 3 equal fashion panels filling image.

Landscape 3:2 premium optical store product photography contact sheet, EXACTLY THREE ROWS, THREE COLUMNS. Nine separate luxury eyeglass products side by side evenly spaced, equal grid, seamless nearly white background, no lines frames logos text. Rich photoreal textures, temples open, shot slightly from above on soft shadow. Each occupies 83% of its cell width, plenty of breathing room. Top row 3/4 view of three pairs in order: thick amber tortoise soft rectangle sunglasses; black round acetate clear optical glasses; silver aviator with grey smoked lenses. Middle row 3/4 views: navy square optical clear glasses; glossy red cat-eye dark sunglasses; slim golden hexagonal metal optical clear glasses. Third row: golden hexagonal metal eyeglasses front view; slim black oval sunglasses front view; same slim black oval sunglasses 3/4 view. No borders, no lettering just studio objects, sharp premium catalogue style.

## Original Phase 1 asset sources

Built-in imagegen tool. Images are fictional and carry no stock or sales claims. The web-ready files under apps/storefront/public/demo are sun.webp, optical.webp and 0.webp through 3.webp. The latter four are the individual tiles from one catalog sheet. Source prompts follow in order.

## Sun

Photoreal fashion photography for premium eyewear, full bleed extra-wide cinematic horizontal 2.35:1. A stunning Egyptian woman age 27 in three quarter profile facing right, chin lifted slightly, cool confident, wearing sculptural thick glossy BLACK soft rectangular sunglasses with a tiny silver rivet and dark espresso lenses, gold bold hoop earring, olive skin, natural lips, dark brown hair pulled back with loose windblown wisps, a cream linen shirt with raised collar. Extremely close up shoulders and face, face occupies LEFT HALF ONLY centered at x=31%, sunglasses at 43% height beautifully catching sunlight. Sensual warm late afternoon direct sun on face, dramatic defined shadows, analogue film grain. Background out of focus desert sandstone architecture sunlit on left, shade on right, a large plain warm medium-dark burnt umber plaster wall with soft diagonal shadows filling entire RIGHT HALF with negative space for future white text. Sophisticated art-directed Vogue Egypt campaign shot, tactile, rich saturated caramel tones and black. No text or logos or graphical elements.

## Optical

Photoreal luxury Egyptian eyeglasses campaign, extra-wide panoramic banner aspect 2.35:1. Close-up portrait on LEFT third of frame of a handsome 29 year old Egyptian man, short curly dark hair, stubble, wearing beautifully crafted rounded honey tortoiseshell clear optical glasses and navy shirt, head turned slightly toward right, looking into camera, soft smile. Bright golden evening sunlight falling sideways across his face, detailed warm skin. Strong fashion magazine photography. Sunglasses-free, clear lenses, eyes visible at 42% height. Backdrop: textured deep dark muted cobalt blue stucco wall with soft shadows, entire right half vacant uninterrupted dark blue wall. No text, no graphics.

## Catalog

Product photography contact sheet. 2x2 equal quadrants without seams on a seamless identical very light gray #eaeae8 studio background. EXACTLY FOUR single premium eyewear products each horizontally centered with ample blank margins, equal scale and consistent lightly angled 3/4 front view, open temples going back right, floating just above soft realistic shadows. Top left thick glossy black acetate slightly upswept rectangular sunglasses dark lenses; top right elegant rounded honey tortoiseshell acetate optical clear glasses; bottom left slim brushed gold metal aviators with olive green tinted lenses; bottom right crystal transparent smoky gray square optical eyeglasses with clear lenses. Catalogue shoot professionally retouched, intricate detail, realistic studio lighting. Landscape 3:2 image. No watermark, text, logos, labels or borders.

Phase 3 reuses the existing storefront art. Payment QR images require a separately supplied, approved local file. Payment evidence belongs only in protected receipts. Never add it to this manifest, public media or browser captures.

## Phase 5
apps/storefront/public/social.png and both apps' public/favicon.ico are local derivatives of the existing glasses mark, with a simple typeset English social title. Use as provisional brand assets subject to owner approval. Docker excludes the storefront demo directory. The admin look image is still a generated internal illustration. docs/screenshots/phase5-ar.webp and phase5-en.webp contain only public demonstration views and empty sign-in screens. These contact sheets are QA evidence and not sale assets.
