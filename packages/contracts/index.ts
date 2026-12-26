import { siteDesign } from './studio'
export * from './studio'
import { z } from 'zod'
import { text, key, locale, localized, href, picture, timestamp, money, type Locale } from '@ye/shared'
import { theme } from '@ye/design-tokens'
export const link = z.strictObject({ label: localized, href })
export const heroTagline = 'النضاره كما يجب ان تكون'
// Preserve published revisions and user-authored copy in older demo stores.
export function heroTitle(title: string, demo: boolean) {
  return demo && title === 'النضارة كمان يجب ان تكون' ? heroTagline : title
}
const links = z.array(link).max(24)
const slide = z.strictObject({
  title: localized,
  action: link,
  image: picture,
  alt: localized,
  productSlug: key.optional(),
  focus: z.int().min(0).max(100).optional(),
})
const style = z.strictObject({
  tone: z.enum(['paper', 'surface', 'ink']).optional(),
  spacing: z.enum(['tight', 'normal', 'airy']).optional(),
  align: z.enum(['start', 'center']).optional(),
})
const base = z.strictObject({
  id: key,
  nickname: text.max(80).optional(),
  version: z.literal(1),
  enabled: z.boolean().default(false),
  order: z.int().nonnegative(),
  title: localized,
  style: style.default({}),
  mobile: style.default({}),
  locales: z.array(locale).min(1).default(['ar', 'en']),
  start: timestamp.optional(),
  end: timestamp.optional(),
})
function define<T extends string, P extends z.ZodRawShape>(type: T, props: P) {
  return base.extend({ type: z.literal(type), props: z.strictObject(props) })
}
const groups = { links }
export const registry = [
  define('hero', {
    cinematic: z.boolean().optional(),
    primary: localized.optional(),
    slides: z.array(slide).min(1).max(5),
  }),
  define('announcement', {
    messages: z.array(localized).max(8).optional(),
    until: timestamp.optional(),
    ramadan: z.boolean().optional(),
    link: link.optional(),
  }),
  define('featured', { limit: z.int().min(1).max(24), slugs: z.array(key).max(24).default([]) }),
  define('collections', groups),
  define('brands', groups),
  define('editorial', { image: picture, alt: localized, action: link }),
  define('countdown', { until: timestamp }),
  define('categories', { ...groups, images: z.array(picture).max(24).optional() }),
  define('character', { image: picture, alt: localized, effect: z.enum(['float', 'still']) }),
  define('testimonials', { verified: z.boolean().optional(), quotes: z.array(localized).max(12) }),
  define('faq', { items: z.array(z.strictObject({ question: localized, answer: localized })).max(24) }),
  define('newsletter', { action: link }),
  define('footer', { ...groups, social: links.optional(), newsletter: link.optional() }),
  define('rich', {
    blocks: z
      .array(z.strictObject({ kind: z.enum(['paragraph', 'strong', 'emphasis']), text: localized }))
      .max(40),
  }),
  define('shapes', {}),
  define('quiz', { button: localized }),
  define('campaign', { action: link, ramadan: z.boolean(), until: timestamp.optional() }),
  define('services', {
    items: z.array(z.strictObject({ text: localized, verified: z.boolean() })).max(10),
  }),
] as const
export const section = z
  .discriminatedUnion('type', registry)
  .refine((s) => !s.start || !s.end || Date.parse(s.start) < Date.parse(s.end))
export type Section = z.infer<typeof section>
export const sections = z
  .array(section)
  .max(50)
  .refine((list) => new Set(list.map((s) => s.id)).size === list.length, 'Duplicate id')
export function visible(list: Section[], lang: Locale, now: number) {
  return list
    .filter(
      (s) =>
        s.enabled &&
        s.locales.includes(lang) &&
        (!s.start || Date.parse(s.start) <= now) &&
        (!s.end || Date.parse(s.end) > now),
    )
    .sort((a, b) => a.order - b.order)
}
export function defaults(): Section[] {
  const title = { ar: 'يــوســف', en: 'Youssef Eyewear' }
  const action = { label: title, href: '#main' },
    image = '/mark.svg',
    alt = title
  const props = {
    hero: { slides: [{ title, action, image, alt }] },
    announcement: {},
    shapes: {},
    quiz: { button: title },
    campaign: { action, ramadan: false },
    services: { items: [] },
    featured: { limit: 4 },
    collections: { links: [] },
    brands: { links: [] },
    editorial: { action, image, alt },
    countdown: { until: '2000-01-01T00:00:00.000Z' },
    categories: { links: [] },
    character: { image, alt, effect: 'still' },
    testimonials: { quotes: [] },
    faq: { items: [] },
    newsletter: { action },
    footer: { links: [] },
    rich: { blocks: [] },
  }
  return registry.map((schema, order) => {
    const type = schema.shape.type.value
    return section.parse({ id: type, type, order, version: 1, title, props: props[type] })
  })
}
export const page = z.strictObject({
  sections,
  site: siteDesign.optional(),
  theme,
  menu: links,
  whatsapp: z
    .string()
    .regex(/^201[0125][0-9]{8}$/)
    .optional(),
})
export const snapshot = z.strictObject({
  revision: z.int().nonnegative(),
  content: page,
  demo: z.boolean(),
})
export const publishedSnapshot = snapshot.extend({ nextStart: timestamp.optional() })
export type Snapshot = z.infer<typeof snapshot>
export const category = key
export const productBase = z.object({
  slug: key,
  name: localized,
  category,
  price: money,
  image: picture,
  shape: localized,
  material: localized,
  demo: z.boolean(),
  description: localized.optional(),
  seoTitle: localized.optional(),
  seoDescription: localized.optional(),
  related: z.array(key).max(20).optional(),
  manufacturedIn: z
    .string()
    .regex(/^[A-Z]{2}$/)
    .optional(),
  compareAt: money.optional(),
  badge: localized.optional(),
})
export const variant = z.object({
  sku: key,
  color: localized,
  size: key,
  swatch: z
    .string()
    .regex(/^#[a-fA-F0-9]{6}$/)
    .optional(),
  price: money,
  images: z.array(picture).min(1),
  available: z.boolean(),
  glb: picture.optional(),
  video: picture.optional(),
  lenses: z.array(z.object({ id: key, name: localized, surcharge: money })).optional(),
  dimensions: z
    .object({
      lensWidth: z.number().positive(),
      bridge: z.number().positive(),
      temple: z.number().positive(),
    })
    .optional(),
})
export const product = productBase.extend({
  gender: z.enum(['men', 'women', 'kids', 'unisex']),
  brand: z.strictObject({ slug: key, name: localized }).optional(),
  collections: z.array(key),
  variants: z.array(variant),
})
export type Variant = z.infer<typeof variant>
export type Product = z.infer<typeof product>
export const catalog = z.strictObject({
  items: z.array(product),
  total: z.int(),
  page: z.int(),
  limit: z.int(),
})
export const query = z.strictObject({
  page: z.coerce.number().int().min(1).max(10000).default(1),
  limit: z.coerce.number().int().min(1).max(48).default(24),
  category: category.optional(),
  q: z.string().trim().max(100).optional(),
  shape: text.max(100).optional(),
  material: text.max(100).optional(),
  color: text.max(100).optional(),
  brand: key.optional(),
  collection: key.optional(),
  gender: z.enum(['men', 'women', 'kids', 'unisex']).optional(),
  min: z.coerce.number().nonnegative().max(1e10).optional(),
  max: z.coerce.number().nonnegative().max(1e10).optional(),
  sale: z.literal('true').optional(),
  related: key.optional(),
  slug: key.optional(),
  slugs: z
    .string()
    .max(9800)
    .transform((s) => s.split(','))
    .pipe(z.array(key).max(100))
    .optional(),
  sort: z.enum(['editorial', 'price', '-price']).default('editorial'),
})
export const credentials = z.strictObject({
  otp: z
    .string()
    .regex(/^\d{6}$/)
    .optional(),
  email: z.email().max(254).toLowerCase(),
  password: z.string().min(12).max(128),
})
export const session = z.strictObject({
  csrf: z.string().length(64),
  email: z.email(),
  permissions: z.array(key),
  mfa: z.boolean().optional(),
  demo: z.boolean().optional(),
})
export * from './commerce'
export const facets = z.object({
  materials: z.array(text),
  shapes: z.array(text),
  colors: z.array(text),
  brands: z.array(z.object({ slug: key, name: localized })),
  categories: z.array(key),
  collections: z.array(key),
})
export const shapes = ['Round', 'Square', 'Aviator', 'Cat eye', 'Rectangular', 'Oval', 'Geometric']
export const styles = ['Bold', 'Classic', 'Minimal']
export const faces = ['Round', 'Square', 'Oval', 'Heart']
export const colors = ['Black', 'Gold', 'Honey', 'Crystal', 'Red', 'Amber', 'Silver', 'Navy']
export const budgets = ['Under EGP 2,500', 'EGP 2,500 or more']
export const uses = ['Sun', 'Optical']
export const answers = [faces, styles, colors, budgets, uses]
export const preferences: Record<string, string[]> = {
  Round: ['Square', 'Rectangular', 'Geometric'],
  Square: ['Round', 'Oval', 'Aviator'],
  Oval: shapes,
  Heart: ['Cat eye', 'Round', 'Aviator'],
  Bold: ['Rectangular', 'Square', 'Cat eye'],
  Classic: ['Aviator', 'Round'],
  Minimal: ['Geometric', 'Oval'],
}
export function recommend(products: Product[], choices: string[]) {
  const [face, style, color, budget, use] = choices
  return products
    .flatMap((p) =>
      p.variants
        .filter((v) => v.available)
        .map((v) => {
          const criteria = [
            preferences[face]?.includes(p.shape.en),
            preferences[style]?.includes(p.shape.en),
            v.color.en === color,
            v.price.minor < 250000 === (budget === budgets[0]),
            p.category === use?.toLowerCase(),
          ]
          return { p, v, criteria, score: criteria.filter(Boolean).length }
        }),
    )
    .sort((a, b) => b.score - a.score || Number(b.criteria[4]) - Number(a.criteria[4]))[0]
}

export const quizInput = z.strictObject({
  face: z.enum(faces),
  style: z.enum(styles),
  color: z.enum(colors),
  budget: z.enum(budgets),
  use: z.enum(uses),
})
export const suggestion = z
  .object({ p: product, v: variant, score: z.int(), criteria: z.array(z.boolean()) })
  .nullable()
