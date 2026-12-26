// All three processes must be ready before running even the first browser fixture.
export default async function ready() {
  const deadline = Date.now() + 60000
  for (const url of [
    'http://localhost:4000/v1/health',
    'http://localhost:3000/healthz',
    'http://localhost:3001/healthz',
  ]) {
    while (true) {
      try {
        const response = await fetch(url, { signal: AbortSignal.timeout(3000) })
        if (response.ok && Object.values(await response.json()).every((value) => value === true)) break
      } catch {}
      if (Date.now() >= deadline) throw Error('Service not ready: ' + url)
      await new Promise((resolve) => setTimeout(resolve, 500))
    }
  }
}
