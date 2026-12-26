import { z } from 'zod'
import { key, localized, text, picture, timestamp, money } from '@ye/shared'
const obj = z.strictObject,
  ids = z.array(key).max(100),
  minor = z.int().nonnegative().max(1e12)
export const mobile = z
  .string()
  .max(32)
  .transform((x) =>
    x
      .replace(/[٠-٩۰-۹]/g, (d) => String(d.charCodeAt(0) & 15))
      .replace(/[\s()-]/g, '')
      .replace(/^(?:\+?20|0020|0)?(?=1)/, '+20'),
  )
  .pipe(z.string().regex(/^\+201[0125]\d{8}$/))
export const regions = {
  cairo: ['القاهرة', 'Cairo'],
  giza: ['الجيزة', 'Giza'],
  alexandria: ['الإسكندرية', 'Alexandria'],
  dakahlia: ['الدقهلية', 'Dakahlia'],
  sharqia: ['الشرقية', 'Sharqia'],
  qalyubia: ['القليوبية', 'Qalyubia'],
  beheira: ['البحيرة', 'Beheira'],
  gharbia: ['الغربية', 'Gharbia'],
  monufia: ['المنوفية', 'Monufia'],
  kafr_el_sheikh: ['كفر الشيخ', 'Kafr El Sheikh'],
  fayoum: ['الفيوم', 'Fayoum'],
  beni_suef: ['بني سويف', 'Beni Suef'],
  minya: ['المنيا', 'Minya'],
  asyut: ['أسيوط', 'Asyut'],
  sohag: ['سوهاج', 'Sohag'],
  qena: ['قنا', 'Qena'],
  luxor: ['الأقصر', 'Luxor'],
  aswan: ['أسوان', 'Aswan'],
  damietta: ['دمياط', 'Damietta'],
  port_said: ['بورسعيد', 'Port Said'],
  ismailia: ['الإسماعيلية', 'Ismailia'],
  suez: ['السويس', 'Suez'],
  red_sea: ['البحر الأحمر', 'Red Sea'],
  new_valley: ['الوادي الجديد', 'New Valley'],
  matrouh: ['مطروح', 'Matrouh'],
  north_sinai: ['شمال سيناء', 'North Sinai'],
  south_sinai: ['جنوب سيناء', 'South Sinai'],
} as const
export const governorate = z.enum(Object.keys(regions) as (keyof typeof regions)[])
const short = text.max(160)
export const address = obj({
  name: short.min(2),
  phone: mobile,
  secondary: mobile.optional(),
  email: z.email().max(254).optional(),
  region: governorate,
  city: short,
  street: short,
  building: short,
  floor: short.optional(),
  apartment: short.optional(),
  landmark: short.optional(),
  notes: text.max(500).optional(),
})
export const provider = z.enum(['vodafone', 'instapay', 'cod'])
export const method = obj({
  provider,
  enabled: z.boolean(),
  recipient: short.optional(),
  destination: z
    .string()
    .trim()
    .regex(/^[a-zA-Z0-9_.+@-]{3,120}$/)
    .optional(),
  instructions: localized.optional(),
  qr: picture
    .refine((v) => /^\/library\/[a-f0-9-]{36}$/.test(v) || /^\/[a-z0-9/_-]+\.(png|webp|jpg)$/i.test(v))
    .optional(),
  minutes: z.int().min(5).max(4320).default(60),
  proof: z.enum(['optional', 'required', 'disabled']).default('required'),
}).refine((v) => {
  if (v.provider === 'cod') return !v.destination && !v.qr
  if (!v.destination) return !v.enabled
  if (v.enabled && (!v.recipient || !v.instructions)) return false
  if (v.destination.replace(/\D/g, '').includes('1007115292')) return false
  return (
    mobile.safeParse(v.destination).success ||
    (v.provider === 'instapay' && /^[a-z0-9_.-]+@[a-z0-9.-]+$/i.test(v.destination))
  )
})
export const rate = obj({
  zoneId: key,
  service: localized,
  cost: money,
  days: z.int().positive().max(90),
  minDays: z.int().positive().default(1),
  freeAt: minor.optional(),
  enabled: z.boolean().default(true),
}).refine((r) => r.days >= r.minDays)
export const offer = obj({
  id: key,
  name: localized,
  kind: z.enum(['percent', 'fixed', 'bogo', 'second', 'bundle', 'shipping']),
  value: minor.default(0),
  group: z.int().min(2).max(50).default(2),
  minimum: minor.default(0),
  brands: ids.default([]),
  products: ids.default([]),
  collections: ids.optional(),
  categories: ids.default([]),
  exclude: ids.default([]),
  first: z.boolean().default(false),
  stack: z.boolean().default(false),
  priority: z.int().default(0),
  enabled: z.boolean(),
  start: timestamp,
  end: timestamp,
  maxUses: z.int().positive().optional(),
  perCustomer: z.int().positive().optional(),
  campaign: key.optional(),
  couponOnly: z.boolean().default(false),
}).refine(
  (o) =>
    Date.parse(o.start) < Date.parse(o.end) &&
    (['bogo', 'shipping'].includes(o.kind) || o.value > 0) &&
    (!['second', 'percent'].includes(o.kind) || o.value <= 100),
)
export type Offer = z.infer<typeof offer>
export const couponCode = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z0-9_-]{2,36}$/)
export const totals = obj({
  subtotal: minor,
  shipping: minor,
  total: minor,
  taxIncluded: minor.optional(),
  discounts: z.array(
    obj({ campaign: key.optional(), id: key, name: localized, amount: minor, kind: offer.shape.kind }),
  ),
})
export const orderStatus = z.enum([
  'PendingPayment',
  'AwaitingVerification',
  'Confirmed',
  'Processing',
  'Packed',
  'Shipped',
  'Delivered',
  'Cancelled',
  'Returned',
  'Refunded',
])
export const payStatus = z.enum([
  'Pending',
  'AwaitingTransfer',
  'UnderReview',
  'Approved',
  'Rejected',
  'Expired',
  'Refunded',
  'PartiallyRefunded',
])
export const hash = z.string().regex(/^[0-9a-f]{64}$/)
export const checkout = obj({ key: z.uuid(), secret: hash, address, provider, digest: hash })
export const access = obj({ number: key, secret: hash.optional() })
export const transfer = access.extend({
  key: z.uuid(),
  reference: z
    .string()
    .trim()
    .toUpperCase()
    .regex(/^[A-Z0-9_-]{4,80}$/),
  image: z.base64().max(4194304).min(4).optional(),
})
export const orderAction = obj({
  key: z.uuid(),
  action: z.enum([
    'approve',
    'reject',
    'proof',
    'process',
    'pack',
    'ship',
    'deliver',
    'collect',
    'cancel',
    'return',
    'refund',
    'note',
  ]),
  amount: minor.positive().optional(),
  note: text.optional(),
})
export const cartAction = z.union([
  obj({ sku: key, by: z.int().min(-9).max(9), lens: key.optional() }),
  obj({ save: key, lens: key.optional() }),
  obj({ wish: key }),
  obj({ coupon: couponCode.or(z.literal('')) }),
  obj({ region: governorate, rateId: key.optional() }),
])
export const itemSnapshot = obj({
  sku: key,
  quantity: z.int().positive(),
  name: localized,
  productId: key,
  collectionIds: ids.optional(),
  brandId: key,
  category: key,
  color: localized,
  size: key,
  lens: localized.optional(),
  lensId: key.optional(),
  unit: minor,
  image: picture,
})
export const orderView = obj({
  number: key,
  status: orderStatus,
  payment: payStatus,
  items: z.array(itemSnapshot),
  totals,
  shipping: rate,
  address,
  method,
  created: timestamp,
  deadline: timestamp.optional(),
  refunded: minor,
  request: z.enum(['cancel', 'return']).optional(),
  demo: z.boolean(),
})
export type OrderView = z.infer<typeof orderView>
export const cart = obj({
  ownerId: key,
  lines: z.array(obj({ sku: key, quantity: z.int().min(1).max(9), lens: key.optional() })).max(60),
  expiresAt: timestamp,
  coupon: couponCode.optional(),
  region: governorate.optional(),
  rateId: key.optional(),
})
export const profile = obj({
  name: short,
  phone: mobile.optional(),
  addresses: z.array(address).max(10),
})
export const cartView = cart.omit({ ownerId: true, expiresAt: true })
export const shopper = obj({
  csrf: hash,
  profile: profile.extend({ email: z.email() }).optional(),
  resetAvailable: z.boolean(),
  cart: cartView,
  saved: ids,
  quote: totals.extend({
    items: z.array(itemSnapshot),
    digest: hash,
    blocked: ids,
    rates: z.array(rate.safeExtend({ id: key })),
    rateId: key.optional(),
    methods: z.array(provider),
    invalidCoupon: z.boolean(),
  }),
})
export type Shopper = z.infer<typeof shopper>
