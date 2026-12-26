import { Controller, Get, Inject, Injectable, Req } from '@nestjs/common'
import { ApiQuery, ApiOkResponse } from '@nestjs/swagger'
import type { Request } from 'express'
import { quizInput, preferences, recommend, budgets, query, catalog, facets } from '@ye/contracts'
import { Store } from './store'
import { demo } from './env'
import { jsonSchema } from './openapi'
export const visibility = () => ({
  'data.active': true,
  'data.archived': { $ne: true },
  $or: [{ 'data.publishAt': null }, { 'data.publishAt': { $lte: new Date().toISOString() } }],
})
@Injectable()
export class CatalogService {
  constructor(@Inject(Store) private db: Store) {}
  async score(input: unknown) {
    const v = quizInput.parse(input)
    const slug = await this.db
      .scope('catalog')
      .repo('variants')
      .bestFrame(
        demo,
        preferences[v.face],
        preferences[v.style],
        v.color,
        v.budget === budgets[0],
        v.use.toLowerCase(),
      )
    if (!slug) return null
    return (
      recommend((await this.list({ slug })).items, [v.face, v.style, v.color, v.budget, v.use]) ?? null
    )
  }
  async facets() {
    const c = this.db.scope('catalog')
    const live = demo ? {} : { demo: false }
    const active = { ...live, ...visibility(), ...(demo ? {} : { 'data.demo': false }) }
    const values = (field: string) => c.repo('products').distinct('data.' + field, active)
    const [materials, shapes, colors, ids, categories, collections] = await Promise.all([
      values('material.en'),
      values('shape.en'),
      c.repo('variants').distinct('data.color.en', live),
      values('brandId'),
      values('category'),
      values('collectionIds'),
    ])
    const brands = (await c.repo('brands').find({ ...live, _id: { $in: ids } }, 10000)).map(
      (b) => b.value,
    )
    return facets.parse({ materials, shapes, colors, brands, categories, collections })
  }
  async list(input: unknown) {
    const options = query.parse(input)
    const {
      category,
      page,
      limit,
      sort,
      shape,
      material,
      gender,
      brand,
      collection,
      min,
      max,
      sale,
      related,
      slug,
      slugs,
      color,
    } = options
    const domain = this.db.scope('catalog')
    const active = demo ? {} : { demo: false }

    const filter: Record<string, unknown> = { ...visibility() }
    if (!demo) {
      filter.demo = false
      filter['data.demo'] = false
    }
    if (category) filter['data.category'] = category
    if (shape) filter['data.shape.en'] = shape
    if (material) filter['data.material.en'] = material
    if (brand) filter['data.brandId'] = brand
    if (collection) filter['data.collectionIds'] = collection
    if (gender)
      filter['data.gender'] = {
        $in: gender === 'men' || gender === 'women' ? [gender, 'unisex'] : [gender],
      }
    if (min !== undefined || max !== undefined)
      filter['data.price.minor'] = {
        ...(min !== undefined ? { $gte: Math.round(min * 100) } : {}),
        ...(max !== undefined ? { $lte: Math.round(max * 100) } : {}),
      }
    if (sale) filter.$expr = { $gt: ['$data.compareAt.minor', '$data.price.minor'] }
    if (slug) filter['data.slug'] = slug
    if (slugs) filter['data.slug'] = { $in: slugs }
    if (related) {
      const source = (await domain.repo('products').find({ ...filter, 'data.slug': related }, 1))[0]
      if (!source) return { items: [], total: 0, page, limit }
      if (source.value.related?.length) filter._id = { $in: source.value.related }
      else filter['data.category'] = source.value.category
      filter['data.slug'] = { $ne: related }
    }
    const conditions: Record<string, unknown>[] = []
    const variantIds = async (match: Record<string, unknown>) => ({
      _id: { $in: await domain.repo('variants').distinct('data.productId', { ...active, ...match }) },
    })
    if (color) conditions.push(await variantIds({ 'data.color.en': color }))
    for (const term of options.q?.replace(/[ًٌٍَُِّْـ]/g, '').split(/\s+/).filter(Boolean).slice(0, 8) ?? []) {
      const re = new RegExp(
        term
          .replace(/[.*+?^$()|[\]{}\\]/g, (char) => '\\' + char)
          .replace(/[أإآا]/g, '[أإآا]')
          .replace(/[هة]/g, '[هة]'),
        'i',
      )
      const brandIds = await domain
        .repo('brands')
        .distinct('_id', { ...active, $or: [{ 'data.name.ar': re }, { 'data.name.en': re }] })
      conditions.push({
        $or: [
          ...[
            'slug',
            'category',
            'name.ar',
            'name.en',
            'shape.ar',
            'shape.en',
            'material.ar',
            'material.en',
          ].map((k) => ({ ['data.' + k]: re })),
          { 'data.brandId': { $in: brandIds } },
          await variantIds({
            $or: [{ 'data.color.ar': re }, { 'data.color.en': re }, { 'data.sku': re }],
          }),
          ...['sun', 'optical']
            .filter((k) => re.test(k === 'sun' ? 'شمسية sunglasses' : 'طبية'))
            .map((k) => ({ 'data.category': k })),
        ],
      })
    }
    if (conditions.length) filter.$and = conditions
    const order: Record<string, 1 | -1> =
      sort === 'editorial' ? { 'data.rank': 1 } : { 'data.price.minor': sort === 'price' ? 1 : -1 }
    const { items, total } = await this.db
      .scope('catalog')
      .repo('products')
      .list(filter, { ...order, _id: 1 }, (page - 1) * limit, limit)
    const scope = this.db.scope('catalog')
    const [brands, variants] = await Promise.all([
      scope.repo('brands').related(
        '_id',
        items.map((i) => i.value.brandId),
        demo,
      ),
      scope.repo('variants').related(
        'data.productId',
        items.map((i) => i.id),
        demo,
      ),
    ])
    const [stock, measurements] = await Promise.all([
      scope.repo('inventory').related(
        'data.sku',
        variants.map((v) => v.value.sku),
        demo,
      ),
      scope.repo('measurements').related(
        '_id',
        variants.map((v) => v.value.measurementsId),
        demo,
      ),
    ])
    const lenses = await scope.repo('lensOptions').related(
      '_id',
      variants.flatMap((v) => v.value.lensIds),
      demo,
    )
    const available = new Map(stock.map(({ value: v }) => [v.sku, v.onHand > v.reserved]))
    const sizes = new Map(measurements.map((m) => [m.id, m.value]))
    return catalog.parse({
      items: items.map(({ id, value }) => {
        const brand = brands.find((b) => b.id === value.brandId)?.value
        return {
          ...value,
          brand: brand && { name: brand.name, slug: brand.slug },
          collections: value.collectionIds,
          variants: variants
            .filter((v) => v.value.productId === id)
            .map(({ value: v }) => ({
              ...v,
              lenses: v.lensIds.flatMap((id) => {
                const l = lenses.find((i) => i.id === id)?.value
                return l ? [{ id, name: l.name, surcharge: l.surcharge }] : []
              }),
              available: available.get(v.sku) ?? false,
              dimensions: sizes.get(v.measurementsId),
            })),
        }
      }),
      page,
      limit,
      total,
    })
  }
}
@Controller('products')
export class ProductsController {
  constructor(@Inject(CatalogService) private service: CatalogService) {}
  @Get('recommendation') async score(@Req() req: Request) {
    return { result: await this.service.score(req.query) }
  }
  @Get('facets') getFacets() {
    return this.service.facets()
  }
  @Get()
  @ApiOkResponse({ schema: jsonSchema(catalog) })
  @ApiQuery({ name: 'q', type: String, required: false })
  @ApiQuery({ name: 'shape', type: String, required: false })
  @ApiQuery({ name: 'material', type: String, required: false })
  @ApiQuery({ name: 'color', type: String, required: false })
  @ApiQuery({ name: 'gender', type: String, required: false })
  @ApiQuery({ name: 'brand', type: String, required: false })
  @ApiQuery({ name: 'collection', type: String, required: false })
  @ApiQuery({ name: 'slug', type: String, required: false })
  @ApiQuery({ name: 'slugs', type: String, required: false })
  @ApiQuery({ name: 'min', type: String, required: false })
  @ApiQuery({ name: 'max', type: String, required: false })
  @ApiQuery({ name: 'sale', type: String, required: false })
  @ApiQuery({ name: 'related', type: String, required: false })
  @ApiQuery({ name: 'category', type: String, required: false })
  @ApiQuery({ name: 'page', type: Number, required: false })
  @ApiQuery({ name: 'limit', type: Number, required: false })
  @ApiQuery({ name: 'sort', enum: ['editorial', 'price', '-price'], required: false })
  list(@Req() req: Request) {
    return this.service.list(req.query)
  }
}
