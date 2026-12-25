// Use device hints only for the starting budget. Real frame times decide further reductions.
export function quality(device, params, entry) {
  const link = device.connection
  // Safari doesn't always report a connection type. The initial module
  // gives a same-origin sample, without fetching a speed-test resource.
  const duration = entry?.responseEnd - entry?.responseStart
  const slow =
    (link?.downlink > 0 && link.downlink <= 2.5) ||
    ['slow-2g', '2g', '3g'].includes(link?.effectiveType) ||
    (duration > 300 && entry.encodedBodySize > 0 && (entry.encodedBodySize * 8) / duration < 2500)
  const low =
    device.deviceMemory <= 4 || device.hardwareConcurrency <= 4 || params.get('perf') === 'low'
  return {
    low,
    stills: params.has('lite') || device.deviceMemory <= 1 || !!link?.saveData || slow,
  }
}

export function pixelRatio(w, h, dpr, low) {
  // Cap expensive high-DPI drawing buffers independently of the HTML text and controls.
  const pixels = low ? 420000 : 1450000
  return Math.min(dpr, low ? 1 : 1.8, Math.sqrt(pixels / (w * h)))
}
