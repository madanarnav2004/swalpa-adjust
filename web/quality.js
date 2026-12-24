// Use device hints only for the starting budget. Real frame times decide further reductions.
export function quality(device, params) {
  const low =
    device.deviceMemory <= 4 || device.hardwareConcurrency <= 4 || params.get('perf') === 'low'
  return {
    low,
    stills: params.has('lite') || device.deviceMemory <= 1 || !!device.connection?.saveData,
  }
}

export function pixelRatio(w, h, dpr, low) {
  // Cap expensive high-DPI drawing buffers independently of the HTML text and controls.
  const pixels = low ? 420000 : 1450000
  return Math.min(dpr, low ? 1 : 1.8, Math.sqrt(pixels / (w * h)))
}
