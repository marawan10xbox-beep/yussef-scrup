import { it, expect } from 'vitest'
import * as shared from '../packages/shared'
import * as cms from '../packages/contracts'
import * as tokens from '../packages/design-tokens'
import * as domain from '../apps/api/src/domain'

it('rejects cross-domain access and invalid new payment events', async () => {
  expect(domain.boundary).toBeDefined()
  const commerce = domain.boundary('commerce')
  expect(() =>
    commerce.validate('payments', {
      orderId: 't',
      provider: 't',
      reference: 't',
      idempotencyKey: 't',
      amount: { minor: 5.51, currency: 'EGP' },
      status: 'pending',
    }),
  ).toThrow()
  expect(() => commerce.validate('users' as 'orders', {})).toThrow(/outside/)
})
it('accepts integer piastres only', () => {
  expect(shared.money).toBeDefined()
  for (const minor of [-1, 0.1, Number.MAX_SAFE_INTEGER + 1])
    expect(shared.money.safeParse({ minor, currency: 'EGP' }).success).toBe(false)
  expect(shared.money.parse({ minor: 1550, currency: 'EGP' }).minor).toBe(1550)
})
it('rejects active and ambiguous URLs in content', () => {
  expect(shared.href).toBeDefined()
  for (const path of [
    'javascript:alert(1)',
    '//bad.com',
    '/\\bad.com',
    'data:text/html,hi',
    'https://u:p@test.org',
    '/x\ny',
  ])
    expect(shared.href.safeParse(path).success).toBe(false)
  expect(shared.href.parse('#frames')).toBe('#frames')
})
it('prevents low contrast or injectable themes', () => {
  expect(tokens.theme).toBeDefined()
  expect(tokens.theme.safeParse({ ink: '#ffffff' }).success).toBe(false)
  expect(tokens.theme.safeParse({ accent: 'red;background:url(x)' }).success).toBe(false)
  expect(tokens.variables(tokens.theme.parse({}))['--accent']).toBe('#FF572F')
})
it('rejects unknown section versions, duplicate ids and untyped props', () => {
  expect(cms.defaults).toBeDefined()
  const sections = cms.defaults()
  expect(cms.sections.parse(sections)).toHaveLength(18)
  const first = sections[0]
  for (const x of [{ version: 2 }, { props: { onClick: 'exec' } }, { type: 'html' }])
    expect(cms.section.safeParse({ ...first, ...x }).success).toBe(false)
  expect(cms.sections.safeParse([first, first]).success).toBe(false)
})
it('hides future, expired, disabled and wrong-language sections, sorting by order', () => {
  expect(cms.visible).toBeDefined()
  const [a, b, c, d, e, f] = cms.defaults().map((s) => ({ ...s, enabled: true }))
  const now = '2026-11-15T00:00:00.000Z'
  expect(
    cms
      .visible(
        [
          { ...a, order: 99 },
          b,
          { ...c, end: now },
          { ...d, start: '2027-01-01T00:00:00.000Z' },
          { ...e, enabled: false },
          { ...f, locales: ['en'] },
        ],
        'ar',
        Date.parse(now),
      )
      .map((s) => s.id),
  ).toEqual([b.id, a.id])
})
it('enforces inventory and blocks prescription data at the order line boundary', () => {
  expect(domain.schemas).toBeDefined()
  const { inventory, orderItems } = domain.schemas
  expect(inventory.safeParse({ sku: 'TEST', onHand: 1, reserved: 2 }).success).toBe(false)
  expect(inventory.safeParse({ sku: 'TEST', onHand: 2, reserved: 1 }).success).toBe(true)
  const line = {
    orderId: 'test',
    sku: 'TEST',
    quantity: 1,
    unitPrice: { currency: 'EGP', minor: 10 },
    lensMode: 'prescription-later',
  }
  expect(orderItems.safeParse(line).success).toBe(true)
  expect(orderItems.safeParse({ ...line, prescription: {} }).success).toBe(false)
})
