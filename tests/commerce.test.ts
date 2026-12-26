import { it, expect } from 'vitest'
import * as c from '../packages/contracts'
import * as domain from '../apps/api/src/domain'
const line = { sku: 'A', productId: 'a', category: 'sun', brandId: 'demo', quantity: 2, unit: 105 }
const base = {
  id: 'x',
  name: { ar: 'عرض', en: 'Offer' },
  enabled: true,
  priority: 1,
  stack: true,
  start: '2020-01-01T00:00:00Z',
  end: '2099-01-01T00:00:00Z',
}
it('normalizes Egyptian mobile digits and rejects unrelated numbers', () => {
  expect(c.mobile?.parse('٠١٠ ١٢٣٤٥٦٧٨')).toBe('+201012345678')
  expect(c.mobile.safeParse('02123456789').success).toBe(false)
  expect(c.governorate.options).toHaveLength(27)
})
it('rejects support as a transfer destination and empty recipients', () => {
  const m = {
    provider: 'vodafone',
    enabled: true,
    minutes: 20,
    recipient: 'Test',
    instructions: base.name,
    destination: '01007115292',
    proof: 'required',
  }
  expect(c.method?.safeParse(m).success).toBe(false)
  expect(c.method.safeParse({ ...m, recipient: '', destination: '01012345678' }).success).toBe(false)
  expect(c.method.safeParse({ ...m, destination: '01012345678' }).success).toBe(true)
})
it.each([
  ['percent', 188],
  ['fixed', 200],
  ['bogo', 105],
  ['second', 199],
  ['bundle', 200],
  ['shipping', 210],
] as const)('%s rounds per unit and respects eligible quantity', (kind, want) => {
  const rule = c.offer?.parse({ ...base, kind, value: 10 })
  expect(rule).toBeDefined()
  const result = domain.calculate([line], kind === 'shipping' ? 75 : 0, [rule])
  expect(result.total).toBe(want)
})
it('applies priority to residual amounts, respects scope, time and exclusions', () => {
  const r = c.offer?.parse({ ...base, kind: 'fixed', value: 10, brands: ['demo'] })
  expect(r).toBeDefined()
  const high = { ...r, id: 'y', priority: 2, kind: 'percent' as const, value: 50 }
  expect(domain.calculate([line], 5, [r, high]).total).toBe(99)
  expect(domain.calculate([line], 5, [r, { ...high, stack: false }]).total).toBe(109)
  for (const changes of [
    { exclude: ['a'] },
    { products: ['b'] },
    { brands: ['b'] },
    { minimum: 211 },
    { end: '2021-01-01T00:00:00Z' },
  ])
    expect(domain.calculate([line], 5, [{ ...r, ...changes }]).total).toBe(215)
})
