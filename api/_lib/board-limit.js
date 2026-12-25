import { createHmac } from 'node:crypto'
import { get, put, BlobPreconditionFailedError } from '@vercel/blob'

// A warm function can reject bursts cheaply. Across cold starts and competing
// instances, reserve each read by updating the same private counter. The key
// changes every minute and the only value stored is a number.
export async function reservePhoto(ip, started, signal, store = { get, put }) {
  const minute = Math.floor(started / 60000)
  const name = createHmac('sha256', process.env.BOARD_LIMIT_SALT)
    .update(minute + '/' + ip)
    .digest('hex')
  const path = 'limits/' + name
  const options = { access: 'private', abortSignal: signal }
  for (let attempt = 0; attempt <= 10; attempt++) {
    const current = await store.get(path, { ...options, useCache: false })
    const count = current ? Number(await new Response(current.stream).text()) : 0
    if (!Number.isInteger(count) || count < 0 || count >= 10) return false
    try {
      // The first writer must create a new file. Subsequent writers must
      // still hold the latest version, otherwise reread before counting.
      await store.put(path, String(count + 1), {
        ...options,
        ttlDays: 1,
        ifMatch: current?.blob.etag,
      })
      return true
    } catch (error) {
      if (!(error instanceof BlobPreconditionFailedError) && (current || !/already exists/i.test(error.message)))
        throw error
    }
  }
  return false
}
