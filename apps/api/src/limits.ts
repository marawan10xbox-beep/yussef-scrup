// In production the only public ingress is Nginx. It overwrites X-Forwarded-For.
export function bucket(path: string, method: string, production: boolean, forwarded: boolean) {
  if (!production && method === 'GET' && /^\/v1\/(page|products(?:\/facets)?)$/.test(path))
    return 'local-catalog'
  if (
    method === 'GET' &&
    (path === '/v1/health' ||
      (production && !forwarded && /^\/v1\/(page|products(?:\/facets)?|library\/[\w-]+)$/.test(path)))
  )
    return null
  if (/^\/v1\/(auth|shop)\/(login|register|forgot|reset|accept)\/?$/i.test(path))
    return path.toLowerCase().replace(/\/$/, '')
  return path.toLowerCase().startsWith('/v1/shop/') ? 'shop' : 'general'
}
