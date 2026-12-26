'use client'
import { useEffect, useState } from 'react'
import { preference } from './metrics'
import { useShop } from './shop'
import { Button } from '@ye/ui'
export function Consent() {
  const { tr, href } = useShop()
  const [show, set] = useState<boolean>()
  useEffect(() => {
    try {
      set(!['yes', 'no'].includes(localStorage.getItem(preference) ?? ''))
    } catch {
      set(false)
    }
  }, [])
  function save(value: string) {
    try {
      localStorage.setItem(preference, value)
    } catch {}
    set(false)
  }
  if (show === undefined) return null
  return show ? (
    <aside className="consent" aria-label={tr('خصوصيتك', 'Privacy')}>
      <p>
        {tr(
          'تسمح بقياس تصفّح المنتجات والمشتريات مع شركاء التحليلات والإعلانات؟ اختيارك مش هيأثر على طلبك.',
          'Allow product and purchase measurement with analytics and advertising partners? Your choice will not affect your order.',
        )}{' '}
        <a className="under" href={href('/policy/privacy')}>
          {tr('الخصوصية', 'Privacy policy')}
        </a>
      </p>
      <Button onClick={() => save('yes')}>{tr('موافق', 'Allow')}</Button>
      <Button onClick={() => save('no')}>{tr('رفض', 'Decline')}</Button>
    </aside>
  ) : (
    <button className="under consent-options" onClick={() => set(true)}>
      {tr('تفضيلات الخصوصية', 'Privacy preferences')}
    </button>
  )
}
