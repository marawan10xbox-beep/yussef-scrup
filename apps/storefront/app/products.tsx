import { metric, eventFor } from './metrics'
import { lazy, useEffect, useId, Suspense, useRef, useState } from 'react'
import { useTranslations } from 'next-intl'
import { Heart, Plus, Eye, ZoomIn, ArrowLeft, ArrowRight, Box, ShoppingBag, Check } from 'lucide-react'
import { motion, useReducedMotion } from 'motion/react'
import { Button } from '@ye/ui'
import { price } from '@ye/shared'
import type { Product, Variant } from '@ye/contracts'
import { loadProducts, useLists, useShop } from './shop'
import { shapes } from './discovery'

const Model = lazy(() => import('./viewer'))
export function Frame({ shape }: { shape: string }) {
  const paths = [
    'M7 32a24 24 0 1 0 48 0a24 24 0 1 0-48 0',
    'M7 12Q30 8 55 12L54 44Q53 53 42 53H20Q9 53 8 44Z',
    'M8 26Q11 11 36 9Q56 8 55 23Q45 53 21 54Q1 55 8 26',
    'M5 10Q35 11 54 26Q60 53 32 52Q10 51 5 10',
    'M5 16Q30 13 55 16L53 43Q52 49 45 49H16Q8 49 7 43Z',
    'M5 30C6 4 57 8 55 30C55 59 6 55 5 30',
    'M6 22L23 9L47 13L55 27L44 49L22 54L8 43Z',
  ]
  const d = paths[shapes.indexOf(shape)] ?? paths[4]
  return (
    <svg
      viewBox="0 0 124 64"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
      fill="none"
      strokeWidth={shape === 'Aviator' ? 2.4 : 4}
      aria-hidden="true"
    >
      <path d={d} />
      <path d={d} transform="translate(124) scale(-1 1)" />
      <path d="M55 26Q62 21 69 26M3 21h4m110 0h4" />
      {shape === 'Aviator' && <path d="M39 9h46" />}
    </svg>
  )
}
export function Favorite({ p }: { p: Product }) {
  const t = useTranslations(),
    { lang } = useShop()
  const active = useLists((s) => s.saved.includes(p.slug))
  const toggle = useLists((s) => s.toggle)
  const reduce = useReducedMotion()
  return (
    <Button
      variant="ghost"
      size="icon"
      aria-pressed={active}
      aria-label={t('saved') + ' ' + p.name[lang]}
      onClick={() => toggle(p.slug)}
    >
      <motion.span
        initial={false}
        animate={{ scale: active && !reduce ? 1.18 : 1 }}
        transition={{ type: 'spring', stiffness: 470, damping: 19 }}
      >
        <Heart size={21} fill={active ? 'var(--accent)' : 'none'} />
      </motion.span>
    </Button>
  )
}
function Price({ p, v }: { p: Product; v?: Variant }) {
  const { lang } = useShop()
  const currency = useShop().page.content.site?.currency
  const value = (v ?? p).price.minor
  return (
    <div className="price">
      <bdi>{currency === 'code' ? (value / 100).toFixed(2) + ' EGP' : price(value, lang)}</bdi>
      {p.compareAt && p.compareAt.minor > value && (
        <del>
          <bdi>{price(p.compareAt.minor, lang)}</bdi>
        </del>
      )}
    </div>
  )
}
function Swatches({ p, v, choose }: { p: Product; v?: Variant; choose: (v: Variant) => void }) {
  const { tr, lang } = useShop()
  const group = useId()
  return (
    <fieldset className="swatches">
      <legend className="sr-only">{tr('لون الإطار', 'Frame color')}</legend>
      {p.variants.map((item) => (
        <label key={item.sku} title={item.color[lang]}>
          <input
            name={group}
            type="radio"
            aria-label={item.color[lang] + ' · ' + item.size}
            checked={v?.sku === item.sku}
            onChange={() => choose(item)}
            style={{ background: item.swatch ?? 'var(--surface)' }}
          />
        </label>
      ))}
    </fieldset>
  )
}
function Add({ p, v, small = false }: { p: Product; v?: Variant; small?: boolean }) {
  const { lang, open, tr } = useShop()
  const t = useTranslations()
  const change = useLists((s) => s.change)
  const [lensId, setLens] = useState('')
  const lenses = v?.lenses ?? [],
    lens = lenses.find((l) => l.id === lensId) ?? lenses[0]
  return (
    <>
      {!small && lenses.length > 0 && (
        <label className="lens">
          {tr('العدسة', 'Lens')}
          <select value={lens?.id} onChange={(e) => setLens(e.target.value)}>
            {lenses.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name[lang]} · {price((v?.price.minor ?? 0) + l.surcharge.minor, lang)}
              </option>
            ))}
          </select>
        </label>
      )}
      <Button
        className={small ? 'quick-add' : 'orange'}
        size={small ? 'icon' : 'default'}
        aria-label={small ? t('add') + ' ' + p.name[lang] : undefined}
        disabled={!v?.available}
        onClick={() => {
          if (v?.available) {
            if (small && lenses.length > 1) {
              open({ p, sku: v.sku })
              return
            }
            change(v.sku, 1, lens?.id)
            open('bag')
          }
        }}
      >
        {small ? (
          <Plus size={20} />
        ) : (
          <>
            {v?.available ? t('add') : tr('غير متاح', 'Unavailable')}
            <ShoppingBag size={20} />
          </>
        )}
      </Button>
    </>
  )
}
export function Card({ p, sku }: { p: Product; sku?: string }) {
  const { href, lang, tr, open, path } = useShop()
  const site = useShop().page.content.site
  const c =
    site?.collectionCards?.find((x) => path === 'collection/' + x.collectionId)?.design ??
    site?.cards ??
    {}
  const Name = path && !path.startsWith('product/') ? 'h2' : 'h3'
  const [selected, set] = useState(sku)
  const v = p.variants.find((v) => v.sku === selected) ?? p.variants[0]
  const url = href('/product/' + p.slug) + (v ? '?sku=' + encodeURIComponent(v.sku) : '')
  const images = v?.images ?? [p.image]
  return (
    <article
      data-product=""
      data-hover={c.hover}
      data-original={c.original}
      style={{
        textAlign: c.align,
        borderRadius: c.radius,
        border: c.border ? c.border + 'px solid' : undefined,
        boxShadow: c.shadow ? 'var(--shadow)' : undefined,
        background: c.background,
        display: c.nameFirst ? 'flex' : undefined,
        flexDirection: 'column',
      }}
    >
      <div
        className="studio"
        style={{
          borderRadius: c.radius,
          background: c.background,
          aspectRatio: c.ratio ? { portrait: '4/5', square: '1', landscape: '3/2' }[c.ratio] : undefined,
        }}
      >
        <a href={url} aria-label={tr('تفاصيل ', 'Details for ') + p.name[lang]}>
          <img
            loading="lazy"
            width="508"
            height="337"
            style={{ objectFit: c.fit, ...(c.fit ? { width: '100%', height: '100%' } : {}) }}
            src={images[0]}
            srcSet={
              images[0].startsWith('/library/')
                ? images[0] + '?small=1 480w, ' + images[0] + ' 1200w'
                : undefined
            }
            sizes="(max-width:768px) 50vw, 25vw"
            alt={p.name[lang] + ' ' + (v?.color[lang] ?? '')}
          />
          {c.alternate !== false && c.hover !== false && images[1] && (
            <img
              className="alternate"
              loading="lazy"
              width="508"
              height="337"
              style={{ objectFit: c.fit, ...(c.fit ? { width: '100%', height: '100%' } : {}) }}
              src={images[1]}
              alt=""
            />
          )}
        </a>
        <div hidden={c.wishlist === false} className="heart">
          <Favorite p={p} />
        </div>
        {c.badge !== false && p.badge && (
          <span
            className="badge"
            style={{
              background: c.badgeColor,
              borderRadius: c.badgeShape === 'pill' ? 60 : c.badgeShape ? 0 : undefined,
            }}
          >
            {p.badge[lang]}
          </span>
        )}
        <div className="quick">
          {c.quick !== false && (
            <Button
              size="icon"
              variant="light"
              aria-label={tr('نظرة سريعة ', 'Quick view ') + p.name[lang]}
              onClick={() => open({ p, sku: v?.sku })}
            >
              <Eye size={21} />
            </Button>
          )}
          {c.add !== false && <Add small p={p} v={v} />}
        </div>
      </div>
      <div
        className="product-info"
        style={{ order: c.nameFirst ? -1 : 0, display: c.priceBelow ? 'block' : undefined }}
      >
        <Name>
          <a href={url}>{p.name[lang]}</a>
        </Name>
        <Price p={p} v={v} />
      </div>
      <small>
        {c.brand !== false && p.brand?.name[lang]}{' '}
        {c.stock === false && !p.demo
          ? null
          : v?.available
            ? p.demo
              ? tr('· عرض فقط', '· Preview')
              : tr('· متاح', '· In stock')
            : tr('· غير متاح', '· Unavailable')}
      </small>
      {c.swatches !== false && <Swatches p={p} v={v} choose={(v) => set(v.sku)} />}
    </article>
  )
}
export function Grid({ items, rail = false }: { items: Product[]; rail?: boolean }) {
  const { tr, lang } = useShop()
  const { page, path } = useShop(),
    site = page.content.site
  const design =
    site?.collectionCards?.find((x) => path === 'collection/' + x.collectionId)?.design ?? site?.cards
  const list = useRef<HTMLDivElement>(null)
  function step(n: number) {
    const el = list.current
    if (el) el.scrollBy({ left: n * (lang === 'ar' ? -1 : 1) * el.clientWidth * 0.8 })
  }
  return (
    <>
      <div
        style={
          { '--cols': design?.columns, '--phone-cols': design?.mobileColumns } as React.CSSProperties
        }
        data-grid={design?.columns}
        data-phone={design?.mobileColumns}
        className={'products' + (rail ? ' rail' : '')}
        ref={list}
      >
        {items.map((p) => (
          <Card key={p.slug} p={p} />
        ))}
      </div>
      {rail && items.length > 1 && (
        <div className="rail-controls">
          <button aria-label={tr('السابق', 'Previous')} onClick={() => step(-1)}>
            {lang === 'ar' ? <ArrowRight /> : <ArrowLeft />}
          </button>
          <button aria-label={tr('التالي', 'Next')} onClick={() => step(1)}>
            {lang === 'ar' ? <ArrowLeft /> : <ArrowRight />}
          </button>
        </div>
      )}
    </>
  )
}
function Gallery({ p, v, compact }: { p: Product; v?: Variant; compact: boolean }) {
  const { lang, tr, setZoom, open } = useShop()
  const images = v?.images ?? [p.image]
  const list = useRef<HTMLDivElement>(null)
  const [model, show] = useState(false)
  return (
    <div className="gallery">
      {model && v?.glb ? (
        <Suspense fallback={<p>…</p>}>
          <Model url={v.glb} fallback={() => show(false)} />
        </Suspense>
      ) : (
        <div ref={list} className="slides">
          {images.map((image, i) => (
            <button
              key={image}
              aria-label={tr('تكبير الصورة ', 'Zoom photo ') + (i + 1)}
              onClick={() => {
                setZoom(image)
                open('zoom')
              }}
            >
              <img
                width="760"
                height="505"
                fetchPriority={i ? 'auto' : 'high'}
                alt={p.name[lang] + ' ' + (v?.color[lang] ?? '')}
                src={image}
              />
              <ZoomIn />
            </button>
          ))}
        </div>
      )}
      <div className="thumbs">
        {images.map((image, i) => (
          <button
            key={image}
            aria-label={tr('صورة ', 'Photo ') + (i + 1)}
            onClick={() => {
              show(false)
              requestAnimationFrame(() =>
                list.current?.children[i]?.scrollIntoView({ block: 'nearest', inline: 'center' }),
              )
            }}
          >
            <img width="76" height="51" src={image} alt="" />
          </button>
        ))}
        {v?.glb && !compact && (
          <button onClick={() => show(!model)}>
            <Box />
            3D
          </button>
        )}
      </div>
    </div>
  )
}
export function Detail({ p, sku, compact = false }: { p: Product; sku?: string; compact?: boolean }) {
  const { tr, lang, href, products, active, select } = useShop()
  const supportPhone = useShop().page.content.whatsapp
  const recent = useLists((s) => s.recent)
  const [local, set] = useState(sku)
  const v = (compact ? p.variants.find((v) => v.sku === local) : active) ?? p.variants[0]
  const t = useTranslations()
  const csrf = useLists((s) => s.state?.csrf)
  useEffect(() => {
    if (v && !p.demo)
      metric(
        csrf,
        eventFor('view_item', [
          { sku: v.sku, quantity: 1, unit: v.price.minor + (v.lenses?.[0]?.surcharge.minor ?? 0) },
        ]),
      )
  }, [csrf, v, p.demo])
  const mm = v?.dimensions
  const [past, restore] = useState<Product[]>([])
  useEffect(() => {
    if (compact) return
    const missing = recent.filter((slug) => !products.some((item) => item.slug === slug))
    if (!missing.length) return
    const abort = new AbortController()
    void loadProducts(new URLSearchParams({ slugs: missing.join(',') }), abort.signal)
      .then((r) => restore(r.items))
      .catch(() => {})
    return () => abort.abort()
  }, [recent, products, compact])
  const others = [...products, ...past].filter((q) => p.slug !== q.slug)
  const last = recent.flatMap((slug) => others.filter((q) => q.slug === slug)).slice(0, 4)
  const Heading = compact ? 'h2' : 'h1'
  return (
    <>
      <div className={compact ? 'compact' : 'detail'}>
        <Gallery compact={compact} p={p} v={v} key={v?.sku} />
        <div className="spec">
          {p.description && <p>{p.description[lang]}</p>}
          <p>{p.brand?.name[lang]}</p>
          <div className="split">
            <Heading>{p.name[lang]}</Heading>
            <Favorite p={p} />
          </div>
          <Price p={p} v={v} />
          <p>
            {['sun', 'optical'].includes(p.category) ? t(p.category) : p.category} · {p.shape[lang]} ·{' '}
            {p.material[lang]}
          </p>
          {v && (
            <>
              <b>
                {v.color[lang]} · {v.size}
              </b>
              <Swatches p={p} v={v} choose={(item) => (compact ? set(item.sku) : select(item))} />
            </>
          )}
          {!compact && v && supportPhone && (
            <a
              className="under"
              href={
                'https://wa.me/' +
                supportPhone +
                '?text=' +
                encodeURIComponent('أهلاً يــوســف، ممكن تساعدني في مقاس ' + p.name.ar + '، كود ' + v.sku)
              }
            >
              {tr('مساعدة في المقاس', 'Size assistance')}
            </a>
          )}
          {p.demo ? (
            <p className="notice">{t('demo')}</p>
          ) : (
            v?.available && <p>{tr('متاح', 'In stock')}</p>
          )}
          <div className={compact ? '' : 'purchase'}>
            <Add p={p} v={v} />
          </div>
          {compact ? (
            <a className="under" href={href('/product/' + p.slug) + (v ? '?sku=' + v.sku : '')}>
              {t('details')}
            </a>
          ) : (
            mm && (
              <div className="measure">
                <h2>{tr('مقاسات الإطار بالملّيمتر', 'Measurements in mm')}</h2>
                <div dir="ltr">
                  <Frame shape={p.shape.en} />
                  <svg
                    viewBox="0 0 124 64"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="3"
                    aria-hidden="true"
                  >
                    <path d="M8 4L12 57M10 16L95 16Q105 16 117 39M12 49H116M13 46V52M116 46V52" />
                  </svg>
                </div>
                <div>
                  {[tr('العدسة', 'Lens'), tr('الكوبري', 'Bridge'), tr('الذراع', 'Temple')].map(
                    (l, i) => (
                      <span key={l}>
                        {l} <b>{[mm.lensWidth, mm.bridge, mm.temple][i]}</b>
                      </span>
                    ),
                  )}
                </div>
              </div>
            )
          )}
        </div>
      </div>
      {!compact && (
        <>
          {others.length > 0 && (
            <section>
              <h2>{tr('ممكن يعجبك', 'You may also like')}</h2>
              <Grid
                rail
                items={[...others]
                  .sort((a, b) => Number(b.category === p.category) - Number(a.category === p.category))
                  .slice(0, 4)}
              />
            </section>
          )}
          {!!last.length && (
            <section>
              <h2>{tr('شوفتها قريب', 'Recently viewed')}</h2>
              <Grid rail items={last} />
            </section>
          )}
        </>
      )}
    </>
  )
}
export function Pick({
  p,
  v,
  choices,
  criteria,
}: {
  p: Product
  v: Variant
  choices: string[]
  criteria: (boolean | undefined)[]
}) {
  const { tr } = useShop()
  return (
    <>
      <p>
        {tr(
          'نقطة لكل تطابق في الشكل والستايل واللون والسعر والاستخدام.',
          'One point each for shape, style, color, price and use.',
        )}
      </p>
      <div className="reasons">
        {choices.map((item, i) => (
          <span key={item}>
            {criteria[i] ? <Check size={16} /> : <span>−</span>}
            {item}
          </span>
        ))}
      </div>
      <Card p={p} sku={v.sku} />
    </>
  )
}
