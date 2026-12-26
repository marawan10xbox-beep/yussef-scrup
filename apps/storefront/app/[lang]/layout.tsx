export const dynamic = 'force-dynamic'
import { notFound } from 'next/navigation'
import { locale } from '@ye/shared'
import { variables, theme } from '@ye/design-tokens'
import { messages } from '@ye/i18n'
import { Intl } from '../intl'
import '../globals.css'
import type { ReactNode, CSSProperties } from 'react'
export const metadata = {
  icons: { icon: '/mark.svg' },
  title: 'يــوســف | YOUSSEF EYEWEAR',
  robots: { index: false, follow: false },
}
export default async function Layout({
  params,
  children,
}: {
  params: Promise<{ lang: string }>
  children: ReactNode
}) {
  const result = locale.safeParse((await params).lang)
  if (!result.success) notFound()
  const lang = result.data
  return (
    <html
      lang={lang === 'ar' ? 'ar-EG' : 'en'}
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
      style={variables(theme.parse({})) as CSSProperties}
    >
      <body>
        <a href="#main" className="skip">
          {messages[lang].skip}
        </a>
        <Intl lang={lang}>{children}</Intl>
      </body>
    </html>
  )
}
