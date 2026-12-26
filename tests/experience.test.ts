import { expect, it } from 'vitest'
import { demoPage } from '../packages/testing'
import { section, heroTitle } from '../packages/contracts'
it('publishes a configurable, dismissible announcement and a cinematic hero', () => {
  const live = demoPage.sections.filter((s) => s.enabled)
  expect(live.find((s) => s.type === 'announcement')?.props).toMatchObject({
    messages: expect.any(Array),
  })
  expect(live.find((s) => s.type === 'hero')?.props).toMatchObject({
    cinematic: true,
    slides: [{ title: { ar: 'النضاره كما يجب ان تكون' } }],
  })
  expect(demoPage).toMatchObject({ whatsapp: '201007115292' })
})
it('updates only the former demo headline and respects custom CMS titles', () => {
  expect(heroTitle('النضارة كمان يجب ان تكون', true)).toBe('النضاره كما يجب ان تكون')
  expect(heroTitle('النضارة كمان يجب ان تكون', false)).toBe('النضارة كمان يجب ان تكون')
  expect(heroTitle('تصميم جديد', true)).toBe('تصميم جديد')
})
it('requires explicit approval for service statements', () => {
  const base = {
    id: 'trust',
    type: 'services',
    order: 1,
    version: 1,
    title: { en: 'Service', ar: 'خدمة' },
  }
  expect(section.safeParse({ ...base, props: { items: [{ text: base.title }] } }).success).toBe(false)
  expect(
    section.safeParse({ ...base, props: { items: [{ text: base.title, verified: true }] } }).success,
  ).toBe(true)
})
import { browse, recommend, matches } from '../apps/storefront/app/discovery'
import { demoProducts } from '../packages/testing'
import { product } from '../packages/contracts'
const products = demoProducts.map((p) =>
  product.parse({
    ...p,
    gender: 'unisex',
    collections: ['cairo'],
    variants: [
      { sku: p.slug, size: 'M', price: p.price, available: true, color: p.color, images: [p.image] },
    ],
  }),
)
it('filters, sorts in piastres and handles Arabic text variants', () => {
  expect(matches(products[3], 'الجونه')).toBe(true)
  expect(
    browse(products, {
      collection: 'cairo',
      material: 'Acetate',
      gender: 'men',
      min: '2100',
      max: '2500',
      sort: 'asc',
    }).map((p) => p.slug),
  ).toEqual(['gouna', 'zamalek'])
  expect(browse(products, { gender: 'kids' })).toHaveLength(0)
  expect(browse(products, { shape: 'Aviator' }).map((p) => p.slug)).toEqual(['dahab'])
})
it('recommends an available SKU and discloses the five matches', () => {
  const choices = ['Round', 'Bold', 'Black', 'Under EGP 2,500', 'Sun']
  expect(recommend(products, choices)).toMatchObject({ score: 5, v: { sku: 'zamalek' } })
  expect(
    recommend(
      products.map((p) => ({ ...p, variants: p.variants.map((v) => ({ ...v, available: false })) })),
      choices,
    ),
  ).toBeUndefined()
})
it('rejects injected contact destinations and invalid asset URLs', () => {
  expect(() =>
    product.parse({ ...products[0], variants: [{ ...products[0].variants[0], glb: 'javascript:foo' }] }),
  ).toThrow()
  expect(() => page.parse({ ...demoPage, whatsapp: '201007115292&redirect=' })).toThrow()
})
import { page } from '../packages/contracts'
