import book from '../content/book.json' with { type: 'json' }
import { withLimit } from './_lib/limit.js'

export default withLimit(hear)

const formats = new Map([
  ['audio/webm', ['webm', '1a45dfa3']],
  ['audio/mp4', ['mp4', '66747970', 4]],
  ['audio/ogg', ['ogg', '4f676753']],
])
const limit = 512 * 1024

// Read the raw MediaRecorder body. Only the server chooses the model and phrases.
async function hear(req, res, started) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.writeHead(405).end()
  }
  if (req.headers['sec-fetch-site'] === 'cross-site') return res.writeHead(403).end()
  const query = new URL(req.url, 'http://localhost').searchParams
  const chapter = book.chapters.find((c) => c.id === query.get('chapter') && c.speaker)
  const number = query.get('question')
  const q = chapter?.moments[Number(number) - 1]
  if (!q || !/^[1-9]\d*$/.test(number) || query.size !== 2) return res.writeHead(400).end()
  const type = req.headers['content-type']?.split(';')[0].trim().toLowerCase()
  const format = formats.get(type)
  if (!format) return res.writeHead(415).end()
  if (Number(req.headers['content-length']) > limit) return res.writeHead(413).end()
  const chunks = []
  let size = 0
  try {
    for await (const chunk of req) {
      size += chunk.length
      if (size > limit) return res.writeHead(413).end()
      chunks.push(chunk)
    }
  } catch {
    return res.writeHead(400).end()
  }
  const data = Buffer.concat(chunks)
  const [ext, signature, offset = 0] = format
  if (size < 64 || data.toString('hex', offset, offset + 4) !== signature)
    return res.writeHead(415).end()
  const key = process.env.SARVAM_API_KEY
  if (!key) return res.writeHead(503).end()
  const form = new FormData()
  form.set('file', new Blob([data], { type }), 'answer.' + ext)
  form.set('model', 'saaras:v4')
  form.set('language_code', 'kn-IN')
  form.set('mode', 'translit')
  // Saaras rejects commas even inside an individual JSON array item.
  const terms = [q.you.roman, q.wrong.said].map((line) =>
    line
      .replace(/[,;?!.]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim(),
  )
  form.set('keyterms', JSON.stringify(terms))
  const remaining = started + 5500 - Date.now()
  if (res.destroyed) return
  if (remaining <= 0) return res.writeHead(504).end()
  const controller = new AbortController()
  const cancel = () => controller.abort()
  const timer = setTimeout(cancel, remaining)
  res.once('close', cancel)
  try {
    const response = await fetch('https://api.sarvam.ai/speech-to-text', {
      method: 'POST',
      headers: { 'api-subscription-key': key },
      body: form,
      signal: controller.signal,
    })
    if (!response.ok) return res.writeHead(502).end()
    const { transcript } = await response.json()
    if (typeof transcript !== 'string') return res.writeHead(502).end()
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify({ transcript: transcript.trim() }))
  } catch {
    if (!res.destroyed) res.writeHead(controller.signal.aborted ? 504 : 502).end()
  } finally {
    clearTimeout(timer)
    res.off('close', cancel)
  }
}
