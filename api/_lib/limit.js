import { checkRateLimit } from '@vercel/firewall'

// One bucket across all three routes. Vite runs in one process. Deployed
// functions use the same Firewall rule even across cold starts and instances.
const visitors = new Map()
let minute
function localLimit(ip) {
  const now = Math.floor(Date.now() / 60000)
  if (minute !== now) {
    minute = now
    visitors.clear()
  }
  const count = (visitors.get(ip) ?? 0) + 1
  visitors.set(ip, count)
  return count > 18
}

async function overLimit(req) {
  if (process.env.VERCEL !== '1') return localLimit(req.socket.remoteAddress)
  const host = process.env.VERCEL_URL
  const ip = req.headers['x-real-ip']
  if (!host || !ip) throw new Error('Missing visitor information')
  // Send only the platform's address and deployment hostname to the SDK.
  const result = await checkRateLimit('swalpa-voice', {
    headers: { host, 'x-real-ip': ip, 'x-forwarded-for': ip },
    firewallHostForDevelopment: host,
    timeout: 1000,
  })
  if (result.error === 'not-found') throw new Error('Missing voice limit')
  return result.rateLimited
}

export function withLimit(handler) {
  return async function limited(req, res) {
    const started = Date.now()
    try {
      if (await overLimit(req)) {
        res.setHeader('Cache-Control', 'no-store')
        res.setHeader('Retry-After', '60')
        return res.writeHead(429).end()
      }
    } catch {
      // Don't spend credits if the limit cannot be checked.
      res.setHeader('Cache-Control', 'no-store')
      return res.writeHead(503).end()
    }
    if (!res.destroyed) return handler(req, res, started)
  }
}
