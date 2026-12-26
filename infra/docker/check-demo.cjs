const workstation = process.argv.includes('--workstation')
async function read(path) {
  const host = workstation ? 'localhost' : '127.0.0.1'
  const response = await fetch('http://' + host + ':' + path, {
    signal: AbortSignal.timeout(4500),
    redirect: 'error',
  })
  if (!response.ok) throw Error('Service unavailable')
  return response.json()
}
Promise.all(['3000/healthz', '3001/healthz', '4000/v1/health'].map(read))
  .then(async ([store, admin, api]) => {
    if (!(store.ok && admin.ok && api.mongo && api.redis && api.queue)) throw Error('Not ready')
    if (workstation && (await read('4000/v1/page')).demo !== true) throw Error('Not a demo')
  })
  .catch(() => {
    process.exitCode = 1
  })
