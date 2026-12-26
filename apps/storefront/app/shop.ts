import { metric, eventFor } from './metrics'
import { createContext, useContext } from 'react'
import { create } from 'zustand'
import { shopper, catalog, type Shopper } from '@ye/contracts'
import { z } from 'zod'
import { key, type Locale } from '@ye/shared'
import type { Product, Snapshot, Section, Variant } from '@ye/contracts'
import type { Params } from './discovery'
export type Of<T extends Section['type']> = Extract<Section, { type: T }>
export type Panel =
  'nav' | 'bag' | 'search' | 'saved' | 'quiz' | 'zoom' | 'filter' | { p: Product; sku?: string } | null
export type StoreProps = {
  lang: Locale
  page: Snapshot & { nextStart?: string }
  products: Product[]
  filters?: z.infer<typeof import('@ye/contracts').facets>
  listing?: { page: number; total: number; limit: number; items: Product[] }
  now: number
  path: string
  query: Params
}
type State = StoreProps & {
  open: (panel: Panel) => void
  href: (v: string) => string
  tr: (ar: string, en: string) => string
  sections: Section[]
  active?: Variant
  select: (v: Variant) => void
  zoom: string
  setZoom: (v: string) => void
}
export const Shop = createContext<State | null>(null)
export function useShop() {
  const value = useContext(Shop)
  if (!value) throw Error('Shop context required')
  return value
}
export const base = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000') + '/v1/'
export async function loadProducts(params: URLSearchParams, signal?: AbortSignal) {
  const r = await fetch(base + 'products?' + params, { signal, cache: 'no-store' })
  if (!r.ok) throw Error(String(r.status))
  return catalog.parse(await r.json())
}
type Lists = {
  saved: string[]
  favorites: Product[]
  recent: string[]
  bag: { sku: string; count: number }[]
  state?: Shopper
  busy: boolean
  error: string
  toggle: (slug: string) => void
  change: (sku: string, by: number, lens?: string) => void
  view: (slug?: string) => void
}
export const useLists = create<Lists>()((set) => ({
  saved: [],
  favorites: [],
  recent: [],
  bag: [],
  busy: false,
  error: '',
  toggle: (slug) => void update('cart', { wish: slug }),
  change: (sku, by, lens) =>
    void update('cart', { sku, by, lens }).then((state) => {
      const item = state?.quote.items.find((i) => i.sku === sku && (!lens || lens === i.lensId))
      if (by > 0 && item) metric(state?.csrf, eventFor('add_to_cart', [{ ...item, quantity: by }]))
    }),
  view: (slug) => {
    let recent: string[] = []
    try {
      recent = z
        .array(key)
        .max(6)
        .parse(JSON.parse(savedSession('ye.recent') ?? '[]'))
    } catch {}
    if (slug) {
      recent = [slug, ...recent.filter((s) => s !== slug)].slice(0, 6)
      savedSession('ye.recent', JSON.stringify(recent))
    }
    set({ recent })
  },
}))
let chain: Promise<unknown> = Promise.resolve()
async function send(path: string, body?: unknown) {
  const csrf = useLists.getState().state?.csrf
  const r = await fetch(base + 'shop/' + path, {
    credentials: 'include',
    cache: 'no-store',
    method: body ? 'POST' : 'GET',
    headers: body ? { 'Content-Type': 'application/json', 'X-CSRF-Token': csrf ?? '' } : {},
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(20000),
  })
  if (!r.ok) throw Error(String(r.status))
  return r.json()
}
async function restore(value: unknown) {
  const state = shopper.parse(value)
  const prev = useLists.getState()
  const favorites =
    state.saved.join() === prev.saved.join()
      ? prev.favorites
      : state.saved.length
        ? (
            await Promise.all(
              [state.saved.slice(0, 48), state.saved.slice(48, 96), state.saved.slice(96)]
                .filter((v) => v.length)
                .map((slugs) =>
                  loadProducts(new URLSearchParams({ slugs: slugs.join(','), limit: '48' })),
                ),
            )
          ).flatMap((p) => p.items)
        : []
  useLists.setState({
    state,
    saved: state.saved,
    favorites,
    bag: state.cart.lines.map((l) => ({ sku: l.sku, count: l.quantity })),
  })
}
export function perform<T>(
  path: string,
  body: unknown,
  parse: (v: unknown) => T,
): Promise<T | undefined> {
  const run = chain.then(async () => {
    useLists.setState({ busy: true, error: '' })
    try {
      if (!useLists.getState().state && path !== 'session') await restore(await send('session'))
      const data = await send(path, body)
      const result = parse(data)
      if (shopper.safeParse(data).success) await restore(data)
      if (path === 'checkout')
        await send('session')
          .then(restore)
          .catch(() => useLists.setState({ bag: [], state: undefined }))
      return result
    } catch (e) {
      const error = e instanceof Error ? e.message : ''
      if (error === '409' || error === '401' || error === '403')
        await send('session')
          .then(restore)
          .catch(() => undefined)
      useLists.setState({
        error: ['400', '401', '403', '409', '429'].includes(error) ? error : 'network',
      })
    } finally {
      useLists.setState({ busy: false })
    }
  })
  chain = run
  return run
}
export const update = (path = 'session', body?: unknown) => perform(path, body, (v) => shopper.parse(v))
export function brandLinks(sections: Section[]) {
  return sections.flatMap((s) => (s.type === 'brands' ? s.props.links : []))
}
export function savedSession(key: string, value?: string) {
  try {
    if (value) sessionStorage.setItem(key, value)
    return sessionStorage.getItem(key)
  } catch {
    return null
  }
}
