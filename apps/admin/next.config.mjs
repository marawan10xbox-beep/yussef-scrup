import { loadEnvFile } from 'node:process'
import { existsSync } from 'node:fs'
if (existsSync('../../.env')) loadEnvFile('../../.env')
export default {
  ...(process.env.CONTAINER_BUILD === '1' ? { output: 'standalone' } : {}),
  env: { NEXT_PUBLIC_STORE_ORIGIN: process.env.STORE_ORIGIN ?? 'http://localhost:3000' },
  devIndicators: false,
  async redirects() {
    return [{ source: '/', destination: '/ar', permanent: false }]
  },
  poweredByHeader: false,
  transpilePackages: ['@ye/ui', '@ye/contracts', '@ye/shared', '@ye/design-tokens', '@ye/i18n'],
}
