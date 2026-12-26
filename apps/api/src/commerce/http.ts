import {
  Controller,
  Inject,
  Get,
  Post,
  Put,
  HttpCode,
  Req,
  Res,
  Param,
  NotFoundException,
} from '@nestjs/common'
import type { Request, Response } from 'express'
import { z } from 'zod'
import { hash, orderAction } from '@ye/contracts'
import { Identity } from '../auth'
import { Orders } from './orders'
import { Customers, member } from './customers'
import { Baskets } from './cart'
import { Management, permission, describe } from './manage'
const page = z.coerce.number().int().min(1).max(10000).default(1)
@Controller('shop')
export class ShopController {
  constructor(
    @Inject(Customers) private customers: Customers,
    @Inject(Baskets) private bags: Baskets,
    @Inject(Orders) private orders: Orders,
  ) {}
  @Get('session')
  async state(@Req() req: Request, @Res({ passthrough: true }) res: Response) {
    return this.bags.state(await this.customers.session(req, res, true))
  }
  @Post(':operation')
  @HttpCode(200)
  async run(
    @Param('operation') op: string,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    let b = await this.customers.session(req, res)
    const data = req.body
    switch (op) {
      case 'cart':
        await this.bags.change(b, data)
        break
      case 'register':
      case 'login':
      case 'logout':
        b = await this.customers.auth(op, b, req, res)
        break
      case 'profile':
        await this.customers.save(b, data)
        break
      case 'forgot':
        await this.customers.forgot(data)
        break
      case 'reset':
        await this.customers.reset(data)
        break
      case 'support':
        await this.customers.support(b, data)
        break
      case 'orders':
        return this.orders.list(member(b), page.parse(data?.page))
      case 'checkout':
        return this.orders.place(b, data, res.locals.id)
      case 'transfer':
        return this.orders.submit(b, data, res.locals.id)
      case 'metric':
        return this.orders.measure(b, data)
      case 'track':
        return this.orders.track(b, data)
      case 'request':
        return this.orders.request(b, data)
      default:
        throw new NotFoundException()
    }
    return this.bags.state(b)
  }
}
@Controller('admin')
export class OperationsController {
  constructor(
    @Inject(Identity) private auth: Identity,
    @Inject(Orders) private orders: Orders,
    @Inject(Management) private manage: Management,
  ) {}
  @Get('schema/:kind')
  async schema(@Req() req: Request, @Param('kind') kind: string) {
    await this.auth.require(req, permission(kind))
    return describe(kind)
  }
  @Post('validate/:kind/:id')
  async validate(@Req() req: Request, @Param('kind') kind: string, @Param('id') id: string) {
    const actor = await this.auth.require(req, permission(kind))
    return this.manage.edit(kind, id, req.body, actor.id, 'preview', true)
  }
  @Get('inbox')
  async review(@Req() req: Request) {
    await this.auth.require(req, 'payment-review')
    return this.orders.list(undefined, page.parse(req.query.page), true, true)
  }
  @Get('manage/:kind')
  async list(@Req() req: Request, @Param('kind') kind: string) {
    await this.auth.require(req, permission(kind))
    return this.manage.list(kind, page.parse(req.query.page), z.string().optional().parse(req.query.id))
  }
  @Put('manage/:kind/:id')
  async write(
    @Req() req: Request,
    @Param('kind') kind: string,
    @Param('id') id: string,
    @Res({ passthrough: true }) res: Response,
  ) {
    const actor = await this.auth.require(req, permission(kind))
    if (['methods', 'business'].includes(kind)) await this.auth.recheck(req, actor.id)
    return this.manage.edit(kind, id, req.body, actor.id, res.locals.id)
  }
  @Get('orders')
  async listOrders(@Req() req: Request) {
    const actor = await this.auth.require(req, 'orders-write')
    return this.orders.list(
      undefined,
      page.parse(req.query.page),
      actor.info.permissions.includes('payment-review'),
    )
  }
  @Post('orders/:number')
  @HttpCode(200)
  async command(
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
    @Param('number') number: string,
  ) {
    const input = orderAction.parse(req.body)
    const actor = await this.auth.require(
      req,
      ['approve', 'reject', 'refund', 'collect', 'proof'].includes(input.action)
        ? 'payment-review'
        : 'orders-write',
    )
    return this.orders.command(number, actor.id, actor.sid, input, res.locals.id)
  }
  @Get('proof')
  async proof(@Req() req: Request, @Res() res: Response) {
    const actor = await this.auth.require(req, 'payment-review')
    res.type('image/jpeg').send(await this.orders.proof(actor.sid, hash.parse(req.query.ticket)))
  }
}
