import sharp from 'sharp'
import { test, expect } from '@playwright/test'
import { randomBytes } from 'node:crypto'
import { execFileSync, spawn } from 'node:child_process'
import path from 'node:path'
import { createRequire } from 'node:module'
import { setTimeout as delay } from 'node:timers/promises'

test('isolated owner, CSRF, stale drafts, publish invalidation and logout', async ({
  request,
  page,
}) => {
  test.setTimeout(210000)
  page.setDefaultTimeout(9000)
  const cwd = path.resolve('apps/api')
  const load = createRequire(path.join(cwd, 'package.json'))
  const dbName = 'ye_test_' + randomBytes(8).toString('hex')
  const env = {
    ...process.env,
    NODE_ENV: 'test',
    PORT: '4100',
    MFA_KEY: randomBytes(32).toString('hex'),
    ADMIN_ORIGIN: 'http://localhost:3001',
    STORE_ORIGIN: 'http://localhost:3000',
    ALLOW_DEMO: 'true',
    REDIS_URL: 'redis://127.0.0.1:6379/14',
    MONGO_URL: 'mongodb://127.0.0.1:27017/' + dbName + '?replicaSet=rs0&directConnection=true',
  }
  const owner = { ADMIN_EMAIL: 'owner@example.test', ADMIN_PASSWORD: randomBytes(24).toString('hex') }
  const cli = (command: string, config = env) =>
    execFileSync(process.execPath, ['--import', 'tsx', 'src/cli.ts', command], {
      cwd,
      env: { ...config, ...owner },
      stdio: 'pipe',
    })
  const mongoose = load('mongoose')
  const url = 'http://localhost:4100/v1'
  const headers = { Origin: env.ADMIN_ORIGIN }
  let api: ReturnType<typeof spawn> | undefined
  try {
    cli('bootstrap', { ...env, ALLOW_DEMO: 'false' })
    const isolated = await mongoose.createConnection(env.MONGO_URL).asPromise()
    try {
      const home = await isolated.db.collection('pages').findOne({ _id: 'home', demo: false })
      expect(home?.data.draft.sections.length).toBe(18)
      expect(home?.data.published).toBeUndefined()
      await isolated.db.collection('pages').deleteOne({ _id: 'home', demo: false })
    } finally {
      await isolated.close()
    }
    cli('seed')
    expect(() => cli('bootstrap')).toThrow()
    api = spawn(process.execPath, ['dist/main.cjs'], { cwd, env, windowsHide: true, stdio: 'ignore' })
    for (let i = 0; i < 60; i++) {
      if (api.exitCode !== null) throw Error('Temporary API failed to start')
      if (
        await request
          .get(url + '/health')
          .then((r) => r.ok())
          .catch(() => false)
      )
        break
      await delay(250)
    }
    const publicPage = async () => (await request.get(url + '/page')).json()
    const before = await publicPage()
    const login = await request.post(url + '/auth/login', {
      headers,
      data: { email: owner.ADMIN_EMAIL, password: owner.ADMIN_PASSWORD },
    })
    expect(login.status()).toBe(200)
    expect(login.headers()['set-cookie']).toContain('HttpOnly')
    const auth = { ...headers, 'X-CSRF-Token': (await login.json()).csrf }
    expect((await request.get(url + '/admin/history')).status()).toBe(200)
    expect(
      (
        await request.put(url + '/admin/manage/methods/cod', {
          headers: auth,
          data: { expected: null, value: { provider: 'cod', enabled: true } },
        })
      ).status(),
    ).toBe(401)
    const input = await (await request.get(url + '/admin/page')).json()
    const scheduled = input.content.sections.find((s: { type: string }) => s.type === 'announcement')
    expect(input.content.sections.find((s: { type: string }) => s.type === 'shapes').props).toEqual({})
    scheduled.enabled = true
    scheduled.start = '2099-01-01T00:00:00.000Z'
    input.content.theme.accent = '#FF6838'
    const save = (mode: string, data: unknown, h: Record<string, string> = auth) =>
      request.put(url + '/admin/page/' + mode, { headers: h, data })
    expect((await save('publish', input, headers)).status()).toBe(403)
    expect(
      (await save('publish', input, { ...auth, Origin: 'https://untrusted.example' })).status(),
    ).toBe(403)
    const draft = await save('draft', input)
    expect(draft.status()).toBe(200)
    expect((await publicPage()).content.theme.accent).toBe(before.content.theme.accent)
    expect((await save('publish', input)).status()).toBe(409)
    expect((await save('publish', await draft.json())).status()).toBe(200)
    const after = await publicPage()
    expect(after.content.theme.accent).toBe('#FF6838')
    expect(after.nextStart).toBe('2099-01-01T00:00:00.000Z')
    expect(after.content.sections.some((s: { type: string }) => s.type === 'announcement')).toBe(false)
    const get = async (path: string) => (await request.get(url + path)).json()
    const resource = async (kind: string, id: string) =>
      (await get('/admin/manage/' + kind + '?id=' + id))[0]
    const put = async (kind: string, id: string, value: unknown, expected: string | null = null) => {
      expect(
        (
          await request.put(url + '/admin/manage/' + kind + '/' + id, {
            headers: auth,
            data: { value, expected },
          })
        ).status(),
        kind,
      ).toBe(200)
    }
    const name = { en: 'Admin test frame', ar: 'إطار اختبار' }
    const item = {
      ...(await resource('products', 'soma')).value,
      name,
      slug: 'demo-new',
      active: false,
      cost: { currency: 'EGP', minor: 321 },
    }
    await put('products', item.slug, item)
    const readFrame = async () => (await get('/products?slug=demo-new')).items[0]
    expect(await readFrame()).toBeUndefined()
    const sku = 'TEST-123',
      variant = { ...(await resource('variants', 'DEMO-SOMA')).value, productId: item.slug, sku }
    await put('variants', sku, variant)
    await put('inventory', sku, { sku, onHand: 3, reserved: 0 })
    await put(
      'products',
      item.slug,
      { ...item, active: true },
      (await resource('products', item.slug)).expected,
    )
    expect((await readFrame()).cost).toBeUndefined()
    expect((await readFrame()).variants[0].available).toBe(true)
    await put(
      'variants',
      sku,
      { ...variant, price: { minor: 50000, currency: 'EGP' } },
      (await resource('variants', sku)).expected,
    )
    expect((await readFrame()).variants[0].price.minor).toBe(50000)
    await put('campaigns', 'ramadan', {
      slug: 'ramadan',
      name,
      enabled: true,
      kind: 'ramadan',
      start: '2099-01-01T00:00:00.000Z',
      end: '2099-01-30T00:00:00.000Z',
    })
    const media = async (data: unknown) => request.post(url + '/admin/media', { headers: auth, data })
    const info = { alt: name, folder: 'test', tags: [] }
    const body = (
      await sharp({ create: { width: 32, height: 32, channels: 3, background: 'white' } })
        .png()
        .toBuffer()
    ).toString('base64')
    const { id } = await (await media({ info, body })).json()
    expect((await request.get(url + '/library/' + id)).status()).toBe(200)
    const latest = await get('/admin/page')
    const c = latest.content
    c.site = { cards: { ratio: 'square', brand: false }, logo: '/library/' + id }
    const hero = c.sections.find((v: { type: string }) => v.type === 'hero')
    hero.props.slides[0].title = name
    hero.order = 41
    const bar = c.sections.find((v: { type: string }) => v.type === 'announcement')
    delete bar.start
    bar.props.messages = [name]
    const future = await save('schedule', {
      input: latest,
      at: new Date(Date.now() + 1800).toISOString(),
    })
    expect(future.ok()).toBeTruthy()
    expect((await publicPage()).content.site).toBeUndefined()
    expect((await media({ id, info, remove: true })).status()).toBe(409)
    await delay(1950)
    const live = (await publicPage()).content
    expect(live.site.cards.ratio).toBe('square')
    expect(live.sections.find((s: { id: string }) => s.id === hero.id)).toMatchObject({
      order: 41,
      props: { slides: expect.arrayContaining([expect.objectContaining({ title: name })]) },
    })
    expect(live.sections.find((s: { id: string }) => s.id === bar.id).props.messages[0]).toEqual(name)
    const staff = await request.post(url + '/auth/team', {
      headers: { ...auth, 'X-Admin-Password': owner.ADMIN_PASSWORD },
      data: { action: 'invite', role: 'analyst', email: 'analyst@example.test' },
    })
    const { invite } = await staff.json()
    const password = randomBytes(20).toString('hex')
    expect(
      (await request.post(url + '/auth/accept', { headers, data: { invite, password } })).ok(),
    ).toBeTruthy()
    const other = await page.request.post(url + '/auth/login', {
      headers,
      data: { email: 'analyst@example.test', password },
    })
    expect(other.ok()).toBeTruthy()
    expect((await page.request.get(url + '/admin/page')).status()).toBe(403)
    expect((await page.request.get(url + '/admin/inbox')).status()).toBe(403)
    await page.context().clearCookies()
    const exited = new Promise((resolve) => api!.once('exit', resolve))
    api.kill()
    await exited
    api = spawn(process.execPath, ['dist/main.cjs'], { cwd, env, windowsHide: true, stdio: 'ignore' })
    await expect
      .poll(
        () =>
          request
            .get(url + '/health')
            .then((r) => r.status())
            .catch(() => 0),
        { timeout: 30000 },
      )
      .toBe(200)
    expect((await publicPage()).content.site.cards.ratio).toBe('square')
    expect((await readFrame()).variants[0].price.minor).toBe(50000)
    const enrolled = await page.request.post(url + '/auth/login', {
      headers,
      data: { email: 'analyst@example.test', password },
    })
    const csrf = (await enrolled.json()).csrf
    const otpHeaders = { ...headers, 'X-CSRF-Token': csrf, 'X-Admin-Password': password }
    const secret = (
      await (
        await page.request.post(url + '/auth/team', { headers: otpHeaders, data: { action: 'enroll' } })
      ).json()
    ).secret
    const code = new (load('otpauth').TOTP)({ secret }).generate()
    expect(
      (
        await page.request.post(url + '/auth/team', {
          headers: otpHeaders,
          data: { action: 'verify', code },
        })
      ).ok(),
    ).toBeTruthy()
    expect((await page.request.get(url + '/auth/session')).status()).toBe(401)
    expect(
      (
        await page.request.post(url + '/auth/login', {
          headers,
          data: { email: 'analyst@example.test', password },
        })
      ).status(),
    ).toBe(401)
    await page.context().clearCookies()
    const prior = (await get('/admin/history')).revisions[1].value.content
    expect((await save('publish', { ...(await get('/admin/page')), content: prior })).ok()).toBeTruthy()
    expect((await publicPage()).content.site).toBeUndefined()
    expect((await request.post(url + '/auth/logout', { headers: auth, data: {} })).status()).toBe(204)
    expect((await request.get(url + '/admin/page')).status()).toBe(401)
    await page.route('http://localhost:4000/v1/**', (route) =>
      route.continue({ url: route.request().url().replace(':4000', ':4100') }),
    )
    await page.goto('http://localhost:3001/en')
    await page.getByLabel('Email').fill(owner.ADMIN_EMAIL)
    await page.getByLabel('Password', { exact: true }).fill(owner.ADMIN_PASSWORD)
    await page.getByRole('button', { name: 'Sign in' }).click()
    await expect(page.locator('.metrics')).toBeVisible()
    await page.screenshot({ path: 'test-results/desk-en.png', fullPage: true })
    const railToggle = page.getByRole('button', { name: 'Menu', exact: true })
    await railToggle.click()
    await expect(page.locator('.desk')).toHaveAttribute('data-mini', 'true')
    await railToggle.click()
    await page.getByRole('button', { name: 'Appearance' }).click()
    await expect(page.locator('.desk')).toHaveAttribute('data-dark', 'true')
    await page.getByRole('button', { name: 'Appearance' }).click()
    await page.getByRole('button', { name: '7 days', exact: true }).click()
    await expect(page.getByRole('button', { name: '7 days', exact: true })).toHaveAttribute(
      'aria-pressed',
      'true',
    )
    await expect(page.locator('.metrics')).toBeVisible()
    const faults: string[] = []
    page.on('pageerror', (error) => faults.push(error.name))
    page.on('response', (r) => {
      if (r.status() >= 400 && r.url().includes('/v1/admin/')) faults.push(String(r.status()))
    })
    const groups = page.locator('aside.rail [data-testid^="group-"]')
    await expect(groups).toHaveCount(8)
    let recordScreens = 0
    const specializedTools = new Set([
      'analytics',
      'reports',
      'orders',
      'inbox',
      'studio',
      'theme',
      'cards',
      'motion',
      'site',
      'media',
      'team',
      'audit',
    ])
    const visited = new Set()
    for (const group of await groups.all()) {
      await group.click()
      await expect(group).toHaveAttribute('aria-current', 'true')
      for (const nav of await page.locator('.subnav [data-testid^="nav-"]').all()) {
        const tool = (await nav.getAttribute('data-testid'))!.slice(4)
        visited.add(tool)
        await nav.click()
        await expect(nav).toHaveAttribute('aria-current', 'page')
        await expect(page.locator('main')).toBeVisible()
        if (!specializedTools.has(tool)) {
          await expect(page.locator('.records'), tool).toBeVisible()
          recordScreens++
          const modal = page.getByRole('dialog')
          const create = page.locator('.records').getByRole('button', { name: /New$/ })
          if (await create.isVisible()) {
            await create.click()
            await expect(modal.getByRole('button', { name: 'Save', exact: true })).toBeVisible()
            await expect(modal.locator('fieldset')).not.toHaveAttribute('disabled')
            page.once('dialog', (d) => d.accept())
            await page.keyboard.press('Escape')
            await expect(modal).toHaveCount(0)
          }
          const view = page
            .locator('.records')
            .getByRole('button', { name: 'View', exact: true })
            .first()
          if (await view.isVisible()) {
            await view.click()
            await expect(modal.locator('fieldset')).toHaveAttribute('disabled')
            await expect(modal.getByRole('button', { name: 'Save', exact: true })).toHaveCount(0)
            await page.keyboard.press('Escape')
            await expect(modal).toHaveCount(0)
          }
        }
        expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
      }
    }
    expect(visited.size).toBe(34)
    expect(recordScreens).toBe(22)
    expect(faults).toEqual([])
    await page.locator('aside.rail').getByTestId('group-catalog').click()
    await page.getByTestId('nav-products').click()
    await expect(page.locator('.records')).toBeVisible()
    await expect
      .poll(() =>
        page
          .locator('.record-name img')
          .first()
          .evaluate((el) => (el as HTMLImageElement).naturalWidth),
      )
      .toBeGreaterThan(0)
    await page.screenshot({ path: 'test-results/catalog-en.png', fullPage: true })
    const frame = page.getByRole('row').filter({ hasText: 'demo-new' })
    const archive = frame.getByRole('button', { name: 'Archive', exact: true })
    await archive.click()
    await page.getByRole('dialog').getByRole('button', { name: 'Cancel' }).click()
    await archive.click()
    await page.getByRole('dialog').getByRole('button', { name: 'Confirm' }).click()
    await expect(frame.getByRole('button', { name: 'Restore as draft' })).toBeVisible()
    await expect.poll(readFrame).toBeUndefined()
    await frame.getByRole('button', { name: 'Restore as draft' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Confirm' }).click()
    await expect(archive).toBeVisible()
    await expect(frame).toContainText('Draft')
    await expect.poll(readFrame).toBeUndefined()
    await page.getByRole('button', { name: /New$/ }).click()
    await expect(page.getByRole('dialog').getByLabel('Slug')).toBeVisible()
    page.once('dialog', (d) => d.accept())
    await page.keyboard.press('Escape')
    await page.locator('aside.rail').getByTestId('group-design').click()
    await page.getByTestId('nav-pageSections').click()
    await page.getByRole('button', { name: /New$/ }).click()
    const preset = page.getByRole('dialog')
    page.once('dialog', (d) => d.accept())
    await preset.getByTestId('section-kind').selectOption('faq')
    await expect(preset.getByTestId('section-kind')).toHaveValue('faq')
    page.once('dialog', (d) => d.accept())
    await page.keyboard.press('Escape')
    await page.getByTestId('nav-studio').click()
    await expect(page.frameLocator('iframe').locator('.shop')).toBeVisible()
    await page.screenshot({ path: 'test-results/editor-en.png' })
    await page.locator('.props textarea[dir=ltr]:visible').first().fill('Private draft')
    await expect(page.getByRole('status').first()).toContainText('Draft saved')
    expect(JSON.stringify(await publicPage())).not.toContain('Private draft')
    for (const width of [360, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 })
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    }
    await expect(page.getByRole('button', { name: 'Publish' })).toBeEnabled()
    await page.locator('.props .blockrow textarea[dir=ltr]:visible').first().fill('New tagline')
    await expect(
      page
        .frameLocator('iframe')
        .getByRole('heading', { name: 'New tagline', includeHidden: true })
        .or(page.frameLocator('iframe').locator('h1').filter({ hasText: 'New tagline' }))
        .first(),
    ).toBeVisible()
    await page.locator('.node[data-active=true]').getByLabel('Down').click()
    await page.getByTestId('nav-cards').click()
    await page.locator('.props').getByRole('button', { name: 'Compact' }).click()
    await expect(page.frameLocator('iframe').locator('.products[data-grid="5"]')).toBeVisible()
    await page.getByTestId('nav-theme').click()
    await page.locator('.props').getByRole('button', { name: 'Summer' }).click()
    await expect(page.locator('.toolbar small')).not.toContainText('●')
    page.once('dialog', (d) => d.accept())
    await page.getByRole('button', { name: 'Publish', exact: true }).click()
    await expect.poll(async () => (await publicPage()).content.theme.accent).toBe('#5bdccc')
    const published = (await publicPage()).content
    expect(published.site.cards.columns).toBe(5)
    expect(
      published.sections.find((s: { type: string }) => s.type === 'hero').props.slides[0].title.en,
    ).toBe('New tagline')
    await page.reload()
    await expect(page.locator('.metrics')).toBeVisible()
    await page.goto('http://localhost:3001/ar')
    await page.setViewportSize({ width: 390, height: 844 })
    await expect(page.locator('.metrics')).toBeVisible()
    await page.screenshot({ path: 'test-results/desk-ar.png', fullPage: true })
    for (const width of [320, 360, 390, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: 844 })
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width)
    }
    await page.setViewportSize({ width: 390, height: 844 })
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390)
    await page.getByRole('button', { name: 'القائمة', exact: true }).click()
    await expect(page.locator('.mobile-rail nav button')).toHaveCount(8)
    await page.screenshot({ path: 'test-results/menu-ar.png' })
    await page.keyboard.press('Escape')
    await page.keyboard.press('Control+k')
    await expect(page.getByRole('dialog')).toBeVisible()
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: 'خروج' }).click()
    await expect(page.getByLabel('البريد الإلكتروني')).toBeVisible()
  } finally {
    api?.kill()
    const db = await mongoose.createConnection(env.MONGO_URL).asPromise()
    if (db.name === dbName && /^ye_test_[0-9a-f]{16}$/.test(dbName)) await db.dropDatabase()
    await db.close()
  }
})
