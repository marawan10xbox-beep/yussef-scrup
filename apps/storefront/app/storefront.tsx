'use client'
import { useImperativeHandle, useEffect, useState, useRef, type CSSProperties } from 'react'
import { useRouter } from 'next/navigation'
import { useTranslations } from 'next-intl'
import { UserRound, Menu, Heart, ShoppingBag, Search, ChevronDown } from 'lucide-react'
import { Button, Mark, Sheet } from '@ye/ui'
import { variables } from '@ye/design-tokens'
import { visible } from '@ye/contracts'
import { price } from '@ye/shared'
import {
  type Panel,
  type StoreProps,
  Shop,
  useShop,
  useLists,
  update,
  loadProducts,
  brandLinks,
} from './shop'
import { Announcement, Block, Links } from './home'
import { Cart, Route, Empty, Filters } from './routes'
import { Detail, Favorite } from './products'
import dynamic from 'next/dynamic'
const Quiz = dynamic(() => import('./quiz').then((m) => m.Quiz))
import type { Product } from '@ye/contracts'
import { configured } from './metrics'
import { Consent } from './consent'
import { Notice } from './notice'
import './purchase.css'
import { label } from './labels'
function Language() {
  const { path, query, lang } = useShop()
  const params = new URLSearchParams(query).toString()
  return (
    <a
      className="language"
      href={(lang === 'ar' ? '/en' : '/ar') + (path ? '/' + path : '') + (params ? '?' + params : '')}
      lang={lang === 'ar' ? 'en' : 'ar'}
    >
      {lang === 'ar' ? 'English' : 'العربية'}
    </a>
  )
}
function Header() {
  const { lang, href, page, open, sections, tr } = useShop()
  const t = useTranslations()
  const savedCount = useLists((s) => s.saved.length),
    bagCount = useLists((s) => s.bag.reduce((n, v) => n + v.count, 0))
  const [mega, expand] = useState(false)
  const button = useRef<HTMLButtonElement>(null)
  const brands = brandLinks(sections)
  return (
    <header
      className="mast"
      onKeyDown={(e) => {
        if (mega && e.key === 'Escape') {
          expand(false)
          button.current?.focus()
        }
      }}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) expand(false)
      }}
      onMouseLeave={() => expand(false)}
    >
      <div className="wrap bar">
        <a className="logo" href={href('/')}>
          {page.content.site?.logo ? (
            <img
              height="44"
              width="120"
              alt={page.content.site.name?.[lang] ?? 'Youssef'}
              src={page.content.site.logo}
            />
          ) : (
            (page.content.site?.name?.[lang] ?? <Mark />)
          )}
        </a>
        <nav aria-label={t('nav')}>
          {page.content.menu.map((link, i) =>
            link.href === '/brands' && brands.length ? (
              <button key={i} ref={button} aria-expanded={mega} onClick={() => expand(!mega)}>
                {link.label[lang]}
                <ChevronDown size={14} />
              </button>
            ) : (
              <a key={i} href={href(link.href)}>
                {link.label[lang]}
              </a>
            ),
          )}
        </nav>
        <div className="mobile">
          <Button variant="ghost" size="icon" aria-label={t('nav')} onClick={() => open('nav')}>
            <Menu />
          </Button>
          <Button variant="ghost" size="icon" aria-label={t('search')} onClick={() => open('search')}>
            <Search />
          </Button>
        </div>
        <div className="tools">
          <Language />
          <Button
            size="icon"
            className="desktop"
            variant="ghost"
            aria-label={t('search')}
            onClick={() => open('search')}
          >
            <Search />
          </Button>
          <Button size="icon" variant="ghost" asChild>
            <a className="desktop" aria-label={label('account', lang)} href={href('/account')}>
              <UserRound />
            </a>
          </Button>
          {(['saved', 'bag'] as const).map((key, i) => {
            const Icon = i ? ShoppingBag : Heart
            const count = i ? bagCount : savedCount
            return (
              <Button
                size="icon"
                variant="ghost"
                key={key}
                className="tool"
                aria-label={count ? t(key) + ' ' + count : t(key)}
                onClick={() => open(key)}
              >
                <Icon />
                <span aria-live="polite">
                  {count > 0 && <b>{count}</b>}
                  <span className="sr-only">
                    {t(key)} {count}
                  </span>
                </span>
              </Button>
            )
          })}
        </div>
      </div>
      {mega && (
        <div className="mega">
          <div className="wrap">
            <div>
              <a className="under" href={href('/brands')}>
                {label('brands', lang)}
              </a>
              <div className="names">
                <Links items={brands} />
              </div>
              <small>{tr('أسماء مرجعية فقط', 'Brand references only')}</small>
            </div>
            <a href={href('/products')}>
              <img
                alt=""
                width="400"
                height="190"
                src={page.content.site?.megaImage ?? (page.demo ? '/demo/optical.webp' : '/social.png')}
              />
              {t('showAll')}
            </a>
          </div>
        </div>
      )}
    </header>
  )
}
function WhatsApp() {
  const { page, tr, active, path, lang, products } = useShop()
  const phone = page.content.whatsapp
  const contact = useRef<HTMLAnchorElement>(null)
  useEffect(() => {
    const el = contact.current
    if (!phone || !el) return
    let frame = 0
    const check = () => {
      frame = 0
      const rect = el.getBoundingClientRect()
      const overlaps = [rect.x + 4, rect.right - 4, rect.x + rect.width / 2].some((x) =>
        [rect.top + 3, rect.bottom - 3, rect.top + rect.height / 2].some((y) =>
          document
            .elementsFromPoint(x, y)
            .some((hit) =>
              hit.closest('button,input,summary,select,.under,.swatches,.foot a,.shapes a,.tiles span'),
            ),
        ),
      )
      el.toggleAttribute('data-obscures', overlaps)
    }
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(check)
    }
    const observer = new ResizeObserver(schedule)
    observer.observe(document.body)
    window.addEventListener('scroll', schedule, true)
    window.addEventListener('resize', schedule)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
      window.removeEventListener('scroll', schedule, true)
      window.removeEventListener('resize', schedule)
    }
  }, [phone, path])
  const p = path.startsWith('product/') ? products.find((p) => p.slug === path.split('/')[1]) : undefined
  const text = p
    ? tr('أهلاً يــوســف، كنت عايز أعرف تفاصيل أكتر عن نضارة ', 'Could you tell me about ') +
      p.name[lang] +
      ' ' +
      (active?.color[lang] ?? '') +
      tr('، كود', ' SKU') +
      ' ' +
      (active?.sku ?? '')
    : tr('محتاج مساعدة في اختيار نضارة', 'Can you help me choose a frame?')
  return phone ? (
    <a
      ref={contact}
      className={'whatsapp' + (p ? ' above' : '')}
      href={'https://wa.me/' + phone + '?text=' + encodeURIComponent(text)}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={tr('تواصل على واتساب', 'Chat on WhatsApp')}
    >
      <svg width="27" height="27" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M3 21l1.3-4A9.5 9.5 0 1 1 8 20Z" stroke="currentColor" strokeWidth="1.7" />
        <path
          d="M8 6.8C4 9 11.3 18 15.5 16.8Q18 16 17 14.4L14.4 13L13 14Q10.3 13 9.7 11L10.6 9.6L9.4 7Z"
          fill="currentColor"
        />
      </svg>
    </a>
  ) : null
}
function Drawer({ panel }: { panel: NonNullable<Panel> }) {
  const { open, products, tr, href, lang, page, zoom } = useShop()
  const t = useTranslations()
  const favorites = useLists((s) => s.favorites)
  const [term, set] = useState('')
  const [hits, results] = useState<Product[]>([])
  useEffect(() => {
    if (!term.trim()) return
    const abort = new AbortController()
    const id = setTimeout(
      () =>
        void loadProducts(new URLSearchParams({ q: term, limit: '12' }), abort.signal)
          .then((r) => results(r.items))
          .catch(() => {
            if (!abort.signal.aborted) results([])
          }),
      150,
    )
    return () => {
      clearTimeout(id)
      abort.abort()
    }
  }, [term])
  if (typeof panel === 'object') return <Detail compact p={panel.p} sku={panel.sku} />
  switch (panel) {
    case 'nav':
      return (
        <div className="menu-list">
          <Links items={page.content.menu} />
          <a href={href('/products')}>{t('showAll')}</a>
          <a href={href('/account')}>{label('account', lang)}</a>
          <Language />
        </div>
      )
    case 'bag':
      return (
        <>
          <Notice />
          <Cart />
        </>
      )
    case 'quiz':
      return <Quiz />
    case 'zoom':
      return (
        <div className="zoom">
          <img width="1150" height="760" src={zoom} alt={tr('صورة مكبّرة', 'Enlarged frame')} />
        </div>
      )
    case 'filter':
      return <Filters />
    default: {
      const items = panel === 'saved' ? favorites : term.trim() ? hits : products
      return (
        <>
          {panel === 'search' ? (
            <form action={href('/search')} method="get">
              <input
                className="field"
                type="search"
                name="q"
                aria-label={t('search')}
                placeholder={t('searchHint') + '…'}
                value={term}
                onChange={(e) => set(e.target.value)}
              />
              <button className="under" aria-live="polite">
                {label('search', lang)} ({items.length})
              </button>
            </form>
          ) : (
            <a className="under" href={href('/wishlist')}>
              {label('wishlist', lang)}
            </a>
          )}
          {panel === 'search' && !term.trim() ? (
            <div className="suggestions">
              <p>{tr('جرّب تدور على', 'Try searching for')}</p>
              {products.slice(0, 3).map((p) => (
                <button key={p.slug} className="under" onClick={() => set(p.name[lang])}>
                  {p.name[lang]}
                </button>
              ))}
            </div>
          ) : (
            items.slice(0, 12).map((p) => (
              <div key={p.slug} className="row">
                <button onClick={() => open({ p })}>
                  <img width="86" height="56" src={p.image} alt="" />
                  <span>
                    {p.name[lang]} {lang === 'ar' && <bdi>{p.name.en}</bdi>}
                    <br />
                    {price(p.price.minor, lang)}
                  </span>
                </button>
                <Favorite p={p} />
              </div>
            ))
          )}
          {!items.length && <Empty search={panel === 'search'} />}
        </>
      )
    }
  }
}
export function Storefront(props: StoreProps & { preview?: React.ReactNode }) {
  const { lang, products, page, now, path, query } = props
  const router = useRouter()
  const control = useRef<((value: Panel) => void) | null>(null)
  const open = (value: Panel) => control.current?.(value)
  const [zoom, setZoom] = useState('')
  const [clock, tick] = useState(now)
  const [sku, choose] = useState(query.sku)
  const tr = (ar: string, en: string) => (lang === 'ar' ? ar : en)
  const product = products.find((p) => path === 'product/' + p.slug)
  const active = product?.variants.find((v) => v.sku === sku) ?? product?.variants[0]
  const select = (v: NonNullable<typeof active>) => {
    choose(v.sku)
    history.replaceState(null, '', '?sku=' + v.sku)
  }
  const { site, theme: design } = page.content
  const [dismiss, close] = useState(false)
  const notice = site?.popup
  const message = path.startsWith('collection/')
    ? site?.collection
    : path.startsWith('product/')
      ? site?.product
      : path === 'search'
        ? site?.search
        : path === 'checkout'
          ? site?.checkout
          : undefined
  const sections = visible(page.content.sections, lang, clock)
  const style = variables(page.content.theme) as CSSProperties
  function href(value: string) {
    const link =
      ({ '#sun': '/category/sun', '#optical': '/category/optical' } as Record<string, string>)[value] ??
      value
    if (link.startsWith('#')) return '/' + lang + link
    if (!link.startsWith('/') || /^\/(ar|en)(\/|$)/.test(link)) return link
    return '/' + lang + (link === '/' ? '' : link)
  }
  useEffect(() => {
    if (props.preview) return
    useLists.getState().view(product?.slug)
    void update()
    const sync = (event: PageTransitionEvent) => {
      if (event.persisted) void update()
    }
    window.addEventListener('pageshow', sync)
    return () => window.removeEventListener('pageshow', sync)
  }, [product?.slug])
  useEffect(() => {
    const ends = page.content.sections
      .flatMap((s) => [
        s.end,
        s.type === 'countdown' || s.type === 'campaign' ? s.props.until : undefined,
      ])
      .filter(Boolean)
      .map((x) => Date.parse(x!))
      .filter((n) => n > clock)
    const start = page.nextStart ? Date.parse(page.nextStart) : Infinity
    const next = Math.min(...ends, start)
    if (!Number.isFinite(next)) return
    const timer = setTimeout(
      () => {
        const time = Date.now()
        tick(time)
        if (time >= start) router.refresh()
      },
      Math.max(100, Math.min(2147483647, next - Date.now() + 50)),
    )
    return () => clearTimeout(timer)
  }, [page, clock, router])
  return (
    <Shop.Provider
      value={{
        ...props,
        query: active ? { ...query, sku: active.sku } : query,
        now: clock,
        sections,
        tr,
        href,
        open,
        active,
        select,
        zoom,
        setZoom,
      }}
    >
      <div
        className="shop"
        data-header={design.header}
        data-footer={design.footer}
        data-layout={site?.detailLayout}
        data-motion={design.intensity}
        style={
          {
            ...style,
            fontFamily:
              design.font === 'system'
                ? 'system-ui'
                : design.font === 'alexandria'
                  ? 'var(--arabic)'
                  : undefined,
            fontSize: design.fontSize,
            fontWeight: design.weight,
            lineHeight: design.lineHeight,
            background: 'var(--paper)',
            color: 'var(--ink)',
            ...(design.spacing ? { '--section': design.spacing + 'px' } : {}),
            ...(design.mobileSpacing ? { '--mobile-space': design.mobileSpacing + 'px' } : {}),
            '--edge': (design.border ?? 0) + 'px',
            '--depth': design.shadow ? 'var(--shadow)' : 'none',
          } as CSSProperties
        }
      >
        {sections.map((s) => s.type === 'announcement' && <Announcement key={s.id} s={s} />)}
        <Header />
        <Notice />
        <main id="main">
          {message && <p className="wrap notice">{message[lang]}</p>}
          {notice && !dismiss && (
            <aside className="promotion">
              <button aria-label={tr('إغلاق', 'Close')} onClick={() => close(true)}>
                ×
              </button>
              <strong>{notice.title[lang]}</strong>{' '}
              <a className="under" href={href(notice.href)}>
                {notice.label[lang]}
              </a>
            </aside>
          )}
          {props.preview && props.preview !== true ? (
            props.preview
          ) : path ? (
            <Route />
          ) : (
            sections
              .filter((s) => !['announcement', 'footer'].includes(s.type))
              .map((s) => <Block s={s} key={s.id} />)
          )}
        </main>
        {sections
          .filter((s) => s.type === 'footer')
          .map((s) => (
            <Block key={s.id} s={s} />
          ))}
        <aside aria-label={tr('مساعدة', 'Help')}>
          <WhatsApp />
        </aside>
        {configured && !props.preview && !page.demo && <Consent />}
        <SheetHost control={control} />
      </div>
    </Shop.Provider>
  )
}

function SheetHost({ control }: { control: React.RefObject<((value: Panel) => void) | null> }) {
  const [panel, open] = useState<Panel>(null)
  useImperativeHandle(control, () => open, [])
  const { lang, tr, page } = useShop()
  const t = useTranslations()
  const style = variables(page.content.theme) as CSSProperties
  const title =
    typeof panel === 'object'
      ? panel?.p.name[lang]
      : panel === 'quiz'
        ? tr('اختبار النضارة', 'Frame finder')
        : panel === 'filter'
          ? tr('فلتر', 'Filter')
          : panel === 'zoom'
            ? tr('تكبير', 'Zoom')
            : t(panel)
  return (
    <Sheet
      open={!!panel}
      style={panel === 'zoom' ? { ...style, width: 'min(100%,1000px)' } : style}
      title={title ?? ''}
      close={t('close')}
      onClose={() => open(null)}
    >
      {panel === 'bag' && page.content.site?.cart?.[lang]}
      {panel === 'search' && page.content.site?.search?.[lang]}
      {panel && <Drawer key={typeof panel === 'string' ? panel : panel.p.slug} panel={panel} />}
      {page.demo && <p className="notice">{t('demo')}</p>}
    </Sheet>
  )
}
