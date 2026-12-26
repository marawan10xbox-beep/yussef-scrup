const admin = db.getSiblingDB('admin')
if (!admin.auth(process.env.MONGO_INITDB_ROOT_USERNAME, process.env.MONGO_INITDB_ROOT_PASSWORD)) quit(1)
if (!db.hello().setName) {
  rs.initiate({ _id: 'rs0', members: [{ _id: 0, host: 'mongo:27017' }] })
  quit(1)
}
if (!db.hello().isWritablePrimary) quit(1)
const store = db.getSiblingDB('youssef')
if (!store.getUser('store'))
  store.createUser({
    user: 'store',
    pwd: process.env.DB_PASSWORD,
    roles: [{ role: 'readWrite', db: 'youssef' }],
  })
quit(0)
