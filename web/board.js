import { within } from './voice.js'

// Re-encode only the oriented pixels. Never send the source file, its name,
// or its EXIF (including GPS). Keep the long side at or below 1600 pixels.
async function resize(file) {
  const url = URL.createObjectURL(file)
  const image = new Image()
  const canvas = document.createElement('canvas')
  try {
    image.src = url
    await image.decode()
    const { naturalWidth: width, naturalHeight: height } = image
    const scale = Math.min(1, 1600 / Math.max(width, height))
    canvas.width = Math.round(width * scale)
    canvas.height = Math.round(height * scale)
    const ctx = canvas.getContext('2d', { alpha: false })
    ctx.fillStyle = 'white'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
    return await new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', 0.9))
  } finally {
    URL.revokeObjectURL(url)
    image.removeAttribute('src')
    canvas.width = canvas.height = 0
  }
}

export function readPhoto(file, signal) {
  return within(20000, signal, async (timeout) => {
    const photo = await resize(file)
    if (!photo || timeout.aborted) return null
    const response = await fetch('/api/board', {
      method: 'POST',
      body: photo,
      signal: timeout,
      cache: 'no-store',
    })
    if (response.status === 429) return { limited: true }
    if (!response.ok) return null
    const result = await response.json()
    return result?.kannada && result.roman && result.english ? result : null
  })
}
