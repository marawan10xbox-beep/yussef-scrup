'use client'
import { NextIntlClientProvider } from 'next-intl'
import { messages } from '@ye/i18n'
import type { Locale } from '@ye/shared'
import type { ReactNode } from 'react'
export function Intl({ lang, children }: { lang: Locale; children: ReactNode }) {
  return (
    <NextIntlClientProvider
      locale={lang === 'ar' ? 'ar-EG' : 'en'}
      messages={messages[lang]}
      timeZone="Africa/Cairo"
    >
      {children}
    </NextIntlClientProvider>
  )
}
