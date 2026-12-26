import { origin, indexing } from './seo'
import { home } from './data'
export const dynamic = 'force-dynamic'
export default async function robots() {
  if (!indexing || (await home()).demo) return { rules: { userAgent: '*', disallow: '/' } }
  return {
    rules: { userAgent: '*', allow: '/', disallow: ['/api/', '/library/'] },
    sitemap: origin + '/sitemap.xml',
  }
}
