'use client'
import { useEffect, useState } from 'react'
import { useLocale } from 'next-intl'
import { snapshot, type Snapshot, type Product } from '@ye/contracts'
import { Storefront } from '../../storefront'
import { loadProducts } from '../../shop'
import { Grid } from '../../products'
export default function Preview() {
  const lang = useLocale().startsWith('ar') ? 'ar' : 'en'
  const [page, set] = useState<Snapshot>(),
    [products, list] = useState<Product[]>([]),
    [cards, mode] = useState(false)
  useEffect(() => {
    const receive = (e: MessageEvent) => {
      if (window === parent || e.source !== parent || e.origin !== process.env.NEXT_PUBLIC_ADMIN_ORIGIN)
        return
      const parsed = snapshot.safeParse(e.data?.snapshot)
      if (parsed.success) {
        set(parsed.data)
        mode(!!e.data.cards)
      }
    }
    window.addEventListener('message', receive)
    parent.postMessage('studio-ready', process.env.NEXT_PUBLIC_ADMIN_ORIGIN!)
    void loadProducts(new URLSearchParams({ limit: '48' }))
      .then((v) => list(v.items))
      .catch(() => list([]))
    return () => window.removeEventListener('message', receive)
  }, [])
  return page ? (
    <div inert>
      <Storefront
        preview={cards ? <Grid items={products.slice(0, 8)} /> : true}
        page={page}
        products={products}
        lang={lang}
        path=""
        query={{}}
        now={Date.now()}
      />
    </div>
  ) : null
}
