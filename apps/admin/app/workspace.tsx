import { useState, useEffect, useRef } from 'react'
import { useQueryClient, useQuery } from '@tanstack/react-query'
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  Glasses,
  Palette,
  Users,
  Store,
  ChevronRight,
  X,
  Settings,
  PanelRight,
  Search,
  Bell,
  Moon,
  Sun,
  LogOut,
  Tag,
  ArrowUpRight,
} from 'lucide-react'
import { Mark, Credit } from '@ye/ui'
import type { Locale } from '@ye/shared'
import { Desk, labels, origin, type Account, type Call } from './fields'
import { Overview, Media, Team, Audit } from './control'
import { Operations } from './operations'
import { Builder } from './builder'
import { Records } from './records'
const editor = ['studio', 'theme', 'cards', 'motion', 'site']
const groups = [
  {
    id: 'overview',
    title: ['الرئيسية', 'Overview'],
    Icon: LayoutDashboard,
    links: { 'analytics-read': ['analytics', 'reports'] },
  },
  {
    id: 'sales',
    title: ['الطلبات والدعم', 'Sales & support'],
    Icon: ShoppingBag,
    links: { 'orders-write': ['orders'], 'payment-review': ['inbox'], 'support-write': ['tickets'] },
  },
  {
    id: 'catalog',
    title: ['الكتالوج', 'Catalog'],
    Icon: Package,
    links: {
      'catalog-write': ['products', 'variants', 'inventory', 'brands', 'categories', 'collections'],
    },
  },
  {
    id: 'frames',
    title: ['مواصفات النظارات', 'Eyewear'],
    Icon: Glasses,
    links: {
      'catalog-write': ['materials', 'shapes', 'colors', 'measurements', 'lensOptions', 'attributes'],
    },
  },
  {
    id: 'design',
    title: ['تصميم المتجر', 'Store design'],
    Icon: Palette,
    links: { 'cms-read': editor, 'media-write': ['media'], 'cms-publish': ['themes', 'pageSections'] },
  },
  {
    id: 'marketing',
    title: ['التسويق', 'Marketing'],
    Icon: Tag,
    links: { 'marketing-write': ['campaigns', 'promotions', 'coupons'] },
  },
  {
    id: 'settings',
    title: ['إعدادات البيع', 'Store settings'],
    Icon: Settings,
    links: {
      'commerce-write': ['shippingZones', 'shippingRates'],
      'payments-manage': ['methods'],
      'settings-write': ['business'],
    },
  },
  {
    id: 'access',
    title: ['الفريق والأمان', 'Team & security'],
    Icon: Users,
    links: { '': ['team'], 'audit-read': ['audit'] },
  },
] satisfies {
  id: string
  title: [string, string]
  Icon: typeof Package
  links: Record<string, string[]>
}[]
export function Workspace({
  account,
  lang,
  api,
  base,
}: {
  account: Account
  lang: Locale
  api: Call
  base: string
}) {
  const t = (ar: string, en: string) => (lang === 'ar' ? ar : en)
  const name = (s: string) =>
    t(
      labels[s] ?? s,
      s.replace(/([A-Z])/g, ' $1').replace(/^./, (c) => c.toUpperCase()),
    )
  const visible = groups
    .map((group) => ({
      ...group,
      items: Object.entries(group.links).flatMap(([role, links]) =>
        !role || account.permissions.includes(role) ? links : [],
      ),
    }))
    .filter((group) => group.items.length)
  const options = visible.flatMap((group) => group.items.map((key) => ({ key, group })))
  const [tab, select] = useState(options[0].key),
    [term, search] = useState(''),
    [dark, toggle] = useState(false),
    [mini, collapse] = useState(false),
    [message, notify] = useState(''),
    [alerts, set] = useState<string[]>([])
  const current = visible.find((group) => group.items.includes(tab)) ?? visible[0]
  const drawer = useRef<HTMLDialogElement>(null)
  const tabs = useRef<HTMLElement>(null)
  const dialog = useRef<HTMLDialogElement>(null),
    client = useQueryClient()
  function fail(e: unknown) {
    const code = e instanceof Error ? e.message : ''
    notify(
      (
        {
          409: t('تعارض، راجع آخر نسخة', 'Conflict, check latest version'),
          401: t('راجع كلمة السر أو الجلسة', 'Check password or session'),
          403: t('الصلاحية غير متاحة', 'Permission denied'),
          429: t('استنى دقيقة وحاول تاني', 'Try again in a minute'),
        } as Record<string, string>
      )[code] ??
        t(
          'تعذر التنفيذ. راجع الحقول والإعدادات والاتصال',
          'Unable to complete. Check fields, configuration and connection',
        ),
    )
  }
  const safe = () =>
    !document.body.dataset.dirty ||
    confirm(t('في تغييرات لسه ماتحفظتش. تغادر؟', 'Leave with unsaved changes?'))
  function go(k: string) {
    if (!options.some((o) => o.key === k)) return
    const sameEditor = editor.includes(tab) && editor.includes(k)
    if (tab !== k && !sameEditor && !safe()) return
    select(k)
    drawer.current?.close()
    notify('')
    dialog.current?.close()
    window.scrollTo(0, 0)
  }
  useEffect(() => {
    tabs.current
      ?.querySelector('[aria-current]')
      ?.scrollIntoView({ block: 'nearest', inline: 'nearest' })
  }, [tab])
  useEffect(() => {
    toggle(localStorage.getItem('ye-dark') === '1')
    function open(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        if (document.querySelector('dialog[open]')) return
        show(false)
        dialog.current?.showModal()
      }
    }
    window.addEventListener('keydown', open)
    return () => window.removeEventListener('keydown', open)
  }, [])
  useEffect(() => {
    if (message) set((a) => [message, ...a].slice(0, 15))
  }, [message])
  const [log, show] = useState(false)
  const pending = useQuery({
    queryKey: ['inbox'],
    enabled: account.permissions.includes('payment-review'),
    queryFn: async () => ((await api('admin/inbox')) as unknown[]).length,
    refetchInterval: 60000,
  })
  const results = useQuery({
    queryKey: ['search', term],
    enabled: term.trim().length > 1,
    queryFn: () =>
      api('products?limit=5&q=' + encodeURIComponent(term.trim())) as Promise<{
        items: { name: Record<string, string>; slug: string }[]
      }>,
  })
  const navigation = (
    <>
      <a
        className="rail-logo"
        href={origin + '/' + lang}
        target="_blank"
        rel="noreferrer"
        aria-label={t('زيارة المتجر', 'Open storefront')}
      >
        <Mark />
      </a>
      <nav aria-label={t('أقسام الإدارة', 'Workspace navigation')}>
        {visible.map(({ id, title, items, Icon }) => (
          <button
            key={id}
            data-testid={'group-' + id}
            title={t(...title)}
            aria-label={t(...title)}
            aria-current={id === current.id ? 'true' : undefined}
            onClick={() => go(id === current.id ? tab : items[0])}
          >
            <Icon size={19} />
            <span>{t(...title)}</span>
            {id === 'sales' && !!pending.data && <b>{pending.data}</b>}
          </button>
        ))}
      </nav>
      <a
        className="store-link"
        href={origin + '/' + lang}
        target="_blank"
        rel="noreferrer"
        aria-label={t('فتح المتجر', 'View store')}
      >
        <Store size={18} />
        <span>{t('فتح المتجر', 'View store')}</span>
        <ArrowUpRight size={15} />
      </a>
    </>
  )
  return (
    <Desk.Provider value={{ api, lang, t, name, account, go, notify, fail }}>
      <div className="desk" data-mini={mini} data-dark={dark}>
        <aside className="rail">{navigation}</aside>
        <dialog
          className="mobile-rail"
          ref={drawer}
          aria-label={t('أقسام الإدارة', 'Workspace navigation')}
          onClick={(e) => {
            if (e.target === e.currentTarget) drawer.current?.close()
          }}
        >
          <div className="rail">
            <button
              className="close-nav"
              onClick={() => drawer.current?.close()}
              aria-label={t('إغلاق', 'Close')}
            >
              <X size={17} />
            </button>
            {navigation}
          </div>
        </dialog>
        <div className="work">
          <div className="top">
            <button
              aria-label={t('القائمة', 'Menu')}
              onClick={() =>
                window.matchMedia('(max-width:900px)').matches
                  ? drawer.current?.showModal()
                  : collapse(!mini)
              }
            >
              <PanelRight />
            </button>
            <div className="crumb">
              {t(...current.title)} <ChevronRight size={14} />
              <b>{name(tab)}</b>
            </div>
            <button
              className="finder"
              onClick={() => {
                show(false)
                dialog.current?.showModal()
              }}
            >
              <Search size={18} />
              <span>{t('دور على أداة أو منتج', 'Find tools or products')}</span>
              <kbd>Ctrl K</kbd>
            </button>
            <button
              aria-label={t('الإشعارات', 'Notifications')}
              onClick={() => {
                show(true)
                dialog.current?.showModal()
              }}
            >
              <Bell />
              {pending.data || ''}
            </button>
            <button
              aria-label={t('المظهر', 'Appearance')}
              onClick={() => {
                localStorage.setItem('ye-dark', dark ? '0' : '1')
                toggle(!dark)
              }}
            >
              {dark ? <Sun /> : <Moon />}
            </button>
            <a href={lang === 'ar' ? '/en' : '/ar'}>{t('EN', 'عربي')}</a>
            <button
              aria-label={t('خروج', 'Sign out')}
              onClick={async () => {
                if (safe())
                  try {
                    await api('auth/logout', 'POST', {}, account.csrf)
                    client.setQueryData(['self'], null)
                    client.removeQueries({ predicate: (q) => q.queryKey[0] !== 'self' })
                  } catch (e) {
                    fail(e)
                  }
              }}
            >
              <LogOut />
            </button>
          </div>
          <div className="surface">
            <div className="page-head">
              <h1>{t(...current.title)}</h1>
              {account.demo && <span className="demo-tag">{t('نسخة تجريبية', 'Demo store')}</span>}
            </div>
            <nav ref={tabs} className="subnav" aria-label={t(...current.title)}>
              {current.items.map((key) => (
                <button
                  key={key}
                  data-testid={'nav-' + key}
                  aria-current={key === tab ? 'page' : undefined}
                  onClick={() => go(key)}
                >
                  {name(key)}
                </button>
              ))}
            </nav>
            {message && (
              <p role="status" className="result">
                {message} <button onClick={() => notify('')}>×</button>
              </p>
            )}
            {tab === 'analytics' || tab === 'reports' ? (
              <Overview detailed={tab === 'reports'} />
            ) : tab === 'team' ? (
              <Team />
            ) : tab === 'audit' ? (
              <Audit />
            ) : tab === 'media' ? (
              <Media />
            ) : editor.includes(tab) ? (
              <Builder tab={tab} />
            ) : ['inbox', 'orders'].includes(tab) ? (
              <Operations
                key={tab}
                session={account}
                api={api}
                base={base}
                lang={lang}
                inbox={tab === 'inbox'}
              />
            ) : (
              <Records key={tab} kind={tab} />
            )}
          </div>
          <footer className="admin-credit">
            <Credit />
          </footer>
        </div>
        <dialog
          ref={dialog}
          className="palette"
          aria-label={t('الأدوات', 'Tools')}
          onClose={() => {
            show(false)
            search('')
          }}
        >
          <button onClick={() => dialog.current?.close()}>{t('إغلاق', 'Close')}</button>
          {log ? (
            <>
              {pending.data ? (
                <button onClick={() => go('inbox')}>
                  {name('inbox')} · {pending.data}
                </button>
              ) : null}
              {!alerts.length && <p>—</p>}
              {alerts.map((v, i) => (
                <p key={i}>{v}</p>
              ))}
            </>
          ) : (
            <>
              <label>
                {name('search')}
                <input autoFocus value={term} onChange={(e) => search(e.target.value)} />
              </label>
              {options
                .filter((o) =>
                  (name(o.key) + ' ' + o.key + ' ' + t(...o.group.title))
                    .toLowerCase()
                    .includes(term.toLowerCase()),
                )
                .map((o) => (
                  <button key={o.key} onClick={() => go(o.key)}>
                    {name(o.key)} <small>{t(...o.group.title)}</small>
                  </button>
                ))}
              {results.data?.items.map((p) => (
                <a
                  key={p.slug}
                  target="_blank"
                  rel="noreferrer"
                  href={origin + '/' + lang + '/product/' + p.slug}
                >
                  {p.name[lang]} ↗
                </a>
              ))}
            </>
          )}
        </dialog>
      </div>
    </Desk.Provider>
  )
}
