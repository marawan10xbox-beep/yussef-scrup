import { z as validator } from 'zod'
import { key as skuKey } from '@ye/shared'
import { ServiceUnavailableException as Offline } from '@nestjs/common'
import {
  Inject,
  Injectable,
  ConflictException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common'
import type { ClientSession } from 'mongoose'
import { z } from 'zod'
import { access, checkout, transfer, orderView, orderAction } from '@ye/contracts'
import { text, key } from '@ye/shared'
import { Store } from '../store'
import { env, demo } from '../env'
import { Baskets, type Buyer, newId, requireValue, digest, nowPlus } from './cart'
import type { Data } from '../domain'
import { deliver, token } from './customers'
import { sanitize } from './proof'
type Order = Data<'orders'>
type Change = z.infer<typeof orderAction>
const money = (minor: number) => ({ minor, currency: 'EGP' as const })
const publicOrder = (o: Order) =>
  orderView.parse(Object.fromEntries(Object.keys(orderView.shape).map((k) => [k, o[k as keyof Order]])))
const conflict = (): never => {
  throw new ConflictException()
}
const accessRequest = access.extend({ type: z.enum(['return', 'cancel']), note: text })
const waiting = (o: Order) => o.status === 'PendingPayment' || o.status === 'AwaitingVerification'
@Injectable()
export class Orders {
  constructor(
    @Inject(Store) private db: Store,
    @Inject(Baskets) private bags: Baskets,
  ) {}
  private timer?: ReturnType<typeof setInterval>
  private running = false
  onModuleInit() {
    this.timer = setInterval(
      () => void this.maintenance().catch(() => console.error('Order maintenance failed')),
      env.NODE_ENV === 'test' ? 1000 : 30000,
    )
  }
  onModuleDestroy() {
    clearInterval(this.timer)
  }
  private async maintenance() {
    if (this.running) return
    this.running = true
    try {
      const repo = this.db.scope('commerce').repo('orders')
      const expired = await repo.find({
        'data.status': 'PendingPayment',
        'data.deadline': { $lte: nowPlus(0) },
      })
      for (const { id } of expired)
        await this.db.transaction(async (tx) => {
          const o = await this.db.scope('commerce').repo('orders', tx).get(id)
          if (!o || o.status !== 'PendingPayment' || !o.deadline || Date.parse(o.deadline) > Date.now())
            return
          await this.inventory(o, 'release', tx)
          o.status = 'Cancelled'
          o.payment = 'Expired'
          await this.save(o, 'system', 'expire', newId(), tx)
        })
      if (env.DELIVERY_URL) {
        const jobs = this.db.scope('operations').repo('notifications')
        for (const { id, value } of await jobs.find({ 'data.status': 'pending' }, 20)) {
          const lock = 'ye:notify:' + id
          if (!(await this.db.redis.set(lock, 'active', 'EX', 60, 'NX'))) continue
          try {
            const o = await repo.get(value.number!)
            if (!o || (await jobs.get(id))?.status !== 'pending') continue
            const prefs = await this.db.scope('content').repo('business').get('store')
            if (prefs?.notifications === false) continue
            const template = prefs?.templates.find((t) => t.event === value.templateId)
            await deliver({
              ...(template ? { ar: template.message.ar, en: template.message.en } : {}),
              event: value.templateId,
              id,
              number: o.number,
              phone: o.address.phone,
            })
            await this.db.transaction((tx) =>
              this.db
                .scope('operations')
                .repo('notifications', tx)
                .put(id, { ...value, status: 'completed' }),
            )
          } catch {
            await this.db.redis.expire(lock, 300)
          }
        }
      }
    } finally {
      this.running = false
    }
  }
  private async inventory(
    o: Order,
    mode: 'reserve' | 'consume' | 'release' | 'restore',
    tx: ClientSession,
  ) {
    const c = this.db.scope('catalog'),
      stock = c.repo('inventory', tx),
      holds = c.repo('reservations', tx)
    // Frame stock is shared across all lens configurations.
    const quantities = new Map<string, number>()
    for (const item of o.items) quantities.set(item.sku, (quantities.get(item.sku) ?? 0) + item.quantity)
    for (const [sku, quantity] of quantities) {
      const i = { sku, quantity }
      const s = requireValue(await stock.get(i.sku))
      const id = digest([o.number, i.sku])
      const prior = await holds.get(id)
      const n = i.quantity
      if (mode === 'reserve') {
        if (s.onHand - s.reserved < n || prior) conflict()
        s.reserved += n
        await holds.create(
          id,
          {
            orderId: o.number,
            sku: i.sku,
            quantity: n,
            cartId: o.customerId,
            status: 'held',
            expiresAt: o.deadline!,
          },
          demo,
        )
      } else if (mode === 'restore') {
        if (o.method.provider !== 'cod' && prior?.status !== 'consumed') conflict()
        s.onHand += n
      } else {
        if (prior?.status === 'held') {
          s.reserved -= n
          await holds.put(id, { ...prior, status: mode === 'consume' ? 'consumed' : 'released' })
        } else if (mode !== 'consume' || o.method.provider !== 'cod' || s.onHand - s.reserved < n)
          conflict()
        if (mode === 'consume') s.onHand -= n
      }
      await stock.put(i.sku, s, demo)
    }
  }
  private async save(o: Order, actor: string, action: string, requestId: string, tx: ClientSession) {
    const c = this.db.scope('commerce')
    if (
      ![
        'approve',
        'reject',
        'refund',
        'note',
        'process',
        'cancel',
        'return',
        'pack',
        'collect',
        'deliver',
        'ship',
      ].includes(action)
    ) {
      ;(o.history ??= []).push({
        actor: 'system',
        action,
        at: new Date().toISOString(),
        status: o.status,
        payment: o.payment,
      })
    }
    await c.repo('orders', tx).put(o.number, o, demo)
    const pay = requireValue(await c.repo('payments', tx).get(o.number))
    if (pay.status !== o.payment)
      await c.repo('payments', tx).put(o.number, { ...pay, status: o.payment })
    await this.db.audit(actor, action, o.number, requestId, tx)
    if (
      env.DELIVERY_URL &&
      (await this.db.scope('content').repo('business', tx).get('store'))?.notifications !== false &&
      action !== 'note' &&
      !demo
    )
      await this.db.scope('operations').repo('notifications', tx).create(newId(), {
        userId: o.customerId,
        channel: 'sms',
        templateId: action,
        status: 'pending',
        number: o.number,
      })
  }
  private async once(
    owner: string,
    action: string,
    input: { key: string },
    run: (tx: ClientSession) => Promise<Order>,
  ) {
    const id = digest([owner, action, input.key]),
      fingerprint = digest(input)
    return this.db.transaction(async (tx) => {
      const c = this.db.scope('commerce')
      const intents = c.repo('intents', tx)
      const previous = await intents.get(id)
      if (previous) {
        if (previous.digest !== fingerprint) conflict()
        return publicOrder(requireValue(await c.repo('orders', tx).get(previous.number)))
      }
      const o = await run(tx)
      await intents.create(id, { owner, number: o.number, digest: fingerprint }, demo)
      return publicOrder(o)
    })
  }
  async place(b: Buyer, body: unknown, requestId: string) {
    const v = checkout.parse(body)
    return this.once(b.id, 'checkout', v, async (tx) => {
      const c = this.db.scope('commerce')
      const { cart } = await this.bags.read(b.id, tx)
      const q = await this.bags.quote(b, cart, tx)
      const { view, shipping } = q
      const method = requireValue(q.methods.find((m) => m.provider === v.provider))
      if (
        !shipping ||
        !view.items.length ||
        view.blocked.length ||
        view.invalidCoupon ||
        view.total <= 0 ||
        view.digest !== v.digest ||
        cart.region !== v.address.region
      )
        throw new ConflictException()
      const number = 'YE-' + token().slice(0, 18).toUpperCase()
      const cod = method.provider === 'cod'
      const o: Order = {
        number,
        created: nowPlus(0),
        status: cod ? 'Confirmed' : 'PendingPayment',
        payment: cod ? 'Pending' : 'AwaitingTransfer',
        address: v.address,
        method,
        items: view.items,
        shipping: { ...shipping },
        totals: q.totals,
        refunded: 0,
        customerId: b.id,
        guestHash: b.user ? undefined : digest(v.secret),
        adminNotes: [],
        customerNotes: [],
        demo,
        deadline: cod ? undefined : nowPlus(method.minutes),
        coupon: cart.coupon,
      }
      Reflect.deleteProperty(o.shipping, 'id')
      await this.inventory(o, cod ? 'consume' : 'reserve', tx)
      await q.consume()
      for (const i of o.items)
        await c.repo('orderItems', tx).create(
          newId(),
          {
            sku: i.sku,
            quantity: i.quantity,
            lensOptionId: i.lensId,
            lensMode: 'standard',
            unitPrice: money(i.unit),
            orderId: number,
          },
          demo,
        )
      await c.repo('payments', tx).create(
        number,
        {
          orderId: number,
          reference: number,
          status: o.payment,
          amount: money(view.total),
          provider: v.provider,
          idempotencyKey: digest([b.id, v.key]),
        },
        demo,
      )
      await this.save(o, b.id, 'placed', requestId, tx)
      await c.repo('carts', tx).put(b.id, { ownerId: b.id, lines: [], expiresAt: nowPlus(43200) }, demo)
      return o
    })
  }
  private async load(b: Buyer, v: z.infer<typeof access>, tx?: ClientSession) {
    const o = await this.db.scope('commerce').repo('orders', tx).get(v.number)
    if (!o || (o.customerId !== b.id && (!o.guestHash || !v.secret || digest(v.secret) !== o.guestHash)))
      throw new NotFoundException()
    return o
  }
  async measure(b: Buyer, body: unknown) {
    if (demo || !env.METRICS_URL || !env.METRICS_TOKEN) throw new Offline()
    const consent = validator.literal(true)
    const input = validator
      .discriminatedUnion('event', [
        access.extend({ event: validator.literal('purchase'), consent }),
        validator.strictObject({
          event: validator.enum(['view_item', 'add_to_cart', 'begin_checkout']),
          consent,
          currency: validator.literal('EGP'),
          value: validator.number().nonnegative(),
          items: validator
            .array(
              validator.strictObject({
                item_id: skuKey,
                quantity: validator.int().min(1).max(9),
                price: validator.number().nonnegative(),
              }),
            )
            .min(1)
            .max(60),
        }),
      ])
      .parse(body)
    let event: object = input
    if (input.event === 'purchase') {
      const o = await this.load(b, { number: input.number, secret: input.secret })
      if (o.demo || o.payment !== 'Approved' || ['Cancelled', 'Returned'].includes(o.status))
        throw new BadRequestException()
      const id = digest(o.number)
      if (!(await this.db.redis.set('ye:sale:' + id, 'sent', 'NX'))) return { ok: true }
      event = {
        event: 'purchase',
        transaction_id: id,
        currency: 'EGP',
        value: o.totals.total / 100,
        items: o.items.map((i) => ({ item_id: i.sku, quantity: i.quantity, price: i.unit / 100 })),
      }
    }
    const response = await fetch(env.METRICS_URL, {
      method: 'POST',
      redirect: 'error',
      signal: AbortSignal.timeout(3500),
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + env.METRICS_TOKEN },
      body: JSON.stringify({
        event,
        targets: { ga4: env.GA4_ID, meta: env.META_PIXEL_ID, tiktok: env.TIKTOK_PIXEL_ID },
      }),
    })
    if (!response.ok) throw new Offline()
    return { ok: true }
  }
  async track(b: Buyer, body: unknown) {
    return publicOrder(await this.load(b, access.parse(body)))
  }
  async request(b: Buyer, body: unknown) {
    const v = accessRequest.parse(body)
    return this.db.transaction(async (tx) => {
      const o = await this.load(b, v, tx)
      if (
        o.request ||
        (v.type === 'return'
          ? o.status !== 'Delivered'
          : !['PendingPayment', 'AwaitingVerification', 'Confirmed', 'Processing', 'Packed'].includes(
              o.status,
            ))
      )
        conflict()
      o.request = v.type
      o.customerNotes.push(v.note)
      await this.save(o, b.id, 'request-' + v.type, newId(), tx)
      return publicOrder(o)
    })
  }
  async submit(b: Buyer, body: unknown, requestId: string) {
    const v = transfer.parse(body)
    await this.load(b, v)
    const jpeg = v.image ? await sanitize(v.image) : undefined
    return this.once(b.id, 'transfer', v, async (tx) => {
      const c = this.db.scope('commerce'),
        o = await this.load(b, v, tx)
      if (o.status !== 'PendingPayment' || !o.deadline || Date.parse(o.deadline) <= Date.now())
        conflict()
      if ((o.method.proof === 'required' && !jpeg) || (o.method.proof === 'disabled' && jpeg))
        throw new BadRequestException()
      const payments = c.repo('payments', tx),
        pay = requireValue(await payments.get(o.number))
      await payments.put(o.number, {
        ...pay,
        reference: digest([pay.provider, v.reference]),
        transaction: v.reference,
      })
      if (jpeg) {
        const id = newId()
        await c.repo('receipts', tx).create(id, { jpeg }, demo)
        await c
          .repo('paymentProofs', tx)
          .create(o.number, { paymentId: o.number, privateAssetId: id, review: 'pending' }, demo)
      }
      o.payment = 'UnderReview'
      o.status = 'AwaitingVerification'
      await this.save(o, b.id, 'submitted', requestId, tx)
      return o
    })
  }

  async list(customer: string | undefined, page: number, review = false, inbox = false) {
    const c = this.db.scope('commerce')
    const orders = await c
      .repo('orders')
      .find(
        customer ? { 'data.customerId': customer } : inbox ? { 'data.payment': 'UnderReview' } : {},
        20,
        (page - 1) * 20,
        {
          'data.created': -1,
          _id: 1,
        },
      )
    if (customer) return orders.map(({ value }) => publicOrder(value))
    return Promise.all(
      orders.map(async ({ value: o }) => ({
        ...publicOrder(o),
        history: o.history,
        adminNotes: o.adminNotes,
        customerNotes: o.customerNotes,
        transaction: review ? (await c.repo('payments').get(o.number))?.transaction : undefined,
        proof: review && !!(await c.repo('paymentProofs').get(o.number)),
      })),
    )
  }
  async command(number: string, actor: string, sid: string, input: Change, requestId: string) {
    const c = this.db.scope('commerce')
    key.parse(number)
    if (input.action === 'proof') {
      const proof = requireValue(await c.repo('paymentProofs').get(number)),
        ticket = token()
      await this.db.redis.set('ye:proof:' + digest([ticket, sid]), proof.privateAssetId, 'EX', 60)
      await this.db.audit(actor, 'proof-read', number, requestId)
      return { path: '/admin/proof?ticket=' + ticket }
    }
    return this.once(actor, 'manage', { ...input, number } as Change, async (tx) => {
      const o = requireValue(await c.repo('orders', tx).get(number))
      const action = input.action
      if (action === 'proof') throw new BadRequestException()
      if (['approve', 'reject'].includes(action) && !input.note) throw new BadRequestException()
      if (input.note) o.adminNotes.push(input.note)
      switch (action) {
        case 'approve':
        case 'reject': {
          if (o.payment !== 'UnderReview' || o.status !== 'AwaitingVerification') conflict()
          const ok = action === 'approve'
          await this.inventory(o, ok ? 'consume' : 'release', tx)
          const repo = c.repo('paymentProofs', tx),
            proof = await repo.get(number)
          if (proof) await repo.put(number, { ...proof, review: ok ? 'approved' : 'rejected' })
          o.payment = ok ? 'Approved' : 'Rejected'
          o.status = ok ? 'Confirmed' : 'Cancelled'
          break
        }
        case 'cancel':
        case 'return': {
          if (
            action === 'return'
              ? o.status !== 'Delivered'
              : !['PendingPayment', 'Confirmed', 'Processing', 'Packed'].includes(o.status)
          )
            conflict()
          await this.inventory(o, waiting(o) ? 'release' : 'restore', tx)
          if (o.payment === 'AwaitingTransfer') o.payment = 'Expired'
          o.status = action === 'return' ? 'Returned' : 'Cancelled'
          delete o.request
          break
        }
        case 'collect':
          if (o.status !== 'Delivered' || o.payment !== 'Pending' || o.method.provider !== 'cod')
            conflict()
          o.payment = 'Approved'
          break
        case 'refund': {
          const amount = requireValue(input.amount)
          if (
            !input.note ||
            !['Approved', 'PartiallyRefunded'].includes(o.payment) ||
            !['Returned', 'Cancelled', 'Delivered'].includes(o.status) ||
            amount > o.totals.total - o.refunded
          )
            conflict()
          await c.repo('refunds', tx).create(
            newId(),
            {
              paymentId: number,
              idempotencyKey: digest([actor, input.key]),
              amount: money(amount),
              status: 'completed',
            },
            demo,
          )
          o.refunded += amount
          if (o.refunded === o.totals.total) {
            o.status = 'Refunded'
            o.payment = 'Refunded'
          } else o.payment = 'PartiallyRefunded'
          break
        }
        case 'note':
          if (!input.note) throw new BadRequestException()
          break
        default: {
          const flow = {
            process: ['Confirmed', 'Processing'],
            pack: ['Processing', 'Packed'],
            ship: ['Packed', 'Shipped'],
            deliver: ['Shipped', 'Delivered'],
          } as const
          const [from, to] = flow[action]
          if (o.status !== from) conflict()
          o.status = to
        }
      }
      ;(o.history ??= []).push({
        actor,
        action,
        at: new Date().toISOString(),
        status: o.status,
        payment: o.payment,
        amount: input.amount,
        reason: input.note,
      })
      await this.save(o, actor, action, requestId, tx)
      return o
    })
  }
  async proof(sid: string, ticket: string) {
    const id = await this.db.redis.getdel('ye:proof:' + digest([ticket, sid]))
    if (!id) throw new NotFoundException()
    const value = await this.db.scope('commerce').repo('receipts').get(id)
    if (!value) throw new NotFoundException()
    return Buffer.from(value.jpeg, 'base64')
  }
}
