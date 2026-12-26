import { z } from 'zod'
import { key, localized, picture, text, href, timestamp } from '@ye/shared'
import { theme } from '@ye/design-tokens'
const obj = z.strictObject,
  color = z.string().regex(/^#[a-f0-9]{6}$/i),
  toggle = z.boolean().optional()
export const cardDesign = obj({
  ratio: z.enum(['landscape', 'square', 'portrait']).optional(),
  fit: z.enum(['contain', 'cover']).optional(),
  alternate: toggle,
  background: color.optional(),
  border: z.int().min(0).max(6).optional(),
  shadow: toggle,
  radius: z.int().min(0).max(40).optional(),
  align: z.enum(['start', 'center', 'end']).optional(),
  brand: toggle,
  nameFirst: toggle,
  priceBelow: toggle,
  original: toggle,
  badge: toggle,
  badgeShape: z.enum(['pill', 'square']).optional(),
  badgeColor: color.optional(),
  wishlist: toggle,
  quick: toggle,
  add: toggle,
  swatches: toggle,
  stock: toggle,
  hover: toggle,
  mobileColumns: z.int().min(1).max(2).optional(),
  columns: z.int().min(2).max(6).optional(),
})
export const motionDesign = obj({
  visible: toggle,
  character: picture.optional(),
  frame: color.optional(),
  style: z.enum(['classic', 'fine', 'bold']).optional(),
  scale: z.number().min(0.6).max(1.3).optional(),
  mobileScale: z.number().min(0.6).max(1.3).optional(),
  offset: z.int().min(-20).max(20).optional(),
  background: color.optional(),
  floating: z.array(key).max(3).optional(),
  intro: toggle,
  replay: z.enum(['session', 'always', 'manual']).optional(),
  speed: z.number().min(0.5).max(2).optional(),
  idle: toggle,
  tracking: toggle,
  scroll: toggle,
  mobile: toggle,
  reduced: toggle,
})
const dateRange = { start: timestamp, end: timestamp }
const dates = (d: { start: string; end: string }) => Date.parse(d.start) < Date.parse(d.end)
export const siteDesign = obj({
  name: localized.optional(),
  logo: picture.optional(),
  favicon: picture.optional(),
  megaImage: picture.optional(),
  aboutImage: picture.optional(),
  contact: localized.optional(),
  phone: z
    .string()
    .regex(/^\+?[0-9]{7,16}$/)
    .optional(),
  address: localized.optional(),
  hours: localized.optional(),
  about: localized.optional(),
  shipping: localized.optional(),
  returns: localized.optional(),
  privacy: localized.optional(),
  terms: localized.optional(),
  seoTitle: localized.optional(),
  seoDescription: localized.optional(),
  search: localized.optional(),
  product: localized.optional(),
  collection: localized.optional(),
  cart: localized.optional(),
  checkout: localized.optional(),
  detailLayout: z.enum(['standard', 'reverse']).optional(),
  currency: z.enum(['symbol', 'code']).optional(),
  cards: cardDesign.optional(),
  collectionCards: z
    .array(obj({ collectionId: key, design: cardDesign }))
    .max(50)
    .optional(),
  motion: motionDesign.optional(),
  seasonal: obj({ ...dateRange, theme })
    .refine(dates)
    .optional(),
  popup: obj({ ...dateRange, title: localized, label: localized, href })
    .refine(dates)
    .optional(),
})
export type Site = z.infer<typeof siteDesign>
export const grants = [
  'cms-read',
  'cms-publish',
  'catalog-write',
  'commerce-write',
  'orders-write',
  'payment-review',
  'payments-manage',
  'analytics-read',
  'staff-manage',
  'audit-read',
  'marketing-write',
  'support-write',
  'media-write',
  'settings-write',
] as const
export const roles: Record<string, (typeof grants)[number][]> = {
  owner: [...grants],
  manager: [
    'cms-read',
    'cms-publish',
    'catalog-write',
    'commerce-write',
    'orders-write',
    'analytics-read',
    'marketing-write',
    'support-write',
    'media-write',
  ],
  product: ['catalog-write', 'media-write'],
  editor: ['cms-read', 'cms-publish', 'media-write'],
  orders: ['orders-write'],
  reviewer: ['payment-review'],
  support: ['support-write'],
  marketing: ['marketing-write', 'cms-read', 'cms-publish', 'media-write', 'analytics-read'],
  analyst: ['analytics-read'],
}
export const operationalSettings = obj({
  taxIncludedPercent: z.number().min(0).max(100),
  notifications: z.boolean(),
  templates: z.array(obj({ event: key, message: localized })).max(30),
})
export const teamAction = z.discriminatedUnion('action', [
  obj({ action: z.literal('invite'), email: z.email().toLowerCase(), role: key }),
  obj({
    action: z.literal('role'),
    code: key,
    permissions: z.array(z.enum(grants)).min(1).max(grants.length),
  }),
  obj({ action: z.literal('access'), id: key, role: key, enabled: z.boolean() }),
  obj({ action: z.literal('revoke'), id: key }),
  obj({ action: z.literal('enroll') }),
  obj({ action: z.literal('verify'), code: z.string().regex(/^\d{6}$/) }),
])
export const csvCell = (input: unknown) => {
  const v = String(input ?? '')
  return (
    '"' + (/^[\s\uFEFF]*[=+@\-＝＋＠－]|^[\t\r\n]/u.test(v) ? "'" : '') + v.replaceAll('"', '""') + '"'
  )
}
export function cairo(date: string) {
  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'Africa/Cairo',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
  })
    .format(new Date(date))
    .replace(' ', 'T')
}
export function toUTC(value: string) {
  const n = Date.parse(value + 'Z')
  if (Number.isFinite(n))
    for (const offset of [2, 3]) {
      const iso = new Date(n - offset * 3600000).toISOString()
      if (cairo(iso) === value) return iso
    }
  return ''
}
export const mediaInfo = obj({
  alt: localized,
  folder: text.max(80),
  tags: z.array(text.max(50)).max(30),
})
