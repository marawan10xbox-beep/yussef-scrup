import { teamAction, hash, roles } from '@ye/contracts'
import { Secret, TOTP } from 'otpauth'
import { randomUUID, createHash, createCipheriv, createDecipheriv } from 'node:crypto'
import { demo } from './env'
import { ConflictException, ServiceUnavailableException } from '@nestjs/common'
const digest = (v: string) => createHash('sha256').update(v).digest('hex')
function encryptionKey() {
  if (!env.MFA_KEY) throw new ServiceUnavailableException()
  return Buffer.from(env.MFA_KEY, 'hex')
}
function seal(v: string) {
  const iv = randomBytes(12),
    cipher = createCipheriv('aes-256-gcm', encryptionKey(), iv)
  const body = Buffer.concat([cipher.update(v), cipher.final()])
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString('base64')
}
function open(v: string) {
  const bytes = Buffer.from(v, 'base64'),
    cipher = createDecipheriv('aes-256-gcm', encryptionKey(), bytes.subarray(0, 12))
  cipher.setAuthTag(bytes.subarray(12, 28))
  return Buffer.concat([cipher.update(bytes.subarray(28)), cipher.final()]).toString()
}
import {
  Controller,
  Post,
  Get,
  Inject,
  Req,
  Res,
  ForbiddenException,
  UnauthorizedException,
  Injectable,
  HttpCode,
} from '@nestjs/common'
import type { Request, Response } from 'express'
import { randomBytes } from 'node:crypto'
import argon2 from 'argon2'
import { credentials, session } from '@ye/contracts'
import { env, prod } from './env'
import { Store } from './store'
import { ApiBody, ApiCookieAuth, ApiOkResponse, ApiHeader } from '@nestjs/swagger'
import { jsonSchema } from './openapi'

const cookie = prod ? '__Host-ye-admin' : 'ye-admin'
const options = { secure: prod, sameSite: 'strict' as const, httpOnly: true, path: '/' }
const token = () => randomBytes(32).toString('hex')
const lifetime = 8 * 3600
const sessionKey = (id: string) => 'ye:admin-session:' + digest(id)
function checkOrigin(req: Request) {
  if (req.get('origin') !== env.ADMIN_ORIGIN || !req.is('application/json'))
    throw new ForbiddenException()
}
@Injectable()
export class Identity {
  constructor(@Inject(Store) private db: Store) {}
  private async account(id: string) {
    const [admin, user] = await Promise.all([
      this.db.scope('identity').repo('admins').get(id),
      this.db.scope('identity').repo('users').get(id),
    ])
    if (!user?.enabled || admin?.userId !== id) throw new UnauthorizedException()
    const roles = await Promise.all(
      admin.roles.map((role) => this.db.scope('identity').repo('roles').get(role)),
    )
    const permissions = [...new Set(roles.flatMap((r) => r?.permissions ?? []))]
    return { email: user.email, permissions, mfa: !!admin.otp, demo, epoch: admin.epoch ?? 0 }
  }
  async require(req: Request, permission?: string) {
    if (req.get('origin') && req.get('origin') !== env.ADMIN_ORIGIN) throw new ForbiddenException()
    const sid = req.cookies?.[cookie]
    if (typeof sid !== 'string' || !/^[0-9a-f]{64}$/.test(sid)) throw new UnauthorizedException()
    const data = await this.db.redis.get(sessionKey(sid))
    if (!data) throw new UnauthorizedException()
    const { id, csrf, epoch } = JSON.parse(data) as { id: string; csrf: string; epoch: number }
    if (!['GET', 'HEAD'].includes(req.method)) {
      checkOrigin(req)
      if (req.get('x-csrf-token') !== csrf) throw new ForbiddenException()
    }
    const { epoch: current, ...info } = await this.account(id)
    if (epoch !== current) throw new UnauthorizedException()
    if (prod && !info.mfa && permission) throw new ForbiddenException()
    if (permission && !info.permissions.includes(permission)) throw new ForbiddenException()
    return { id, sid, info: session.parse({ ...info, csrf }) }
  }
  async login(req: Request, res: Response) {
    checkOrigin(req)
    const input = credentials.parse(req.body)
    const found = (await this.db.scope('identity').repo('users').list({ 'data.email': input.email }, {}))
      .items[0]
    const valid = found
      ? await argon2.verify(found.value.passwordHash, input.password)
      : await argon2.hash(input.password).then(() => false)
    if (!valid || !found) {
      await this.db.audit('anonymous', 'login-failed', 'admin', res.locals.id)
      throw new UnauthorizedException()
    }
    const { epoch, ...info } = await this.account(found.id)
    const admin = await this.db.scope('identity').repo('admins').get(found.id)
    if (admin?.otp) {
      const secret = open(admin.otp)
      if (
        !input.otp ||
        new TOTP({ secret }).validate({ token: input.otp, window: 1 }) === null ||
        !(await this.db.redis.set('ye:used:' + digest(found.id + input.otp), '1', 'EX', 100, 'NX'))
      ) {
        await this.db.audit(found.id, 'invalid-otp', 'admin', res.locals.id)
        throw new UnauthorizedException()
      }
    }
    const sid = token(),
      csrf = token()
    await this.db.audit(found.id, 'login', 'admin', res.locals.id)
    await this.db.redis.set(
      sessionKey(sid),
      JSON.stringify({ id: found.id, csrf, epoch }),
      'EX',
      lifetime,
    )
    res.cookie(cookie, sid, { ...options, maxAge: lifetime * 1000 })
    return session.parse({ ...info, csrf })
  }
  async recheck(req: Request, id: string) {
    const bucket = 'ye:reauth:' + id
    const n = await this.db.redis.incr(bucket)
    if (n === 1) await this.db.redis.expire(bucket, 60)
    const password = req.get('x-admin-password')
    const user = await this.db.scope('identity').repo('users').get(id)
    if (
      n > 8 ||
      !password ||
      password.length > 128 ||
      !user ||
      !(await argon2.verify(user.passwordHash, password))
    ) {
      await this.db.audit(id, 'reauth-failed', 'admin', randomUUID())
      throw new UnauthorizedException()
    }
  }
  async accept(req: Request) {
    checkOrigin(req)
    const input = credentials.pick({ password: true }).extend({ invite: hash }).parse(req.body)
    const passwordHash = await argon2.hash(input.password, { type: argon2.argon2id })
    return this.db.transaction(async (tx) => {
      const db = this.db.scope('identity'),
        repo = db.repo('invitations', tx)
      const key = digest(input.invite),
        v = await repo.get(key)
      if (!v || v.used || Date.parse(v.expiresAt) <= Date.now()) throw new ForbiddenException()
      const id = randomUUID()
      await repo.put(key, { ...v, used: true })
      await db.repo('users', tx).create(id, { email: v.email, passwordHash, enabled: true })
      await db.repo('admins', tx).create(id, { userId: id, roles: [v.role] })
      await this.db.audit(id, 'joined', 'admin', randomUUID(), tx)
      return { ok: true }
    })
  }
  async team(req: Request) {
    const input = teamAction.parse(req.body)
    const self =
      input.action === 'enroll' ||
      input.action === 'verify' ||
      (input.action === 'revoke' && input.id === 'self')
    const { id, sid, info } = await this.require(req, self ? undefined : 'staff-manage')
    await this.recheck(req, id)
    const db = this.db.scope('identity'),
      log = randomUUID(),
      pending = 'ye:enroll:' + digest(sid)
    if (input.action === 'enroll') {
      if (info.mfa) throw new ConflictException()
      const secret = new Secret({ size: 20 }).base32
      await this.db.redis.set(pending, seal(secret), 'EX', 300)
      await this.db.audit(id, 'otp-setup', id, log)
      return { secret }
    }
    const otp = input.action === 'verify' ? await this.db.redis.get(pending) : null
    return this.db.transaction(async (tx) => {
      const admins = db.repo('admins', tx),
        users = db.repo('users', tx),
        group = db.repo('roles', tx)
      const audit = (target: string) => this.db.audit(id, 'staff-' + input.action, target, log, tx)
      if (input.action === 'role') {
        if (
          Object.hasOwn(roles, input.code) ||
          input.permissions.some((p) => ['staff-manage', 'payments-manage'].includes(p)) ||
          (await group.get(input.code))
        )
          throw new ForbiddenException()
        await group.create(input.code, { code: input.code, permissions: input.permissions })
        await audit(input.code)
      } else if (input.action === 'invite') {
        if (input.role === 'owner' || !(await group.get(input.role))) throw new ForbiddenException()
        const invite = token()
        await db.repo('invitations', tx).create(digest(invite), {
          email: input.email,
          role: input.role,
          expiresAt: new Date(Date.now() + 86400000).toISOString(),
          used: false,
        })
        await audit(input.role)
        return { invite }
      } else {
        const target = self ? id : 'id' in input ? input.id : id
        const admin = await admins.get(target),
          user = await users.get(target)
        if (!admin || !user) throw new ConflictException()
        if (input.action === 'verify') {
          if (
            admin.otp ||
            !otp ||
            new TOTP({ secret: open(otp) }).validate({ token: input.code, window: 1 }) === null
          )
            throw new ForbiddenException()
          admin.otp = otp
        }
        if (input.action === 'access') {
          if (
            target === id ||
            admin.roles.includes('owner') ||
            input.role === 'owner' ||
            !(await group.get(input.role))
          )
            throw new ForbiddenException()
          admin.roles = [input.role]
          await users.put(target, { ...user, enabled: input.enabled })
        }
        await admins.put(target, { ...admin, epoch: (admin.epoch ?? 0) + 1 })
        await audit(target)
      }
      return { ok: true }
    })
  }
  async staff(req: Request) {
    await this.require(req, 'staff-manage')
    const db = this.db.scope('identity')
    const admins = await db.repo('admins').find({}, 500)
    const users = await db.repo('users').find({ _id: { $in: admins.map((v) => v.id) } }, 500)
    return {
      roles: (await db.repo('roles').find({}, 500)).map((r) => r.value),
      admins: admins.map(({ id, value }) => {
        const user = users.find((u) => u.id === id)?.value
        return { id, roles: value.roles, email: user?.email, enabled: user?.enabled, mfa: !!value.otp }
      }),
    }
  }
  async logout(req: Request, res: Response) {
    const { id, sid } = await this.require(req)
    await this.db.redis.del(sessionKey(sid))
    res.clearCookie(cookie, options)
    await this.db.audit(id, 'logout', 'admin', res.locals.id)
  }
}
@Controller('auth')
export class AuthController {
  constructor(@Inject(Identity) private auth: Identity) {}
  @Post('accept') accept(@Req() req: Request) {
    return this.auth.accept(req)
  }
  @Get('team') staff(@Req() req: Request) {
    return this.auth.staff(req)
  }
  @Post('team') team(@Req() req: Request) {
    return this.auth.team(req)
  }
  @Post('login')
  @HttpCode(200)
  @ApiBody({ schema: jsonSchema(credentials) })
  @ApiOkResponse({ schema: jsonSchema(session) })
  login(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    return this.auth.login(req, res)
  }
  @Get('current')
  async current(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    try {
      return (await this.auth.require(req)).info
    } catch (error) {
      if (!(error instanceof UnauthorizedException)) throw error
      res.status(204)
    }
  }
  @Get('session')
  @ApiCookieAuth()
  @ApiOkResponse({ schema: jsonSchema(session) })
  async session(@Req() req: Request) {
    return (await this.auth.require(req)).info
  }
  @Post('logout')
  @ApiHeader({ name: 'X-CSRF-Token', required: true })
  @ApiCookieAuth()
  @HttpCode(204)
  logout(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    return this.auth.logout(req, res)
  }
}
