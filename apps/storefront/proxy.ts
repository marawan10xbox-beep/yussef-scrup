import { NextResponse, type NextRequest } from 'next/server'
export function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString('base64')
  const api = process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000'
  const peer = process.env.NEXT_PUBLIC_ADMIN_ORIGIN
  const dev = process.env.NODE_ENV === 'development'
  const policy = [
    "default-src 'self'",
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'self'",
    "script-src 'self' 'nonce-" + nonce + "' 'strict-dynamic'" + (dev ? " 'unsafe-eval'" : ''),
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https: " + api,
    "media-src 'self' blob: https: " + api,
    "font-src 'self'",
    "worker-src 'self' blob:",
    "connect-src 'self' blob: " + api + (dev ? ' ws:' : ''),
    'frame-ancestors ' + (request.nextUrl.pathname.endsWith('/studio') ? peer : "'none'"),
    "frame-src 'none'",
  ].join('; ')
  const headers = new Headers(request.headers)
  headers.set('x-nonce', nonce)
  headers.set('Content-Security-Policy', policy)
  const res = NextResponse.next({ request: { headers } })
  res.headers.set('Content-Security-Policy', policy)
  res.headers.set('Referrer-Policy', 'no-referrer')
  res.headers.set('X-Content-Type-Options', 'nosniff')
  res.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
  if (
    /^\/(ar|en)\/(studio|checkout|tracking|account|wishlist|search)(\/|$)/.test(request.nextUrl.pathname)
  )
    res.headers.set('X-Robots-Tag', 'noindex, nofollow')
  return res
}
export const config = {
  matcher: [
    '/((?!_next/|healthz|library/|demo/|mark.svg|social.png|favicon.ico|robots.txt|sitemap.xml).*)',
  ],
}
