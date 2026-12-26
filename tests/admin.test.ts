import { expect, it } from 'vitest'
import { page, defaults, offer } from '../packages/contracts'
import { calculate, schemas } from '../apps/api/src/domain'
const base = { menu: [], theme: {}, sections: defaults() }
it('accepts a localized storefront and rejects executable logo links', () => {
  const site = {
    name: { ar: 'يوسف', en: 'Youssef' },
    logo: '/mark.svg',
    cards: { brand: false, ratio: 'square' },
  }
  expect(page.safeParse({ ...base, site }).success).toBe(true)
  expect(page.safeParse({ ...base, site: { ...site, logo: 'javascript:alert(1)' } }).success).toBe(false)
})
it('supports planned product visibility and private costs', () => {
  const name = { ar: 'يوسف', en: 'Youssef' },
    price = { minor: 12500, currency: 'EGP' }
  expect(
    schemas.products.safeParse({
      name,
      slug: 'frame',
      brandId: 'b',
      category: 'sun',
      collectionIds: [],
      attributeIds: [],
      active: true,
      rank: 1,
      shape: name,
      material: name,
      gender: 'men',
      image: '/frame.jpg',
      demo: true,
      price,
      cost: price,
      publishAt: '2030-01-01T00:00:00Z',
    }).success,
  ).toBe(true)
})
it('does not apply a collection offer to other frames', () => {
  const rule = offer.safeParse({
    id: 'spring',
    name: { ar: 'عرض', en: 'Sale' },
    kind: 'percent',
    value: 20,
    enabled: true,
    start: '2020-01-01T00:00:00Z',
    end: '2040-01-01T00:00:00Z',
    collections: ['cairo'],
  })
  expect(rule.success).toBe(true)
  const line = {
    sku: 'a',
    quantity: 1,
    productId: 'a',
    unit: 100,
    category: 'sun',
    brandId: 'b',
    collectionIds: ['giza'],
  }
  expect(calculate([line], 0, [rule.data!]).total).toBe(100)
  expect(calculate([{ ...line, collectionIds: ['cairo'] }], 0, [rule.data!]).total).toBe(80)
})

import { report } from '../apps/api/src/report'
import { csvCell, cairo, toUTC } from '../packages/contracts'
it('excludes unpaid orders and deducts actual refunds', () => {
  const o = {
    items: [],
    totals: { total: 150, discounts: [] },
    method: { provider: 'cod' },
    address: { region: 'giza' },
    refunded: 0,
  }
  const summary = report([
    { ...o, payment: 'Pending' },
    { ...o, payment: 'PartiallyRefunded', refunded: 30 },
  ] as never)
  expect(summary.metrics).toMatchObject({ orders: 2, revenue: 150, net: 120, confirmed: 1 })
})
it('escapes formulae and round trips Cairo dates', () => {
  expect(csvCell(' =1')).toBe('"\' =1"')
  expect(cairo(toUTC('2027-07-11T17:00'))).toBe('2027-07-11T17:00')
})
