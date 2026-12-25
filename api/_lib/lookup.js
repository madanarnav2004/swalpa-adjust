import { withLimit } from './limit.js'

// The browser supplies one short situation and, only for Prism, book IDs.
// Never forward arbitrary JSON, model names or instructions.
async function input(req) {
  const chunks = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > 4096) return null
    chunks.push(chunk)
  }
  const body = JSON.parse(Buffer.concat(chunks).toString())
  if (typeof body?.text !== 'string' || !body.text.trim() || body.text.length > 500) return null
  return { ...body, text: body.text.trim() }
}

export function lookup(handler, { timeout = 4000, choices = false } = {}) {
  return withLimit(async (req, res, started) => {
    res.setHeader('Cache-Control', 'no-store')
    if (req.method !== 'POST') {
      res.setHeader('Allow', 'POST')
      return res.writeHead(405).end()
    }
    if (req.headers['sec-fetch-site'] === 'cross-site') return res.writeHead(403).end()
    if (req.url.includes('?')) return res.writeHead(400).end()
    if (req.headers['content-type']?.split(';')[0].trim().toLowerCase() !== 'application/json')
      return res.writeHead(415).end()
    const data = await input(req).catch(() => null)
    if (
      !data ||
      Object.keys(data).length !== (choices ? 2 : 1) ||
      (choices && !Array.isArray(data.ids))
    )
      return res.writeHead(400).end()
    const key = process.env.SARVAM_API_KEY
    if (!key) return res.writeHead(503).end()
    const controller = new AbortController()
    const stop = () => controller.abort()
    const timer = setTimeout(stop, Math.max(0, started + timeout - Date.now()))
    res.once('close', stop)
    async function post(endpoint, body) {
      const response = await fetch('https://api.sarvam.ai/' + endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'api-subscription-key': key },
        body: JSON.stringify(body),
        signal: controller.signal,
      })
      if (!response.ok) throw new Error('Sarvam unavailable')
      return response.json()
    }
    try {
      const answer = await handler(data, post)
      if (!answer) return res.writeHead(400).end()
      res.setHeader('Content-Type', 'application/json')
      res.end(JSON.stringify(answer))
    } catch {
      if (!res.destroyed) res.writeHead(controller.signal.aborted ? 504 : 502).end()
    } finally {
      clearTimeout(timer)
      res.off('close', stop)
    }
  })
}
