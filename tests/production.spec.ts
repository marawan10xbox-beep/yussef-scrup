import { test, expect } from '@playwright/test'
import { spawn, execFileSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { createRequire } from 'node:module'
import { resolve } from 'node:path'
test('isolated production boot, no demo or Swagger, secure cookies and mandatory enrollment', async ({
  request,
}) => {
  test.setTimeout(90000)
  const cwd = resolve('apps/api')
  const load = createRequire(resolve(cwd, 'package.json'))
  const name = 'ye_test_' + randomBytes(8).toString('hex')
  const env = {
    ...process.env,
    NODE_ENV: 'production',
    BIND_HOST: '127.0.0.1',
    PORT: '4300',
    MFA_KEY: randomBytes(32).toString('hex'),
    ALLOW_DEMO: 'false',
    ADMIN_ORIGIN: 'https://admin.example.test',
    STORE_ORIGIN: 'https://example.test',
    REDIS_URL: 'redis://127.0.0.1:6379/12',
    MONGO_URL: 'mongodb://127.0.0.1:27017/' + name + '?replicaSet=rs0&directConnection=true',
    DELIVERY_URL: undefined,
    DELIVERY_TOKEN: undefined,
    METRICS_URL: undefined,
    METRICS_TOKEN: undefined,
    GA4_ID: undefined,
    TIKTOK_PIXEL_ID: undefined,
    META_PIXEL_ID: undefined,
    MEDIA_BUCKET: undefined,
  }
  const owner = { email: 'operator@example.test', password: randomBytes(24).toString('hex') }
  const run = (op: string, demo = 'false') =>
    execFileSync(process.execPath, ['dist/cli.cjs', op], {
      cwd,
      windowsHide: true,
      env: { ...env, ALLOW_DEMO: demo, ADMIN_EMAIL: owner.email, ADMIN_PASSWORD: owner.password },
      stdio: 'pipe',
    })
  const db = await load('mongoose').createConnection(env.MONGO_URL).asPromise()
  let api: ReturnType<typeof spawn> | undefined
  try {
    expect(() => run('seed', 'true')).toThrow()
    run('bootstrap')
    api = spawn(process.execPath, ['dist/main.cjs'], { cwd, env, windowsHide: true, stdio: 'ignore' })
    const root = 'http://127.0.0.1:4300'
    await expect
      .poll(
        async () =>
          fetch(root + '/v1/health')
            .then((r) => r.status)
            .catch(() => 0),
        { timeout: 30000 },
      )
      .toBe(200)
    for (const path of ['/docs', '/docs-json', '/v1/page'])
      expect((await request.get(root + path)).status()).toBe(404)
    expect((await (await request.get(root + '/v1/products')).json()).total).toBe(0)
    const headers = { origin: env.ADMIN_ORIGIN }
    const login = await request.post(root + '/v1/auth/login', { headers, data: owner })
    expect(login.status()).toBe(200)
    const cookie = login.headers()['set-cookie']
    for (const attr of ['__Host-ye-admin=', 'HttpOnly', 'Secure', 'SameSite=Strict', 'Path=/'])
      expect(cookie.includes(attr)).toBe(true)
    expect(
      (
        await request.get(root + '/v1/admin/page', {
          headers: { ...headers, cookie: cookie.split(';')[0] },
        })
      ).status(),
    ).toBe(403)
  } finally {
    api?.kill()
    if (db.name === name && /^ye_test_[0-9a-f]{16}$/.test(name)) await db.dropDatabase()
    await db.close()
  }
})
