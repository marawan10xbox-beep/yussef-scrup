import { headers } from 'next/headers'
import { get, home, selection, detail } from '../data'
import { label } from '../labels'
import { absolute, alternatives, indexable, indexing, origin, structured, jsonLD } from '../seo'
import { catalog, facets } from '@ye/contracts'
import { notFound } from 'next/navigation'
import { locale } from '@ye/shared'
import { messages } from '@ye/i18n'
import { validRoute, browseParams } from '../discovery'
import { Storefront } from '../storefront'

export const dynamic = 'force-dynamic'
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ lang: string; path?: string[] }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const lang = locale.safeParse((await params).lang).data
  if (!lang) notFound()
  const path = (await params).path?.join('/') ?? ''
  const query = Object.fromEntries(
    Object.entries(await searchParams).filter((e): e is [string, string] => typeof e[1] === 'string'),
  )
  let data
  try {
    const [base, slug] = path.split('/')
    const showList = ['products', 'category', 'search', 'offers', 'brand', 'collection'].includes(base)
    const [page, products, listing, filters] = await Promise.all([
      home(),
      selection(),
      showList ? get('products?' + browseParams(path, query)).then((v) => catalog.parse(v)) : undefined,
      showList ? get('products/facets').then((v) => facets.parse(v)) : undefined,
    ])
    const items = new Map(products.items.map((p) => [p.slug, p]))
    for (const p of listing?.items ?? []) items.set(p.slug, p)
    if (base === 'product' && !items.has(slug) && /^[a-zA-Z0-9_-]{1,96}$/.test(slug)) {
      const item = await detail(slug)
      if (item) items.set(slug, item)
    }
    if (base === 'product' && items.has(slug)) {
      for (const item of catalog.parse(await get('products?related=' + slug + '&limit=4')).items)
        items.set(item.slug, item)
    }
    const missing = page.content.sections
      .flatMap((s) =>
        s.type === 'featured'
          ? s.props.slugs
          : s.type === 'hero'
            ? s.props.slides.map((slide) => slide.productSlug)
            : [],
      )
      .filter((id): id is string => !!id && !items.has(id))
    if (!path && missing.length)
      for (const i of catalog.parse(
        await get('products?limit=48&slugs=' + missing.slice(0, 48).join(',')),
      ).items)
        items.set(i.slug, i)
    data = { page, products: [...items.values()], listing, filters }
  } catch (error) {
    console.warn('Store read unavailable', error instanceof Error ? error.name : 'unknown')
    const retry = '/' + lang + (path ? '/' + path.split('/').map(encodeURIComponent).join('/') : '')
    return (
      <main id="main" className="grid min-h-screen place-content-center text-center">
        <h1>{messages[lang].error}</h1>
        <a className="underline" href={retry}>
          {messages[lang].retry}
        </a>
      </main>
    )
  }
  const brands = data.page.content.sections.flatMap((s) =>
    s.type === 'brands' ? s.props.links.map((l) => l.href.split('/').pop() ?? '') : [],
  )
  const [base, slug, extra] = path.split('/')
  const known =
    extra === undefined &&
    !!slug &&
    ((base === 'category' && data.filters?.categories.includes(slug)) ||
      (base === 'brand' && data.filters?.brands.some((b) => b.slug === slug)) ||
      (base === 'collection' && data.filters?.collections.includes(slug)))
  if (!validRoute(path, data.products, brands) && !known) notFound()
  const graph = data.page.demo
    ? []
    : structured(
        lang,
        path,
        origin,
        data.page.content.site?.name?.[lang] ?? 'YOUSSEF EYEWEAR',
        base === 'product' ? data.products.find((p) => p.slug === slug) : undefined,
      )
  return (
    <>
      {!!graph.length && (
        <script
          type="application/ld+json"
          nonce={(await headers()).get('x-nonce') ?? undefined}
          dangerouslySetInnerHTML={{ __html: jsonLD(graph) }}
        />
      )}
      <Storefront {...data} lang={lang} now={Date.now()} path={path} query={query} />
    </>
  )
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string; path?: string[] }>
}) {
  const { lang, path } = await params
  const l = locale.safeParse(lang).data
  if (!l) return {}
  try {
    const route = path?.join('/') ?? ''
    const [page, p] = await Promise.all([
      home(),
      path?.[0] === 'product' && path[1] ? detail(path[1]) : undefined,
    ])
    const site = page.content.site
    const name = site?.name?.[l] ?? 'YOUSSEF EYEWEAR'
    const title =
      p?.seoTitle?.[l] ??
      (route
        ? (p?.name[l] ?? label(path?.at(-1) ?? '', l)) + ' | ' + name
        : (site?.seoTitle?.[l] ?? name))
    const description =
      p?.seoDescription?.[l] ??
      p?.description?.[l] ??
      site?.seoDescription?.[l] ??
      (l === 'ar'
        ? 'اكتشف إطارات يــوســف للنظارات الطبية والشمسية واختار الشكل والمقاس المناسب ليك.'
        : 'Explore Youssef optical frames and sunglasses by shape, colour and fit.')
    const url = absolute(l, route)
    const image = p?.image ?? site?.logo ?? '/social.png'
    const allow =
      indexing && indexable(route, page.demo || !!p?.demo) && (path?.[0] !== 'product' || !!p)
    return {
      title,
      description,
      robots: { index: allow, follow: allow },
      alternates: indexable(route, false)
        ? { canonical: url, languages: alternatives(route) }
        : undefined,
      verification: process.env.GOOGLE_SITE_VERIFICATION
        ? { google: process.env.GOOGLE_SITE_VERIFICATION }
        : undefined,
      openGraph: {
        title,
        description,
        url,
        siteName: name,
        locale: l === 'ar' ? 'ar_EG' : 'en_GB',
        type: 'website',
        images: [new URL(image, origin).href],
      },
      twitter: {
        card: 'summary_large_image' as const,
        title,
        description,
        images: [new URL(image, origin).href],
      },
      icons: site?.favicon ? [site.favicon] : undefined,
    }
  } catch {
    return {}
  }
}
