import type { Product } from '@ye/contracts'
import type { Locale } from '@ye/shared'

export const origin = process.env.STORE_ORIGIN ?? 'http://localhost:3000'
export const indexing = process.env.INDEX_STORE === 'true' && origin.startsWith('https://')
export const publicPaths = [
  '',
  'products',
  'brands',
  'about',
  'contact',
  'faq',
  'offers',
  'category/men',
  'category/women',
  'category/kids',
]
export function indexable(path: string, demo: boolean) {
  return (
    !demo &&
    (publicPaths.includes(path) ||
      /^(product|category|brand|collection)\/[\w-]+$/.test(path) ||
      /^policy\/(privacy|shipping|returns|terms)$/.test(path))
  )
}
export const absolute = (lang: string, path: string, base = origin) =>
  base + '/' + lang + (path ? '/' + path : '')
export const alternatives = (path: string) => ({
  'ar-EG': absolute('ar', path),
  en: absolute('en', path),
  'x-default': absolute('ar', path),
})
export const jsonLD = (data: unknown) => JSON.stringify(data).replace(/</g, '\\u003c')
export function structured(lang: Locale, path: string, base: string, name: string, p?: Product) {
  if (!indexable(path, !!p?.demo)) return []
  const url = absolute(lang, path, base)
  const organization = { '@context': 'https://schema.org', '@type': 'Organization', name, url: base }
  if (!p) return [organization]
  const crumb = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      [name, absolute(lang, '', base)],
      [lang === 'ar' ? 'النظارات' : 'Frames', absolute(lang, 'products', base)],
      [p.name[lang], url],
    ].map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })),
  }
  return [
    organization,
    crumb,
    {
      '@context': 'https://schema.org',
      '@type': 'Product',
      url,
      name: p.name[lang],
      description: p.description?.[lang],
      image: new URL(p.image, base).href,
      brand: p.brand ? { '@type': 'Brand', name: p.brand.name[lang] } : undefined,
      offers: p.variants.map((v) => ({
        '@type': 'Offer',
        sku: v.sku,
        url: url + '?sku=' + v.sku,
        priceCurrency: 'EGP',
        price: ((v.price.minor + (v.lenses?.[0]?.surcharge.minor ?? 0)) / 100).toFixed(2),
        availability: 'https://schema.org/' + (v.available ? 'InStock' : 'OutOfStock'),
      })),
    },
  ]
}
