import type { Offer } from '@ye/contracts'
type Line = {
  collectionIds?: string[]
  sku: string
  productId: string
  category: string
  brandId: string
  quantity: number
  unit: number
}
export function calculate(lines: Line[], fee: number, rules: Offer[], now = Date.now()) {
  const units = lines.flatMap((l) => Array.from({ length: l.quantity }, () => ({ ...l })))
  const subtotal = units.reduce((n, l) => n + l.unit, 0)
  let shipping = fee
  const discounts: {
    campaign?: string
    id: string
    name: Offer['name']
    amount: number
    kind: Offer['kind']
  }[] = []
  for (const r of [...rules].sort((a, b) => b.priority - a.priority || a.id.localeCompare(b.id))) {
    if (
      !r.enabled ||
      Date.parse(r.start) > now ||
      Date.parse(r.end) <= now ||
      subtotal < r.minimum ||
      (!r.stack && discounts.length)
    )
      continue
    const matches = (ids: string[], id: string) => !ids.length || ids.includes(id)
    const list = units
      .filter(
        (l) =>
          (!r.collections?.length || r.collections.some((id) => l.collectionIds?.includes(id))) &&
          matches(r.brands, l.brandId) &&
          matches(r.categories, l.category) &&
          matches(r.products, l.productId) &&
          !r.exclude.includes(l.productId),
      )
      .sort((a, b) => b.unit - a.unit || a.sku.localeCompare(b.sku))
    if (!list.length) continue
    let amount = 0
    const take = (l: Line, n: number) => {
      const d = Math.min(l.unit, n)
      l.unit -= d
      amount += d
      return n - d
    }
    if (r.kind === 'shipping') {
      amount = shipping
      shipping = 0
    }
    if (r.kind === 'percent') for (const l of list) take(l, Math.round((l.unit * r.value) / 100))
    if (r.kind === 'fixed') list.reduce((left, l) => take(l, left), r.value)
    if (r.kind === 'bundle')
      for (let i = r.group; i <= list.length; i += r.group)
        list.slice(i - r.group, i).reduce((left, l) => take(l, left), r.value)
    if (r.kind === 'bogo' || r.kind === 'second')
      for (let i = 1; i < list.length; i += 2)
        take(list[i], Math.round((list[i].unit * (r.kind === 'second' ? r.value : 100)) / 100))
    if (amount) {
      discounts.push({
        ...(r.campaign ? { campaign: r.campaign } : {}),
        id: r.id,
        name: r.name,
        kind: r.kind,
        amount,
      })
      if (!r.stack) break
    }
  }
  const total = units.reduce((n, l) => n + l.unit, shipping)
  return { subtotal, shipping, total, discounts }
}
