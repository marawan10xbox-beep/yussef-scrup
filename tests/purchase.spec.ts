import AxeBuilder from '@axe-core/playwright'
import sharp from 'sharp'
import { randomUUID } from 'node:crypto'
import { request as requests } from '@playwright/test'
import { test, expect } from '@playwright/test'
import { randomBytes } from 'node:crypto'
import { execFileSync, spawn } from 'node:child_process'
import path from 'node:path'
import { createRequire } from 'node:module'
import { setTimeout as delay } from 'node:timers/promises'

test('isolated guest, contention, transfer, approval, cancellation and customer purchase', async ({
  request,
  page,
}) => {
  test.setTimeout(150000)
  page.setDefaultTimeout(8000)
  const cwd = path.resolve('apps/api')
  const load = createRequire(path.join(cwd, 'package.json'))
  const dbName = 'ye_test_' + randomBytes(8).toString('hex')
  const env = {
    ...process.env,
    DELIVERY_URL: undefined,
    DELIVERY_TOKEN: undefined,
    NODE_ENV: 'test',
    PORT: '4200',
    ADMIN_ORIGIN: 'http://localhost:3001',
    STORE_ORIGIN: 'http://localhost:3000',
    ALLOW_DEMO: 'true',
    REDIS_URL: 'redis://127.0.0.1:6379/13',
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
  const url = 'http://localhost:4200/v1'
  const headers = { Origin: env.ADMIN_ORIGIN }
  let api: ReturnType<typeof spawn> | undefined
  try {
    cli('bootstrap')
    cli('seed')
    api = spawn(process.execPath, ['dist/main.cjs'], {
      cwd,
      env,
      windowsHide: true,
      stdio: ['ignore', 'ignore', 'inherit'],
    })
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

    const login = await request.post(url + '/auth/login', {
      headers,
      data: { email: owner.ADMIN_EMAIL, password: owner.ADMIN_PASSWORD },
    })
    expect(login.status(), 'login').toBe(200)
    expect((await request.get(url + '/auth/session')).status(), 'session').toBe(200)
    const admin = { ...headers, 'X-CSRF-Token': (await login.json()).csrf }
    const shop = async () => {
      const ctx = await requests.newContext({
        baseURL: url + '/',
        extraHTTPHeaders: { Origin: env.STORE_ORIGIN },
      })
      const initial = await ctx.get('shop/session')
      expect(initial.status()).toBe(200)
      let csrf = (await initial.json()).csrf
      async function send(path: string, data: object, status: number | number[] = 200) {
        const res = await ctx.post('shop/' + path, { headers: { 'X-CSRF-Token': csrf }, data })
        expect([status].flat(), path).toContain(res.status())
        const json = await res.json()
        if (json.csrf) csrf = json.csrf
        return json
      }
      return send
    }
    const a = await shop(),
      b = await shop()
    const put = async (kind: string, id: string, value: unknown, expected: string | null = null) => {
      const res = await request.put(url + '/admin/manage/' + kind + '/' + id, {
        headers: kind === 'methods' ? { ...admin, 'X-Admin-Password': owner.ADMIN_PASSWORD } : admin,
        data: { expected, value },
      })
      expect(res.status(), kind).toBe(200)
      return res.json()
    }
    const name = { ar: 'تجربة', en: 'Fixture' }
    await put('shippingZones', 'nile', { slug: 'nile', name, governorates: ['cairo'] })
    await put('shippingRates', 'local', {
      zoneId: 'nile',
      service: name,
      cost: { minor: 5000, currency: 'EGP' },
      days: 4,
      minDays: 2,
    })
    await put('methods', 'cod', { provider: 'cod', enabled: true })
    await put('methods', 'instapay', {
      provider: 'instapay',
      enabled: true,
      destination: 'fixture@instapay',
      recipient: 'Fixture',
      instructions: name,
      minutes: 5,
      proof: 'required',
    })
    const sku = 'DEMO-ZAMALEK-B',
      address = {
        name: 'Test Buyer',
        phone: '01012345678',
        region: 'cairo',
        city: 'Test',
        street: 'Test',
        building: '1',
      }
    const make = (state: { quote: { digest: string } }, provider = 'instapay') => ({
      provider,
      address,
      digest: state.quote.digest,
      key: randomUUID(),
      secret: randomBytes(32).toString('hex'),
    })
    for (const send of [a, b]) {
      await send('cart', { sku, by: 4 }, 409)
      await send('cart', { sku, by: 3 })
      await send('cart', { coupon: 'BAD' }, 409)
    }
    const first = await a('cart', { region: 'cairo' }),
      second = await b('cart', { region: 'cairo' })
    expect(first.quote.total).toBe(752000)
    const input = make(first)
    await a('checkout', { ...input, total: 1 }, 400)
    const [r1, r2] = await Promise.all([a('checkout', input), a('checkout', input)])
    expect(r1.number).toBe(r2.number)
    await a('checkout', { ...input, provider: 'cod' }, 409)
    await b('checkout', make(second), 409)
    const access = { number: r1.number, secret: input.secret }
    await b('track', { number: r1.number }, 404)
    expect((await b('track', access)).payment).toBe('AwaitingTransfer')
    const pay = { ...access, key: randomUUID(), reference: 'TEST-456' }
    await a('transfer', { ...pay, image: 'AAAA' }, 400)
    const image = (
      await sharp({ create: { width: 100, height: 200, channels: 3, background: '#fff' } })
        .png()
        .toBuffer()
    ).toString('base64')
    for (let i = 0; i < 2; i++)
      expect((await a('transfer', { ...pay, image })).payment).toBe('UnderReview')
    const order = url + '/admin/orders/' + r1.number
    const action = (action: string, key = randomUUID()) =>
      request.post(order, {
        headers: admin,
        data: {
          action,
          key,
          ...(['approve', 'reject'].includes(action) ? { note: 'Test review' } : {}),
        },
      })
    expect(
      (
        await requests
          .newContext()
          .then((c) => c.post(order, { data: { action: 'approve', key: randomUUID() } }))
      ).status(),
    ).toBe(401)
    const ticket = await (await action('proof')).json()
    expect((await requests.newContext().then((c) => c.get(url + ticket.path))).status()).toBe(401)
    expect((await request.get(url + ticket.path)).headers()['content-type']).toBe('image/jpeg')
    expect((await request.get(url + ticket.path)).status()).toBe(404)
    const ack = randomUUID()
    for (let i = 0; i < 2; i++) expect((await action('approve', ack)).status()).toBe(200)
    expect((await a('track', access)).payment).toBe('Approved')
    await a('request', { ...access, type: 'cancel', note: 'please cancel' })
    expect((await action('cancel')).status()).toBe(200)
    expect((await action('cancel')).status()).toBe(409)
    const account = {
      name: 'Test Buyer',
      email: 'buyer@example.test',
      password: randomBytes(24).toString('hex'),
    }
    const registered = await b('register', account)
    expect(registered.cart.lines[0].quantity).toBe(3)
    const member = await b('cart', { region: 'cairo' })
    const cod = await b('checkout', make(member, 'cod'))
    expect(cod.status).toBe('Confirmed')
    await b('logout', {})
    await b('track', { number: cod.number }, 404)
    await b('login', { email: account.email, password: account.password })
    expect((await b('track', { number: cod.number })).payment).toBe('Pending')
    const db = await mongoose.createConnection(env.MONGO_URL).asPromise()
    try {
      const ownerRole = db.collection('roles')
      await ownerRole.updateOne({ _id: 'owner' }, { $pull: { 'data.permissions': 'payment-review' } })
      expect((await action('approve')).status()).toBe(403)
      await ownerRole.updateOne(
        { _id: 'owner' },
        { $addToSet: { 'data.permissions': 'payment-review' } },
      )
      const step = async (number: string, action: string, extra: object = {}) =>
        request.post(url + '/admin/orders/' + number, {
          headers: admin,
          data: { action, key: randomUUID(), ...extra },
        })
      expect((await step(cod.number, 'deliver')).status()).toBe(409)
      for (const op of ['process', 'pack', 'ship', 'deliver', 'collect'])
        expect((await step(cod.number, op)).status()).toBe(200)
      await b('request', { number: cod.number, type: 'return', note: 'Return' })
      expect((await step(cod.number, 'return')).status()).toBe(200)
      expect(
        (await step(cod.number, 'refund', { amount: 5000, note: 'External record 1' })).status(),
      ).toBe(200)
      expect((await b('track', { number: cod.number })).payment).toBe('PartiallyRefunded')
      expect(
        (await step(cod.number, 'refund', { amount: 747000, note: 'External record 2' })).status(),
      ).toBe(200)
      expect((await b('track', { number: cod.number })).status).toBe('Refunded')
      await b('profile', { name: account.name, phone: address.phone, addresses: [address] })
      await b('support', { body: 'Help' })
      expect((await b('orders', {})).length).toBe(1)
      await b('forgot', { email: account.email }, 503)
      const x = await shop(),
        y = await shop()
      const buy = async (send: typeof a, sku: string, quantity: number) => {
        await send('cart', { sku, by: quantity })
        return make(await send('cart', { region: 'cairo' }))
      }
      const rare = 'DEMO-SIWA'
      const inputs = await Promise.all([buy(x, rare, 5), buy(y, rare, 5)])
      const result = await Promise.all([
        x('checkout', inputs[0], [200, 409]),
        y('checkout', inputs[1], [200, 409]),
      ])
      const winners = result.filter((r) => r.number)
      expect(winners).toHaveLength(1)
      await db
        .collection('orders')
        .updateOne({ _id: winners[0].number }, { $set: { 'data.deadline': '2020-01-01T00:00:00.000Z' } })
      const stock = () =>
        db
          .collection('inventory')
          .findOne({ _id: rare })
          .then((r: { data: unknown }) => r.data)
      await expect.poll(stock, { timeout: 8000 }).toEqual({ sku: rare, onHand: 5, reserved: 0 })
      expect((await db.collection('orders').findOne({ _id: winners[0].number })).data.payment).toBe(
        'Expired',
      )
      const dates = { start: '2020-01-01T00:00:00.000Z', end: '2099-01-01T00:00:00.000Z', enabled: true }
      await put('promotions', 'flash', {
        id: 'flash',
        name,
        kind: 'percent',
        value: 10,
        couponOnly: true,
        ...dates,
      })
      await put('coupons', 'SAVE', { code: 'SAVE', offerId: 'flash', maxUses: 1, ...dates })
      const race = await Promise.all(
        ['DEMO-DAHAB', 'DEMO-GOUNA'].map(async (sku) => {
          const send = await shop()
          await buy(send, sku, 1)
          const quote = await send('cart', { coupon: 'save' })
          expect(quote.quote.discounts[0].amount).toBe(sku === 'DEMO-DAHAB' ? 26500 : 21900)
          return () => send('checkout', make(quote, 'cod'), [200, 409])
        }),
      )
      expect((await Promise.all(race.map((run) => run()))).filter((r) => r.number)).toHaveLength(1)
      const saved = await a('cart', { wish: 'maadi' })
      expect(saved.saved).toEqual(['maadi'])
      const fresh = await buy(a, 'DEMO-SOMA', 1)
      await a('cart', { sku: 'DEMO-SOMA', by: 1 })
      await a('checkout', fresh, 409)
      await a('cart', { save: 'DEMO-SOMA' })
      await a('cart', { sku: 'DEMO-SOMA', by: 1 })
      const merged = await a('login', { email: account.email, password: account.password })
      expect(merged.saved.sort()).toEqual(['maadi', 'soma'])
      expect(merged.cart.lines[0].quantity).toBe(1)
      expect(merged.profile.addresses[0].phone).toBe('+201012345678')
      await a('logout', {})
    } finally {
      await db.close()
    }
    await page.route('http://localhost:4000/v1/**', (route) =>
      route.continue({ url: route.request().url().replace(':4000', ':4200') }),
    )
    await page.setViewportSize({ width: 360, height: 800 })
    await page.goto('/en/product/maadi', { waitUntil: 'networkidle' })
    await page.getByRole('button', { name: 'Add to bag', exact: true }).click()
    await page.getByRole('link', { name: 'Checkout', exact: true }).click({ timeout: 3500 })
    await page.locator('select[name=region]').selectOption('cairo')
    for (const [k, v] of Object.entries(address))
      if (k !== 'region') await page.locator('input[name=' + k + ']').fill(v)
    await page.locator('[value=cod]').check()
    const audit = await new AxeBuilder({ page }).include('main').analyze()
    expect(audit.violations.map((v) => [v.id, v.nodes.map((n) => n.target)])).toEqual([])
    await page.getByRole('button', { name: 'Review order' }).click()
    await page.getByRole('button', { name: 'Place order' }).click()
    await expect(page.locator('main')).toContainText('Confirmed')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
    await page.emulateMedia({ media: 'print' })
    await expect(page.locator('.invoice')).toBeVisible()
    await page.emulateMedia({ media: 'screen' })
    await page.goto('/en/tracking')
    await page.getByRole('button', { name: 'Track', exact: true }).click()
    await expect(page.locator('.invoice')).toContainText('Confirmed')
    await page.locator('input[name=note]').fill('Changed plans')
    await page.getByRole('button', { name: 'Request cancellation' }).click()
    await expect(page.locator('main')).toContainText('Request sent')
    await page.goto('/en/account', { waitUntil: 'networkidle' })
    await page.getByRole('button', { name: 'Create account' }).click()
    const customer = {
      email: 'screen@example.test',
      password: randomBytes(24).toString('hex'),
      name: 'Test name',
    }
    for (const [k, v] of Object.entries(customer))
      await page.locator('main input[name=' + k + ']').fill(v)
    await page.getByRole('button', { name: 'Create account' }).click()
    await page.locator('main input[name=phone]').first().fill(address.phone)
    await page.getByRole('button', { name: 'Save profile' }).click()
    await expect(page.locator('main [role=status]').first()).toContainText('Saved')
    await page.locator('main summary').first().click()
    const form = page.locator('main details form').first()
    await form.locator('select').selectOption('cairo')
    for (const [k, v] of Object.entries(address))
      if (k !== 'region') await form.locator('input[name=' + k + ']').fill(v)
    await page.getByRole('button', { name: 'Save address' }).click()
    await expect(page.getByRole('button', { name: 'Remove address' })).toBeVisible()
    await page.locator('main textarea').fill('Test help')
    await page.getByRole('button', { name: 'Send request' }).click()
    await expect(page.locator('main')).toContainText('Support request received')
    await page.getByRole('button', { name: 'Sign out' }).click()
    await expect(page.getByRole('button', { name: 'Sign in', exact: true })).toBeVisible()
    for (const k of ['email', 'password'] as const)
      await page.locator('main input[name=' + k + ']').fill(customer[k])
    await page.getByRole('button', { name: 'Sign in', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible()
    await page.goto('/ar/product/dahab', { waitUntil: 'networkidle' })
    await page.locator('.purchase .orange').click()
    await page.locator('a[href="/ar/checkout"]').click()
    await page.locator('main select').last().selectOption('0')
    await page.locator('[value=instapay]').check()
    await page.getByRole('button', { name: 'مراجعة الطلب' }).click()
    await page.getByRole('button', { name: 'تعديل', exact: true }).click()
    await page.getByRole('button', { name: 'مراجعة الطلب' }).click()
    await page.getByRole('button', { name: 'تأكيد الطلب' }).click()
    await expect(page.locator('main')).toContainText('fixture@instapay')
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(360)
    await page.locator('[name=reference]').fill('TX-789')
    await page.locator('input[type=file]').setInputFiles({
      name: 'receipt.png',
      mimeType: 'image/png',
      buffer: Buffer.from(image, 'base64'),
    })
    await page.getByRole('button', { name: 'إرسال للمراجعة' }).click()
    await expect(page.locator('main')).toContainText('تحت المراجعة')
    await page.goto('http://localhost:3001/en')
    await page.getByLabel('Email').fill(owner.ADMIN_EMAIL)
    await page.getByLabel('Password', { exact: true }).fill(owner.ADMIN_PASSWORD)
    await page.getByRole('button', { name: 'Sign in' }).click()
    await page.getByRole('button', { name: 'Menu', exact: true }).click()
    await page.locator('.mobile-rail').getByTestId('group-sales').click()
    await page.getByTestId('nav-orders').click()
    const pending = page.locator('.operations details').filter({ hasText: 'TX-789' })
    await pending.locator('summary').click()
    await pending.locator('[value=proof]').click()
    await expect(page.getByRole('dialog').locator('img')).toBeVisible()
    await page.keyboard.press('Escape')
    page.on('dialog', (d) => void d.accept())
    await pending.locator('[name=note]').fill('Verified test transfer')
    await pending.locator('[value=approve]').click()
    await expect(pending.locator('summary')).toContainText('Approved')
    await page.goto('/ar/account', { waitUntil: 'networkidle' })
    await page.locator('.item-line').first().click()
    await expect(page.locator('.invoice')).toContainText('تم اعتماد الدفع')
    const option = 'night'
    await put('lensOptions', option, {
      slug: option,
      name,
      kind: 'polarized',
      surcharge: { minor: 10000, currency: 'EGP' },
    })
    const getResource = async (kind: string, id: string) =>
      (
        await (await request.get(url + '/admin/manage/' + kind + '?id=' + id, { headers: admin })).json()
      )[0]
    const pair = await getResource('variants', 'DEMO-SOMA')
    await put('variants', pair.id, { ...pair.value, lensIds: ['sun', option] }, pair.expected)
    const shopper = await shop()
    await shopper('cart', { sku: pair.id, by: 2, lens: 'sun' })
    const mix = await shopper('cart', { sku: pair.id, by: 2, lens: option })
    expect(mix.quote.items).toHaveLength(2)
    expect(mix.quote.total).toBe(1216000)
    await shopper('cart', { sku: pair.id, by: 2, lens: option }, 409)
    const mixed = await shopper('checkout', make(await shopper('cart', { region: 'cairo' })))
    expect(mixed.totals.total).toBe(1221000)
    expect((await getResource('inventory', pair.id)).value.reserved).toBe(4)
    await shopper('transfer', {
      number: mixed.number,
      key: randomUUID(),
      reference: 'EXAMPLE-01',
      image,
    })
    expect(
      (
        await request.post(url + '/admin/orders/' + mixed.number, {
          headers: admin,
          data: { action: 'reject', key: randomUUID() },
        })
      ).status(),
    ).toBe(400)
    expect(
      (
        await request.post(url + '/admin/orders/' + mixed.number, {
          headers: admin,
          data: { key: randomUUID(), action: 'reject', note: 'Test transfer mismatch' },
        })
      ).status(),
    ).toBe(200)
    expect((await getResource('inventory', pair.id)).value.reserved).toBe(0)
    const stale = await request.put(url + '/admin/manage/variants/' + pair.id, {
      headers: admin,
      data: { expected: pair.expected, value: pair.value },
    })
    expect(stale.status()).toBe(409)
    const local = await getResource('shippingRates', 'local')
    await put('shippingRates', 'local', { ...local.value, freeAt: 299000 }, local.expected)
    const config = await getResource('methods', 'instapay')
    await put('methods', 'vodafone', {
      ...config.value,
      provider: 'vodafone',
      destination: '01000000000',
      proof: 'optional',
    })
    const wallet = await shop()
    await wallet('cart', { sku: pair.id, by: 1, lens: 'sun' })
    const free = await wallet('cart', { region: 'cairo' })
    expect(free.quote.shipping).toBe(0)
    const transferOrder = await wallet('checkout', make(free, 'vodafone'))
    expect(transferOrder.totals.total).toBe(299000)
    const ref = { number: transferOrder.number, reference: 'WALLET-09', key: randomUUID() }
    expect((await wallet('transfer', ref)).payment).toBe('UnderReview')
    const adminOrder = url + '/admin/orders/' + ref.number
    expect(
      (
        await request.post(adminOrder, {
          headers: admin,
          data: { action: 'note', key: randomUUID(), note: 'Test operator' },
        })
      ).status(),
    ).toBe(200)
    expect(await wallet('track', { number: ref.number })).not.toHaveProperty('adminNotes')
    expect(
      (
        await request.post(adminOrder, {
          headers: admin,
          data: { action: 'reject', note: 'Test review', key: randomUUID() },
        })
      ).status(),
    ).toBe(200)
    expect((await wallet('track', { number: ref.number })).payment).toBe('Rejected')
    await page.goto('http://localhost:3001/en', { waitUntil: 'networkidle' })
    await page.getByRole('button', { name: 'Menu', exact: true }).click()
    await page.locator('.mobile-rail').getByTestId('group-frames').click()
    await page.getByTestId('nav-materials').click()
    await page.getByRole('button', { name: /New$/ }).click()
    const material = page.getByRole('dialog')
    await material.getByLabel('Slug').fill('test-titanium')
    await material.locator('textarea[dir=rtl]').fill(name.ar)
    await material.locator('textarea[dir=ltr]').fill(name.en)
    await material.getByRole('button', { name: 'Save', exact: true }).click()
    const titanium = page.getByRole('row').filter({ hasText: 'test-titanium' })
    await expect(titanium).toBeVisible()
    await titanium.getByRole('button', { name: 'Edit' }).click()
    await expect(material.getByLabel('Slug')).toHaveValue('test-titanium')
    await page.keyboard.press('Escape')
    await page.reload({ waitUntil: 'networkidle' })
    await page.getByRole('button', { name: 'Menu', exact: true }).click()
    await page.locator('.mobile-rail').getByTestId('group-frames').click()
    await page.getByTestId('nav-materials').click()
    await expect(titanium).toBeVisible()
    await titanium.getByRole('button', { name: 'View', exact: true }).click()
    await expect(material.getByLabel('Slug')).toBeDisabled()
    await material.getByRole('button', { name: 'Edit', exact: true }).click()
    await material.locator('textarea[dir=ltr]').fill('Brushed titanium')
    await material.getByRole('button', { name: 'Save', exact: true }).click()
    await expect(titanium).toContainText('Brushed titanium')
    await titanium.getByRole('button', { name: 'Archive', exact: true }).click()
    await material.getByRole('button', { name: 'Confirm', exact: true }).click()
    await expect(titanium).toHaveCount(0)
    await page.goto('/en/account', { waitUntil: 'networkidle' })
    await page.getByRole('button', { name: 'Remove address' }).click()
    await expect(page.getByRole('button', { name: 'Remove address' })).toHaveCount(0)
    await page.goto('/en/product/maadi', { waitUntil: 'networkidle' })
    await page.getByRole('button', { name: 'Add to bag', exact: true }).click()
    const dialog = page.getByRole('dialog')
    await dialog.getByRole('button', { name: 'Increase' }).click()
    await expect(dialog.locator('.quantity span')).toHaveText('2')
    await dialog.getByRole('button', { name: 'Decrease' }).click()
    await expect(dialog.locator('.quantity span')).toHaveText('1')
    await dialog.getByRole('button', { name: 'Save for later' }).click()
    await page.keyboard.press('Escape')
    await page.goto('/en/wishlist', { waitUntil: 'networkidle' })
    await expect(page.locator('[data-product]')).toHaveCount(1)
    await page.locator('.quick-add').click()
    await dialog.getByRole('button', { name: /Remove/ }).click()
    await expect(dialog.locator('.cart-line')).toHaveCount(0)
  } finally {
    api?.kill()
    const db = await mongoose.createConnection(env.MONGO_URL).asPromise()
    if (db.name === dbName && /^ye_test_[0-9a-f]{16}$/.test(dbName)) await db.dropDatabase()
    await db.close()
  }
})
