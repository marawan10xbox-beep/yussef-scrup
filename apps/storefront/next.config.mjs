import { loadEnvFile } from 'node:process'
import { existsSync } from 'node:fs'
import { readFileSync } from 'node:fs'
const redirects = JSON.parse(readFileSync(new URL('./redirects.json', import.meta.url), 'utf8'))
const safe = /^\/(ar|en)(?:\/[A-Za-z0-9_-]+)*$/
for (const r of redirects)
  if (
    !safe.test(r.from) ||
    !safe.test(r.to) ||
    redirects.some((v) => v.from === r.to) ||
    redirects.filter((v) => v.from === r.from).length !== 1
  )
    throw Error('Use unique direct local redirects')
if (existsSync('../../.env')) loadEnvFile('../../.env')
export default {
  ...(process.env.CONTAINER_BUILD === '1' ? { output: 'standalone' } : {}),
  images: { formats: ['image/avif', 'image/webp'], minimumCacheTTL: 60 },
  async rewrites() {
    return [
      {
        source: '/library/:id',
        destination: (process.env.API_URL ?? 'http://localhost:4000') + '/v1/library/:id',
      },
    ]
  },
  env: { NEXT_PUBLIC_ADMIN_ORIGIN: process.env.ADMIN_ORIGIN ?? 'http://localhost:3001' },
  devIndicators: false,
  async redirects() {
    return [
      { source: '/', destination: '/ar', permanent: false },
      ...redirects.map((r) => ({ source: r.from, destination: r.to, permanent: true })),
    ]
  },
  poweredByHeader: false,
  transpilePackages: ['@ye/ui', '@ye/contracts', '@ye/shared', '@ye/design-tokens', '@ye/i18n'],
}
