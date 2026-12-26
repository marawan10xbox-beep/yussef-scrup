import { test, expect } from '@playwright/test'
const base = 'http://localhost:4000/v1'
test('public projections, health and auth boundary', async ({ request }) => {
  const live = await request.get(base + '/health')
  expect(await live.json()).toMatchObject({ mongo: true, redis: true, queue: true })
  const products = await (await request.get(base + '/products?category=sun&sort=price&limit=1')).json()
  expect(products.total).toBe(4)
  expect(products.items[0]).toMatchObject({ slug: 'zamalek', demo: true })
  expect(products.items[0]).not.toHaveProperty('active')
  expect((await request.get(base + '/products?sort=unsafe')).status()).toBe(400)
  expect((await request.get(base + '/admin/page')).status()).toBe(401)
  expect((await request.post(base + '/auth/login', { data: {} })).status()).toBe(403)
  const published = await request.get(base + '/page')
  expect(published.status()).toBe(200)
  expect(
    (await published.json()).content.sections.find((s: { type: string }) => s.type === 'character'),
  ).toBeUndefined()
  expect(published.headers()['x-request-id']).toBeTruthy()
})
test('catalog paginates filtered Arabic terms, SKU color and recommendations', async ({ request }) => {
  const filtered = await request.get(base + '/products', { params: { q: 'الجونه', limit: 1 } })
  expect(filtered.status()).toBe(200)
  expect((await filtered.json()).items[0].slug).toBe('gouna')
  const item = await (await request.get(base + '/products?color=Amber&gender=men')).json()
  expect(item.total).toBe(1)
  expect(item.items[0].variants[1].lenses[0].id).toBe('sun')
  expect((await (await request.get(base + '/products?related=zamalek')).json()).items[0].slug).toBe(
    'dahab',
  )
})
test('facets cover catalog metadata independent of the current page', async ({ request }) => {
  const r = await request.get(base + '/products/facets')
  expect(r.status()).toBe(200)
  const data = await r.json()
  expect(data.colors).toContain('Silver')
  expect(data.materials).toContain('Metal')
  expect(data.collections).toContain('cairo')
})
test('search treats punctuation as data and ignores Arabic elongation', async ({ request }) => {
  const r = await request.get(base + '/products', { params: { q: 'الـجونه' } })
  expect((await r.json()).items[0]?.slug).toBe('gouna')
  expect((await (await request.get(base + '/products?q=.*')).json()).total).toBe(0)
})
test('scores only available combinations via bilingual storefront quiz endpoint', async ({
  request,
}) => {
  const res = await request.get(base + '/products/recommendation', {
    params: { face: 'Round', style: 'Bold', color: 'Black', budget: 'Under EGP 2,500', use: 'Sun' },
  })
  expect(res.status()).toBe(200)
  expect((await res.json()).result).toMatchObject({
    p: { slug: 'zamalek' },
    v: { sku: 'DEMO-ZAMALEK' },
    score: 5,
  })
})
