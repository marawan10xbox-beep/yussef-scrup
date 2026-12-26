import type { Product } from '@ye/contracts'
export { shapes, styles, faces, colors, budgets, uses, answers, recommend } from '@ye/contracts'
export const normalize = (s: string) =>
  s.toLowerCase().replace(/[أإآ]/g, 'ا').replace(/[ًٌٍَُِّْـ]/g, '').replace(/ة/g, 'ه').trim()
export function matches(p: Product, q: string) {
  const searchable = normalize(
    [
      p.slug,
      p.category,
      p.category === 'sun' ? 'شمسية sunglasses' : 'طبية',
      ...[p.name, p.shape, p.material, p.brand?.name, ...p.variants.map((v) => v.color)].flatMap((f) =>
        f ? Object.values(f) : [],
      ),
    ].join(' '),
  )
  return normalize(q)
    .split(/\s+/)
    .every((term) => searchable.includes(term))
}
export type Params = Record<string, string>
export function browse(products: Product[], filters: Params) {
  const { q = '', shape, gender, material, brand, min, max, sort, category, collection, sale } = filters
  const items = products.filter(
    (p) =>
      matches(p, q) &&
      (!category || category === p.category) &&
      (!shape || shape === p.shape.en) &&
      (!gender || gender === p.gender || (p.gender === 'unisex' && gender !== 'kids')) &&
      (!material || material === p.material.en) &&
      (!brand || p.brand?.slug === brand) &&
      (!min || p.price.minor >= Number(min) * 100) &&
      (!max || p.price.minor <= Number(max) * 100) &&
      (!collection || p.collections.includes(collection)) &&
      (!sale || (p.compareAt && p.compareAt.minor > p.price.minor)),
  )
  return sort
    ? items.sort((a, b) => (sort === 'desc' ? -1 : 1) * (a.price.minor - b.price.minor))
    : items
}
export const paths = [
  'products',
  'search',
  'wishlist',
  'offers',
  'brands',
  'about',
  'contact',
  'faq',
  'checkout',
  'account',
  'tracking',
  'newsletter',
]
export const policies = ['privacy', 'returns', 'shipping', 'terms']
export function validRoute(path: string, products: Product[], brands: string[]) {
  const [base, slug, ...extra] = path.split('/')
  if (!slug) return !path || paths.includes(base)
  if (extra.length) return false
  switch (base) {
    case 'product':
      return products.some((p) => p.slug === slug)
    case 'category':
      return ['men', 'women', 'kids', 'sun', 'optical'].includes(slug)
    case 'policy':
      return policies.includes(slug)
    case 'collection':
      return products.some((p) => p.collections.includes(slug))
    case 'brand':
      return brands.includes(slug) || products.some((p) => p.brand?.slug === slug)
    default:
      return false
  }
}
export function routeFilter(path: string): Params {
  const [base, slug] = path.split('/')
  if (base === 'category')
    return { [['men', 'women', 'kids'].includes(slug) ? 'gender' : 'category']: slug }
  if (base === 'brand' || base === 'collection') return { [base]: slug }
  return base === 'offers' ? { sale: 'true' } : {}
}
export function browseParams(path: string, query: Params) {
  const params = new URLSearchParams({ limit: '12' })
  const values = { ...query, ...routeFilter(path) }
  for (const k of [
    'q',
    'category',
    'shape',
    'color',
    'material',
    'brand',
    'gender',
    'collection',
    'sale',
    'page',
    'min',
    'max',
  ])
    if (values[k]) params.set(k, values[k])
  if (values.sort === 'asc' || values.sort === 'desc')
    params.set('sort', values.sort === 'asc' ? 'price' : '-price')
  return params
}
