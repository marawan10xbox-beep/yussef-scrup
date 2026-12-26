'use client'
import { useLocale } from 'next-intl'
import { Mark, Button } from '@ye/ui'
export default function Missing() {
  const ar = useLocale().startsWith('ar')
  return (
    <main id="main" className="missing">
      <Mark />
      <b>404</b>
      <h1>{ar ? 'الصفحة دي مش موجودة' : 'Page not found'}</h1>
      <Button asChild>
        <a href={ar ? '/ar' : '/en'}>{ar ? 'ارجع للرئيسية' : 'Back home'}</a>
      </Button>
    </main>
  )
}
