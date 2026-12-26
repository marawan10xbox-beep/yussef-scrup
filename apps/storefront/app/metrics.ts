import type { OrderView } from '@ye/contracts'
type Item = { sku: string; unit: number; quantity: number }
export function eventFor(
  event: 'view_item' | 'add_to_cart' | 'begin_checkout' | 'purchase',
  items: Item[],
) {
  return {
    event,
    currency: 'EGP',
    items: items.map((i) => ({ item_id: i.sku, quantity: i.quantity, price: i.unit / 100 })),
    value: items.reduce((s, i) => s + i.unit * i.quantity, 0) / 100,
  }
}
export async function purchaseId(o: OrderView) {
  if (o.demo || o.payment !== 'Approved' || ['Cancelled', 'Returned'].includes(o.status)) return
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(o.number))
  return Array.from(new Uint8Array(bytes), (v) => v.toString(16).padStart(2, '0')).join('')
}
export const preference = 'ye.consent.v1'
export const configured = process.env.NEXT_PUBLIC_METRICS === 'true'
export function metric(csrf: string | undefined, event: object) {
  try {
    if (!configured || !csrf || localStorage.getItem(preference) !== 'yes') return
    void fetch((process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000') + '/v1/shop/metric', {
      method: 'POST',
      credentials: 'include',
      referrerPolicy: 'no-referrer',
      keepalive: true,
      headers: { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf },
      body: JSON.stringify({ ...event, consent: true }),
    }).catch(() => {})
  } catch {}
}
