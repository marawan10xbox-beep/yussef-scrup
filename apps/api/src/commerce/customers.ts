import {
  Inject,
  Injectable,
  ForbiddenException,
  ConflictException,
  UnauthorizedException,
  ServiceUnavailableException,
} from '@nestjs/common'
import type { Request, Response } from 'express'
import { randomBytes } from 'node:crypto'
import argon2 from 'argon2'
import { z } from 'zod'
import { credentials, profile, hash } from '@ye/contracts'
import { text, locale } from '@ye/shared'
import { Store } from '../store'
import { env, prod, demo } from '../env'
import { Baskets, type Buyer, newId, digest, requireValue } from './cart'

export const token = () => randomBytes(32).toString('hex')
const cookie = prod ? '__Host-ye-shop' : 'ye-shop'
const key = (sid: string) => 'ye:shop:' + digest(sid)
const register = credentials.extend({ name: profile.shape.name, locale: locale.default('ar') })
export const member = (b: Buyer) => {
  if (!b.user) throw new UnauthorizedException()
  return b.id
}
export async function deliver(event: Record<string, string>) {
  if (!env.DELIVERY_URL || !env.DELIVERY_TOKEN) throw new ServiceUnavailableException()
  const res = await fetch(env.DELIVERY_URL, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + env.DELIVERY_TOKEN, 'Content-Type': 'application/json' },
    body: JSON.stringify(event),
    signal: AbortSignal.timeout(5000),
    redirect: 'error',
  })
  if (!res.ok) throw new ServiceUnavailableException()
}
@Injectable()
export class Customers {
  constructor(
    @Inject(Store) private db: Store,
    @Inject(Baskets) private bags: Baskets,
  ) {}
  private async issue(req: Request, res: Response, id?: string, epoch = 0) {
    const old = hash.safeParse(req.cookies?.[cookie]).data
    if (old) await this.db.redis.del(key(old))
    const sid = token(),
      ttl = id ? 86400 : 2592000
    const buyer: Buyer = { id: id ?? newId(), csrf: token(), user: !!id, epoch }
    await this.db.redis.set(key(sid), JSON.stringify(buyer), 'EX', ttl)
    res.cookie(cookie, sid, {
      httpOnly: true,
      secure: prod,
      sameSite: 'strict',
      path: '/',
      maxAge: ttl * 1000,
    })
    return buyer
  }
  async session(req: Request, res: Response, open = false) {
    if (req.get('origin') !== env.STORE_ORIGIN || (!open && !req.is('application/json')))
      throw new ForbiddenException()
    const sid = hash.safeParse(req.cookies?.[cookie]).data
    const data = sid && (await this.db.redis.get(key(sid)))
    if (!data) {
      if (open) return this.issue(req, res)
      throw new UnauthorizedException()
    }
    const b: Buyer = JSON.parse(data)
    if (!open && req.get('x-csrf-token') !== b.csrf) throw new ForbiddenException()
    if (b.user) {
      const c = this.db.scope('identity')
      const buyer = await c.repo('customers').get(b.id)
      if (!buyer || !(await c.repo('users').get(b.id))?.enabled || b.epoch !== (buyer.epoch ?? 0)) {
        if (open) return this.issue(req, res)
        throw new UnauthorizedException()
      }
    }
    return b
  }
  async auth(mode: string, b: Buyer, req: Request, res: Response) {
    if (mode === 'logout') return this.issue(req, res)
    if (b.user) throw new ConflictException()
    const c = this.db.scope('identity')
    if (mode === 'register') {
      const input = register.parse(req.body),
        id = newId()
      const passwordHash = await argon2.hash(input.password, { type: argon2.argon2id })
      await this.db.transaction(async (tx) => {
        await c.repo('users', tx).create(id, { email: input.email, passwordHash, enabled: true }, demo)
        await c
          .repo('customers', tx)
          .create(id, { userId: id, name: input.name, locale: input.locale }, demo)
        await this.bags.merge(b.id, id, tx)
      })
      return this.issue(req, res, id)
    }
    const input = credentials.parse(req.body)
    const user = (await c.repo('users').find({ 'data.email': input.email }, 1))[0]
    const valid = user
      ? await argon2.verify(user.value.passwordHash, input.password)
      : await argon2.hash(input.password).then(() => false)
    const buyer = user ? await c.repo('customers').get(user.id) : null
    if (!user?.value.enabled || !valid || !buyer) throw new UnauthorizedException()
    await this.db.transaction((tx) => this.bags.merge(b.id, user.id, tx))
    return this.issue(req, res, user.id, buyer.epoch)
  }
  async save(b: Buyer, body: unknown) {
    const value = profile.parse(body)
    await this.db.transaction(async (tx) => {
      const repo = this.db.scope('identity').repo('customers', tx)
      const current = requireValue(await repo.get(member(b)))
      await repo.put(b.id, { ...current, ...value, phone: value.phone }, demo)
    })
  }
  async support(b: Buyer, body: unknown) {
    const input = z.strictObject({ body: text }).parse(body)
    await this.db
      .scope('commerce')
      .repo('tickets')
      .create(newId(), { customerId: member(b), body: input.body, status: 'open' }, demo)
  }
  async forgot(body: unknown) {
    if (!env.DELIVERY_URL) throw new ServiceUnavailableException()
    const { email } = credentials.pick({ email: true }).parse(body)
    const c = this.db.scope('identity')
    const found = (await c.repo('users').find({ 'data.email': email }, 1))[0]
    const buyer = found?.value.enabled ? await c.repo('customers').get(found.id) : null
    const code = token()
    if (buyer) {
      await this.db.redis.set(
        'ye:reset:' + digest(code),
        JSON.stringify({ id: buyer.userId, epoch: buyer.epoch ?? 0 }),
        'EX',
        900,
      )
      void deliver({ event: 'password-reset', email, code })
        .catch(() => this.db.redis.del('ye:reset:' + digest(code)))
        .catch(() => undefined)
    }
  }
  async reset(body: unknown) {
    const { code, password } = credentials.pick({ password: true }).extend({ code: hash }).parse(body)
    const raw = await this.db.redis.getdel('ye:reset:' + digest(code))
    if (!raw) throw new UnauthorizedException()
    const { id, epoch } = JSON.parse(raw)
    const passwordHash = await argon2.hash(password, { type: argon2.argon2id })
    await this.db.transaction(async (tx) => {
      const c = this.db.scope('identity')
      const buyer = requireValue(await c.repo('customers', tx).get(id))
      const user = requireValue(await c.repo('users', tx).get(id))
      if ((buyer.epoch ?? 0) !== epoch || !user.enabled) throw new UnauthorizedException()
      await c.repo('users', tx).put(id, { ...user, passwordHash })
      await c.repo('customers', tx).put(id, { ...buyer, epoch: epoch + 1 })
      await this.db.audit(id, 'password-reset', id, newId(), tx)
    })
  }
}
