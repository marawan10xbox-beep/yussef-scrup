import { cache } from 'react'
import { publishedSnapshot, catalog } from '@ye/contracts'
import { publicRead } from './read'
export const get = cache((path: string) => publicRead(path))
export const home = cache(async () => publishedSnapshot.parse(await get('page')))
export const selection = cache(async () => catalog.parse(await get('products?limit=48')))
export const detail = cache(async (slug: string) => {
  if (!/^[a-zA-Z0-9_-]{1,96}$/.test(slug)) return
  return (
    (await selection()).items.find((p) => p.slug === slug) ??
    catalog.parse(await get('products?slug=' + slug)).items[0]
  )
})
