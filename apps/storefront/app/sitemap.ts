import type { MetadataRoute } from 'next'
import { catalog, facets } from '@ye/contracts'
import { get, home } from './data'
import { absolute, alternatives, indexing, publicPaths } from './seo'
export const dynamic = 'force-dynamic'
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  if (!indexing) return []
  const page = await home()
  if (page.demo) return []
  const paths = new Set(publicPaths)
  for (const k of ['privacy', 'terms', 'shipping', 'returns'] as const)
    if (page.content.site?.[k]) paths.add('policy/' + k)
  const f = facets.parse(await get('products/facets'))
  for (const v of f.categories) paths.add('category/' + v)
  for (const v of f.collections) paths.add('collection/' + v)
  for (const b of f.brands) paths.add('brand/' + b.slug)
  for (let i = 1; ; i++) {
    const batch = catalog.parse(await get('products?limit=48&page=' + i))
    for (const p of batch.items) if (!p.demo) paths.add('product/' + p.slug)
    if (i * 48 >= batch.total || !batch.items.length) break
  }
  return [...paths].flatMap((path) =>
    ['ar', 'en'].map((lang) => ({
      url: absolute(lang, path),
      alternates: { languages: alternatives(path) },
    })),
  )
}
