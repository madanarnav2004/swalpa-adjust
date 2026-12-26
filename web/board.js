import { within } from './voice.js'

// Re-encode only the oriented pixels. Never send the source file, its name,
// or its EXIF (including GPS). Keep the long side at or below 2048 pixels,
// enough for the small print on a shop board.
async function resize(file) {
  const url = URL.createObjectURL(file)
  const image = new Image()
  const canvas = document.createElement('canvas')
  try {
    image.src = url
    await image.decode()
    const { naturalWidth: width, naturalHeight: height } = image
    const scale = Math.min(1, 2048 / Math.max(width, height))
    canvas.width = Math.round(width * scale)
    canvas.height = Math.round(height * scale)
    const ctx = canvas.getContext('2d', { alpha: false })
    ctx.fillStyle = 'white'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height)
    const save = (quality) =>
      new Promise((resolve) => canvas.toBlob(resolve, 'image/jpeg', quality))
    const photo = await save(0.9)
    // The server accepts 4 MB. Leaves and gravel can go past that.
    return photo?.size > 3900000 ? await save(0.7) : photo
  } finally {
    URL.revokeObjectURL(url)
    image.removeAttribute('src')
    canvas.width = canvas.height = 0
  }
}

export function readPhoto(file, signal, onPhoto = () => {}) {
  return within(20000, signal, async (timeout) => {
    const photo = await resize(file)
    if (!photo || timeout.aborted) return null
    onPhoto(photo)
    const response = await fetch('/api/board', {
      method: 'POST',
      body: photo,
      signal: timeout,
      cache: 'no-store',
    })
    if (response.status === 429) return { limited: true }
    if (!response.ok) return null
    const result = await response.json()
    return result?.kannada && result.roman && result.says ? result : null
  })
}
