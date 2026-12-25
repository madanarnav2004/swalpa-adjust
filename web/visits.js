import { inject, pageview } from '@vercel/analytics'

// Three actual screens, tracked manually. Never pass the location query,
// input fields, transcript, report contents or visitor identifiers.
const paths = { entry: '/', auto: '/auto', report: '/auto/report' }

export function cleanView(event) {
  if (event.type !== 'pageview') return null
  const url = new URL(event.url, location.origin)
  if (!Object.values(paths).includes(url.pathname)) return null
  return { type: 'pageview', url: location.origin + url.pathname }
}

export function visits() {
  if (
    !import.meta.env?.PROD ||
    location.hostname === 'localhost' ||
    location.hostname === '127.0.0.1'
  )
    return () => {}
  try {
    inject({ mode: 'production', disableAutoTrack: true, beforeSend: cleanView })
  } catch {
    return () => {}
  }
  return (screen) => {
    try {
      const path = paths[screen]
      if (!path) return
      pageview({ route: path, path })
    } catch {
      /* An analytics blocker must never delay play. */
    }
  }
}
