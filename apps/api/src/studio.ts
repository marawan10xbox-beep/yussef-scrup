import { mirror, mediaBytes } from './objects'
import {
  Controller,
  Get,
  Post,
  Inject,
  Req,
  Res,
  ConflictException,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common'
import { randomUUID } from 'node:crypto'
import { z } from 'zod'
import type { Request, Response } from 'express'
import sharp from 'sharp'
import { createFile, MP4BoxBuffer } from 'mp4box'
import { key, timestamp } from '@ye/shared'
import { mediaInfo, offer } from '@ye/contracts'
import { calculate, type Data } from './domain'
import { Store } from './store'
import { Identity } from './auth'
import { demo, env } from './env'
import { report } from './report'

async function decode(body: string) {
  const b = Buffer.from(body, 'base64')
  const invalid = () => new BadRequestException()
  if (b.length < 24 || b.length > 9 * 1024 ** 2) throw invalid()
  if (b.toString('ascii', 0, 4) === 'glTF') {
    if (b.readUInt32LE(4) !== 2 || b.readUInt32LE(8) !== b.length || b.readUInt32LE(16) !== 0x4e4f534a)
      throw invalid()
    const end = 20 + b.readUInt32LE(12)
    if (
      end + 8 > b.length ||
      b.readUInt32LE(end) + end + 8 !== b.length ||
      b.readUInt32LE(end + 4) !== 0x004e4942
    )
      throw invalid()
    const json = b.toString('utf8', 20, end)
    const gltf = JSON.parse(json, (k, v) => {
      if (['uri', 'extensions', '__proto__'].includes(k)) throw invalid()
      return v
    })
    if (
      gltf.asset?.version !== '2.0' ||
      !gltf.meshes?.length ||
      gltf.buffers?.length !== 1 ||
      gltf.buffers[0].byteLength > b.length - end - 8
    )
      throw invalid()
    return { file: { mime: 'model/gltf-binary', body }, kind: 'glb' as const }
  }
  if (b.toString('ascii', 4, 8) === 'ftyp') {
    const file = createFile()
    const buf = MP4BoxBuffer.fromArrayBuffer(Uint8Array.from(b).buffer, 0)
    file.appendBuffer(buf)
    file.flush()
    const track = file.getInfo().videoTracks[0]
    if (
      !track?.nb_samples ||
      !track.video ||
      track.video.width > 4096 ||
      track.video.height > 4096 ||
      !track.codec.startsWith('avc')
    )
      throw invalid()
    return {
      file: { mime: 'video/mp4', body },
      kind: 'video' as const,
      width: track.video.width,
      height: track.video.height,
    }
  }
  const img = sharp(b, { limitInputPixels: 24000000, failOn: 'error' })
  if (!['jpeg', 'png', 'webp'].includes((await img.metadata()).format)) throw invalid()
  const { data, info } = await img
    .rotate()
    .resize({ width: 2400, withoutEnlargement: true })
    .webp({ quality: 90 })
    .toBuffer({ resolveWithObject: true })
  if (data.length > 9000000) throw invalid()
  return {
    kind: 'image' as const,
    width: info.width,
    height: info.height,
    file: {
      mime: 'image/webp',
      body: data.toString('base64'),
      small: (
        await sharp(data).resize({ width: 480, withoutEnlargement: true }).webp().toBuffer()
      ).toString('base64'),
    },
  }
}
@Controller()
export class Studio {
  constructor(
    @Inject(Store) private db: Store,
    @Inject(Identity) private auth: Identity,
  ) {}
  @Get('admin/analytics')
  async analytics(@Req() req: Request) {
    await this.auth.require(req, 'analytics-read')
    const { start, end } = z
      .strictObject({ start: timestamp, end: timestamp })
      .refine(
        (v) =>
          Date.parse(v.end) > Date.parse(v.start) &&
          Date.parse(v.end) - Date.parse(v.start) <= 367 * 86400000,
      )
      .parse(req.query)
    const from = Date.parse(start),
      to = Date.parse(end)
    const period = async (a: number, b: number) => {
      const filter = {
        'data.created': { $gte: new Date(a).toISOString(), $lt: new Date(b).toISOString() },
      }
      const rows = await this.db.scope('commerce').repo('orders').find(filter, 10001)
      if (rows.length > 10000) throw new BadRequestException()
      const customers = (
        await this.db
          .scope('identity')
          .repo('customers')
          .list({ createdAt: { $gte: new Date(a), $lt: new Date(b) } }, {})
      ).total
      const r = report(rows.map((r) => r.value))
      return { ...r, metrics: { ...r.metrics, customers } }
    }
    const stock = this.db.scope('catalog').repo('inventory')
    const available = { $subtract: ['$data.onHand', '$data.reserved'] }
    const low = await stock.find({ $expr: { $lte: [available, 3] } }, 100)
    return {
      current: await period(from, to),
      previous: await period(2 * from - to, from),
      stock: low.map(({ value: v }) => ({ sku: v.sku, left: v.onHand - v.reserved })),
      low: (
        await stock.list({ $expr: { $and: [{ $lte: [available, 3] }, { $gt: [available, 0] }] } }, {})
      ).total,
      empty: (await stock.list({ $expr: { $lte: [available, 0] } }, {})).total,
    }
  }
  @Get('admin/audit')
  async audit(@Req() req: Request) {
    await this.auth.require(req, 'audit-read')
    const { action, actor } = z
      .object({ action: key.optional(), actor: key.optional() })
      .parse(req.query)
    return this.db
      .scope('operations')
      .repo('auditLogs')
      .find(
        { ...(action && { 'data.action': action }), ...(actor && { 'data.actorId': actor }) },
        200,
        0,
        { createdAt: -1 },
      )
  }
  @Get('admin/config')
  async config(@Req() req: Request) {
    await this.auth.require(req)
    return { mfa: !!env.MFA_KEY, delivery: !!env.DELIVERY_URL }
  }
  @Post('admin/simulate')
  async simulate(@Req() req: Request) {
    await this.auth.require(req, 'marketing-write')
    const v = z
      .strictObject({
        rules: z.array(offer).max(24),
        fee: z.int().min(0).max(1e8),
        lines: z
          .array(z.strictObject({ sku: key, quantity: z.int().min(1).max(9) }))
          .min(1)
          .max(30),
      })
      .parse(req.body)
    const c = this.db.scope('catalog')
    const lines = await Promise.all(
      v.lines.map(async (l) => {
        const variant = await c.repo('variants').get(l.sku)
        const p = variant && (await c.repo('products').get(variant.productId))
        if (!variant || !p) throw new NotFoundException()
        return {
          ...l,
          unit: variant.price.minor,
          productId: p.slug,
          collectionIds: p.collectionIds,
          brandId: p.brandId,
          category: p.category,
        }
      }),
    )
    return calculate(
      lines,
      v.fee,
      v.rules.map((r) => ({
        ...r,
        enabled: true,
        start: '2000-01-01T00:00:00Z',
        end: '2099-01-01T00:00:00Z',
      })),
    )
  }
  @Get('library/:id')
  async file(@Req() req: Request, @Res() res: Response) {
    const id = z.uuid().parse(req.params.id),
      db = this.db.scope('content')
    const m = await db.repo('media').get(id)
    if (!m || m.visibility !== 'public' || m.kind === 'proof') throw new NotFoundException()
    const file = await db.repo('files').get(id)
    if (!file) throw new NotFoundException()
    res.type(file.mime).send(await mediaBytes(file, !!req.query.small))
  }
  private async usage(id: string, tx?: import('mongoose').ClientSession) {
    const url = '/library/' + id
    const c = this.db.scope('content'),
      p = this.db.scope('catalog')
    const used: string[] = []
    const page = await c.repo('pages', tx).get('home')
    if (page && JSON.stringify(page).includes(url)) used.push('home')
    for (const k of ['products', 'variants'] as const) {
      const rows = await p.repo(k, tx).find({
        $or: ['images', 'image', 'video', 'glb'].map((field) => ({
          ['data.' + field]: { $regex: url },
        })),
      })
      used.push(...rows.map((r) => r.id))
    }
    for (const r of await this.db
      .scope('commerce')
      .repo('methods', tx)
      .find({ 'data.qr': { $regex: url } }))
      used.push(r.id)
    if ((await this.db.scope('commerce').repo('orders', tx).find({ 'data.method.qr': url }, 1)).length)
      used.push('orders')
    return used
  }
  @Get('admin/media')
  async media(@Req() req: Request) {
    await this.auth.require(req, 'media-write')
    if (req.query.id) return this.usage(z.uuid().parse(req.query.id))
    return this.db
      .scope('content')
      .repo('media')
      .find({ 'data.visibility': 'public', 'data.kind': { $ne: 'proof' } }, 500, 0, { createdAt: -1 })
  }
  @Post('admin/media')
  async upload(@Req() req: Request) {
    const actor = await this.auth.require(req, 'media-write')
    const input = z
      .strictObject({
        id: z.uuid().optional(),
        remove: z.boolean().optional(),
        body: z.base64().max(13000000).optional(),
        info: mediaInfo,
      })
      .parse(req.body)
    const id = input.id ?? randomUUID()
    const asset = input.body
      ? await decode(input.body).catch(() => {
          throw new BadRequestException()
        })
      : undefined
    const objectHash = asset ? await mirror(asset.file) : undefined
    return this.db.transaction(async (tx) => {
      const c = this.db.scope('content'),
        media = c.repo('media', tx),
        files = c.repo('files', tx)
      const old = await media.get(id)
      if (input.id && old?.visibility !== 'public') throw new NotFoundException()
      if (input.remove) {
        if (!old || (await this.usage(id, tx)).length) throw new ConflictException()
        await media.archive(id)
        await files.archive(id)
      } else {
        let record: Data<'media'> | null = old
        if (asset) {
          if (
            old &&
            ((
              await this.db
                .scope('commerce')
                .repo('orders', tx)
                .find({ 'data.method.qr': '/library/' + id }, 1)
            ).length ||
              (
                await this.db
                  .scope('commerce')
                  .repo('methods', tx)
                  .find({ 'data.qr': '/library/' + id })
              ).length)
          )
            throw new ConflictException()
          const { file, ...details } = asset
          if (old && old.kind !== details.kind) throw new ConflictException()
          await files.put(id, { ...file, objectHash }, demo)
          record = {
            ...details,
            ...input.info,
            storageKey: id,
            visibility: 'public',
            url: '/library/' + id,
          }
        }
        if (!record) throw new BadRequestException()
        await media.put(id, { ...record, ...input.info }, demo)
      }
      await this.db.audit(actor.id, input.remove ? 'remove-media' : 'save-media', id, randomUUID(), tx)
      return { id }
    })
  }
}
