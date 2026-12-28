const formats = new Map([
  ['audio/webm', ['webm', '1a45dfa3']],
  ['audio/mp4', ['mp4', '66747970', 4]],
  ['audio/ogg', ['ogg', '4f676753']],
])
const limit = 512 * 1024

// Read the raw MediaRecorder body. Only the server chooses the model and phrases.
export async function audio(req, res, started, moment, choose) {
  res.setHeader('Cache-Control', 'no-store')
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST')
    return res.writeHead(405).end()
  }
  if (req.headers['sec-fetch-site'] === 'cross-site') return res.writeHead(403).end()
  const query = new URL(req.url, 'http://localhost').searchParams
  const q = moment?.(query)
  if (moment ? !q : query.size > 0) return res.writeHead(400).end()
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
  function request() {
    const form = new FormData()
    form.set('file', new Blob([data], { type }), 'answer.' + ext)
    form.set('model', 'saaras:v4')
    // A situation may be spoken in any supported language. Leave detection to Saaras.
    form.set('mode', q ? 'translit' : 'translate')
    if (q) form.set('language_code', 'kn-IN')
    return form
  }
  const form = request()
  if (q) {
    // Saaras rejects commas even inside an individual JSON array item.
    const terms = [q.you.roman, q.wrong.said].map((line) =>
      line
        .replace(/[,;?!.]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim(),
    )
    form.set('keyterms', JSON.stringify(terms))
  }
  const remaining = started + 8500 - Date.now()
  if (res.destroyed) return
  if (remaining <= 0) return res.writeHead(504).end()
  const controller = new AbortController()
  const cancel = () => controller.abort()
  const timer = setTimeout(cancel, remaining)
  res.once('close', cancel)
  async function transcribe(body) {
    const response = await fetch('https://api.sarvam.ai/speech-to-text', {
      method: 'POST',
      headers: { 'api-subscription-key': key },
      body,
      signal: controller.signal,
    })
    if (!response.ok) return null
    const { transcript } = await response.json()
    return typeof transcript === 'string' ? transcript.trim() : null
  }
  let patience
  try {
    // The second, unprompted hearing is a check on the first. It runs at the same
    // time, and a slow or failed one never costs the player their answer.
    const check = q && choose ? transcribe(request()).catch(() => null) : null
    const guided = await transcribe(form).catch((error) => {
      if (!check || controller.signal.aborted) throw error
      return null
    })
    let plain = null
    if (check) {
      const late = new Promise((resolve) => {
        patience = setTimeout(resolve, 1200, null)
      })
      plain = await (guided === null ? check : Promise.race([check, late]))
    }
    if (guided === null && plain === null)
      return res.writeHead(controller.signal.aborted ? 504 : 502).end()
    const transcript = check ? choose(q, guided, plain) : guided
    res.setHeader('Content-Type', 'application/json')
    res.end(JSON.stringify({ transcript }))
  } catch {
    if (!res.destroyed) res.writeHead(controller.signal.aborted ? 504 : 502).end()
  } finally {
    clearTimeout(timer)
    clearTimeout(patience)
    res.off('close', cancel)
  }
}
