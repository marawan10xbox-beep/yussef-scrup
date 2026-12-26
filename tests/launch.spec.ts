import { expect, test } from '@playwright/test'
test('demo metadata, localized details, private robots, preview and health', async ({
  page,
  request,
}) => {
  const p = (await (await request.get('http://localhost:4000/v1/products')).json()).items[0]
  await page.goto('/ar/product/' + p.slug)
  await expect(page).toHaveTitle(new RegExp(p.name.ar))
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute(
    'href',
    'http://localhost:3000/ar/product/' + p.slug,
  )
  await expect(page.locator('meta[name=robots]').first()).toHaveAttribute('content', /noindex/)
  await expect(page.locator('script[type="application/ld+json"]')).toHaveCount(0)
  expect(await (await request.get('/robots.txt')).text()).toContain('Disallow: /')
  expect(await (await request.get('/sitemap.xml')).text()).not.toContain('<loc>')
  for (const root of ['http://localhost:3000', 'http://localhost:3001']) {
    expect((await request.get(root + '/healthz')).ok()).toBeTruthy()
    const res = await request.get(root + '/ar')
    expect(res.headers()['content-security-policy']).toContain('nonce-')
  }
})

test('bilingual core routes at nine widths, with no document overflow or broken media', async ({
  page,
  request,
}) => {
  test.setTimeout(180000)
  const p = (await (await request.get('http://localhost:4000/v1/products')).json()).items[0]
  const errors: string[] = []
  page.on('pageerror', (e) => errors.push(e.name))
  page.on('response', (r) => {
    if (r.status() >= 400 && r.request().resourceType() === 'image')
      errors.push(new URL(r.url()).pathname)
  })
  for (const lang of ['ar', 'en']) {
    for (const route of [
      '',
      '/products',
      '/product/' + p.slug,
      '/checkout',
      '/account',
      '/tracking',
      'admin',
    ]) {
      await page.goto(
        (route === 'admin' ? 'http://localhost:3001' : 'http://localhost:3000') +
          '/' +
          lang +
          (route === 'admin' ? '' : route),
      )
      await expect(page.locator('html')).toHaveAttribute('dir', lang === 'ar' ? 'rtl' : 'ltr')
      await page.evaluate(() => document.fonts.ready)
      for (const width of [320, 360, 390, 430, 768, 1024, 1280, 1440, 1920]) {
        await page.setViewportSize({ width, height: width < 768 ? 800 : 960 })
        await page.evaluate(
          () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(true)))),
        )
        expect
          .soft(
            await page.evaluate(() => document.documentElement.scrollWidth),
            lang + route + ' ' + width,
          )
          .toBeLessThanOrEqual(width)
        if (process.env.REVIEW_SHOTS)
          await page.screenshot({
            path:
              '.local/review5/' +
              lang +
              '-' +
              (route.replaceAll('/', '_') || 'home') +
              '-' +
              width +
              '.png',
            animations: 'disabled',
          })
      }
    }
  }
  expect(errors).toEqual([])
})

test('bilingual supporting pages, empty checkout and real local link targets', async ({ page }) => {
  test.setTimeout(180000)
  const failures: string[] = []
  page.on('pageerror', (e) => failures.push(e.name))
  page.on('console', (e) => {
    if (e.type() === 'error') failures.push(e.type())
  })
  for (const lang of ['ar', 'en']) {
    const root = '/' + lang
    await page.goto(root)
    const urls = await page
      .locator('a[href]')
      .evaluateAll((as) =>
        as
          .map((a) => (a as HTMLAnchorElement).pathname)
          .filter((p) => p.startsWith('/ar/') || p.startsWith('/en/')),
      )
    const paths = [
      'checkout',
      'wishlist',
      'about',
      'contact',
      'newsletter',
      'brands',
      'offers',
      'faq',
      'search?q=Zamalek',
      'policy/privacy',
      'policy/shipping',
      'policy/terms',
      'policy/returns',
      'collection/cairo',
      'category/men',
      'category/women',
      'category/kids',
      'category/optical',
      'category/sun',
      'brand/demo',
    ].map((path) => root + '/' + path)
    for (const path of new Set([...paths, ...urls])) {
      const response = await page.goto(path)
      expect.soft(response?.status(), path).toBe(200)
      await expect(page.locator('main')).toBeVisible()
      if (path.endsWith('/checkout'))
        await expect(page.locator('main')).toContainText(
          lang === 'ar' ? 'حقيبتك فاضية' : 'Your bag is empty',
        )
    }
  }
  expect(failures).toEqual([])
})
