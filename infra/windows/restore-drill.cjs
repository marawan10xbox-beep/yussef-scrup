// Disposable fixture only. Never reads the working database or its credentials.
const { randomBytes } = require('node:crypto')
const { execFileSync } = require('node:child_process')
const { join, resolve } = require('node:path')
const { MongoClient } = require('node:module').createRequire(resolve('apps/api/package.json'))(
  'mongoose',
).mongo
const { unlinkSync } = require('node:fs')
const id = 'ye_drill_' + randomBytes(12).toString('hex')
const archive = resolve('.local', id + '.gz')
const client = new MongoClient('mongodb://127.0.0.1:27017/?directConnection=true&replicaSet=rs0')
const source = client.db(id),
  copy = client.db(id + '_copy')
function tool(name, args) {
  execFileSync(
    join(process.argv[2], name + '.exe'),
    ['--host=127.0.0.1:27017', '--gzip', '--archive=' + archive, ...args],
    { stdio: 'pipe' },
  )
}
async function run() {
  await client.connect()
  try {
    await source.collection('inventory').createIndex({ sku: 1 }, { unique: true })
    await source.collection('inventory').insertOne({ sku: 'fixture', units: 5 })
    await source.collection('orders').insertOne({ minor: 1250, paid: false })
    tool('mongodump', ['--db=' + id])
    tool('mongorestore', [
      '--nsFrom=' + id + '.*',
      '--nsTo=' + copy.databaseName + '.*',
      '--stopOnError',
    ])
    if (
      (await copy.collection('orders').findOne({ paid: false })).minor !== 1250 ||
      (await copy.collection('inventory').findOne({ sku: 'fixture' })).units !== 5 ||
      !(await copy.collection('inventory').indexes()).some((i) => i.unique)
    )
      throw Error()
    console.log('Isolated gzip archive, two collections, values and unique index verified')
  } finally {
    for (const db of [source, copy])
      if (/^ye_drill_[a-f0-9]{24}(_copy)?$/.test(db.databaseName)) await db.dropDatabase()
    await client.close()
    try {
      unlinkSync(archive)
    } catch {}
  }
}
run().catch(() => {
  console.error('Drill failed')
  process.exitCode = 1
})
