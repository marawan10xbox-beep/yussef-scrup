import { useState } from 'react'
import {
  Banknote,
  Wallet,
  ShoppingBag,
  Users,
  PackageCheck,
  PackageOpen,
  Download,
  ArrowUpRight,
  Glasses,
  Truck,
  CircleDollarSign,
  ReceiptText,
  BadgePercent,
  Undo2,
} from 'lucide-react'
import { useQuery } from '@tanstack/react-query'
import { cairo, grants, toUTC } from '@ye/contracts'
import { price } from '@ye/shared'
import { csv, origin, useDesk, type Data } from './fields'
type Period = { metrics: Record<string, number>; groups: Record<string, Record<string, number>> }
const icons: Record<string, typeof Wallet> = {
  revenue: Banknote,
  net: Wallet,
  orders: ShoppingBag,
  customers: Users,
  average: ReceiptText,
  confirmed: PackageCheck,
  pending: CircleDollarSign,
  shipments: Truck,
  returns: Undo2,
  refunds: Wallet,
  coupons: BadgePercent,
}
export function Overview({ detailed }: { detailed: boolean }) {
  const { api, t, name, lang, go, account } = useDesk()
  const day = (offset: number) =>
    cairo(new Date(Date.now() + offset * 86400000).toISOString()).slice(0, 10)
  const [start, set] = useState(day(-29)),
    [end, until] = useState(day(0))
  const valid = !!start && !!end && start <= end
  const path =
    'admin/analytics?' +
    new URLSearchParams({
      start: !valid ? '' : toUTC(start + 'T00:00') || toUTC(start + 'T01:00'),
      end: !valid ? '' : new Date((Date.parse(toUTC(end + 'T23:59')) || 0) + 60000).toISOString(),
    })
  const q = useQuery({
    queryKey: [path],
    enabled: valid,
    queryFn: () =>
      api(path) as Promise<{
        current: Period
        previous: Period
        low: number
        empty: number
        stock: { sku: string; left: number }[]
      }>,
  })
  const d = valid ? q.data : undefined
  const format = (k: string, n: number) =>
    ['revenue', 'net', 'average', 'refunds', 'methods', 'days', 'regions', 'campaigns'].includes(k)
      ? price(n, lang)
      : n
  const metrics = Object.entries(d?.current.metrics ?? {}).sort(
    ([a], [b]) => Number(b === 'revenue') - Number(a === 'revenue'),
  )
  const primary = ['revenue', 'net', 'orders', 'customers']
  const days = Object.entries(d?.current.groups.days ?? {}).sort(([a], [b]) => a.localeCompare(b))
  const high = Math.max(1, ...days.map(([, v]) => v))
  const periods = [7, 30, 90]
  return (
    <>
      <div className="line period">
        <div className="periods">
          {periods.map((n) => (
            <button
              key={n}
              aria-pressed={end === day(0) && start === day(1 - n)}
              onClick={() => {
                set(day(1 - n))
                until(day(0))
              }}
            >
              {n} {t('يوم', 'days')}
            </button>
          ))}
        </div>
        <label>
          {name('start')}
          <input type="date" value={start} onChange={(e) => set(e.target.value)} />
        </label>
        <label>
          {name('end')}
          <input type="date" value={end} onChange={(e) => until(e.target.value)} />
        </label>
        <button
          disabled={!d}
          onClick={() =>
            d &&
            csv([
              ['metric', 'current', 'previous'],
              ...metrics.map(([k, n]) => [k, n, d.previous.metrics[k]]),
              ...Object.entries(d.current.groups).flatMap(([k, m]) =>
                Object.entries(m).map(([x, n]) => [k, x, n]),
              ),
              ...d.stock.map((s) => ['stock', s.sku, s.left]),
            ])
          }
        >
          <Download size={15} /> CSV
        </button>
      </div>
      {!d ? (
        <p>
          {!valid
            ? t('راجع تاريخ البداية والنهاية', 'Check the date range')
            : q.error
              ? t('راجع الفترة أو قلل المدة', 'Check dates or narrow the period')
              : t('تحميل…', 'Loading…')}
        </p>
      ) : (
        <>
          <div className="metrics">
            {(detailed ? metrics : primary.map((k) => [k, d.current.metrics[k]] as const)).map(
              ([k, n]) => {
                const Icon = icons[k] ?? ReceiptText
                return (
                  <div key={k}>
                    <span className="metric-name">
                      <Icon size={17} />
                      {name(k)}
                    </span>
                    <strong>{format(k, n)}</strong>
                    <small>
                      {t('السابق', 'Previous')} <bdi>{format(k, d.previous.metrics[k])}</bdi>
                    </small>
                  </div>
                )
              },
            )}
          </div>
          {detailed ? (
            <div className="reports">
              {Object.keys(d.current.groups).length === 0 && (
                <section>
                  {t('مفيش مبيعات مؤكدة في الفترة دي', 'No confirmed sales in this period')}
                </section>
              )}
              {Object.entries(d.current.groups).map(([k, m]) => (
                <section key={k}>
                  <h2>{name(k)}</h2>
                  {Object.entries(m)
                    .sort((a, b) => b[1] - a[1])
                    .map(([x, n]) => (
                      <p className="ledger" key={x}>
                        <bdi>{x}</bdi>
                        <b>{format(k, n)}</b>
                      </p>
                    ))}
                </section>
              ))}
            </div>
          ) : (
            <div className="brief">
              <section className="panel trend">
                <div className="pair">
                  <h2>{t('صافي المبيعات', 'Net sales')}</h2>
                  <button onClick={() => go('reports')}>
                    {name('reports')}
                    <ArrowUpRight size={15} />
                  </button>
                </div>
                {days.length ? (
                  <div className="sales-bars">
                    {days.map(([x, n]) => (
                      <div key={x}>
                        <time>{x}</time>
                        <i>
                          <span style={{ width: (100 * n) / high + '%' }} />
                        </i>
                        <bdi>{price(n, lang)}</bdi>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="no-sales">
                    <Glasses size={56} strokeWidth={1.25} />
                    <b>{t('مفيش مبيعات مؤكدة في الفترة دي', 'No confirmed sales in this period')}</b>
                    <span>
                      {t(
                        'جرّب فترة مختلفة أو راجع الطلبات.',
                        'Try another date range or check your orders.',
                      )}
                    </span>
                  </div>
                )}
                <div className="totals">
                  {['confirmed', 'pending', 'shipments'].map((k) => (
                    <div key={k}>
                      {name(k)}
                      <b>{d.current.metrics[k]}</b>
                    </div>
                  ))}
                </div>
              </section>
              <section className="panel restock">
                <div className="pair">
                  <h2>{t('تنبيهات المخزون', 'Stock alerts')}</h2>
                  <PackageOpen size={20} />
                </div>
                <div className="inventory-summary">
                  <span>
                    {name('low')} <b>{d.low}</b>
                  </span>
                  <span>
                    {name('empty')} <b>{d.empty}</b>
                  </span>
                </div>
                <div className="levels">
                  {d.stock.length ? (
                    d.stock
                      .slice()
                      .sort((a, b) => a.left - b.left)
                      .map((item) => (
                        <div key={item.sku}>
                          <bdi>{item.sku}</bdi>
                          <span data-empty={!item.left}>{item.left || t('نفد', 'Sold out')}</span>
                        </div>
                      ))
                  ) : (
                    <p>{t('مفيش تنبيهات حاليًا', 'No stock alerts')}</p>
                  )}
                </div>
                {account.permissions.includes('catalog-write') && (
                  <button onClick={() => go('inventory')}>
                    {t('إدارة المخزون', 'Manage stock')} <ArrowUpRight size={15} />
                  </button>
                )}
              </section>
            </div>
          )}
          <p className="period-note">
            {t(
              'التواريخ بتوقيت القاهرة · المقارنة بنفس عدد الأيام السابقة. المخزون لحظي.',
              'Cairo time · Compared with the preceding period of equal length. Stock is current.',
            )}
          </p>
        </>
      )}
    </>
  )
}
export function Audit() {
  const { api, t } = useDesk(),
    [query, filter] = useState('')
  const q = useQuery({
    queryKey: ['audit', query],
    queryFn: () =>
      api('admin/audit' + query) as Promise<{ id: string; at: string; value: Record<string, string> }[]>,
  })
  return (
    <section className="panel">
      <form
        className="line"
        onSubmit={(e) => {
          e.preventDefault()
          filter(
            '?' +
              new URLSearchParams([...new FormData(e.currentTarget)].filter(([, v]) => v) as string[][]),
          )
        }}
      >
        <label>
          {t('الحدث', 'Action')}
          <input name="action" />
        </label>
        <label>
          {t('الموظف', 'Actor ID')}
          <input name="actor" />
        </label>
        <button>{t('بحث', 'Search')}</button>
      </form>
      {q.error
        ? '!'
        : q.data?.length === 0
          ? '—'
          : q.data?.map((r) => (
              <p className="ledger" key={r.id}>
                <time>{cairo(r.at)}</time>
                <b>{r.value.action}</b>
                {r.value.actorId} · {r.value.target}
              </p>
            ))}
    </section>
  )
}
export function Team() {
  const { account, api, t, notify, fail } = useDesk()
  const can = account.permissions.includes('staff-manage')
  const config = useQuery({
    queryKey: ['config'],
    queryFn: () => api('admin/config') as Promise<{ mfa: boolean; delivery: boolean }>,
  })
  const team = useQuery({
    queryKey: ['staff'],
    enabled: can,
    queryFn: () =>
      api('auth/team') as Promise<{
        roles: { code: string; permissions: string[] }[]
        admins: { id: string; email: string; enabled: boolean; roles: string[]; mfa: boolean }[]
      }>,
  })
  const [pass, password] = useState(''),
    [secret, reveal] = useState(''),
    [busy, lock] = useState(false)
  async function send(input: Data) {
    if (!pass || busy || !confirm(t('تأكيد الإجراء؟', 'Confirm change?'))) return
    lock(true)
    reveal('')
    try {
      const result = (await api('auth/team', 'POST', input, account.csrf, pass)) as {
        secret?: string
        invite?: string
      }
      if (input.action === 'verify' || input.id === 'self') location.reload()
      reveal(result.secret ?? result.invite ?? '')
      notify(t('تم', 'Done'))
      if (can) await team.refetch()
    } catch (e) {
      fail(e)
    } finally {
      password('')
      lock(false)
    }
  }
  const roles = team.data?.roles
    .filter((r) => r.code !== 'owner')
    .map((r) => <option key={r.code}>{r.code}</option>)
  return (
    <section className="panel">
      <h2>{t('حماية الحساب', 'Account security')}</h2>
      <p>
        {t('إرسال الإشعارات', 'Delivery')} ·{' '}
        {config.data?.delivery ? '✓' : t('غير مهيأ', 'Not configured')}
      </p>
      <label>
        {t('اكتب كلمة السر قبل كل تغيير', 'Enter your password for each change')}
        <input
          type="password"
          autoComplete="current-password"
          value={pass}
          onChange={(e) => password(e.target.value)}
        />
      </label>
      {secret && (
        <p className="private">
          {t('انسخ الرمز في مكان آمن، هيظهر مرة واحدة', 'Copy privately, shown only once')}{' '}
          <code>{secret}</code> <button onClick={() => reveal('')}>×</button>
        </p>
      )}
      <fieldset disabled={!pass || busy}>
        <div className="line">
          <button onClick={() => send({ action: 'revoke', id: 'self' })}>
            {t('إنهاء كل جلساتي', 'End my sessions')}
          </button>
          {account.mfa ? (
            'TOTP ✓'
          ) : config.data?.mfa ? (
            <>
              <button onClick={() => send({ action: 'enroll' })}>
                {t('ابدأ تفعيل', 'Set up')} TOTP
              </button>
              <button onClick={() => send({ action: 'verify', code: prompt('TOTP') })}>
                {t('تحقق', 'Verify')}
              </button>
            </>
          ) : (
            t('المصادقة الثنائية محتاجة مفتاح الخادم', 'TOTP needs a server key')
          )}
        </div>
        {team.data && (
          <>
            <form
              className="line"
              onSubmit={(e) => {
                e.preventDefault()
                send({ action: 'invite', ...Object.fromEntries(new FormData(e.currentTarget)) })
              }}
            >
              <label>
                Email
                <input required type="email" name="email" />
              </label>
              <label>
                {t('الدور', 'Role')}
                <select name="role">{roles}</select>
              </label>
              <button>{t('إنشاء كود دعوة', 'Create invitation code')}</button>
            </form>
            <details>
              <summary>{t('دور جديد', 'Custom role')}</summary>
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  const f = new FormData(e.currentTarget)
                  send({ action: 'role', permissions: f.getAll('permissions'), code: f.get('code') })
                }}
              >
                <label>
                  ID
                  <input required name="code" />
                </label>
                {grants
                  .filter((g) => !['payments-manage', 'staff-manage'].includes(g))
                  .map((g) => (
                    <label key={g}>
                      <input type="checkbox" value={g} name="permissions" />
                      {g}
                    </label>
                  ))}
                <button>{t('إنشاء', 'Create')}</button>
              </form>
            </details>
            {team.data.admins.map((a) => (
              <form
                key={a.id}
                className="line"
                onSubmit={(e) => {
                  e.preventDefault()
                  const f = new FormData(e.currentTarget)
                  send({ action: 'access', id: a.id, role: f.get('role'), enabled: f.has('enabled') })
                }}
              >
                <bdi>
                  {a.email} · {a.roles.join()} {a.mfa ? ' · TOTP' : ''}
                </bdi>
                {!a.roles.includes('owner') && (
                  <>
                    <select aria-label="Role" name="role" defaultValue={a.roles[0]}>
                      {roles}
                    </select>
                    <label>
                      <input type="checkbox" name="enabled" defaultChecked={a.enabled} />
                      {t('نشط', 'Active')}
                    </label>
                    <button>{t('حفظ', 'Save')}</button>
                  </>
                )}
                <button type="button" onClick={() => send({ action: 'revoke', id: a.id })}>
                  {t('إنهاء الجلسات', 'Revoke sessions')}
                </button>
              </form>
            ))}
          </>
        )}
      </fieldset>
    </section>
  )
}
type Asset = {
  id: string
  value: {
    url: string
    alt: { ar: string; en: string }
    folder: string
    tags: string[]
    kind: string
    width?: number
    height?: number
  }
}
export function Media() {
  const { t, api, account, notify, fail, lang } = useDesk()
  const q = useQuery({ queryKey: ['library'], queryFn: () => api('admin/media') as Promise<Asset[]> })
  const [row, edit] = useState<Asset>(),
    [term, find] = useState(''),
    [busy, lock] = useState(false)
  const usage = useQuery({
    queryKey: ['usage', row?.id],
    enabled: !!row,
    queryFn: () => api('admin/media?id=' + row?.id) as Promise<string[]>,
  })
  return (
    <section className="panel">
      <p>
        {t(
          'ملفات عامة فقط. ممنوع رفع إيصالات. حد أقصى ٩ ميجا',
          'Public files only. Never upload receipts. Maximum 9 MiB.',
        )}
      </p>
      <form
        className="line"
        key={row?.id ?? 'new'}
        onSubmit={async (e) => {
          e.preventDefault()
          const form = e.currentTarget,
            f = new FormData(form),
            file = f.get('file') as File,
            remove = (e.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'remove'
          if (!confirm(t('تأكيد التغيير العام؟', 'Confirm public change?'))) return
          lock(true)
          try {
            if (file.size > 9437184) throw Error()
            const body = file.size
              ? await new Promise<string>((resolve, reject) => {
                  const fr = new FileReader()
                  fr.onerror = reject
                  fr.onload = () => resolve(String(fr.result).split(',')[1])
                  fr.readAsDataURL(file)
                })
              : undefined
            await api(
              'admin/media',
              'POST',
              {
                id: row?.id,
                remove,
                body,
                info: {
                  alt: { ar: f.get('ar'), en: f.get('en') },
                  folder: f.get('folder'),
                  tags: String(f.get('tags'))
                    .split(',')
                    .map((s) => s.trim())
                    .filter(Boolean),
                },
              },
              account.csrf,
            )
            form.reset()
            edit(undefined)
            await q.refetch()
            notify(t('اتحفظ', 'Saved'))
          } catch (e) {
            fail(e)
          } finally {
            lock(false)
          }
        }}
      >
        {['ar', 'en'].map((l) => (
          <label key={l}>
            Alt · {l}
            <input required name={l} defaultValue={row?.value.alt[l as 'ar' | 'en']} />
          </label>
        ))}
        <label>
          {t('المجلد', 'Folder')}
          <input required name="folder" defaultValue={row?.value.folder ?? 'catalog'} />
        </label>
        <label>
          {t('الوسوم', 'Tags')}
          <input name="tags" defaultValue={row?.value.tags?.join()} />
        </label>
        <input
          type="file"
          aria-label="File"
          required={!row}
          name="file"
          accept=".jpg,.png,.webp,.mp4,.glb"
        />
        <button className="primary" disabled={busy}>
          {row ? t('تعديل أو استبدال', 'Edit or replace') : t('رفع', 'Upload')}
        </button>
        {row && (
          <>
            {t('مستخدم في', 'Used by')} {usage.data?.join(', ')}
            <button value="remove" disabled={busy || usage.data?.length !== 0}>
              {t('حذف', 'Delete')}
            </button>
            <button type="button" onClick={() => edit(undefined)}>
              ×
            </button>
          </>
        )}
      </form>
      <label>
        {t('بحث', 'Search')}
        <input onChange={(e) => find(e.target.value)} />
      </label>
      {q.error
        ? '!'
        : q.data?.length === 0
          ? '—'
          : q.data
              ?.filter((a) => JSON.stringify(a.value).includes(term))
              .map((a) => (
                <div key={a.id} className="ledger">
                  {a.value.kind === 'image' && (
                    <img src={origin + a.value.url + '?small=1'} width="90" alt="" />
                  )}
                  {a.value.folder} / {a.value.alt[lang]} · {a.value.kind} {a.value.width} ×{' '}
                  {a.value.height}
                  <button
                    onClick={() =>
                      navigator.clipboard
                        .writeText(a.value.url)
                        .then(() => notify(t('تم النسخ', 'Copied')))
                        .catch(fail)
                    }
                  >
                    {t('نسخ المسار', 'Copy path')}
                  </button>
                  <button
                    onClick={() => {
                      edit(a)
                      window.scrollTo(0, 0)
                    }}
                  >
                    {t('إدارة', 'Manage')}
                  </button>
                </div>
              ))}
    </section>
  )
}
