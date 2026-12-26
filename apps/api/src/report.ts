import type { Data } from './domain'
export function report(orders: Data<'orders'>[]) {
  const metrics = {
    orders: orders.length,
    revenue: 0,
    net: 0,
    average: 0,
    confirmed: 0,
    pending: 0,
    shipments: 0,
    returns: 0,
    refunds: 0,
    coupons: 0,
  }
  const groups: Record<string, Record<string, number>> = {}
  function add(group: string, key: string, n: number) {
    const map = (groups[group] ??= Object.create(null))
    map[key] = (map[key] ?? 0) + n
  }
  for (const o of orders) {
    if (['UnderReview', 'AwaitingTransfer'].includes(o.payment)) metrics.pending++
    if (['Confirmed', 'Processing', 'Packed'].includes(o.status)) metrics.shipments++
    if (o.status === 'Returned' || o.history?.some((e) => e.action === 'return')) metrics.returns++
    if (!['Approved', 'PartiallyRefunded', 'Refunded'].includes(o.payment)) continue
    metrics.confirmed++
    metrics.revenue += o.totals.total
    metrics.refunds += o.refunded
    const net = o.totals.total - o.refunded
    metrics.net += net
    add('regions', o.address.region, net)
    add('methods', o.method.provider, net)
    add(
      'days',
      new Intl.DateTimeFormat('sv-SE', { timeZone: 'Africa/Cairo' }).format(new Date(o.created ?? 0)),
      net,
    )
    if (o.coupon) {
      metrics.coupons++
      add('coupons', o.coupon, 1)
    }
    for (const i of o.items) add('products', i.productId, i.quantity)
    for (const d of o.totals.discounts) add('campaigns', d.campaign ?? d.id, d.amount)
  }
  metrics.average = Math.round(metrics.revenue / (metrics.confirmed || 1))
  return { metrics, groups }
}
