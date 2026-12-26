import { metric, eventFor, purchaseId, configured } from './metrics'
import { useState, useEffect, type FormEvent } from 'react'
import { z } from 'zod'
import { address, regions, orderView, type OrderView, type Shopper, hash } from '@ye/contracts'
import { price } from '@ye/shared'
import { Button } from '@ye/ui'
import { useLists, update, perform, useShop, savedSession } from './shop'
import { label } from './labels'
type Address = z.infer<typeof address>
const fields = {
  name: ['الاسم بالكامل', 'Full name'],
  phone: ['الموبايل', 'Mobile'],
  secondary: ['رقم تاني', 'Second phone'],
  email: ['البريد الإلكتروني', 'Email'],
  city: ['المدينة أو الحي', 'City or district'],
  street: ['الشارع', 'Street'],
  building: ['العمارة', 'Building'],
  floor: ['الدور', 'Floor'],
  apartment: ['الشقة', 'Apartment'],
  landmark: ['علامة مميزة', 'Landmark'],
  notes: ['ملاحظات للتوصيل', 'Delivery notes'],
} as const
const methods = {
  cod: ['الدفع عند الاستلام', 'Cash on delivery'],
  instapay: ['إنستاباي', 'InstaPay'],
  vodafone: ['فودافون كاش', 'Vodafone Cash'],
} as const
const statuses: Record<string, string> = {
  PendingPayment: 'بانتظار الدفع',
  AwaitingVerification: 'بانتظار التحقق',
  Confirmed: 'مؤكد',
  Processing: 'قيد التجهيز',
  Packed: 'تم التغليف',
  Shipped: 'خرج للشحن',
  Delivered: 'تم التوصيل',
  Cancelled: 'ملغي',
  Returned: 'مرتجع',
  Refunded: 'تم رد المبلغ',
  Pending: 'لم يتم التحصيل',
  AwaitingTransfer: 'بانتظار التحويل',
  UnderReview: 'تحت المراجعة',
  Approved: 'تم اعتماد الدفع',
  Rejected: 'مرفوض',
  Expired: 'انتهت المهلة',
  PartiallyRefunded: 'تم رد جزء من المبلغ',
}
function values(form: HTMLFormElement) {
  return Object.fromEntries([...new FormData(form)].filter(([, v]) => v !== ''))
}
function Region({ current, change }: { current?: string; change?: (region: string) => void }) {
  const { tr } = useShop()
  return (
    <label>
      {tr('المحافظة', 'Governorate')}
      <select
        name="region"
        className="field"
        required
        defaultValue={current ?? ''}
        onChange={(e) => change?.(e.target.value)}
      >
        <option disabled value="">
          {tr('اختار المحافظة', 'Select governorate')}
        </option>
        {Object.entries(regions).map(([id, n]) => (
          <option value={id} key={id}>
            {tr(n[0], n[1])}
          </option>
        ))}
      </select>
    </label>
  )
}
function AddressFields({ initial }: { initial?: Partial<Address> }) {
  const { tr } = useShop()
  return (
    <>
      {(Object.keys(fields) as (keyof typeof fields)[]).map((k) => {
        const required = ['name', 'phone', 'city', 'street', 'building'].includes(k)
        return (
          <label key={k}>
            {tr(fields[k][0], fields[k][1])}
            {!required && <small> {tr('اختياري', 'optional')}</small>}
            <input
              type={k === 'email' ? 'email' : ['phone', 'secondary'].includes(k) ? 'tel' : 'text'}
              autoComplete={
                k === 'phone'
                  ? 'tel'
                  : k === 'street'
                    ? 'address-line1'
                    : k === 'city'
                      ? 'address-level2'
                      : k === 'name' || k === 'email'
                        ? k
                        : undefined
              }
              name={k}
              className="field"
              required={required}
              maxLength={160}
              defaultValue={initial?.[k]}
            />
          </label>
        )
      })}
    </>
  )
}
function contact(phone: string, subject: string) {
  return (
    'https://wa.me/' + phone + '?text=' + encodeURIComponent('أهلاً يــوســف، محتاج مساعدة في ' + subject)
  )
}
export function Summary({ q }: { q: OrderView['totals'] }) {
  const { lang, tr } = useShop()
  const amount = (n: number) => <bdi>{price(n, lang)}</bdi>
  return (
    <div className="summary" aria-live="polite">
      <p className="split">
        {tr('المنتجات', 'Subtotal')} {amount(q.subtotal)}
      </p>
      {q.discounts.map((d) => (
        <p key={d.id} className="split">
          {d.name[lang]} {d.kind === 'shipping' ? tr('شحن مجاني', 'Free shipping') : amount(-d.amount)}
        </p>
      ))}
      <p className="split">
        {tr('التوصيل', 'Delivery')}
        {amount(q.shipping)}
      </p>
      <strong className="split">
        {tr('الإجمالي', 'Total')}
        {amount(q.total)}
      </strong>
    </div>
  )
}
export function Estimate({ state }: { state: Shopper }) {
  const { tr, lang } = useShop()
  const q = state.quote,
    r = q.rates.find((r) => r.id === q.rateId)
  const [code, set] = useState(state.cart.coupon ?? '')
  return (
    <div className="flow">
      <Region
        key={state.cart.region}
        current={state.cart.region}
        change={(region) => void update('cart', { region })}
      />
      {state.cart.region && !r && (
        <p role="status">{tr('التوصيل غير متاح هنا حاليًا', 'Delivery unavailable here')}</p>
      )}
      {r && (
        <>
          <label>
            {tr('خدمة التوصيل', 'Delivery service')}
            <select
              className="field"
              value={r.id}
              onChange={(e) =>
                void update('cart', { region: state.cart.region, rateId: e.target.value })
              }
            >
              {q.rates.map((x) => (
                <option key={x.id} value={x.id}>
                  {x.service[lang]} · {x.minDays}–{x.days} {tr('أيام', 'days')}
                </option>
              ))}
            </select>
          </label>
          {r.freeAt !== undefined && (
            <small>
              {tr('شحن مجاني من ', 'Free delivery from ')}
              {price(r.freeAt, lang)}
            </small>
          )}
        </>
      )}
      <form
        className="split"
        onSubmit={(e) => {
          e.preventDefault()
          void update('cart', { coupon: code })
        }}
      >
        <label>
          {tr('كود الخصم', 'Coupon')}
          <input className="field" value={code} onChange={(e) => set(e.target.value)} maxLength={36} />
        </label>
        <button className="under">{tr('تطبيق', 'Apply')}</button>
        {state.cart.coupon && (
          <button
            type="button"
            onClick={() => {
              set('')
              void update('cart', { coupon: '' })
            }}
          >
            {tr('حذف', 'Remove')} {state.cart.coupon}
          </button>
        )}
      </form>
      {q.invalidCoupon && (
        <p role="alert">{tr('احذف الكوبون غير المتاح', 'Remove unavailable coupon')}</p>
      )}
      {r ? (
        <Summary q={q} />
      ) : (
        <strong>
          {tr('قبل الشحن', 'Before shipping')} · {price(q.total, lang)}
        </strong>
      )}
    </div>
  )
}
function Lines({ items }: { items: OrderView['items'] }) {
  const { lang } = useShop()
  return (
    <>
      {items.map((i) => (
        <div className="split item-line" key={i.sku + ':' + i.lensId}>
          <span>
            {i.name[lang]} · {i.color[lang]} · {i.size} · {i.lens?.[lang]}
            <br />
            <bdi>
              {i.sku} × {i.quantity}
            </bdi>
          </span>
          <bdi>{price(i.unit * i.quantity, lang)}</bdi>
        </div>
      ))}
    </>
  )
}
const secret = () =>
  Array.from(crypto.getRandomValues(new Uint8Array(32)), (x) => x.toString(16).padStart(2, '0')).join('')
type Receipt = { order: OrderView; secret?: string }
function Checkout({ state, show }: { state: Shopper; show: (r: Receipt) => void }) {
  const { tr, lang, href } = useShop(),
    busy = useLists((s) => s.busy)
  const [selected, choose] = useState(''),
    [error, fail] = useState(false)
  const [review, set] = useState<{
    address: Address
    provider: string
    digest: string
    key: string
    secret: string
  }>()
  const q = state.quote,
    profile = state.profile,
    r = q.rates.find((i) => i.id === q.rateId)
  useEffect(() => {
    if (state.quote.items.length) metric(state.csrf, eventFor('begin_checkout', state.quote.items))
  }, [state.csrf])
  const saved = selected ? profile?.addresses[Number(selected)] : undefined
  const ready = !!(
    r &&
    q.methods.length &&
    q.items.length &&
    !q.invalidCoupon &&
    !q.blocked.length &&
    q.total > 0
  )
  const reviewing = review && review.digest === q.digest
  useEffect(() => {
    if (reviewing) document.querySelector<HTMLElement>('.review')?.focus()
  }, [reviewing])
  const submit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const { provider, ...data } = values(e.currentTarget)
    const value = address.safeParse({ ...data, region: state.cart.region })
    fail(!value.success)
    if (value.success && ready)
      set({
        address: value.data,
        provider: String(provider),
        digest: q.digest,
        key: crypto.randomUUID(),
        secret: secret(),
      })
  }
  const place = async () => {
    if (!review || !ready || busy) return
    const order = await perform('checkout', review, (v) => orderView.parse(v))
    if (order) {
      const code = profile ? undefined : review.secret
      savedSession('ye.lastOrder', JSON.stringify({ number: order.number, secret: code }))
      show({ order, secret: code })
    }
  }
  if (!state.cart.lines.length)
    return (
      <div className="empty">
        <p role="status">{tr('حقيبتك فاضية', 'Your bag is empty')}</p>
        <Button className="orange" asChild>
          <a href={href('/products')}>{tr('اختار نضارتك', 'Browse frames')}</a>
        </Button>
      </div>
    )
  return (
    <div className="checkout">
      <div className="flow">
        {!profile && (
          <p>
            {tr('كمّل كضيف أو ', 'Continue as a guest or ')}
            <a className="under" href={href('/account')}>
              {tr('افتح حساب', 'create an account')}
            </a>
          </p>
        )}
        {q.blocked.length > 0 && (
          <p role="alert">
            {tr('راجع الكميات في الحقيبة', 'Check quantities in your bag')} {q.blocked.join(', ')}
          </p>
        )}
        {!q.methods.length && <h2>{tr('الدفع غير متاح', 'Payment unavailable')}</h2>}
        {reviewing && (
          <div className="flow review" tabIndex={-1} role="status">
            <h2>{tr('راجع طلبك', 'Final review')}</h2>
            <p>{Object.values(review.address).join(' · ')}</p>
            <p>
              {r?.service[lang]} · {r?.minDays}–{r?.days} {tr('أيام', 'days')}
            </p>
            <strong>
              {methods[review.provider as keyof typeof methods][lang === 'ar' ? 0 : 1]} ·{' '}
              {price(q.total, lang)}
            </strong>
            <Button disabled={busy} className="orange" onClick={place}>
              {tr('تأكيد الطلب', 'Place order')}
            </Button>
            <button className="under" onClick={() => set(undefined)}>
              {tr('تعديل', 'Edit')}
            </button>
          </div>
        )}
        <div hidden={!!reviewing}>
          <Estimate state={state} />
          {profile && profile.addresses.length > 0 && (
            <label>
              {tr('عناويني', 'Saved addresses')}
              <select
                className="field"
                value={selected}
                onChange={(e) => {
                  const id = e.target.value
                  choose(id)
                  if (id) void update('cart', { region: profile.addresses[Number(id)].region })
                }}
              >
                <option value="">{tr('عنوان جديد', 'New address')}</option>
                {profile.addresses.map((a, i) => (
                  <option key={i} value={i}>
                    {a.city} · {a.street}
                  </option>
                ))}
              </select>
            </label>
          )}
          {q.methods.length > 0 && (
            <form className="flow" onSubmit={submit}>
              <h2>{tr('عنوان التوصيل', 'Delivery address')}</h2>
              <AddressFields key={selected} initial={saved ?? profile} />
              <fieldset>
                <legend>{tr('طريقة الدفع', 'Payment method')}</legend>
                {q.methods.map((p) => (
                  <label key={p} className="choice">
                    <input required type="radio" name="provider" value={p} />
                    {methods[p][lang === 'ar' ? 0 : 1]}
                  </label>
                ))}
              </fieldset>
              {error && (
                <p role="alert">
                  {tr(
                    'راجع الاسم والموبايل المصري والعنوان',
                    'Check your name, Egyptian mobile number and address',
                  )}
                </p>
              )}
              <Button disabled={!ready || busy} className="orange" type="submit">
                {tr('مراجعة الطلب', 'Review order')}
              </Button>
            </form>
          )}
        </div>
      </div>
      <div className="receipt">
        <h2>{tr('حقيبتك', 'Your bag')}</h2>
        <Lines items={q.items} />
        {r && <Summary q={q} />}
      </div>
    </div>
  )
}

function Copy({ value }: { value: string }) {
  const { tr } = useShop()
  const [message, set] = useState('')
  return (
    <div>
      <bdi>{value}</bdi>{' '}
      <button
        type="button"
        className="under"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value)
            set(tr('اتنسخ', 'Copied'))
          } catch {
            set(tr('انسخ النص يدويًا', 'Copy manually'))
          }
        }}
      >
        {message || tr('نسخ', 'Copy')}
      </button>
    </div>
  )
}
function ReceiptView({ receipt, show }: { receipt: Receipt; show: (r?: Receipt) => void }) {
  const { lang, tr, page } = useShop(),
    busy = useLists((s) => s.busy)
  const [error, set] = useState(''),
    [intent] = useState(() => crypto.randomUUID())
  const { order: o, secret } = receipt,
    m = o.method,
    phone = page.content.whatsapp
  useEffect(() => {
    if (configured)
      void purchaseId(o).then((id) => {
        if (id) metric(useLists.getState().state?.csrf, { event: 'purchase', number: o.number, secret })
      })
  }, [o, secret])
  const date = (v: string) =>
    new Date(v).toLocaleString(lang === 'ar' ? 'ar-EG' : 'en-GB', { timeZone: 'Africa/Cairo' })
  const change = async (path: string, values: object) => {
    const order = await perform(path, { number: o.number, secret, ...values }, (v) => orderView.parse(v))
    if (order) show({ order, secret })
  }
  const submit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const { reference, image } = values(e.currentTarget)
    set('')
    if (image instanceof File && image.size > 3145728) return set(tr('أقصى حجم ٣ ميجا', 'Maximum 3 MB'))
    const send = (image?: string) => change('transfer', { reference, image, key: intent })
    if (image instanceof File && image.size) {
      const reader = new FileReader()
      reader.onload = () => void send(String(reader.result).split(',')[1])
      reader.onerror = () => set(tr('تعذر قراءة الصورة', 'Cannot read file'))
      reader.readAsDataURL(image)
    } else await send()
  }
  const pending = o.status === 'PendingPayment'
  const canCancel = [
    'PendingPayment',
    'AwaitingVerification',
    'Confirmed',
    'Processing',
    'Packed',
  ].includes(o.status)
  const state = (k: string) => (lang === 'ar' ? statuses[k] : k.replace(/([a-z])([A-Z])/g, '$1 $2'))
  return (
    <div className="checkout">
      <div className="receipt invoice">
        <h2>{tr('يــوســف · فاتورة الطلب', 'YOUSSEF · Order invoice')}</h2>
        {o.demo && <strong>DEMO</strong>}
        <Copy value={o.number} />
        <p>{date(o.created)}</p>
        <strong>
          {state(o.status)} · {state(o.payment)}
        </strong>
        <Lines items={o.items} />
        <Summary q={o.totals} />
        {o.refunded > 0 && (
          <p>
            {tr('المرتجع', 'Refunded')} · {price(o.refunded, lang)}
          </p>
        )}
        <p>
          {methods[m.provider][lang === 'ar' ? 0 : 1]} · {o.shipping.service[lang]} ·{' '}
          {o.shipping.minDays}–{o.shipping.days} {tr('أيام', 'days')}
        </p>
        <p>{Object.values(o.address).join(' · ')}</p>
        <button className="under" onClick={() => window.print()}>
          {tr('طباعة الفاتورة', 'Print invoice')}
        </button>
      </div>
      <div className="flow">
        {secret && (
          <div className="notice">
            <p>
              {tr(
                'احتفظ برقم الطلب ورمز التتبع السري. ما تشاركش الرمز مع حد.',
                'Keep the order number and tracking code private. Save both now.',
              )}
            </p>
            <Copy value={secret} />
          </div>
        )}
        {pending && m.destination && (
          <form className="flow" onSubmit={submit}>
            <h2>{price(o.totals.total, lang)}</h2>
            <p>{m.instructions?.[lang]}</p>
            <p>{m.recipient}</p>
            <Copy value={m.destination} />
            {m.qr && <img src={m.qr} width="192" height="192" alt="QR" />}
            <p>
              {tr('آخر موعد بتوقيت القاهرة', 'Due in Cairo time')} {date(o.deadline!)}
            </p>
            <label>
              {tr('مرجع التحويل', 'Transfer reference')}
              <input
                className="field"
                name="reference"
                required
                pattern="[A-Za-z0-9_\-]{4,80}"
                dir="ltr"
              />
            </label>
            {m.proof !== 'disabled' && (
              <label>
                {tr('إيصال خاص للمراجعة', 'Private proof for review')} · JPEG, PNG, WebP ≤ 3 MB
                <input
                  className="field"
                  type="file"
                  name="image"
                  accept="image/jpeg,image/png,image/webp"
                  required={m.proof === 'required'}
                />
              </label>
            )}
            {error && <p role="alert">{error}</p>}
            <Button className="orange" disabled={busy} type="submit">
              {tr('إرسال للمراجعة', 'Submit for review')}
            </Button>
          </form>
        )}
        {o.request ? (
          <p>{tr('تم إرسال طلبك للمراجعة', 'Request sent for review')}</p>
        ) : (
          (canCancel || o.status === 'Delivered') && (
            <form
              className="flow"
              onSubmit={(e) => {
                e.preventDefault()
                void change('request', {
                  type: canCancel ? 'cancel' : 'return',
                  ...values(e.currentTarget),
                })
              }}
            >
              <label>
                {tr('سبب الطلب', 'Reason')}
                <input className="field" name="note" required />
              </label>
              <button disabled={busy} className="under">
                {canCancel ? tr('طلب إلغاء', 'Request cancellation') : tr('طلب إرجاع', 'Request return')}
              </button>
            </form>
          )
        )}
        {phone && (
          <>
            <a className="under" href={contact(phone, 'طلبي')}>
              {tr('مساعدة في الطلب', 'Order assistance')}
            </a>
            <a className="under" href={contact(phone, 'الدفع')}>
              {tr('مساعدة في الدفع', 'Payment assistance')}
            </a>
          </>
        )}
        <Button variant="outline" disabled={busy} onClick={() => change('track', {})}>
          {tr('تحديث الحالة', 'Refresh status')}
        </Button>
        <button className="under" onClick={() => show(undefined)}>
          {tr('رجوع', 'Back')}
        </button>
      </div>
    </div>
  )
}
function Access() {
  const { lang, tr } = useShop()
  const { busy, state } = useLists()
  const [mode, set] = useState('login'),
    [message, notify] = useState('')
  const modes: Record<string, string> = {
    login: tr('دخول', 'Sign in'),
    register: tr('حساب جديد', 'Create account'),
    forgot: tr('نسيت كلمة السر', 'Forgot password'),
    reset: tr('تغيير كلمة السر', 'Reset password'),
  }
  return (
    <div className="flow narrow">
      <form
        className="flow"
        key={mode}
        onSubmit={async (e) => {
          e.preventDefault()
          const result = await update(mode, {
            ...values(e.currentTarget),
            ...(mode === 'register' ? { locale: lang } : {}),
          })
          if (result && mode === 'forgot') {
            notify(
              tr(
                'لو الحساب موجود هنطلب إرسال الكود',
                'If an account exists, delivery will be requested',
              ),
            )
            set('reset')
          }
          if (result && mode === 'reset') {
            notify(tr('اتغيرت كلمة السر', 'Password updated'))
            set('login')
          }
        }}
      >
        {mode === 'register' && (
          <label>
            {tr('الاسم', 'Name')}
            <input className="field" name="name" required autoComplete="name" />
          </label>
        )}
        {mode !== 'reset' ? (
          <label>
            {tr('البريد الإلكتروني', 'Email')}
            <input className="field" name="email" type="email" required autoComplete="username" />
          </label>
        ) : (
          <label>
            {tr('الكود', 'Reset code')}
            <input className="field" name="code" required autoComplete="one-time-code" />
          </label>
        )}
        {mode !== 'forgot' && (
          <label>
            {tr('كلمة السر · ١٢ حرف على الأقل', 'Password · 12+ characters')}
            <input
              className="field"
              name="password"
              type="password"
              minLength={12}
              maxLength={128}
              required
              autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
            />
          </label>
        )}
        <Button className="orange" disabled={busy} type="submit">
          {modes[mode]}
        </Button>
      </form>
      <p role="status">{message}</p>
      {Object.keys(modes)
        .filter((k) => k !== mode && (state?.resetAvailable || !['forgot', 'reset'].includes(k)))
        .map((k) => (
          <button key={k} className="under" onClick={() => set(k)}>
            {modes[k]}
          </button>
        ))}
      {!state?.resetAvailable && (
        <small>{tr('استعادة كلمة السر غير مفعلة', 'Password recovery is currently unavailable')}</small>
      )}
    </div>
  )
}
function Account({
  profile: p,
  show,
}: {
  profile: NonNullable<Shopper['profile']>
  show: (r: Receipt) => void
}) {
  const { tr, lang, href } = useShop()
  const [orders, list] = useState<OrderView[]>([]),
    [page, go] = useState(1),
    [message, set] = useState('')
  const busy = useLists((s) => s.busy)
  useEffect(() => {
    void perform('orders', { page }, (v) => z.array(orderView).parse(v)).then((v) => list(v ?? []))
  }, [page])
  async function save(data: object) {
    set('')
    if (await update('profile', { name: p.name, phone: p.phone, addresses: p.addresses, ...data }))
      set(tr('تم الحفظ', 'Saved'))
  }
  return (
    <div className="checkout">
      <div className="flow">
        <bdi>{p.email}</bdi>
        <form
          className="flow"
          onSubmit={(e) => {
            e.preventDefault()
            void save({ phone: undefined, ...values(e.currentTarget) })
          }}
        >
          <label>
            {tr('اسمك', 'Name')}
            <input className="field" name="name" defaultValue={p.name} required />
          </label>
          <label>
            {tr('موبايل', 'Mobile')}
            <input className="field" name="phone" type="tel" defaultValue={p.phone} />
          </label>
          <Button disabled={busy} type="submit">
            {tr('حفظ', 'Save profile')}
          </Button>
        </form>
        <p role="status">{message}</p>
        {p.addresses.map((a, i) => (
          <p key={i}>
            {a.street} · {a.city}{' '}
            <button
              className="under"
              disabled={busy}
              onClick={() => save({ addresses: p.addresses.filter((_, j) => i !== j) })}
            >
              {tr('حذف', 'Remove address')}
            </button>
          </p>
        ))}
        <details>
          <summary>{tr('عنوان جديد', 'New address')}</summary>
          <form
            className="flow"
            key={p.addresses.length}
            onSubmit={(e) => {
              e.preventDefault()
              void save({ addresses: [...p.addresses, values(e.currentTarget)] })
            }}
          >
            <Region />
            <AddressFields initial={p} />
            <Button disabled={busy} type="submit">
              {tr('حفظ العنوان', 'Save address')}
            </Button>
          </form>
        </details>
        <form
          className="flow"
          onSubmit={async (e) => {
            e.preventDefault()
            const form = e.currentTarget
            if (await update('support', values(form))) {
              form.reset()
              set(tr('استلمنا طلبك', 'Support request received'))
            }
          }}
        >
          <label>
            {tr('طلب مساعدة', 'Support request')}
            <textarea className="field" name="body" required maxLength={2000} />
          </label>
          <button disabled={busy} className="under">
            {tr('إرسال', 'Send request')}
          </button>
        </form>
        <a href={href('/wishlist')}>{label('wishlist', lang)}</a>
        <button className="under" disabled={busy} onClick={() => void update('logout', {})}>
          {tr('خروج', 'Sign out')}
        </button>
      </div>
      <div className="flow">
        <h2>{tr('طلباتك', 'Your orders')}</h2>
        {!orders.length && <p>{tr('مفيش طلبات هنا', 'No orders here')}</p>}
        {orders.map((o) => (
          <button key={o.number} className="item-line" onClick={() => show({ order: o })}>
            <bdi>{o.number}</bdi> · {price(o.totals.total, lang)} ·{' '}
            {lang === 'ar' ? statuses[o.status] : o.status}
          </button>
        ))}
        {page > 1 && <button onClick={() => go(page - 1)}>{tr('السابق', 'Previous')}</button>}
        {orders.length === 20 && <button onClick={() => go(page + 1)}>{tr('التالي', 'Next')}</button>}
      </div>
    </div>
  )
}
export function Purchase() {
  const { tr, path } = useShop()
  const { state, busy } = useLists()
  const [receipt, show] = useState<Receipt>(),
    [last, set] = useState<{ number?: string; secret?: string }>({})
  useEffect(() => {
    try {
      set(
        z
          .object({ number: z.string(), secret: hash.optional() })
          .parse(JSON.parse(savedSession('ye.lastOrder') ?? '{}')),
      )
    } catch {}
  }, [])
  if (receipt) return <ReceiptView receipt={receipt} show={show} />
  if (!state) return <p role="status">{tr('لحظة…', 'Loading…')}</p>
  if (path === 'account')
    return state.profile ? <Account profile={state.profile} show={show} /> : <Access />
  if (path === 'checkout') return <Checkout state={state} show={show} />
  return (
    <form
      className="flow narrow"
      key={last.number}
      onSubmit={async (e) => {
        e.preventDefault()
        const data = values(e.currentTarget)
        const order = await perform('track', data, (v) => orderView.parse(v))
        if (order) show({ order, secret: data.secret ? String(data.secret) : undefined })
      }}
    >
      <label>
        {tr('رقم الطلب', 'Order number')}
        <input className="field" required name="number" defaultValue={last.number} />
      </label>
      <label>
        {tr('رمز التتبع للضيف', 'Guest tracking code')}
        <input
          type="password"
          className="field"
          name="secret"
          defaultValue={last.secret}
          autoComplete="off"
        />
      </label>
      <Button className="orange" disabled={busy} type="submit">
        {tr('تتبع', 'Track')}
      </Button>
    </form>
  )
}
