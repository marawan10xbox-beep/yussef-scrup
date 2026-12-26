import { Inject, Injectable, ConflictException, BadRequestException } from '@nestjs/common'
import { z } from 'zod'
import { key } from '@ye/shared'
import { hash } from '@ye/contracts'
import { Store } from '../store'
import { schemas } from '../domain'
import { demo } from '../env'
import { digest, requireValue } from './cart'
const resources = z.enum([
  'products',
  'variants',
  'brands',
  'categories',
  'collections',
  'attributes',
  'materials',
  'shapes',
  'colors',
  'measurements',
  'inventory',
  'lensOptions',
  'business',
  'themes',
  'pageSections',
  'shippingZones',
  'shippingRates',
  'coupons',
  'promotions',
  'campaigns',
  'methods',
  'tickets',
])
const write = z.strictObject({ expected: hash.nullable(), value: z.unknown() })
export const permission = (kind: string) =>
  (
    ({
      methods: 'payments-manage',
      business: 'settings-write',
      themes: 'cms-publish',
      pageSections: 'cms-publish',
      tickets: 'support-write',
      shippingZones: 'commerce-write',
      shippingRates: 'commerce-write',
      coupons: 'marketing-write',
      campaigns: 'marketing-write',
      promotions: 'marketing-write',
    }) as Record<string, string>
  )[kind] ?? 'catalog-write'
export function describe(kind: string) {
  return z.toJSONSchema(schemas[resources.parse(kind)], { io: 'input', unrepresentable: 'any' })
}
type Kind = z.infer<typeof resources>
@Injectable()
export class Management {
  constructor(@Inject(Store) private db: Store) {}
  private repo(kind: Kind, tx?: import('mongoose').ClientSession) {
    if (kind === 'pageSections' || kind === 'themes' || kind === 'business')
      return this.db.scope('content').repo(kind, tx)
    if (
      kind === 'shippingRates' ||
      kind === 'shippingZones' ||
      kind === 'methods' ||
      kind === 'coupons' ||
      kind === 'promotions' ||
      kind === 'campaigns' ||
      kind === 'tickets'
    )
      return this.db.scope('commerce').repo(kind, tx)
    return this.db.scope('catalog').repo(kind, tx)
  }
  async list(kind: string, page: number, id?: string) {
    const k = resources.parse(kind)
    const rows = await this.repo(k).find(id ? { _id: key.parse(id) } : {}, 25, (page - 1) * 25)
    return rows.map(({ id, value }) => ({ id, value, expected: digest(value) }))
  }
  async edit(kind: string, id: string, body: unknown, actor: string, request: string, dry = false) {
    const k = resources.parse(kind)
    const input = write.parse(body)
    key.parse(id)
    return this.db.transaction(async (tx) => {
      const db = this.repo(k, tx)
      const old = await db.get(id)
      if ((old ? digest(old) : null) !== input.expected) throw new ConflictException()
      if (input.value === null) {
        if (['inventory', 'tickets', 'methods'].includes(k) || !old) throw new ConflictException()
        const refs: Partial<Record<Kind, [Kind, string][]>> = {
          brands: [['products', 'brandId']],
          categories: [
            ['products', 'category'],
            ['categories', 'parentId'],
          ],
          collections: [['products', 'collectionIds']],
          attributes: [['products', 'attributeIds']],
          products: [['variants', 'productId']],
          variants: [['inventory', 'sku']],
          lensOptions: [['variants', 'lensIds']],
          measurements: [['variants', 'measurementsId']],
          shippingZones: [['shippingRates', 'zoneId']],
          campaigns: [['promotions', 'campaign']],
          promotions: [['coupons', 'offerId']],
        }
        for (const [resource, field] of refs[k] ?? [])
          if ((await this.repo(resource, tx).find({ ['data.' + field]: id }, 1)).length)
            throw new ConflictException()
        if (!dry) await db.archive(id)
      } else {
        const value = schemas[k].parse(input.value)
        if (
          ('slug' in value && value.slug !== id) ||
          ('sku' in value && value.sku !== id) ||
          ('provider' in value && value.provider !== id) ||
          ('id' in value && value.id !== id) ||
          ('code' in value && value.code !== id)
        )
          throw new BadRequestException()
        const check = async (name: Kind, ref: string) => requireValue(await this.repo(name, tx).get(ref))
        if (k === 'products') {
          const p = schemas.products.parse(value)
          if (p.demo !== demo || p.price.minor > 1e10) throw new BadRequestException()
          await check('brands', p.brandId)
          await check('categories', p.category)
          for (const i of p.collectionIds) await check('collections', i)
          for (const i of p.attributeIds) await check('attributes', i)
        }
        if (k === 'variants') {
          const v = schemas.variants.parse(value)
          await check('products', v.productId)
          await check('measurements', v.measurementsId)
          for (const i of v.lensIds) await check('lensOptions', i)
          if (v.price.minor > 1e10 || (old && schemas.variants.parse(old).productId !== v.productId))
            throw new ConflictException()
        }
        if (k === 'inventory') {
          const s = schemas.inventory.parse(value)
          await check('variants', s.sku)
          if (s.reserved !== (old ? schemas.inventory.parse(old).reserved : 0))
            throw new ConflictException()
        }
        if (k === 'shippingRates')
          await check('shippingZones', schemas.shippingRates.parse(value).zoneId)
        if (k === 'coupons') {
          const r = schemas.promotions.parse(
            await check('promotions', schemas.coupons.parse(value).offerId),
          )
          if (!r.couponOnly) throw new BadRequestException()
        }
        if (k === 'promotions') {
          const r = schemas.promotions.parse(value)
          if (r.campaign) await check('campaigns', r.campaign)
        }
        if (k === 'methods') {
          const method = schemas.methods.parse(value)
          if (method.qr?.startsWith('/library/')) {
            const id = method.qr.slice(9)
            const m = this.db.scope('content').repo('media', tx)
            const record = await m.get(id)
            if (record?.kind !== 'image' || record.visibility !== 'public')
              throw new BadRequestException()
            if (!dry) await m.put(id, record)
          }
        }
        if (k === 'business' && id !== 'store') throw new BadRequestException()
        if (
          k === 'tickets' &&
          (!old || schemas.tickets.parse(old).customerId !== schemas.tickets.parse(value).customerId)
        )
          throw new BadRequestException()
        if (dry) return { id }
        if (['products', 'variants', 'pageSections', 'themes'].includes(k))
          await this.db.linkMedia(value, tx)
        if (old) await db.put(id, value as never, demo)
        else await db.create(id, value as never, demo)
      }
      if (!dry) await this.db.audit(actor, 'edit-' + k, id, request, tx)
      return { id }
    })
  }
}
