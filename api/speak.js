import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import book from '../content/book.json' with { type: 'json' }
import { withLimit } from './_lib/limit.js'

export default withLimit(speak)

// A recorded take belongs to this exact text, voice and model. A script edit
// must never play the old line, even if its chapter and number are unchanged.
function take(chapter, number) {
  const text = chapter.moments[number - 1].they.kannada
  const body = JSON.stringify({
    model: 'bulbul:v4-flash',
    language_code: 'kn-IN',
    text,
    speaker: chapter.speaker,
    output_audio_codec: 'mp3',
  })
  const version = createHash('sha256').update(body).digest('hex').slice(0, 16)
  return { body, file: chapter.id + '-' + number + '-' + version + '.mp3' }
}

async function recording({ body, file }) {
  // Keep approved takes across regions, cache evictions and deployments.
  try {
    return await readFile(join(process.cwd(), 'content/voices', file))
  } catch (error) {
    if (error.code !== 'ENOENT') throw error
  }

  const key = process.env.SARVAM_API_KEY
  if (!key) throw new Error('Speech unavailable')
  const response = await fetch('https://api.sarvam.ai/text-to-speech', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'api-subscription-key': key },
    body,
    signal: AbortSignal.timeout(5000),
  })
  if (!response.ok) throw new Error('Speech request failed')
  const { audios } = await response.json()
  if (!Array.isArray(audios) || !audios.length || audios.some((s) => typeof s !== 'string'))
    throw new Error('No audio')
  const data = Buffer.concat(audios.map((s) => Buffer.from(s, 'base64')))
  if (
    data.length < 128 ||
    (data.toString('ascii', 0, 3) !== 'ID3' && (data.readUInt16BE(0) & 0xffe0) !== 0xffe0)
  )
    throw new Error('Invalid MP3')
  return data
}

// Only chapters with an assigned speaker can synthesize. The URL cannot
// supply text or a voice, or create extra cache keys with arbitrary parameters.
const lines = new Map()
for (const chapter of book.chapters) {
  if (!chapter.speaker) continue
  chapter.moments.forEach((_, i) => {
    lines.set('?chapter=' + chapter.id + '&question=' + (i + 1), take(chapter, i + 1))
  })
}
const recordings = new Map()

export async function speak(request, response) {
  response.setHeader('Cache-Control', 'no-store')
  if (request.method !== 'GET') {
    response.setHeader('Allow', 'GET')
    response.writeHead(405).end()
    return
  }
  const line = lines.get(new URL(request.url, 'http://localhost').search)
  if (!line) {
    response.writeHead(400).end()
    return
  }
  try {
    // Share concurrent misses. Only the finite set of book lines can enter this map.
    if (!recordings.has(line.file)) recordings.set(line.file, recording(line))
    const audio = await recordings.get(line.file)
    response.setHeader('Content-Type', 'audio/mpeg')
    response.setHeader('Cache-Control', 'public, max-age=0, must-revalidate')
    response.setHeader('Vercel-CDN-Cache-Control', 'public, max-age=31536000')
    response.end(audio)
  } catch {
    recordings.delete(line.file)
    response.writeHead(502).end()
  }
}
