// Only idempotent server-side public catalog and published page reads.
export async function publicRead(path: string, read: typeof fetch = fetch) {
  const url = (process.env.API_URL ?? 'http://localhost:4000') + '/v1/' + path
  const signal = AbortSignal.timeout(5000)
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const response = await read(url, { cache: 'no-store', signal })
      if (response.ok) return await response.json()
      if (attempt === 0 && [502, 503, 504].includes(response.status)) {
        await response.body?.cancel()
        continue
      }
      throw Error('Store unavailable')
    } catch (error) {
      if (signal.aborted || attempt > 0 || !(error instanceof TypeError)) throw error
    }
  }
  throw Error('Store unavailable')
}
