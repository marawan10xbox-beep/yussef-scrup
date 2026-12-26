'use client'
import { useState } from 'react'
import { useTranslations } from 'next-intl'
import { QueryClient, QueryClientProvider, useQuery, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { credentials, session } from '@ye/contracts'
import dynamic from 'next/dynamic'
const Workspace = dynamic(() => import('./workspace').then((m) => m.Workspace))
import { Button, Mark, Credit } from '@ye/ui'
import { ArrowLeft, ArrowRight, Eye, EyeOff, Globe2 } from 'lucide-react'
import type { Locale } from '@ye/shared'
import type { z } from 'zod'

const base = (process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000') + '/v1/'
async function api(path: string, method = 'GET', body?: unknown, csrf?: string, password?: string) {
  const res = await fetch(base + path, {
    credentials: 'include',
    cache: 'no-store',
    method,
    body: body === undefined ? undefined : JSON.stringify(body),
    headers:
      method === 'GET'
        ? {}
        : {
            'Content-Type': 'application/json',
            ...(password ? { 'X-Admin-Password': password } : {}),
            ...(csrf ? { 'X-CSRF-Token': csrf } : {}),
          },
  })
  if (!res.ok) throw new Error(String(res.status))
  return res.status === 204 ? null : res.json()
}
const reason = (error: unknown) => (error instanceof Error ? error.message : '')
function Login({ lang }: { lang: Locale }) {
  const [visible, toggle] = useState(false)
  const t = useTranslations(),
    client = useQueryClient()
  const {
    register,
    handleSubmit,
    formState: { isSubmitting, errors },
  } = useForm<z.infer<typeof credentials>>({ resolver: zodResolver(credentials) })
  const [error, set] = useState('')
  const [invite, setInvite] = useState('')
  const [otp, code] = useState('')
  const Arrow = lang === 'ar' ? ArrowLeft : ArrowRight
  return (
    <form
      className="login"
      onSubmit={handleSubmit(async (value) => {
        set('')
        try {
          if (invite) await api('auth/accept', 'POST', { invite, password: value.password })
          if (otp) value.otp = otp
          client.setQueryData(['self'], session.parse(await api('auth/login', 'POST', value)))
        } catch (e) {
          set(t(reason(e) === '429' ? 'wait' : reason(e) === '401' ? 'invalid' : 'offline'))
        }
      })}
    >
      <span className="login-kicker" dir="ltr">
        YOUSSEF / ADMIN
      </span>
      <h1>{t('admin')}</h1>
      <p>{t('loginIntro')}</p>
      <label>
        {t('email')}
        <input
          dir="ltr"
          className="field"
          autoComplete="username"
          required
          type="email"
          aria-invalid={!!errors.email}
          {...register('email')}
        />
      </label>
      <div className="password-control">
        <label>
          {t('password')}
          <input
            dir="ltr"
            className="field"
            required
            type={visible ? 'text' : 'password'}
            autoComplete="current-password"
            aria-invalid={!!errors.password}
            {...register('password')}
          />
        </label>
        <button
          type="button"
          data-testid="reveal"
          aria-label={lang === 'ar' ? 'عرض كلمة المرور' : 'Show password'}
          aria-pressed={visible}
          onClick={() => toggle(!visible)}
        >
          {visible ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
      <details>
        <summary>
          {lang === 'ar' ? 'رمز الأمان أو دعوة جديدة' : 'Authenticator or new invitation'}
        </summary>
        <label>
          TOTP
          <input
            className="field"
            autoComplete="one-time-code"
            inputMode="numeric"
            value={otp}
            onChange={(e) => code(e.target.value)}
          />
        </label>
        <label>
          {lang === 'ar' ? 'كود الدعوة' : 'Invitation code'}
          <input
            autoComplete="off"
            className="field"
            value={invite}
            onChange={(e) => setInvite(e.target.value)}
          />
        </label>
      </details>
      {(error || errors.email || errors.password) && <p role="alert">{error || t('invalid')}</p>}
      <Button disabled={isSubmitting} className="w-full" type="submit">
        {t('login')}
        <Arrow />
      </Button>
      <Credit />
    </form>
  )
}
function Screen({ lang }: { lang: Locale }) {
  const t = useTranslations()
  const { isPending, data, error, refetch } = useQuery({
    queryKey: ['self'],
    queryFn: async () => {
      try {
        const self = await api('auth/current')
        return self ? session.parse(self) : null
      } catch (e) {
        if (reason(e) === '401') return null
        throw e
      }
    },
  })
  return (
    <>
      {!data && (
        <header>
          <a href={(process.env.NEXT_PUBLIC_STORE_ORIGIN ?? 'http://localhost:3000') + '/' + lang}>
            <Mark />
          </a>
          <a href={lang === 'ar' ? '/en' : '/ar'}>
            <Globe2 size={16} />
            {lang === 'ar' ? 'English' : 'عربي'}
          </a>
        </header>
      )}
      <main id="main">
        {isPending ? (
          <p role="status">{t('loading')}</p>
        ) : error ? (
          <>
            <p role="alert">{t('offline')}</p>
            <Button onClick={() => refetch()}>{t('retry')}</Button>
          </>
        ) : data ? (
          <Workspace account={data} lang={lang} api={api} base={base} />
        ) : (
          <div className="welcome">
            <Login lang={lang} />
            <div aria-hidden className="look">
              <span>يــوســف</span>
              <small>YOUSSEF EYEWEAR</small>
            </div>
          </div>
        )}
      </main>
    </>
  )
}
export function Console({ lang }: { lang: Locale }) {
  const [client] = useState(
    () =>
      new QueryClient({ defaultOptions: { queries: { retry: false, refetchOnWindowFocus: false } } }),
  )
  return (
    <QueryClientProvider client={client}>
      <Screen lang={lang} />
    </QueryClientProvider>
  )
}
