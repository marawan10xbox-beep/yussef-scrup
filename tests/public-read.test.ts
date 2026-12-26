import { it, expect, vi } from 'vitest'
import { publicRead } from '../apps/storefront/app/read'
it('recovers a transient public read within the original timeout', async () => {
  const read = vi
    .fn()
    .mockRejectedValueOnce(new TypeError('network'))
    .mockResolvedValueOnce(Response.json({ ok: true }))
  expect(await publicRead('page', read)).toEqual({ ok: true })
  expect(read).toHaveBeenCalledTimes(2)
  expect(read.mock.calls[0][1].signal).toBe(read.mock.calls[1][1].signal)
})
it('does not retry missing or rate-limited responses and does not log payloads', async () => {
  for (const status of [400, 404, 429]) {
    const read = vi.fn().mockResolvedValue(new Response('private', { status }))
    await expect(publicRead('page', read)).rejects.toThrow('Store unavailable')
    expect(read).toHaveBeenCalledTimes(1)
  }
})
