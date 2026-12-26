import { useDesk } from './fields'
import { useEffect, useState } from 'react'
import { z } from 'zod'
import { orderView, session as account, orderAction } from '@ye/contracts'
import { Button } from '@ye/ui'
import { price, type Locale } from '@ye/shared'
const review = orderView.extend({
  history: z
    .array(
      z.object({
        at: z.string(),
        actor: z.string(),
        action: z.string(),
        reason: z.string().optional(),
        payment: z.string(),
        status: z.string(),
      }),
    )
    .optional(),
  transaction: z.string().optional(),
  adminNotes: z.array(z.string()),
  customerNotes: z.array(z.string()),
  proof: z.boolean(),
})
type Props = {
  inbox: boolean
  lang: Locale
  session: z.infer<typeof account>
  api: (path: string, method?: string, body?: unknown, csrf?: string) => Promise<unknown>
  base: string
}
export function Operations({ inbox, lang, session, api, base }: Props) {
  const tr = (ar: string, en: string) => (lang === 'ar' ? ar : en)
  const can = (role: string) => session.permissions.includes(role)
  const { name } = useDesk()
  const kind = inbox ? 'inbox' : 'orders'
  const [page, go] = useState(1),
    [version, reload] = useState(0)
  const [orders, list] = useState<z.infer<typeof review>[]>([])
  const [error, fail] = useState(''),
    [busy, lock] = useState(false),
    [proof, image] = useState('')
  const clear = () => {
    image('')
    list([])
  }
  useEffect(() => {
    if (!kind) return
    let current = true
    void api('admin/' + kind + '?page=' + page)
      .then((data) => {
        if (!current) return
        list(z.array(review).parse(data))
      })
      .catch(() => {
        if (current) fail('Error')
      })
    return () => {
      current = false
    }
  }, [kind, page, version, api])
  const write = async (path: string, method: string, body: () => unknown) => {
    if (busy) return
    lock(true)
    fail('')
    try {
      const data = await api('admin/' + path, method, body(), session.csrf)
      if (data && typeof data === 'object' && 'path' in data) {
        const url = z
          .string()
          .regex(/^\/admin\/proof\?ticket=[0-9a-f]{64}$/)
          .parse(data.path)
        const r = await fetch(base + url.slice(1), { credentials: 'include', cache: 'no-store' })
        if (!r.ok) throw Error()
        const blob = URL.createObjectURL(await r.blob())
        image(blob)
        setTimeout(() => {
          URL.revokeObjectURL(blob)
          image((old) => (old === blob ? '' : old))
        }, 60000)
      } else {
        clear()
        reload((v) => v + 1)
      }
    } catch {
      fail(
        tr(
          'لم يتم الحفظ. راجع البيانات والصلاحيات والنسخة الحالية.',
          'Could not save. Check values, permission and current revision.',
        ),
      )
    } finally {
      lock(false)
    }
  }

  return (
    <section className="operations">
      <div className="actions">
        {kind && (
          <>
            <button
              onClick={() => {
                clear()
                reload((v) => v + 1)
              }}
            >
              {tr('تحديث', 'Refresh')}
            </button>
            <button
              disabled={page === 1}
              onClick={() => {
                clear()
                go(page - 1)
              }}
            >
              {tr('السابق', 'Previous')}
            </button>
            <span>{page}</span>
            <button
              disabled={orders.length < 20}
              onClick={() => {
                clear()
                go(page + 1)
              }}
            >
              {tr('التالي', 'Next')}
            </button>
          </>
        )}
      </div>
      {error && <p role="alert">{error}</p>}
      {proof && (
        <dialog
          ref={(el) => {
            if (el && !el.open) el.showModal()
          }}
          onClose={() => image('')}
          className="m-auto"
        >
          <button className="field" onClick={() => image('')}>
            {tr('إغلاق', 'Close')}
          </button>
          <img style={{ maxHeight: '72vh' }} src={proof} alt={tr('إيصال خاص', 'Private proof')} />
        </dialog>
      )}
      {!orders.length && !error && <p>{tr('لا توجد طلبات معروضة', 'No orders displayed')}</p>}
      {orders.map((o) => {
        const actions: string[] = []
        if (can('payment-review')) {
          if (o.proof) actions.push('proof')
          if (o.payment === 'UnderReview') actions.push('approve', 'reject')
          if (o.status === 'Delivered' && o.payment === 'Pending') actions.push('collect')
          if (
            ['Returned', 'Cancelled', 'Delivered'].includes(o.status) &&
            ['Approved', 'PartiallyRefunded'].includes(o.payment)
          )
            actions.push('refund')
        }
        if (can('orders-write')) {
          if (['PendingPayment', 'Confirmed', 'Processing', 'Packed'].includes(o.status))
            actions.push('cancel')
          const flow: Record<string, string> = {
            Confirmed: 'process',
            Processing: 'pack',
            Packed: 'ship',
            Shipped: 'deliver',
            Delivered: 'return',
          }
          const step = flow[o.status]
          if (step) actions.push(step)
          actions.push('note')
        }
        return (
          <details key={o.number} className="invoice">
            <summary>
              <bdi>{o.number}</bdi> · {price(o.totals.total, lang)} · {o.status} · {o.payment}{' '}
              {o.request}
            </summary>
            <p>
              {o.method.provider} · {o.transaction} · {o.method.destination}
            </p>
            <p>
              {o.shipping.service[lang]} · {o.shipping.minDays}–{o.shipping.days} {tr('يوم', 'days')}
            </p>
            <p>{Object.values(o.address).join(' · ')}</p>
            {o.items.map((i) => (
              <p key={i.sku + ':' + i.lensId}>
                {i.name[lang]} · {i.sku} × {i.quantity} · {price(i.unit * i.quantity, lang)} ·{' '}
                {i.lens?.[lang]}
              </p>
            ))}
            <p>
              {tr('الشحن', 'Shipping')} {price(o.totals.shipping, lang)} · {tr('الإجمالي', 'Total')}{' '}
              {price(o.totals.total, lang)}
            </p>
            {o.totals.discounts.map((d) => (
              <p key={d.id}>
                {d.name[lang]} −{price(d.amount, lang)}
              </p>
            ))}
            <p>{o.customerNotes.join(' · ')}</p>
            <div className="internal">
              <button
                onClick={(e) => {
                  e.currentTarget.closest('details')?.classList.add('printing')
                  window.print()
                  e.currentTarget.closest('details')?.classList.remove('printing')
                }}
              >
                {tr('طباعة الفاتورة', 'Print invoice')}
              </button>{' '}
              <a
                href={'https://wa.me/' + o.address.phone.replace(/\D/g, '')}
                target="_blank"
                rel="noreferrer"
              >
                WhatsApp
              </a>
              {o.history?.map((x, i) => (
                <p key={i}>
                  {x.at} · {x.actor} · {name(x.action)} · {x.payment} · {x.status} {x.reason}
                </p>
              ))}
              <p>{o.adminNotes.join(' · ')}</p>
            </div>
            <p>
              {tr('تم رد', 'Refunded')} {price(o.refunded, lang)}
            </p>
            <form
              className="actions"
              onSubmit={(e) => {
                e.preventDefault()
                const f = new FormData(e.currentTarget)
                const action = (e.nativeEvent as SubmitEvent).submitter?.getAttribute('value')
                if (['approve', 'reject'].includes(action ?? '') && !f.get('note')) {
                  fail(tr('اكتب سبب القرار', 'Give a decision reason'))
                  return
                }
                if (
                  action !== 'proof' &&
                  !window.confirm(
                    tr('تأكيد العملية بعد التحقق الفعلي؟', 'Confirm after independent verification?'),
                  )
                )
                  return
                const form = e.currentTarget
                const intent = (form.dataset[action ?? 'intent'] ??= crypto.randomUUID())
                void write('orders/' + o.number, 'POST', () =>
                  orderAction.parse({
                    key: intent,
                    action,
                    note: f.get('note') || undefined,
                    amount: action === 'refund' ? Number(f.get('amount')) : undefined,
                  }),
                )
              }}
            >
              <label>
                {tr('ملاحظة أو مرجع رد المبلغ', 'Note or manual refund reference')}
                <input name="note" className="field" />
              </label>
              {actions.includes('refund') && (
                <label>
                  {tr('المبلغ بالقروش', 'Refund in piastres')}
                  <input name="amount" type="number" className="field" />
                </label>
              )}
              {actions.map((a) => (
                <Button variant="outline" disabled={busy} key={a} value={a} type="submit">
                  {name(a)}
                </Button>
              ))}
            </form>
          </details>
        )
      })}
    </section>
  )
}
