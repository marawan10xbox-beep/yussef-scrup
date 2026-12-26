import { roles, grants } from '@ye/contracts'
import 'reflect-metadata'
import { randomUUID } from 'node:crypto'
import argon2 from 'argon2'
import { credentials, defaults, page } from '@ye/contracts'
import { isDeepStrictEqual as equal } from 'node:util'
import { demoPage, demoProducts, legacyPage } from '@ye/testing'
import { demo, env } from './env'
import { Store } from './store'
import { prepareDemo, needsSeed } from './docker-demo'
import type { ClientSession } from 'mongoose'
import type { Entity, Data } from './domain'

const db = new Store()
async function seed(tx: ClientSession) {
  if (!demo || env.NODE_ENV === 'production') throw Error('Demo is disabled')
  const insert = async <K extends Entity>(name: K, id: string, value: Data<K>, legacy?: unknown) => {
    const repo = db.repo(name, tx)
    const current = await repo.row(id)
    if (current && !current.demo) throw Error('Non-demo record conflict')
    if (!current) await repo.create(id, value, true)
    else if (
      legacy &&
      (equal(current.data, legacy) ||
        (name === 'products' && equal(current.data, { ...value, manufacturedIn: null })))
    )
      await repo.replaceDemo(id, value)
  }
  await insert('brands', 'demo', {
    slug: 'demo',
    name: { ar: 'يوسف تجريبي', en: 'Youssef Demo' },
  })
  await insert('collections', 'cairo', { slug: 'cairo', name: { en: 'Cairo', ar: 'القاهرة' } })
  for (const p of demoProducts) {
    const { color, ...rest } = p
    const sku = 'DEMO-' + p.slug.toUpperCase()
    await insert('categories', p.category, {
      slug: p.category,
      name: p.category === 'sun' ? { ar: 'شمسية', en: 'Sun' } : { ar: 'طبية', en: 'Optical' },
    })
    const old = {
      ...rest,
      active: true,
      gender: 'unisex',
      brandId: 'demo',
      manufacturedIn: 'IT',
      attributeIds: [],
      collectionIds: [],
    }
    const previous = { ...old }
    delete previous.badge
    delete previous.compareAt
    const updated: Data<'products'> = { ...old, gender: 'unisex' }
    delete updated.manufacturedIn
    await insert(
      'products',
      p.slug,
      {
        ...updated,
        collectionIds: ['cairo'],
        gender: p.rank === 3 ? 'kids' : p.rank === 4 ? 'women' : p.rank === 2 ? 'men' : 'unisex',
      },
      previous,
    )
    await insert('measurements', p.slug, { lensWidth: 51 + p.rank, bridge: 18, temple: 145 })
    await insert('lensOptions', p.category, {
      slug: p.category,
      name: p.category === 'sun' ? { ar: 'شمسية', en: 'Sun' } : { ar: 'شفافة', en: 'Clear' },
      kind: p.category === 'sun' ? 'sun' : 'clear',
      surcharge: { minor: 0, currency: 'EGP' },
    })
    const original = {
      sku,
      productId: p.slug,
      measurementsId: p.slug,
      color,
      size: 'M',
      images: [p.image],
      lensIds: [p.category],
      price: p.price,
    }
    const second = ['front0', 'front2', 'front4', 'front6', 'front8', 'angle6', 'angle7'][p.rank]
    await insert(
      'variants',
      sku,
      {
        ...original,
        swatch: ['#191816', '#a76121', '#ce9b53', '#d1c9c1', '#a71b1d', '#daa856', '#141414'][p.rank],
        images: [p.image, '/demo/' + second + '.webp'],
      },
      original,
    )
    await insert('inventory', sku, { sku, onHand: p.rank === 6 ? 0 : 5, reserved: 0 })
    if (p.rank < 4) {
      const alt = sku + '-B'
      const [ar, en, swatch] = [
        ['كهرماني', 'Amber', '#804421'],
        ['أسود', 'Black', '#181818'],
        ['فضي', 'Silver', '#aaa9a6'],
        ['كحلي', 'Navy', '#162741'],
      ][p.rank]
      await insert('variants', alt, {
        ...original,
        sku: alt,
        color: { ar, en },
        swatch,
        images: ['/demo/angle' + p.rank + '.webp', '/demo/front' + (2 * p.rank + 1) + '.webp'],
      })
      await insert('inventory', alt, { sku: alt, onHand: 3, reserved: 0 })
    }
  }
  await insert('themes', 'demo', { name: 'DEMO', tokens: demoPage.theme })
  await insert('pages', 'home', { slug: 'home', revision: 1, draft: demoPage, published: demoPage })
  const home = await db.repo('pages', tx).get('home')
  if (home && equal(home.draft, legacyPage) && equal(home.published, legacyPage)) {
    const revision = home.revision + 1
    if (
      !(await db.savePage(
        { ...home, revision, draft: demoPage, published: demoPage },
        home.revision,
        tx,
      ))
    )
      throw Error('Seed conflict')
    await db
      .repo('revisions', tx)
      .create('home-' + revision, { revision, pageId: 'home', actorId: 'demo', content: demoPage }, true)
    await db.audit('demo', 'seed', 'home', randomUUID(), tx)
  }
  await insert('revisions', 'home-1', {
    revision: 1,
    pageId: 'home',
    content: demoPage,
    actorId: 'demo',
  })
}
async function bootstrap() {
  const input = credentials.safeParse({
    email: process.env.ADMIN_EMAIL,
    password: process.env.ADMIN_PASSWORD,
  })
  if (!input.success)
    throw Error('Provide ADMIN_EMAIL and a unique 12–128 character ADMIN_PASSWORD via environment')
  const { email, password } = input.data
  const passwordHash = await argon2.hash(password, { type: argon2.argon2id })
  const id = randomUUID()
  if ((await db.repo('admins').list({}, {})).total) throw Error('Already bootstrapped')
  await db.transaction(async (tx) => {
    const pages = db.scope('content').repo('pages', tx)
    if (!demo && !(await pages.row('home'))) {
      await pages.create('home', {
        slug: 'home',
        revision: 0,
        draft: page.parse({ theme: {}, menu: [], sections: defaults() }),
      })
    }
    for (const code of grants) await db.repo('permissions', tx).create(code, { code, label: code })
    for (const [code, permissions] of Object.entries(roles))
      await db.repo('roles', tx).create(code, { code, permissions })
    await db.repo('users', tx).create(id, { email, passwordHash, enabled: true })
    await db.repo('admins', tx).create(id, { userId: id, roles: ['owner'] })
    await db.audit(id, 'bootstrap', id, randomUUID(), tx)
  })
}
async function main() {
  const docker = process.argv[2] === 'docker-demo'
  if (docker) await prepareDemo()
  try {
    await db.onModuleInit()
    if (docker || process.argv[2] === 'seed') {
      await db.transaction(async (tx) => {
        if (!docker || (await needsSeed(tx))) await seed(tx)
      })
      await db.redis.del('ye:home')
      console.log('DEMO only. No real stock.')
    } else if (process.argv[2] === 'bootstrap') {
      await bootstrap()
      console.log('Owner created')
    } else if (process.argv[2] === 'roles') {
      // Explicit operator migration for the original Phase 3 owner role.
      await db.transaction(async (tx) => {
        const group = db.scope('identity').repo('roles', tx)
        const owner = await group.get('owner')
        if (
          !owner ||
          ![
            'cms-read',
            'cms-publish',
            'orders-write',
            'payment-review',
            'catalog-write',
            'commerce-write',
          ].every((k) => owner.permissions.includes(k))
        )
          throw Error('Review custom owner permissions first')
        for (const code of grants)
          if (!(await db.repo('permissions', tx).get(code)))
            await db.repo('permissions', tx).create(code, { code, label: code })
        for (const [code, permissions] of Object.entries(roles)) {
          if (code === 'owner')
            await group.put(code, {
              code,
              permissions: [...new Set([...owner.permissions, ...permissions])],
            })
          else if (!(await group.get(code))) await group.create(code, { code, permissions })
        }
        await db.audit('cli', 'role-migration', 'owner', randomUUID(), tx)
      })
      console.log('Default roles checked')
    } else throw Error('Unknown operation')
  } finally {
    await db.onModuleDestroy()
  }
}
main().catch((e) => {
  console.error(e.name === 'Error' ? e.message : e.name)
  process.exitCode = 1
})
