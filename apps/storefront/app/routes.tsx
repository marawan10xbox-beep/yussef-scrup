import { useTranslations } from 'next-intl'
import { useState, useEffect } from 'react'
import { SlidersHorizontal, X, Minus, Plus } from 'lucide-react'
import { Button } from '@ye/ui'
import { price } from '@ye/shared'
import dynamic from 'next/dynamic'
const Purchase = dynamic(() => import('./purchase').then((m) => m.Purchase))
const Estimate = dynamic(() => import('./purchase').then((m) => m.Estimate))
import { brandLinks, useShop, useLists, update, loadProducts } from './shop'
import { browse, shapes, type Params, routeFilter, browseParams } from './discovery'
import { label } from './labels'
import { Grid, Detail } from './products'
import { Block } from './home'
export function Empty({ search = false }: { search?: boolean }) {
  const t = useTranslations(),
    { href } = useShop()
  return (
    <div className="empty">
      <p role="status">{t(search ? 'emptySearch' : 'empty')}</p>
      <Button asChild>
        <a href={href('/products')}>{t('showAll')}</a>
      </Button>
    </div>
  )
}
export function Cart() {
  const { lang, tr, products, href } = useShop(),
    { state, busy, change } = useLists(),
    t = useTranslations()
  if (!state || (!state.cart.lines.length && busy)) return <p role="status">{tr('لحظة…', 'Loading…')}</p>
  if (!state.cart.lines.length) return <Empty />
  const q = state.quote
  const cross = products.find(
    (p) => p.variants.some((v) => v.available) && !q.items.some((i) => i.productId === p.slug),
  )
  return (
    <div className="flow">
      {state.cart.lines.map(({ sku, quantity, lens }) => {
        const i = q.items.find((x) => x.sku === sku && x.lensId === lens)
        return (
          <div className="cart-line" key={sku + ':' + lens}>
            {i ? (
              <a href={href('/product/' + i.productId + '?sku=' + sku)}>
                <img src={i.image} width="86" height="70" alt="" />
                <b>{i.name[lang]}</b>
              </a>
            ) : (
              <bdi>{sku}</bdi>
            )}
            <div>
              {i && (
                <>
                  <p>
                    {i.color[lang]} · {i.size} · {i.lens?.[lang]}
                  </p>
                  <bdi>{price(i.unit * quantity, lang)}</bdi>
                </>
              )}
              {q.blocked.includes(sku) && (
                <p role="alert">{tr('الكمية غير متاحة', 'Quantity unavailable')}</p>
              )}
              <div className="quantity">
                <button
                  disabled={busy || quantity === 1}
                  aria-label={tr('تقليل', 'Decrease')}
                  onClick={() => change(sku, -1, lens)}
                >
                  <Minus size={15} />
                </button>
                <span>{quantity}</span>
                <button
                  disabled={busy || quantity === 9}
                  aria-label={tr('زيادة', 'Increase')}
                  onClick={() => change(sku, 1, lens)}
                >
                  <Plus size={15} />
                </button>
                <button
                  disabled={busy}
                  aria-label={t('remove') + ' ' + sku}
                  onClick={() => change(sku, -9, lens)}
                >
                  <X size={17} />
                </button>
              </div>
              {i && (
                <button
                  disabled={busy}
                  className="under"
                  onClick={() => void update('cart', { save: sku, lens })}
                >
                  {tr('احفظها لبعدين', 'Save for later')}
                </button>
              )}
            </div>
          </div>
        )
      })}
      <Estimate state={state} />
      {!q.blocked.length && (
        <Button className="orange" asChild>
          <a href={href('/checkout')}>{label('checkout', lang)}</a>
        </Button>
      )}
      {cross && (
        <a className="under" href={href('/product/' + cross.slug)}>
          {tr('ممكن يعجبك', 'You may also like')} · {cross.name[lang]}
        </a>
      )}
    </div>
  )
}
export function Filters() {
  const { query, tr, lang, products, href, path, filters } = useShop()
  const fields: Record<string, [string, string[]]> = {
    shape: [tr('الشكل', 'Shape'), filters?.shapes ?? shapes],
    color: [tr('اللون', 'Color'), filters?.colors ?? []],
    gender: [tr('الفئة', 'Gender'), ['women', 'men', 'kids']],
    material: [
      tr('الخامة', 'Material'),
      filters?.materials ?? Array.from(new Set(products.map((p) => p.material.en))),
    ],
    brand: [
      tr('الماركة', 'Brand'),
      filters?.brands.map((b) => b.slug) ??
        Array.from(new Set(products.flatMap((p) => (p.brand ? [p.brand.slug] : [])))),
    ],
  }
  const [values, set] = useState<Params>(query)
  const fixed = routeFilter(path)
  const [count, setCount] = useState<number>()
  useEffect(() => {
    const abort = new AbortController()
    const id = setTimeout(
      () =>
        void loadProducts(browseParams(path, { ...values, page: '1' }), abort.signal)
          .then((r) => setCount(r.total))
          .catch(() => {}),
      200,
    )
    return () => {
      clearTimeout(id)
      abort.abort()
    }
  }, [values, path])
  return (
    <form className="facets" action={href('/' + path)} method="get">
      {['q', 'sort'].map((k) => query[k] && <input key={k} type="hidden" name={k} value={query[k]} />)}
      <fieldset>
        <legend>{tr('السعر بالجنيه', 'Price in EGP')}</legend>
        <div className="split">
          {['min', 'max'].map((k, i) => (
            <label key={k}>
              {i ? tr('لحد', 'To') : tr('من', 'From')}
              <input
                className="field"
                type="number"
                name={k}
                min={0}
                step="0.01"
                inputMode="decimal"
                value={values[k] ?? ''}
                onChange={(e) => set({ ...values, [k]: e.target.value })}
              />
            </label>
          ))}
        </div>
      </fieldset>
      {Object.entries(fields).map(
        ([k, [title, options]]) =>
          !fixed[k] && (
            <fieldset key={k}>
              <legend>{title}</legend>
              {options.map((v) => (
                <label key={v}>
                  <input
                    type="checkbox"
                    name={k}
                    value={v}
                    checked={values[k] === v}
                    onChange={() => set({ ...values, [k]: v === values[k] ? '' : v })}
                  />
                  {k === 'brand'
                    ? (filters?.brands.find((b) => b.slug === v)?.name[lang] ??
                      products.find((p) => p.brand?.slug === v)?.brand?.name[lang] ??
                      v)
                    : label(v, lang)}
                </label>
              ))}
            </fieldset>
          ),
      )}
      <Button type="submit" className="orange">
        {tr('اعرض النتائج', 'Show results')} {count === undefined ? '' : ' (' + count + ')'}
      </Button>
    </form>
  )
}
export function Listing() {
  const { lang, path, query, open, products, href, tr, sections } = useShop()
  const [base, slug] = path.split('/')
  const favorites = useLists((s) => s.favorites)
  const { listing, filters } = useShop()
  const title =
    base === 'brand'
      ? (brandLinks(sections).find((b) => b.href === '/' + path)?.label[lang] ??
        filters?.brands.find((b) => b.slug === slug)?.name[lang] ??
        products.find((p) => p.brand?.slug === slug)?.brand?.name[lang])
      : label(slug ?? base, lang)
  const items = base === 'wishlist' ? browse(favorites, query) : (listing?.items ?? [])
  const update = (change: Params) =>
    href('/' + path) + '?' + new URLSearchParams({ ...query, page: '1', ...change })
  return (
    <>
      <h1>{title}</h1>
      {base === 'brand' && (
        <p>
          {tr(
            'اسم مرجعي فقط. لا ندّعي التوكيل أو توفر منتجات الماركة.',
            'Reference only. No authorization or availability is implied.',
          )}
        </p>
      )}
      {base === 'search' && (
        <form method="get">
          <input
            type="search"
            name="q"
            className="field"
            aria-label={tr('بحث', 'Search')}
            defaultValue={query.q}
          />
        </form>
      )}
      <div className="split refinements">
        {base !== 'wishlist' && (
          <Button variant="outline" onClick={() => open('filter')}>
            <SlidersHorizontal size={18} />
            {tr('فلتر', 'Filter')}
          </Button>
        )}
        <span>
          {listing?.total ?? items.length} {tr('نتيجة', 'results')}
        </span>
        <select
          aria-label={tr('ترتيب', 'Sort')}
          value={query.sort ?? ''}
          onChange={(e) => location.assign(update({ sort: e.target.value }))}
        >
          <option value="">{tr('اختيارات يوسف', 'Featured')}</option>
          <option value="asc">{tr('الأقل سعرًا', 'Price ↑')}</option>
          <option value="desc">{tr('الأعلى سعرًا', 'Price ↓')}</option>
        </select>
      </div>
      <div className="chips">
        {['min', 'max', 'gender', 'shape', 'color', 'material', 'brand', 'q'].map(
          (k) =>
            query[k] && (
              <a
                key={k}
                aria-label={tr('إزالة فلتر ', 'Remove filter ') + label(query[k], lang)}
                href={update({ [k]: '' })}
              >
                {k === 'min' ? '≥ ' : k === 'max' ? '≤ ' : ''}
                {label(query[k], lang)}
                <X size={16} />
              </a>
            ),
        )}
      </div>
      {listing && listing.total > listing.limit && (
        <nav className="pager">
          {listing.page > 1 && (
            <a className="under" href={update({ page: String(listing.page - 1) })}>
              {tr('السابق', 'Previous')}
            </a>
          )}
          <span>
            {listing.page} / {Math.ceil(listing.total / listing.limit)}
          </span>
          {listing.page * listing.limit < listing.total && (
            <a className="under" href={update({ page: String(listing.page + 1) })}>
              {tr('التالي', 'Next')}
            </a>
          )}
        </nav>
      )}
      {items.length ? <Grid items={items} /> : <Empty search={base !== 'wishlist'} />}
    </>
  )
}
function Info() {
  const { path, lang, tr, href, sections, page } = useShop()
  const [base, key] = path.split('/')
  const site = page.content.site,
    policy = site?.[key as 'privacy' | 'returns' | 'terms' | 'shipping']
  const whats = page.content.whatsapp
  const title = label(key ?? base, lang)
  const link = (route: string) => (
    <a className="under" href={href('/' + route)}>
      {label(route, lang)}
    </a>
  )
  const about = sections.find((s) => s.id === 'about')
  const faq = sections.find((s) => s.type === 'faq')
  const offline = (
    <p>
      {tr(
        'دي معاينة بس. الخدمة لسه مش متاحة ومش بنجمع بيانات هنا.',
        'Preview only. This service is offline and we collect no information here.',
      )}
    </p>
  )
  return (
    <div className="information">
      <h1>{title}</h1>
      {base === 'about' && (
        <>
          {(page.demo || site?.aboutImage) && (
            <img width="1400" height="600" src={site?.aboutImage ?? '/demo/optical.webp'} alt="" />
          )}
          <p>{site?.about?.[lang]}</p>
          {about && <Block s={about} />}
        </>
      )}
      {base === 'contact' && (
        <>
          <p>{site?.contact?.[lang]}</p>
          <p>{site?.address?.[lang]}</p>
          <p>{site?.hours?.[lang]}</p>
          {site?.phone && <a href={'tel:' + site.phone}>{site.phone}</a>}
          {whats && (
            <>
              <p>{tr('محتاج مساعدة في اختيار الإطار؟', 'Need help choosing a frame?')}</p>
              <Button className="orange" asChild>
                <a href={'https://wa.me/' + whats}>
                  WhatsApp <bdi>{'0' + whats.slice(2)}</bdi>
                </a>
              </Button>
            </>
          )}
          {link('faq')}
        </>
      )}
      {base === 'faq' &&
        (faq ? (
          <Block s={faq} />
        ) : (
          <>
            <details>
              <summary>{tr('أعرف مقاسي إزاي؟', 'How can I check my size?')}</summary>
              {tr(
                'قارن أرقام ذراع نضارتك بمقاسات العدسة والكوبري والذراع على صفحة الإطار.',
                'Compare the numbers inside your frame with the lens, bridge and temple measurements on each product page.',
              )}
            </details>
            <details>
              <summary>{tr('المفضلة بتتحفظ فين؟', 'Where are favorites stored?')}</summary>
              {tr('في حسابك أو جلسة الضيف.', 'Favorites are saved with your guest session or account.')}
            </details>
            {link('contact')}
          </>
        ))}
      {base === 'policy' && policy ? (
        <p>{policy[lang]}</p>
      ) : (
        base === 'policy' && (
          <>
            {key === 'privacy' && (
              <p>
                {tr(
                  'بنحفظ المفضلة والحقيبة على السيرفر وآخر إطارات شوفتها في التبويب ده.',
                  'We store your bag and favorites on the server. Recent views stay in this tab.',
                )}
              </p>
            )}
            <p>
              {tr(
                'السياسة لسه ما اتنشرتش. تقدر تسألنا عن التفاصيل.',
                'This policy is pending publication. Contact us with questions.',
              )}
            </p>
            {link('contact')}
          </>
        )
      )}
      {['checkout', 'account', 'tracking'].includes(base) && <Purchase />}
      {base === 'newsletter' &&
        (() => {
          const footer = sections.find((s) => s.type === 'footer')
          const signup = footer?.props.newsletter
          return signup && /^https:\/\//.test(signup.href) ? (
            <a className="under" href={signup.href}>
              {signup.label[lang]}
            </a>
          ) : (
            <>
              {page.demo ? (
                offline
              ) : (
                <p>{tr('الاشتراك غير متاح حاليًا', 'Subscriptions are currently unavailable.')}</p>
              )}
              {link('products')}
            </>
          )
        })()}
    </div>
  )
}
export function Route() {
  const { path, href, products, lang, sections } = useShop()
  const [base, slug] = path.split('/')
  const p = products.find((p) => p.slug === slug)
  return (
    <div className="wrap route">
      <nav className="crumbs">
        <a href={href('/')}>{lang === 'ar' ? 'الرئيسية' : 'Home'}</a> /{' '}
        <a href={href('/products')}>{label('products', lang)}</a>
      </nav>
      {base === 'product' && p ? (
        <Detail p={p} />
      ) : base === 'brands' ? (
        <>
          <h1>{label('brands', lang)}</h1>
          {sections
            .filter((s) => s.type === 'brands')
            .map((s) => (
              <Block key={s.id} s={s} />
            ))}
        </>
      ) : ['category', 'collection', 'brand', 'search', 'products', 'offers', 'wishlist'].includes(
          base,
        ) ? (
        <Listing />
      ) : (
        <Info />
      )}
    </div>
  )
}
