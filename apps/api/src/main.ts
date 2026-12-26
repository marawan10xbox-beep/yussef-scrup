import { bucket as rateGroup } from './limits'
import { Studio } from './studio'
import 'reflect-metadata'
import {
  Controller,
  Get,
  Global,
  Module,
  Inject,
  Catch,
  HttpException,
  VersioningType,
  type ExceptionFilter,
  type ArgumentsHost,
} from '@nestjs/common'
import { NestFactory } from '@nestjs/core'
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger'
import { randomUUID } from 'node:crypto'
import type { Request, Response, NextFunction } from 'express'
import helmet from 'helmet'
import cookieParser from 'cookie-parser'
import pino from 'pino'
import { ZodError } from 'zod'
import { Store } from './store'
import { AuthController, Identity } from './auth'
import { PageController, ContentService } from './content'
import { ProductsController, CatalogService } from './catalog'
import { env, prod } from './env'
import { listenAddress } from './local'

import { json } from 'express'
import { Management } from './commerce/manage'
import { Customers } from './commerce/customers'
import { Orders } from './commerce/orders'
import { Baskets } from './commerce/cart'
import { ShopController, OperationsController } from './commerce/http'
const log = pino()
function failure(res: Response, status: number) {
  res.status(status).json({
    error: {
      status,
      requestId: res.locals.id,
      code:
        (
          {
            400: 'invalid_input',
            401: 'unauthorized',
            403: 'forbidden',
            404: 'not_found',
            409: 'conflict',
            429: 'rate_limit',
            503: 'unavailable',
          } as Record<number, string>
        )[status] ?? 'request_failed',
    },
  })
}
@Catch()
class Errors implements ExceptionFilter {
  catch(error: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>()
    const status =
      error instanceof HttpException
        ? error.getStatus()
        : error instanceof ZodError
          ? 400
          : (error as { code?: number })?.code === 11000
            ? 409
            : 500
    if (status >= 500)
      log.error({ requestId: res.locals.id, type: error instanceof Error ? error.name : 'unknown' })
    failure(res, status)
  }
}
@Controller('health')
class Health {
  constructor(@Inject(Store) private db: Store) {}
  @Get() async check() {
    try {
      const result = await this.db.check()
      if (!Object.values(result).every(Boolean)) throw Error()
      return result
    } catch {
      throw new HttpException('Unavailable', 503)
    }
  }
}
@Global()
@Module({ providers: [Store], exports: [Store] })
class PersistenceModule {}
@Module({ providers: [Identity], controllers: [AuthController], exports: [Identity] })
class IdentityModule {}
@Module({ imports: [IdentityModule], providers: [ContentService], controllers: [PageController] })
class ContentModule {}
@Module({ providers: [CatalogService], controllers: [ProductsController] })
class CatalogModule {}
@Module({
  imports: [IdentityModule],
  controllers: [ShopController, OperationsController],
  providers: [Management, Customers, Baskets, Orders],
})
class CommerceModule {}
@Module({
  imports: [PersistenceModule, IdentityModule, ContentModule, CatalogModule, CommerceModule],
  controllers: [Health, Studio],
})
class AppModule {}

async function main() {
  const app = await NestFactory.create(AppModule, { logger: false, abortOnError: false })
  const db = app.get(Store)
  if (prod) app.getHttpAdapter().getInstance().set('trust proxy', 1)
  app.enableShutdownHooks()
  app.enableVersioning({ type: VersioningType.URI, defaultVersion: '1' })
  app.useGlobalFilters(new Errors())
  app.use(helmet(), cookieParser())
  app.use(async (req: Request, res: Response, next: NextFunction) => {
    const id = randomUUID(),
      start = Date.now()
    res.locals.id = id
    res.set({ 'X-Request-Id': id, 'Cache-Control': 'no-store' })
    res.on('finish', () =>
      log.info({
        id,
        method: req.method,
        path: req.route?.path ?? 'unmatched',
        status: res.statusCode,
        ms: Date.now() - start,
      }),
    )
    if (req.method === 'OPTIONS') return next()
    const group = rateGroup(req.path, req.method, prod, !!req.get('x-forwarded-for'))
    if (group === null) return next()
    const login = group.startsWith('/')
    const bucket = 'ye:limit:' + req.ip + ':' + group
    try {
      const count = await db.redis.eval(
        "local n=redis.call('INCR',KEYS[1]) if n==1 then redis.call('EXPIRE',KEYS[1],60) end return n",
        1,
        bucket,
      )
      if (Number(count) > (login ? 8 : group === 'local-catalog' ? 1200 : 180)) return failure(res, 429)
      next()
    } catch {
      failure(res, 503)
    }
  })
  app.enableCors({
    origin: [env.ADMIN_ORIGIN, env.STORE_ORIGIN],
    methods: ['GET', 'PUT', 'POST'],
    allowedHeaders: ['Content-Type', 'X-CSRF-Token', 'X-Admin-Password'],
    credentials: true,
  })
  app.use('/v1/shop/transfer', json({ limit: '4200kb' }))
  app.use('/v1/admin/media', json({ limit: '14mb' }))
  app.use('/v1/admin/page', json({ limit: '512kb' }))
  app.use(json({ limit: '100kb' }))
  if (!prod) {
    const config = new DocumentBuilder()
      .setTitle('Youssef Eyewear')
      .setVersion('1')
      .addCookieAuth('ye-admin')
      .build()
    SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, config))
  }
  await app.listen(env.PORT, listenAddress(prod, env.BIND_HOST))
  log.info({ port: env.PORT }, 'API ready')
}
main().catch((err) => {
  log.error({ type: err.name, message: 'Startup failed' })
  process.exit(1)
})
