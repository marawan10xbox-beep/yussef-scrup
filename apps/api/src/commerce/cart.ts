import { visibility } from '../catalog'
import { Injectable, Inject, ConflictException, ForbiddenException } from '@nestjs/common'
import { randomUUID, createHash } from 'node:crypto'
import type { ClientSession } from 'mongoose'
import { cartAction, shopper, type Shopper } from '@ye/contracts'
import { Store } from '../store'
import { calculate, type Data } from '../domain'
import { demo, env } from '../env'
export type Buyer = { id: string; csrf: string; user?: boolean; epoch?: number }
type Cart = Data<'carts'>
export const digest = (data: unknown) => createHash('sha256').update(JSON.stringify(data)).digest('hex')
export const nowPlus = (mins: number) => new Date(Date.now() + mins * 60000).toISOString()
const blank = (id: string): Cart => ({ ownerId: id, lines: [], expiresAt: nowPlus(43200) })
export const requireValue = <T>(value: T | null | undefined) => {
  if (value == null) throw new ConflictException()
  return value
}
const live = demo ? {} : { demo: false }
export const testShop = env.NODE_ENV === 'test' && demo && /\/ye_test_[a-f0-9]{16}\?/.test(env.MONGO_URL)
@Injectable()
export class Baskets {
  constructor(@Inject(Store) private db: Store) {}
  async read(id: string, tx?: ClientSession) {
    const c = this.db.scope('commerce')
    const cart = (await c.repo('carts', tx).get(id)) ?? blank(id)
    const saved = (await c.repo('wishlists', tx).get(id))?.productIds ?? []
    return { cart, saved }
  }
  async merge(from: string, to: string, tx: ClientSession) {
    const c = this.db.scope('commerce')
    const { cart, saved } = await this.read(from, tx)
    const dest = await this.read(to, tx)
    for (const line of cart.lines) {
      const old = dest.cart.lines.find((l) => l.sku === line.sku && l.lens === line.lens)
      if (old) {
        old.quantity = Math.min(9, old.quantity + line.quantity)
        old.lens = line.lens
      } else dest.cart.lines.push(line)
    }
    dest.cart.region ??= cart.region
    dest.cart.coupon ??= cart.coupon
    await c.repo('carts', tx).put(to, dest.cart, demo)
    await c
      .repo('wishlists', tx)
      .put(to, { customerId: to, productIds: [...new Set([...saved, ...dest.saved])] }, demo)
    await c.repo('carts', tx).put(from, blank(from), demo)
    await c.repo('wishlists', tx).put(from, { customerId: from, productIds: [] }, demo)
  }
  async change(b: Buyer, body: unknown) {
    const op = cartAction.parse(body)
    await this.db.transaction(async (tx) => {
      const { cart, saved } = await this.read(b.id, tx)
      const c = this.db.scope('commerce')
      if ('wish' in op || 'save' in op) {
        const slug =
          'wish' in op
            ? op.wish
            : requireValue((await this.lines(cart, tx)).items.find((i) => i.sku === op.save)).productId
        const index = saved.indexOf(slug)
        if (index < 0) {
          requireValue(
            (
              await this.db
                .scope('catalog')
                .repo('products', tx)
                .find({ ...live, ...visibility(), 'data.slug': slug }, 1)
            )[0],
          )
          saved.unshift(slug)
        } else if ('wish' in op) saved.splice(index, 1)
        if ('save' in op)
          cart.lines = cart.lines.filter((l) => l.sku !== op.save || (!!op.lens && l.lens !== op.lens))
        await c.repo('wishlists', tx).put(b.id, { customerId: b.id, productIds: saved }, demo)
      } else if ('region' in op) {
        cart.region = op.region
        cart.rateId = op.rateId
      } else if ('coupon' in op) cart.coupon = op.coupon || undefined
      else {
        const lens =
          op.lens ?? (await this.db.scope('catalog').repo('variants', tx).get(op.sku))?.lensIds[0]
        const existing = cart.lines.find((l) => l.sku === op.sku && l.lens === lens)
        const quantity = (existing?.quantity ?? 0) + op.by
        if (quantity > 9) throw new ConflictException()
        cart.lines = cart.lines.filter((l) => l !== existing)
        if (quantity > 0) cart.lines.push({ sku: op.sku, quantity, lens })
        if (quantity > 0 && op.by >= 0 && (await this.lines(cart, tx)).blocked.includes(op.sku))
          throw new ConflictException()
      }
      if ('coupon' in op && op.coupon && (await this.quote(b, cart, tx)).view.invalidCoupon)
        throw new ConflictException()
      cart.expiresAt = nowPlus(43200)
      await c.repo('carts', tx).put(b.id, cart, demo)
    })
  }
  async lines(cart: Cart, tx?: ClientSession) {
    const c = this.db.scope('catalog')
    const skus = cart.lines.map((l) => l.sku)
    const variants = await c.repo('variants', tx).find({ ...live, 'data.sku': { $in: skus } })
    const stock = await c.repo('inventory', tx).find({ ...live, 'data.sku': { $in: skus } })
    const products = await c
      .repo('products', tx)
      .find({ ...live, ...visibility(), _id: { $in: variants.map((v) => v.value.productId) } })
    const lenses = await c
      .repo('lensOptions', tx)
      .find({ ...live, _id: { $in: variants.flatMap((v) => v.value.lensIds) } }, 6000)
    const blocked: string[] = [],
      items: Shopper['quote']['items'] = []
    for (const l of cart.lines) {
      const v = variants.find((v) => v.value.sku === l.sku)?.value
      const p = products.find((p) => p.id === v?.productId)?.value
      const s = stock.find((s) => s.value.sku === l.sku)?.value
      if (!v || !p || (!demo && p.demo)) {
        blocked.push(l.sku)
        continue
      }
      const lensId = l.lens ?? v.lensIds[0]
      const lens = lenses.find((i) => i.id === lensId)?.value
      if (
        !s ||
        s.onHand - s.reserved <
          cart.lines.filter((i) => i.sku === l.sku).reduce((n, i) => n + i.quantity, 0) ||
        (lensId && (!v.lensIds.includes(lensId) || !lens))
      )
        blocked.push(l.sku)
      items.push({
        sku: l.sku,
        quantity: l.quantity,
        productId: p.slug,
        name: p.name,
        color: v.color,
        size: v.size,
        collectionIds: p.collectionIds,
        brandId: p.brandId,
        category: p.category,
        unit: v.price.minor + (lens?.surcharge.minor ?? 0),
        image: v.images[0],
        lens: lens?.name,
        lensId,
      })
    }
    return { blocked: [...new Set(blocked)], items }
  }
  async quote(b: Buyer, cart: Cart, tx?: ClientSession) {
    const c = this.db.scope('commerce')
    const { items, blocked } = await this.lines(cart, tx)
    const zones = cart.region
      ? await c.repo('shippingZones', tx).find({ ...live, 'data.governorates': cart.region })
      : []
    const rates = (
      await c
        .repo('shippingRates', tx)
        .find({ ...live, 'data.enabled': true, 'data.zoneId': { $in: zones.map((z) => z.id) } })
    )
      .map(({ id, value }) => ({ id, ...value }))
      .sort((a, b) => a.cost.minor - b.cost.minor)
    const shipping = rates.find((r) => r.id === cart.rateId) ?? rates[0]
    const methods =
      demo && !testShop
        ? []
        : (await c.repo('methods', tx).find({ ...live, 'data.enabled': true })).map((m) => m.value)
    const now = Date.now()
    const active = (o: { enabled: boolean; start: string; end: string }) =>
      o.enabled && Date.parse(o.start) <= now && now < Date.parse(o.end)
    const filter = { ...live, 'data.enabled': true }
    const campaigns = (await c.repo('campaigns', tx).find(filter, 1000))
      .filter((r) => active(r.value))
      .map((r) => r.id)
    const coupon = cart.coupon
      ? (await c.repo('coupons', tx).find({ ...filter, 'data.code': cart.coupon }, 1))[0]?.value
      : undefined
    const counter = c.repo('redemptions', tx)
    const keys = new Map<string, string[]>()
    const rules = []
    for (const { value: r } of await c.repo('promotions', tx).find(filter, 1000)) {
      if (!active(r) || (r.campaign && !campaigns.includes(r.campaign))) continue
      const withCode = coupon && active(coupon) && coupon.offerId === r.id ? coupon : undefined
      if (r.couponOnly && !withCode) continue
      if ((r.first || r.perCustomer || withCode?.perCustomer) && !b.user) continue
      if (r.first && (await c.repo('orders', tx).find({ 'data.customerId': b.id }, 1)).length) continue
      const limits: [string, number][] = []
      for (const [name, rule] of [
        ['offer-' + r.id, r],
        ['coupon-' + withCode?.code, withCode],
      ] as const) {
        if (rule?.maxUses) limits.push([digest([name]), rule.maxUses])
        if (rule?.perCustomer) limits.push([digest([name, b.id]), rule.perCustomer])
      }
      let eligible = true
      for (const [id, max] of limits) if (((await counter.get(id))?.count ?? 0) >= max) eligible = false
      if (!eligible) continue
      keys.set(
        r.id,
        limits.map((l) => l[0]),
      )
      rules.push(r)
    }
    const subtotal = items.reduce((s, i) => s + i.unit * i.quantity, 0)
    const fee = shipping && subtotal < (shipping.freeAt ?? Infinity) ? shipping.cost.minor : 0
    const result = calculate(items, fee, rules, now)
    const tax = (await this.db.scope('content').repo('business', tx).get('store'))?.taxIncludedPercent
    const totals = {
      ...result,
      ...(tax
        ? { taxIncluded: Math.round(((result.total - result.shipping) * tax) / (100 + tax)) }
        : {}),
    }
    const invalidCoupon =
      !!cart.coupon &&
      (!coupon || !active(coupon) || !totals.discounts.some((d) => d.id === coupon.offerId))
    const view = {
      ...totals,
      items,
      blocked,
      rates,
      rateId: shipping?.id,
      invalidCoupon,
      methods: methods.map((m) => m.provider),
      digest: digest([cart.lines, items, totals, shipping, cart.region, cart.coupon, methods]),
    }
    return {
      view,
      totals,
      methods,
      shipping,
      consume: async () => {
        if (!tx) throw new ForbiddenException()
        for (const d of totals.discounts)
          for (const id of keys.get(d.id) ?? [])
            await counter.put(
              id,
              { subject: d.id, count: ((await counter.get(id))?.count ?? 0) + 1 },
              demo,
            )
      },
    }
  }
  async state(b: Buyer) {
    const { cart, saved } = await this.read(b.id)
    const { view } = await this.quote(b, cart)
    const c = this.db.scope('identity')
    const user = b.user ? await c.repo('users').get(b.id) : null
    const profile = user ? await c.repo('customers').get(b.id) : null
    return shopper.parse({
      csrf: b.csrf,
      profile:
        profile && user
          ? {
              email: user.email,
              name: profile.name,
              phone: profile.phone,
              addresses: profile.addresses ?? [],
            }
          : undefined,
      resetAvailable: !!env.DELIVERY_URL,
      cart: { lines: cart.lines, region: cart.region, rateId: cart.rateId, coupon: cart.coupon },
      saved,
      quote: view,
    })
  }
}
export const newId = () => randomUUID()
