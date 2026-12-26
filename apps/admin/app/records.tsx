import { useState } from 'react'
import {
  Eye,
  Pencil,
  Copy,
  Archive,
  RotateCcw,
  Plus,
  ChevronLeft,
  ChevronRight,
  Search,
  ListFilter,
  PackageOpen,
} from 'lucide-react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { parse } from 'csv-parse/browser/esm/sync'
import { cairo, defaults } from '@ye/contracts'
import { price } from '@ye/shared'
import {
  blank,
  csv,
  Fields,
  origin,
  useDesk,
  useDirty,
  type Row,
  type Schema,
  type Data,
} from './fields'
const money = (r: Row) => (r.value.price as { minor: number })?.minor
const names = (r: Row) => r.value.name as Record<string, string> | undefined
const primary: Record<string, string> = {
  methods: 'provider',
  campaigns: 'slug',
  promotions: 'id',
  coupons: 'code',
  variants: 'sku',
  inventory: 'sku',
}
function Simulator({ value }: { value: Data }) {
  const { t, api, account, fail, lang } = useDesk()
  const [basket, set] = useState(''),
    [fee, shipping] = useState(0),
    [result, show] = useState('')
  return (
    <details>
      <summary>{t('محاكاة القاعدة قبل التفعيل', 'Simulate rule before activation')}</summary>
      <p>
        {t(
          'بافتراض الأهلية وسريان العرض وحده. اكتب كل كود وكمية في سطر.',
          'Assumes eligibility and this offer alone. One SKU and quantity per line.',
        )}
      </p>
      <label>
        SKU ×<textarea value={basket} placeholder="DEMO-SOMA 2" onChange={(e) => set(e.target.value)} />
      </label>
      <label>
        {t('شحن بالقروش', 'Shipping in piastres')}
        <input type="number" value={fee} onChange={(e) => shipping(+e.target.value)} />
      </label>
      <button
        onClick={async () => {
          try {
            const lines = basket
              .trim()
              .split('\n')
              .map((v) => {
                const [sku, n] = v.trim().split(/\s+/)
                return { sku, quantity: Number(n ?? 1) }
              })
            const r = (await api(
              'admin/simulate',
              'POST',
              { fee, lines, rules: [value] },
              account.csrf,
            )) as { total: number; subtotal: number }
            show(price(r.subtotal + fee, lang) + ' → ' + price(r.total, lang))
          } catch (e) {
            fail(e)
          }
        }}
      >
        {t('احسب', 'Calculate')}
      </button>
      {result}
    </details>
  )
}
export function Records({ kind }: { kind: string }) {
  const { t, name, account, api, notify, fail, lang } = useDesk()
  const client = useQueryClient()
  const [viewing, view] = useState(false)
  const [retiring, retire] = useState<Row>()
  const [page, turn] = useState(1),
    [filter, find] = useState(''),
    [row, edit] = useState<Row>(),
    [busy, lock] = useState(false),
    [pass, password] = useState(''),
    [checked, check] = useState<string[]>([]),
    [batch, preview] = useState<Row[]>([]),
    [issues, report] = useState<string[]>([])
  const config = useQuery({
    queryKey: ['schema', kind],
    queryFn: () => api('admin/schema/' + kind) as Promise<Schema>,
  })
  const path = 'admin/manage/' + kind
  const data = useQuery({
    queryKey: [path, page],
    queryFn: () => api(path + '?page=' + page) as Promise<Row[]>,
  })
  const rows = data.data ?? [],
    schema = config.data
  const sensitive = ['methods', 'business'].includes(kind),
    product = kind === 'products',
    priced = product || kind === 'variants'
  const key = primary[kind] ?? (schema?.properties?.slug ? 'slug' : '')
  const options = rows.filter(
    (r) => JSON.stringify(r.value).toLowerCase().includes(filter.toLowerCase()) || r.id.includes(filter),
  )
  useDirty((!!row && !viewing) || !!batch.length)
  const canArchive = !['inventory', 'tickets', 'methods', 'business'].includes(kind)
  async function refresh() {
    await Promise.all([
      data.refetch(),
      ...['themes', 'presets', 'library'].map((k) => client.invalidateQueries({ queryKey: [k] })),
    ])
  }
  async function remove(r: Row) {
    lock(true)
    const undo = product && r.value.archived === true
    try {
      await api(
        path + '/' + encodeURIComponent(r.id),
        'PUT',
        {
          expected: r.expected,
          value: product ? { ...r.value, archived: !undo, active: false } : null,
        },
        account.csrf,
      )
      reset()
      notify(undo ? t('تم الاسترجاع كمسودة', 'Restored as draft') : t('تمت الأرشفة', 'Archived'))
      if (rows.length === 1 && page > 1 && !product) turn(page - 1)
    } catch (e) {
      retire(undefined)
      if (e instanceof Error && e.message === '409')
        report([
          t(
            'السجل مرتبط بسجلات تانية أو اتغير. راجع البيانات قبل المحاولة.',
            'Linked or changed record. Check dependencies and try again.',
          ),
        ])
      else fail(e)
    } finally {
      lock(false)
      await refresh()
    }
  }
  function reset() {
    retire(undefined)
    view(false)
    edit(undefined)
    check([])
    preview([])
    report([])
    password('')
  }
  async function save(values: Row[]) {
    if (!confirm(t('تأكيد حفظ السجلات؟ ', 'Confirm records to save? ') + values.length)) return
    lock(true)
    let i = 0
    try {
      for (const r of values) {
        await api(
          path + '/' + encodeURIComponent(r.id),
          'PUT',
          { value: r.value, expected: r.expected },
          account.csrf,
          pass,
        )
        i++
      }
      reset()
      notify(t('تم الحفظ', 'Saved'))
    } catch (e) {
      fail(e)
      report([
        t('عدد المحفوظ', 'Saved') + ' ' + i + ' · ' + t('توقف عند', 'Stopped at') + ' ' + values[i].id,
      ])
    } finally {
      password('')
      lock(false)
      await refresh()
    }
  }
  function draft(value: Data, id = '', expected: string | null = null) {
    edit({ value, id, expected })
  }
  async function validate(next: Row[]) {
    const errors: string[] = []
    for (const [i, r] of next.entries()) {
      if (
        next.findIndex((v) => v.id === r.id) !== i ||
        !/^[\w-]+$/.test(r.id) ||
        !Number.isSafeInteger(money(r)) ||
        money(r) < 0
      ) {
        errors.push(i + 1 + ' · ' + r.id)
        continue
      }
      try {
        await api(
          'admin/validate/' + kind + '/' + encodeURIComponent(r.id),
          'POST',
          { value: r.value, expected: r.expected },
          account.csrf,
        )
      } catch {
        errors.push(i + 1 + ' · ' + r.id)
      }
    }
    report(errors)
    preview(next)
  }
  if (!schema || !data.data)
    return (
      <p>{data.error || config.error ? t('تعذر التحميل', 'Unable to load') : t('تحميل…', 'Loading…')}</p>
    )
  const id = kind === 'business' ? 'store' : row && key ? String(row.value[key] ?? '') : (row?.id ?? '')
  const columns = [
    'id',
    'ar',
    'en',
    'price_minor',
    'brandId',
    'category',
    'image',
    'shape_ar',
    'shape_en',
    'material_ar',
    'material_en',
  ]
  const exportRow = (r: Row) => [
    r.id,
    names(r)?.ar,
    names(r)?.en,
    money(r),
    r.value.brandId,
    r.value.category,
    r.value.image,
    ...['shape', 'material'].flatMap((k) => ['ar', 'en'].map((l) => (r.value[k] as Data)?.[l])),
  ]
  return (
    <section className="panel records">
      <div className="record-tools">
        <div className="record-search">
          <Search size={16} />
          <input
            aria-label={t('تصفية', 'Filter')}
            placeholder={t('تصفية الصفحة', 'Filter page')}
            value={filter}
            onChange={(e) => {
              find(e.target.value)
              check([])
            }}
          />
        </div>
        <details className="saved-filters">
          <summary>
            <ListFilter size={16} />
            {t('الفلاتر', 'Filters')}
          </summary>
          <div>
            <button
              onClick={() => {
                localStorage.setItem('filter-' + kind, filter)
                notify(t('اتحفظ الفلتر', 'Filter saved'))
              }}
            >
              {t('احفظ الفلتر', 'Save filter')}
            </button>
            <button
              onClick={() => {
                check([])
                find(localStorage.getItem('filter-' + kind) ?? '')
              }}
            >
              {t('استرجاع', 'Restore')}
            </button>
            <button
              onClick={() => {
                check([])
                find('')
              }}
            >
              {t('مسح', 'Clear')}
            </button>
          </div>
        </details>
        {kind !== 'tickets' && (kind !== 'business' || !rows.length) && (
          <button
            className="primary"
            onClick={() =>
              kind === 'pageSections'
                ? draft({ pageId: 'home', state: 'draft', section: defaults()[0] }, crypto.randomUUID())
                : draft({ ...(blank(schema) as Data), ...(product && { demo: !!account.demo }) })
            }
          >
            <Plus size={16} /> {t('إضافة', 'New')}
          </button>
        )}
      </div>
      {priced && (
        <details className="bulk" open={checked.length > 0 || undefined}>
          <summary>
            {t('تعديل جماعي', 'Bulk actions')}
            {product ? ' · CSV' : ''}
          </summary>
          <div className="line">
            {product && (
              <>
                <button onClick={() => csv([columns, ...options.map(exportRow)])}>
                  {t('تصدير', 'Export')} CSV
                </button>
                <label>
                  {t('استيراد', 'Import')} CSV
                  <input
                    type="file"
                    accept=".csv"
                    onChange={async (e) => {
                      const file = e.target.files?.[0]
                      if (!file) return
                      try {
                        if (file.size > 150000) throw Error()
                        const records = parse(await file.text(), {
                          columns: true,
                          bom: true,
                          skip_empty_lines: true,
                        }) as Record<string, string>[]
                        if (
                          !records.length ||
                          records.length > 50 ||
                          columns.some((k) => !(k in records[0]))
                        )
                          throw Error()
                        await validate(
                          records.map((v) => {
                            const old = rows.find((x) => x.id === v.id)
                            return {
                              id: v.id,
                              expected: old?.expected ?? null,
                              value: {
                                active: false,
                                gender: 'unisex',
                                attributeIds: [],
                                collectionIds: [],
                                demo: account.demo,
                                rank: 100,
                                ...old?.value,
                                slug: v.id,
                                name: { ar: v.ar, en: v.en },
                                price: {
                                  minor: v.price_minor ? Number(v.price_minor) : NaN,
                                  currency: 'EGP',
                                },
                                category: v.category,
                                brandId: v.brandId,
                                image: v.image,
                                shape: { ar: v.shape_ar, en: v.shape_en },
                                material: { ar: v.material_ar, en: v.material_en },
                              },
                            }
                          }),
                        )
                      } catch {
                        report([
                          t(
                            'استخدم أعمدة ملف التصدير وحد أقصى ٥٠ صف',
                            'Use exported columns and at most 50 rows',
                          ),
                        ])
                        preview([])
                      }
                    }}
                  />
                </label>
              </>
            )}
            <button
              disabled={!checked.length}
              onClick={() => {
                const p = prompt(t('السعر الجديد بالقروش', 'New price in piastres'))
                if (p && Number(p) > 0)
                  void validate(
                    rows
                      .filter((x) => checked.includes(x.id))
                      .map((x) => ({
                        ...x,
                        value: { ...x.value, price: { minor: Number(p), currency: 'EGP' } },
                      })),
                  )
              }}
            >
              {t('تعديل أسعار', 'Set prices')} ({checked.length})
            </button>
          </div>
          <p>
            {t(
              'المبالغ بالقروش. سعر الموديل هو اللي بيتحسب عند الدفع. عدّل سعر العرض للمنتج كمان.',
              'Amounts in piastres. Checkout uses SKU prices. Update the displayed product price too.',
            )}
          </p>
        </details>
      )}
      {issues.length > 0 && (
        <p role="alert">
          {t('راجع', 'Review')} {issues.join(' / ')}
        </p>
      )}
      {batch.length > 0 && (
        <section className="panel">
          <h2>{t('معاينة قبل الحفظ', 'Review before saving')}</h2>
          {batch.map((r, i) => (
            <p key={i}>
              {r.id} · {names(r)?.[lang]} · {money(r)}
            </p>
          ))}
          <button disabled={busy || !!issues.length} onClick={() => save(batch)}>
            {t('تطبيق', 'Apply')}
          </button>
          <button onClick={reset}>{t('إلغاء', 'Cancel')}</button>
        </section>
      )}
      {!options.length && (
        <div className="empty-records">
          <PackageOpen size={34} />
          <b>
            {filter ? t('مفيش نتائج مطابقة', 'No matching records') : t('مفيش سجلات', 'No records yet')}
          </b>
          {filter && <button onClick={() => find('')}>{t('مسح', 'Clear')}</button>}
        </div>
      )}
      {kind === 'campaigns' && (
        <details open>
          <summary>{t('تقويم الحملات', 'Campaign calendar')} · Africa/Cairo</summary>
          <Calendar rows={options} />
        </details>
      )}
      {options.length > 0 && (
        <div className="scroll">
          <table aria-label={name(kind)}>
            <thead>
              <tr>
                <th>
                  {name(kind)} <small>({options.length})</small>
                </th>
                <th>
                  {kind === 'inventory'
                    ? t('محجوز', 'Reserved')
                    : priced
                      ? name('price')
                      : t('التفاصيل', 'Details')}
                </th>
                <th>
                  {kind === 'inventory'
                    ? t('المتاح', 'Available')
                    : kind === 'variants'
                      ? t('المقاس', 'Size')
                      : t('الحالة', 'Status')}
                </th>
                <th>{t('إجراءات', 'Actions')}</th>
              </tr>
            </thead>
            <tbody>
              {options
                .sort((a, b) => String(a.value.start ?? '').localeCompare(String(b.value.start ?? '')))
                .map((r) => {
                  const v = r.value
                  const archived = v.archived === true
                  const state = archived
                    ? name('archived')
                    : typeof v.active === 'boolean'
                      ? v.active
                        ? t('ظاهر', 'Visible')
                        : t('مسودة', 'Draft')
                      : typeof v.enabled === 'boolean'
                        ? v.enabled
                          ? t('مفعّل', 'Enabled')
                          : t('معطّل', 'Disabled')
                        : (v.status ?? v.state)
                  const shot = product
                    ? v.image
                    : kind === 'variants'
                      ? (v.images as string[])?.[0]
                      : undefined
                  const title =
                    (typeof v.name === 'string' ? v.name : names(r)?.[lang]) ??
                    (v.color as Record<string, string>)?.[lang] ??
                    String(v.provider ?? v.subject ?? v.kind ?? r.id)
                  const info = v.start
                    ? cairo(String(v.start)) + ' – ' + cairo(String(v.end))
                    : kind === 'inventory'
                      ? v.reserved
                      : kind === 'measurements'
                        ? [v.lensWidth, v.bridge, v.temple].join(' / ') + ' mm'
                        : kind === 'colors'
                          ? v.swatch
                          : kind === 'shippingZones'
                            ? (v.governorates as string[]).length
                            : (v.origin ??
                              v.parentId ??
                              v.offerId ??
                              v.zoneId ??
                              v.pageId ??
                              v.kind ??
                              names(r)?.[lang === 'ar' ? 'en' : 'ar'] ??
                              '—')
                  const action =
                    product && archived ? t('استرجاع كمسودة', 'Restore as draft') : t('أرشفة', 'Archive')
                  return (
                    <tr key={r.id}>
                      <td>
                        <div className="record-name">
                          {priced && (
                            <input
                              aria-label={r.id}
                              type="checkbox"
                              checked={checked.includes(r.id)}
                              onChange={(e) =>
                                check(
                                  e.target.checked
                                    ? [...checked, r.id]
                                    : checked.filter((k) => k !== r.id),
                                )
                              }
                            />
                          )}
                          {typeof shot === 'string' &&
                            shot.startsWith('/') &&
                            !shot.startsWith('//') && <img loading="lazy" alt="" src={origin + shot} />}
                          {kind === 'colors' && <i style={{ backgroundColor: String(v.swatch) }} />}
                          <div>
                            <bdi>{title}</bdi>
                            {title !== r.id && <small dir="ltr">{r.id}</small>}
                          </div>
                        </div>
                      </td>
                      <td
                        data-label={
                          kind === 'inventory'
                            ? t('محجوز', 'Reserved')
                            : priced
                              ? name('price')
                              : undefined
                        }
                      >
                        <bdi>{priced ? price(money(r), lang) : String(info)}</bdi>
                      </td>
                      <td
                        data-label={
                          kind === 'inventory'
                            ? t('المتاح', 'Available')
                            : kind === 'variants'
                              ? t('المقاس', 'Size')
                              : undefined
                        }
                      >
                        {kind === 'inventory' ? (
                          Number(v.onHand) - Number(v.reserved)
                        ) : kind === 'variants' ? (
                          String(v.size)
                        ) : state !== undefined ? (
                          <span
                            className="state"
                            data-on={!archived && (v.active === true || v.enabled === true)}
                          >
                            {String(state)}
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td>
                        <div className="record-actions">
                          <button
                            title={t('عرض', 'View')}
                            aria-label={t('عرض', 'View')}
                            onClick={() => {
                              view(true)
                              edit(r)
                            }}
                          >
                            <Eye size={16} />
                          </button>
                          <button
                            title={t('تعديل', 'Edit')}
                            aria-label={t('تعديل', 'Edit')}
                            onClick={() => edit(r)}
                          >
                            <Pencil size={16} />
                          </button>
                          {product && (
                            <button
                              title={t('نسخ', 'Duplicate')}
                              aria-label={t('نسخ', 'Duplicate')}
                              onClick={() =>
                                draft({ ...r.value, slug: '', active: false, archived: false })
                              }
                            >
                              <Copy size={16} />
                            </button>
                          )}
                          {canArchive && (
                            <button title={action} aria-label={action} onClick={() => retire(r)}>
                              {product && archived ? <RotateCcw size={16} /> : <Archive size={16} />}
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  )
                })}
            </tbody>
          </table>
        </div>
      )}
      {(page > 1 || rows.length === 25) && (
        <div className="line pager">
          <button
            aria-label={t('السابق', 'Previous')}
            disabled={page === 1}
            onClick={() => {
              reset()
              turn(page - 1)
            }}
          >
            <ChevronLeft size={16} />
          </button>
          {page}
          <button
            aria-label={t('التالي', 'Next')}
            disabled={rows.length < 25}
            onClick={() => {
              reset()
              turn(page + 1)
            }}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      )}
      {retiring && (
        <dialog
          className="confirm"
          aria-labelledby="archive-title"
          ref={(d) => {
            if (d && !d.open) d.showModal()
          }}
          onCancel={(e) => {
            e.preventDefault()
            if (!busy) retire(undefined)
          }}
        >
          <h2 id="archive-title">
            {product && retiring.value.archived
              ? t('استرجاع كمسودة', 'Restore as draft')
              : t('أرشفة السجل', 'Archive record')}
          </h2>
          <bdi>{retiring.id}</bdi>
          <p>
            {product
              ? t(
                  'المنتج هيفضل مخفي لحد ما تفعّل ظهوره.',
                  'The product will stay hidden until you enable it.',
                )
              : t(
                  'هيختفي من القائمة ومش هتقدر تستخدم نفس الكود تاني.',
                  'This removes it from the list. The ID cannot be reused.',
                )}
          </p>
          <div className="line">
            <button disabled={busy} onClick={() => retire(undefined)}>
              {t('إلغاء', 'Cancel')}
            </button>
            <button className="primary" disabled={busy} onClick={() => remove(retiring)}>
              {t('تأكيد', 'Confirm')}
            </button>
          </div>
        </dialog>
      )}
      {row && (
        <dialog
          aria-label={name(kind)}
          ref={(el) => {
            if (el && !el.open) el.showModal()
          }}
          onCancel={(e) => {
            e.preventDefault()
            if (!busy && (viewing || confirm(t('تجاهل؟', 'Discard?')))) reset()
          }}
        >
          <div className="line toolbar">
            <h2>
              {name(kind)} · {id}
            </h2>
            {viewing ? (
              <button className="primary" onClick={() => view(false)}>
                {t('تعديل', 'Edit')}
              </button>
            ) : (
              <button
                className="primary"
                disabled={busy || !id || (!!row.expected && id !== row.id) || (sensitive && !pass)}
                onClick={() => save([{ ...row, id }])}
              >
                {t('حفظ', 'Save')}
              </button>
            )}
            <button
              disabled={busy}
              onClick={() => (viewing || confirm(t('تجاهل؟', 'Discard?'))) && reset()}
            >
              {t('إغلاق', 'Close')}
            </button>
          </div>
          {issues.length > 0 && (
            <p role="alert">
              {t(
                'راجع البيانات والأكواد المرتبطة والصلاحيات',
                'Check fields, linked IDs and permissions',
              )}{' '}
              · {issues.join()}
            </p>
          )}
          <fieldset disabled={viewing}>
            {!key && kind !== 'business' && (
              <label>
                ID
                <input
                  value={id}
                  readOnly={!!row.expected}
                  onChange={(e) => edit({ ...row, id: e.target.value })}
                />
              </label>
            )}
            {sensitive && !viewing && (
              <label>
                {t('أكد كلمة السر', 'Confirm password')}
                <input
                  type="password"
                  autoComplete="current-password"
                  value={pass}
                  onChange={(e) => password(e.target.value)}
                />
              </label>
            )}
            {typeof row.value.image === 'string' && row.value.image && (
              <img
                width="128"
                alt=""
                src={
                  new URL(row.value.image.startsWith('/') ? row.value.image : '/mark.svg', origin).href
                }
              />
            )}
            {product && (
              <p>
                {t(
                  'فعّل ظاهر بعد إضافة الموديلات والمخزون. الأسعار بالقروش.',
                  'Enable after adding SKUs and stock. Prices in piastres.',
                )}
              </p>
            )}
            {kind === 'promotions' && (
              <p>
                {t(
                  'القيمة نسبة مئوية للخصم النسبي والتاني، وبالقروش للمبلغ الثابت والباقة.',
                  'Value is a percentage for percent and second, piastres for fixed and bundle.',
                )}
              </p>
            )}
            <Fields schema={schema} value={row.value} set={(v) => edit({ ...row, value: v as Data })} />
            {kind === 'promotions' && !viewing && <Simulator value={row.value} />}
          </fieldset>
        </dialog>
      )}
    </section>
  )
}

function Calendar({ rows }: { rows: Row[] }) {
  const { lang, t } = useDesk()
  const [month, set] = useState(cairo(new Date().toISOString()).slice(0, 7))
  const [y, m] = month.split('-').map(Number)
  return (
    <>
      <label>
        {t('الشهر', 'Month')}
        <input type="month" value={month} onChange={(e) => set(e.target.value)} />
      </label>
      <div className="calendar">
        {Array.from({ length: new Date(y, m, 0).getDate() }, (_, i) => {
          const date = month + '-' + String(i + 1).padStart(2, '0')
          return (
            <div key={date} style={i ? {} : { gridColumnStart: new Date(y, m - 1, 1).getDay() + 1 }}>
              <b>{i + 1}</b>
              {rows
                .filter(
                  (r) =>
                    r.value.enabled &&
                    cairo(String(r.value.start)).slice(0, 10) <= date &&
                    cairo(String(r.value.end)) > date + 'T00:00',
                )
                .map((r) => (
                  <p key={r.id}>{names(r)?.[lang]}</p>
                ))}
            </div>
          )
        })}
      </div>
    </>
  )
}
