import mongoose from 'mongoose'
import { setTimeout as delay } from 'node:timers/promises'
import { demoAction, dockerDemoUrl } from './local'
import { demo, env } from './env'

// Only the private network in the local demo uses this host and replica name.
export async function prepareDemo() {
  if (
    env.NODE_ENV !== 'development' ||
    !demo ||
    env.MONGO_URL !== dockerDemoUrl ||
    env.REDIS_URL !== 'redis://redis:6379' ||
    env.DELIVERY_URL ||
    env.MEDIA_BUCKET ||
    env.METRICS_URL
  )
    throw Error('Docker demo requires isolated development dependencies')
  const client = new mongoose.mongo.MongoClient('mongodb://mongo:27017/?directConnection=true', {
    serverSelectionTimeoutMS: 60000,
  })
  try {
    await client.connect()
    const admin = client.db('admin')
    for (let i = 0; i < 60; i++) {
      const hello = await admin.command({ hello: 1 })
      if (hello.setName === 'rs0' && hello.isWritablePrimary) return
      if (i === 0 && !hello.setName && hello.isreplicaset)
        await admin.command({
          replSetInitiate: { _id: 'rs0', members: [{ _id: 0, host: 'mongo:27017' }] },
        })
      await delay(1000)
    }
    throw Error('Demo replica is not ready')
  } finally {
    await client.close()
  }
}

export async function needsSeed(tx: mongoose.ClientSession) {
  const db = mongoose.connection.db!
  const home = await db
    .collection<{ _id: string; demo: boolean }>('pages')
    .findOne({ _id: 'home' }, { session: tx, projection: { demo: 1 } })
  let populated = !!home
  for (const model of Object.values(mongoose.connection.models)) {
    if (populated) break
    populated = !!(await model.exists({}).session(tx))
  }
  return demoAction(env.MONGO_URL, demo, populated, home?.demo === true) === 'seed'
}
