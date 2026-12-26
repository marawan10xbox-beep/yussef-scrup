import { operationalSettings, mediaInfo } from '@ye/contracts'
import {
  cart,
  governorate,
  rate,
  orderView,
  payStatus,
  method,
  offer,
  couponCode,
  address,
} from '@ye/contracts'
export { calculate } from './pricing'
import { z } from 'zod'
import { key, localized, text, money, timestamp, href, picture, locale } from '@ye/shared'
import { link, productBase, page, section } from '@ye/contracts'
import { theme } from '@ye/design-tokens'
const obj = z.strictObject,
  keys = z.array(key).max(100),
  count = z.int().nonnegative(),
  qty = count.positive()
const named = { slug: key, name: localized },
  country = z.string().regex(/^[A-Z]{2}$/)
const mm = z.number().positive().max(250)
const dimensions = obj({
  lensWidth: mm,
  bridge: mm,
  temple: mm,
  lensHeight: mm.optional(),
  frameWidth: mm.optional(),
})
const line = obj({
  sku: key,
  quantity: qty,
  lensOptionId: key.optional(),
  lensMode: z.enum(['standard', 'prescription-later']).default('standard'),
})
const period = { start: timestamp, end: timestamp }
const ordered = (v: { start: string; end: string }) => Date.parse(v.start) < Date.parse(v.end)

const status = z.enum(['pending', 'completed', 'failed'])
const identity = {
  users: obj({
    email: z.email().toLowerCase(),
    passwordHash: z.string().startsWith('$argon2id$'),
    enabled: z.boolean(),
  }),
  customers: obj({
    userId: key,
    name: text,
    phone: z
      .string()
      .regex(/^\+20\d{10}$/)
      .optional(),
    addresses: z.array(address).max(10).optional(),
    epoch: count.optional(),
    locale,
  }),
  invitations: obj({ email: z.email(), role: key, expiresAt: timestamp, used: z.boolean() }),
  admins: obj({ epoch: count.optional(), otp: text.optional(), userId: key, roles: keys.min(1) }),
  roles: obj({ code: key, permissions: keys }),
  permissions: obj({ code: key, label: text }),
}
const catalog = {
  products: productBase
    .extend({
      cost: money.optional(),
      publishAt: timestamp.optional(),
      archived: z.boolean().optional(),
      brandId: key,
      manufacturedIn: country.optional(),
      collectionIds: keys,
      attributeIds: keys,
      gender: z.enum(['unisex', 'men', 'women', 'kids']),
      active: z.boolean(),
      rank: count,
    })
    .strict(),
  variants: obj({
    cost: money.optional(),
    productId: key,
    sku: key,
    color: localized,
    swatch: z
      .string()
      .regex(/^#[a-fA-F0-9]{6}$/)
      .optional(),
    size: key,
    measurementsId: key,
    lensIds: keys,
    price: money,
    images: z.array(picture).min(1),
    video: picture.optional(),
    glb: picture.optional(),
  }),
  categories: obj({ ...named, parentId: key.optional() }),
  brands: obj({ ...named, origin: country.optional() }),
  collections: obj(named),
  materials: obj(named),
  shapes: obj(named),
  colors: obj({ ...named, swatch: z.string().regex(/^#[a-f0-9]{6}$/i) }),
  attributes: obj({ ...named, values: z.array(localized).min(1) }),
  measurements: dimensions,
  lensOptions: obj({
    ...named,
    kind: z.enum(['sun', 'clear', 'polarized', 'photochromic', 'prescription-later']),
    surcharge: money,
  }),
  inventory: obj({ sku: key, onHand: count, reserved: count }).refine((v) => v.reserved <= v.onHand),
  reservations: obj({
    sku: key,
    cartId: key,
    orderId: key,
    quantity: qty,
    expiresAt: timestamp,
    status: z.enum(['held', 'released', 'consumed']),
  }),
  reviews: obj({
    customerId: key,
    productId: key,
    rating: qty.max(5),
    body: text,
    approved: z.boolean(),
  }),
}
const commerce = {
  carts: cart,
  wishlists: obj({ customerId: key, productIds: keys }),
  orders: orderView.extend({
    customerId: key,
    guestHash: z.string().optional(),
    history: z
      .array(
        obj({
          actor: key,
          at: timestamp,
          action: key,
          payment: payStatus,
          status: orderView.shape.status,
          reason: text.optional(),
          amount: count.optional(),
        }),
      )
      .optional(),
    adminNotes: z.array(text),
    customerNotes: z.array(text),
    coupon: couponCode.optional(),
  }),
  methods: method,
  intents: obj({ owner: key, digest: key, number: key }),
  redemptions: obj({ count, subject: key }),
  receipts: obj({ jpeg: z.base64().max(6500000) }),
  tickets: obj({ customerId: key, body: text, status: z.enum(['open', 'closed']) }),
  orderItems: line.extend({ orderId: key, unitPrice: money }),
  payments: obj({
    orderId: key,
    provider: key,
    reference: key,
    idempotencyKey: key,
    amount: money,
    status: payStatus,
    transaction: z.string().optional(),
  }),
  paymentProofs: obj({
    paymentId: key,
    privateAssetId: key,
    review: z.enum(['pending', 'approved', 'rejected']),
  }),
  refunds: obj({ paymentId: key, idempotencyKey: key, amount: money, status }),
  shippingZones: obj({ ...named, governorates: z.array(governorate).min(1) }),
  shippingRates: rate,
  coupons: obj({
    code: couponCode,
    offerId: key,
    maxUses: qty.optional(),
    perCustomer: qty.optional(),
    enabled: z.boolean(),
    ...period,
  }).refine(ordered),
  promotions: offer,
  campaigns: obj({
    ...named,
    enabled: z.boolean(),
    kind: z.enum(['flash', 'ramadan', 'eid', 'standard']),
    ...period,
  }).refine(ordered),
}
const content = {
  business: operationalSettings,
  files: obj({
    objectHash: z
      .string()
      .regex(/^[a-f0-9]{64}$/)
      .optional(),
    mime: text,
    body: z.base64(),
    small: z.base64().optional(),
  }),
  media: obj({
    ...mediaInfo.partial().shape,
    width: count.optional(),
    height: count.optional(),
    storageKey: key,
    url: picture.optional(),
    kind: z.enum(['image', 'video', 'glb', 'proof']),
    visibility: z.enum(['private', 'public']),
    alt: localized,
  }).refine((m) => m.kind !== 'proof' || m.visibility === 'private'),
  pages: obj({
    scheduled: obj({ at: timestamp, actor: key, content: page }).optional(),
    slug: key,
    revision: count,
    draft: page,
    published: page.optional(),
  }),
  pageSections: obj({ pageId: key, state: z.enum(['draft', 'published']), section }),
  menus: obj({ slot: key, items: z.array(link) }),
  themes: obj({ name: text, tokens: theme }),
  cardTemplates: obj({
    ...named,
    ratio: z.enum(['square', 'landscape']),
    showPrice: z.boolean(),
    showColors: z.boolean(),
  }),
  settings: obj({ themeId: key, cardTemplateId: key, defaultLocale: locale, siteName: localized }),
  announcements: obj({ label: localized, href, ...period }).refine(ordered),
  redirects: obj({
    from: href.refine((s) => s.startsWith('/')),
    to: href,
    status: z.union([z.literal(301), z.literal(302)]),
  }),
  seo: obj({
    pageId: key,
    title: localized,
    description: localized,
    canonical: href,
    noIndex: z.boolean(),
  }),
  revisions: obj({ pageId: key, revision: count, content: page, actorId: key }),
}
const operations = {
  notifications: obj({
    userId: key,
    channel: z.enum(['email', 'sms']),
    templateId: key,
    number: key.optional(),
    status,
  }),
  auditLogs: obj({ actorId: key, action: key, target: key, requestId: key }),
}
export const schemas = { ...identity, ...catalog, ...commerce, ...content, ...operations }
export type Entity = keyof typeof schemas
export type Data<K extends Entity> = z.output<(typeof schemas)[K]>
export const domains = { identity, catalog, commerce, content, operations }
export type Domain = keyof typeof domains
export type Member<D extends Domain> = keyof (typeof domains)[D] & Entity

// Pure domain policies can be used without Nest, MongoDB or Redis.
export function boundary<D extends Domain>(domain: D) {
  function check<K extends Member<D>>(name: K) {
    if (!Object.hasOwn(domains[domain], name)) throw Error('Entity outside ' + domain)
    return name
  }
  return {
    check,
    validate<K extends Member<D>>(name: K, raw: unknown): Data<K> {
      return schemas[check(name)].parse(raw) as Data<K>
    },
  }
}

export const indexes: Record<Entity, string[]> = {
  users: ['!email'],
  customers: ['!userId'],
  invitations: ['expiresAt'],
  business: [],
  files: [],
  admins: ['!userId'],
  roles: ['!code'],
  permissions: ['!code'],
  products: [
    '!slug',
    'active category rank',
    'active category price.minor',
    'brandId',
    'active rank',
    'active price.minor',
    'active gender',
    'active shape.en',
    'active material.en',
    'collectionIds',
  ],
  variants: ['!sku', 'productId color.en size', 'color.en productId'],
  categories: ['!slug'],
  brands: ['!slug'],
  collections: ['!slug'],
  materials: ['!slug'],
  shapes: ['!slug'],
  colors: ['!slug'],
  attributes: ['!slug'],
  measurements: ['lensWidth bridge'],
  lensOptions: ['!slug'],
  inventory: ['!sku'],
  reservations: ['status expiresAt', 'cartId sku'],
  reviews: ['!productId customerId'],
  intents: ['owner'],
  redemptions: ['subject'],
  receipts: [],
  tickets: ['customerId status'],
  methods: ['!provider'],
  carts: ['!ownerId', 'expiresAt'],
  wishlists: ['!customerId'],
  orders: [
    'created',
    'payment created',
    '!number',
    'customerId status',
    'status deadline',
    'customerId created',
  ],
  orderItems: ['orderId sku'],
  payments: ['!idempotencyKey', '!provider reference', 'orderId'],
  paymentProofs: ['paymentId'],
  refunds: ['!idempotencyKey', 'paymentId'],
  shippingZones: ['!slug'],
  shippingRates: ['zoneId'],
  coupons: ['!code'],
  promotions: ['!id', 'start end'],
  campaigns: ['!slug', 'start end'],
  media: ['!storageKey'],
  pages: ['!slug'],
  pageSections: ['!pageId state section.id'],
  menus: ['!slot'],
  themes: ['!name'],
  cardTemplates: ['!slug'],
  settings: ['themeId'],
  announcements: ['start end'],
  redirects: ['!from'],
  seo: ['!pageId'],
  revisions: ['!pageId revision'],
  notifications: ['userId status', 'status'],
  auditLogs: ['actorId action', 'requestId'],
}
export interface Repository<K extends Entity> {
  get(id: string): Promise<Data<K> | null>
  create(id: string, value: Data<K>): Promise<void>
  archive(id: string): Promise<boolean>
}
export interface StorageProvider {
  putPrivate(key: string, bytes: Uint8Array): Promise<string>
  signedRead(key: string, ttlSeconds: number): Promise<URL>
}
export interface NotificationProvider {
  send(job: Data<'notifications'>): Promise<string>
}
export interface PaymentProvider {
  authorize(
    intent: Data<'payments'>,
  ): Promise<{ reference: string; status: 'pending' | 'completed' | 'failed' }>
  refund(intent: Data<'refunds'>): Promise<string>
}
