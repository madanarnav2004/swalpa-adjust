// Vercel Firewall counts practice and lookup across instances. This
// shared counter also protects local Vite and individual warm functions.
export const withLimit = minuteLimit(60)

export function minuteLimit(perMinute) {
  const visitors = new Map()
  let minute
  return (handler) => function limited(req, res) {
    const started = Date.now()
    const now = Math.floor(started / 60000)
    if (minute !== now) {
      minute = now
      visitors.clear()
    }
    // Only trust the platform's client IP when running behind Vercel.
    const ip = process.env.VERCEL === '1' ? req.headers['x-real-ip'] : req.socket.remoteAddress
    const count = visitors.get(ip) ?? 0
    if (count >= perMinute) {
      res.setHeader('Cache-Control', 'no-store')
      res.setHeader('Retry-After', String(60 - (Math.floor(started / 1000) % 60)))
      return res.writeHead(429).end()
    }
    visitors.set(ip, count + 1)
    return handler(req, res, started)
  }
}
