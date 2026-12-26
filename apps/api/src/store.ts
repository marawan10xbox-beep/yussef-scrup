import { Injectable, ConflictException } from '@nestjs/common'
import mongoose, { Schema, type ClientSession, type Model } from 'mongoose'
import { Redis } from 'ioredis'
import { Queue } from 'bullmq'
import { randomUUID } from 'node:crypto'
import { key } from '@ye/shared'
import {
  schemas,
  indexes,
  boundary,
  type Domain,
  type Member,
  type Data,
  type Entity,
  type Repository,
} from './domain'
import { env } from './env'

type Row = {
  createdAt: Date
  updatedAt: Date
  _id: string
  data: unknown
  demo: boolean
  deletedAt: Date | null
}
const permanent = new Set<Entity>([
  'revisions',
  'auditLogs',
  'payments',
  'refunds',
  'orders',
  'orderItems',
  'paymentProofs',
  'receipts',
  'intents',
  'redemptions',
])
function modelFor(name: Entity) {
  const schema = new Schema<Row>(
    {
      _id: { type: String, required: true },
      data: {
        type: Schema.Types.Mixed,
        required: true,
        validate: (value: unknown) => schemas[name].safeParse(value).success,
      },
      demo: { type: Boolean, default: false },
      deletedAt: { type: Date, default: null },
    },
    { collection: name, minimize: false, timestamps: true, strict: 'throw', versionKey: false },
  )
  for (const spec of indexes[name]) {
    const unique = spec.startsWith('!')
    const fields = Object.fromEntries(
      spec
        .replace(/^!/, '')
        .split(' ')
        .map((k) => ['data.' + k, 1 as const]),
    )
    schema.index(fields, unique ? { unique: true } : {})
  }
  return mongoose.model<Row>(name, schema)
}
export class MongoRepository<K extends Entity> implements Repository<K> {
  constructor(
    private name: K,
    private model: Model<Row>,
    private tx?: ClientSession,
  ) {}
  private parse(value: unknown) {
    return schemas[this.name].parse(value) as Data<K>
  }
  async row(id: string) {
    return this.model.findOne({ _id: key.parse(id), deletedAt: null }, null, { session: this.tx }).lean()
  }
  async get(id: string) {
    const row = await this.row(id)
    return row ? this.parse(row.data) : null
  }
  // Mixed BSON turns explicit undefined into null. Persist only the validated JSON fields.
  private encode(value: Data<K>): Data<K> {
    return JSON.parse(JSON.stringify(this.parse(value)))
  }
  async create(id: string, value: Data<K>, demo = false) {
    await new this.model({ _id: key.parse(id), data: this.encode(value), demo }).save({
      session: this.tx,
    })
  }
  async put(id: string, value: Data<K>, demo = false) {
    if (!this.tx) throw Error('Transaction required')
    await this.model.updateOne(
      { _id: key.parse(id), deletedAt: null },
      { $set: { data: this.encode(value) }, $setOnInsert: { demo } },
      { session: this.tx, runValidators: true, upsert: true },
    )
  }
  async find(
    filter: Record<string, unknown>,
    limit = 100,
    skip = 0,
    sort: Record<string, 1 | -1> = { _id: 1 },
  ) {
    const rows = await this.model
      .find({ ...filter, deletedAt: null }, null, { session: this.tx })
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean()
    return rows.map((r) => ({ id: r._id, value: this.parse(r.data), demo: r.demo, at: r.createdAt }))
  }
  async replaceDemo(id: string, value: Data<K>) {
    const r = await this.model.updateOne(
      { _id: key.parse(id), demo: true, deletedAt: null },
      { $set: { data: this.encode(value) } },
      { session: this.tx, runValidators: true },
    )
    if (!r.matchedCount) throw Error('Demo update conflict')
  }
  async archive(id: string) {
    if (permanent.has(this.name)) throw Error('Protected record')
    const r = await this.model.updateOne(
      { _id: key.parse(id), deletedAt: null },
      { $set: { deletedAt: new Date() } },
      { session: this.tx },
    )
    return r.modifiedCount === 1
  }
  async bestFrame(
    this: MongoRepository<'variants'>,
    includeDemo: boolean,
    face: string[],
    style: string[],
    color: string,
    low: boolean,
    category: string,
  ) {
    const active = { deletedAt: null, ...(includeDemo ? {} : { demo: false }) }
    const shape = '$frame.data.shape.en'
    const use = { $eq: ['$frame.data.category', category] }
    const conditions = [
      { $in: [shape, face] },
      { $in: [shape, style] },
      { $eq: ['$data.color.en', color] },
      low ? { $lt: ['$data.price.minor', 250000] } : { $gte: ['$data.price.minor', 250000] },
      use,
    ]
    const rows = await this.model
      .aggregate<{ slug: string }>([
        { $match: active },
        {
          $lookup: {
            from: 'inventory',
            localField: 'data.sku',
            foreignField: 'data.sku',
            as: 'stock',
            pipeline: [{ $match: { ...active, $expr: { $gt: ['$data.onHand', '$data.reserved'] } } }],
          },
        },
        { $match: { 'stock.0': { $exists: true } } },
        {
          $lookup: {
            from: 'products',
            localField: 'data.productId',
            foreignField: '_id',
            as: 'frame',
            pipeline: [
              {
                $match: {
                  ...active,
                  'data.active': true,
                  'data.archived': { $ne: true },
                  $or: [
                    { 'data.publishAt': null },
                    { 'data.publishAt': { $lte: new Date().toISOString() } },
                  ],
                  ...(includeDemo ? {} : { 'data.demo': false }),
                },
              },
            ],
          },
        },
        { $unwind: '$frame' },
        {
          $project: {
            slug: '$frame.data.slug',
            rank: '$frame.data.rank',
            use,
            score: { $add: conditions.map((test) => ({ $cond: [test, 1, 0] })) },
          },
        },
        { $sort: { score: -1, use: -1, rank: 1, slug: 1, _id: 1 } },
        { $limit: 1 },
      ])
      .option({ maxTimeMS: 3000 })
    return rows[0]?.slug
  }
  async distinct(field: string, filter: Record<string, unknown>) {
    return this.model.distinct(field, { ...filter, deletedAt: null }).exec()
  }
  async related(field: '_id' | 'data.productId' | 'data.sku', ids: string[], includeDemo: boolean) {
    if (!ids.length) return []
    const rows = await this.model
      .find({ [field]: { $in: ids }, deletedAt: null, ...(includeDemo ? {} : { demo: false }) })
      .sort({ _id: 1 })
      .lean()
    return rows.map((r) => ({ id: r._id, value: this.parse(r.data) }))
  }
  async list(filter: Record<string, unknown>, sort: Record<string, 1 | -1>, skip = 0, limit = 1) {
    const where = { ...filter, deletedAt: null }
    const [rows, total] = await Promise.all([
      this.model.find(where).sort(sort).skip(skip).limit(limit).lean(),
      this.model.countDocuments(where),
    ])
    return { items: rows.map((r) => ({ id: r._id, value: this.parse(r.data) })), total }
  }
}
@Injectable()
export class Store {
  private models = new Map<Entity, Model<Row>>()
  redis = new Redis(env.REDIS_URL, {
    lazyConnect: true,
    maxRetriesPerRequest: 1,
    connectTimeout: 4000,
    enableOfflineQueue: false,
  })
  queue!: Queue
  async onModuleInit() {
    await mongoose.connect(env.MONGO_URL, { serverSelectionTimeoutMS: 5000, maxPoolSize: 15 })
    if (env.NODE_ENV === 'production') {
      const db = mongoose.connection.db!
      const hello = await db.admin().command({ hello: 1 })
      if (
        !hello.setName ||
        !hello.isWritablePrimary ||
        (await db.collection('pages').findOne({ demo: true })) ||
        (await db.collection('products').findOne({ $or: [{ demo: true }, { 'data.demo': true }] }))
      )
        throw Error('Requires a clean replica set')
    }
    await this.redis.connect()
    this.queue = new Queue('notifications', { connection: this.redis })
    await this.queue.waitUntilReady()
    for (const name of Object.keys(schemas) as Entity[]) this.models.set(name, modelFor(name))
    await Promise.all([...this.models.values()].map((m) => m.init()))
  }
  async onModuleDestroy() {
    await this.queue?.close()
    this.redis.disconnect()
    await mongoose.disconnect()
  }
  repo<K extends Entity>(name: K, tx?: ClientSession) {
    return new MongoRepository(name, this.models.get(name)!, tx)
  }
  scope<D extends Domain>(name: D) {
    const policy = boundary(name)
    return {
      ...policy,
      repo: <K extends Member<D>>(entity: K, tx?: ClientSession) => this.repo(policy.check(entity), tx),
    }
  }
  transaction<T>(run: (tx: ClientSession) => Promise<T>) {
    return mongoose.connection.transaction(run)
  }
  async check() {
    const ping = await mongoose.connection.db!.admin().ping()
    return {
      mongo: ping.ok === 1,
      redis: (await this.redis.ping()) === 'PONG',
      queue: (await this.queue.getWaitingCount()) >= 0,
    }
  }
  async linkMedia(value: unknown, tx: ClientSession) {
    const ids = new Set(
      Array.from(JSON.stringify(value).matchAll(/\/library\/([a-f0-9-]{36})/gi), (m) => m[1]),
    )
    for (const id of ids) {
      const result = await this.models
        .get('media')!
        .updateOne(
          { _id: id, deletedAt: null, 'data.visibility': 'public', 'data.kind': { $ne: 'proof' } },
          { $currentDate: { updatedAt: true } },
          { session: tx, timestamps: false },
        )
      if (!result.matchedCount) throw new ConflictException()
    }
  }
  async savePage(value: Data<'pages'>, expected: number, tx: ClientSession) {
    const result = await this.models
      .get('pages')!
      .updateOne(
        { _id: 'home', deletedAt: null, 'data.revision': expected },
        { $set: { data: JSON.parse(JSON.stringify(schemas.pages.parse(value))) } },
        { session: tx, runValidators: true },
      )
    return result.modifiedCount === 1
  }
  audit(actorId: string, action: string, target: string, requestId: string, tx?: ClientSession) {
    return this.scope('operations')
      .repo('auditLogs', tx)
      .create(randomUUID(), { actorId, action, target, requestId })
  }
}
