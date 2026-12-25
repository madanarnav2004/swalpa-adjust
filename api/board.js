import { setTimeout as delay } from 'node:timers/promises'
import { reservePhoto } from './_lib/board-limit.js'
import { romanize } from './_lib/roman.js'
import { minuteLimit } from './_lib/limit.js'

const limitBoards = minuteLimit(10)
const maxBytes = 4 * 1024 * 1024
const jobs = '/doc-ai/v1/job/'

// Parse represents tables as HTML. Keep row boundaries and cell order, and
// never treat generated descriptions of images or signatures as sign text.
function readBlocks(result) {
  const doc = result.documents?.[0]
  const page = doc?.pages?.[0]
  if (
    result.status !== 'completed' || result.documents?.length !== 1 ||
    doc.status !== 'completed' || doc.partial || doc.pages?.length !== 1 ||
    page.status !== 'completed' || !Array.isArray(page.blocks)
  ) return null

  const lines = []
  for (const block of page.blocks.sort((a, b) => a.reading_order - b.reading_order)) {
    if (/image|figure|picture|photograph|signature|diagram|chart/i.test(block.layout_tag)) continue
    if (typeof block.text !== 'string' || (block.confidence != null && block.confidence < 0.8))
      return null
    const text = block.text
      .replace(/<\/(?:tr|p)>|<br\s*\/?>/gi, '\n')
      .replace(/<[^>]*>/g, ' ')
      .replace(/&nbsp;/gi, ' ')
      .replace(/&amp;/gi, '&')
    for (const row of text.split(/\r?\n/)) {
      const line = row.replace(/\s+/g, ' ').trim()
      if (line) lines.push(line)
    }
  }
  const text = lines.join('\n')
  if (!/[ಅ-ಹಳೞ]/u.test(text) || text.length > 1000 || /�|\[(?:illegible|unclear|unreadable)\]/i.test(text))
    return null
  return text
}

async function readBoard(bytes, key, signal) {
  async function call(path, body) {
    const headers = { 'api-subscription-key': key }
    if (body && !(body instanceof FormData)) {
      headers['Content-Type'] = 'application/json'
      body = JSON.stringify(body)
    }
    const response = await fetch('https://api.sarvam.ai' + path, {
      method: body ? 'POST' : 'GET', headers, body, signal, redirect: 'error',
    })
    if (!response.ok) {
      console.warn('Board service unavailable', path.split('/').at(-1), response.status)
      throw new Error('Board service unavailable')
    }
    return response.json()
  }

  const form = new FormData()
  form.set('file', new Blob([bytes], { type: 'image/jpeg' }), 'board.jpg')
  form.set('language', 'kn-IN')
  form.set('model', 'sarvam-vision-v1')
  form.set('content_type', 'printed')
  form.set('output_format', 'json')
  const job = await call(jobs + 'parse', form)
  if (typeof job.job_id !== 'string' || !/^[\w-]+$/.test(job.job_id)) return null
  const path = jobs + job.job_id
  let state = job.status
  while (state === 'pending' || state === 'running') {
    await delay(1000, undefined, { signal })
    state = (await call(path + '/status')).status
  }
  if (state !== 'completed') return null
  const kannada = readBlocks(await call(path + '/results'))
  if (!kannada) return null

  const roman = romanize(kannada)
  if (!roman) return null
  const translation = await call('/translate', {
    input: kannada,
    source_language_code: 'kn-IN',
    target_language_code: 'en-IN',
    model: 'sarvam-translate:v1',
  })
  const english = translation.translated_text?.trim()
  if (!english || !/[a-z]/i.test(english) || /\p{Script=Kannada}|[<>�]/u.test(english) ||
      english.length > Math.max(60, kannada.length * 4)) return null
  return { kannada, roman, english }
}

export default limitBoards(async (req, res, started) => {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.writeHead(405).end()
  }
  if (req.headers['sec-fetch-site'] === 'cross-site') return res.writeHead(403).end()
  if (req.url.includes('?')) return res.writeHead(400).end()
  if (req.headers['content-type'] !== 'image/jpeg') return res.writeHead(415).end()
  if (Number(req.headers['content-length']) > maxBytes) return res.writeHead(413).end()
  const chunks = []
  let size = 0
  try {
    for await (const chunk of req) {
      size += chunk.length
      if (size > maxBytes) return res.writeHead(413).end()
      chunks.push(chunk)
    }
  } catch {
    return res.writeHead(400).end()
  }
  const bytes = Buffer.concat(chunks)
  if (size < 64 || bytes.readUIntBE(0, 3) !== 0xffd8ff || bytes.readUInt16BE(size - 2) !== 0xffd9)
    return res.writeHead(415).end()
  const key = process.env.SARVAM_API_KEY
  if (!key) return res.writeHead(503).end()
  const remaining = started + 20000 - Date.now()
  if (remaining <= 0) return res.writeHead(504).end()
  const controller = new AbortController()
  const stop = () => controller.abort()
  const timer = setTimeout(stop, remaining)
  res.once('close', stop)
  try {
    if (process.env.VERCEL === '1') {
      const ip = req.headers['x-real-ip']
      if (!ip || !process.env.BOARD_LIMIT_SALT || !process.env.BLOB_STORE_ID)
        return res.writeHead(503).end()
      let allowed
      try {
        allowed = await reservePhoto(ip, started, controller.signal)
      } catch (error) {
        // Keep request data, provider bodies, private URLs and IPs out of logs.
        const code = error.message.match(/Failed to fetch blob: (\d+)/)?.[1]
        const reason = /No blob credentials/.test(error.message) ? 'auth' : error.constructor.name
        console.warn('Board counter unavailable', reason, code || '')
        return res.writeHead(503).end()
      }
      if (!allowed) {
        res.setHeader('Retry-After', String(60 - (Math.floor(started / 1000) % 60)))
        return res.writeHead(429).end()
      }
    }
    const answer = await readBoard(bytes, key, controller.signal)
    if (!answer) return res.writeHead(422).end()
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify(answer))
  } catch {
    if (!res.destroyed) res.writeHead(controller.signal.aborted ? 504 : 502).end()
  } finally {
    clearTimeout(timer)
    res.off('close', stop)
    stop()
  }
})
