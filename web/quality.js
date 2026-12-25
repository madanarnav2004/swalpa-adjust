// Use device hints only for the starting budget. Real frame times decide further reductions.
export function quality(device, params, entry) {
  const link = device.connection
  // Chrome can start with a conservative downlink estimate even on fast Wi-Fi.
  // Prefer the first real download. A cached script tells us nothing about speed.
  const duration = entry?.responseEnd - entry?.responseStart
  const measured = duration > 0 && entry.encodedBodySize >= 32000 && entry.transferSize !== 0
  const slow =
    ['slow-2g', '2g', '3g'].includes(link?.effectiveType) ||
    (measured
      ? (entry.encodedBodySize * 8) / duration < 2500
      : link?.downlink > 0 && link.downlink <= 2.5)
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
