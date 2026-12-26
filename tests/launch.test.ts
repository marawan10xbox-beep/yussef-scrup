import { expect, it } from 'vitest'
import { structured, jsonLD, indexable } from '../apps/storefront/app/seo'
import { eventFor, purchaseId } from '../apps/storefront/app/metrics'
import { bucket } from '../apps/api/src/limits'
import type { Product, OrderView } from '../packages/contracts'
const p = {
  demo: false,
  name: { ar: 'نظارة' },
  image: '/frames.webp',
  variants: [
    { sku: 'sku', available: false, price: { minor: 12345 }, lenses: [{ surcharge: { minor: 120 } }] },
  ],
} as Product
it('never indexes drafts, demo or private pages', () => {
  for (const path of ['studio', 'tracking', 'checkout', 'account', 'wishlist', 'search', 'nonsense'])
    expect(indexable(path, false)).toBe(false)
  expect(indexable('product/test', true)).toBe(false)
  expect(indexable('product/test', false)).toBe(true)
})
it('only lists real offers with variant price and availability', () => {
  const graph = structured('ar', 'product/test', 'https://example.com', 'Shop', p)
  expect(graph.at(-1)).toMatchObject({
    '@type': 'Product',
    offers: [{ price: '124.65', availability: 'https://schema.org/OutOfStock' }],
  })
  expect(structured('ar', 'product/test', 'https://example.com', 'Shop', { ...p, demo: true })).toEqual(
    [],
  )
  expect(jsonLD('</script>')).not.toContain('<')
})
it('reports approved sales only, without private fields', async () => {
  const o = { payment: 'Approved', number: 'YE-1', demo: false } as OrderView
  expect(await purchaseId({ ...o, demo: true })).toBeUndefined()
  expect(await purchaseId({ ...o, payment: 'UnderReview' })).toBeUndefined()
  expect(await purchaseId(o)).toHaveLength(64)
  expect(await purchaseId(o)).toEqual(await purchaseId(o))
  expect(
    eventFor('add_to_cart', [{ sku: 'a', quantity: 2, unit: 125, address: 'private' } as never]),
  ).toEqual({
    event: 'add_to_cart',
    currency: 'EGP',
    items: [{ item_id: 'a', quantity: 2, price: 1.25 }],
    value: 2.5,
  })
})
it('does not share public SSR reads with login or proxied traffic', () => {
  expect(bucket('/v1/page', 'GET', true, false)).toBeNull()
  expect(bucket('/v1/page', 'GET', true, true)).toBe('general')
  expect(bucket('/v1/auth/login', 'POST', true, false)).toBe('/v1/auth/login')
  expect(bucket('/v1/shop/session', 'GET', true, false)).toBe('shop')
})

it('separates local catalog rendering from admin writes without changing the public ingress limit', () => {
  expect(bucket('/v1/page', 'GET', false, false)).toBe('local-catalog')
  expect(bucket('/v1/admin/page', 'PUT', false, false)).toBe('general')
  expect(bucket('/v1/products', 'GET', true, true)).toBe('general')
})
