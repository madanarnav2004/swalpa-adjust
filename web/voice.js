import mumbles from './audio/levels.json' with { type: 'json' }
import takes from './audio/driver-levels.json' with { type: 'json' }

const clips = [
  new URL('./audio/driver-1.mp3', import.meta.url),
  new URL('./audio/driver-2.mp3', import.meta.url),
  new URL('./audio/driver-3.mp3', import.meta.url),
]

const urlFor = (chapter, index) =>
  '/api/speak?chapter=' + encodeURIComponent(chapter.id) + '&question=' + (index + 1)

// Measure 40 ms windows once at decode time, including the pauses between words.
// The render loop only interpolates two samples using the audio clock.
function loudness(buffer) {
  const samples = buffer.getChannelData(0)
  const size = Math.round(buffer.sampleRate / 25)
  const levels = new Float32Array(Math.ceil(samples.length / size))
  let peak = 0
  for (let i = 0; i < levels.length; i++) {
    let sum = 0
    const stop = Math.min((i + 1) * size, samples.length)
    for (let j = i * size; j < stop; j++) sum += samples[j] * samples[j]
    levels[i] = Math.sqrt(sum / size)
    peak = Math.max(peak, levels[i])
  }
  if (peak < 0.002) throw new Error('Silent recording')
  return levels.map((n) => Math.min(1, (n / peak) * 1.35))
}

function prepare() {
  if (typeof window === 'undefined') return
  const Context = window.AudioContext || window.webkitAudioContext
  if (!Context) return
  try {
    const context = new Context({ latencyHint: 'interactive' })
    // Resume inside the tap itself. The next line may start after a scene wipe.
    let resume
    document.addEventListener(
      'click',
      () => {
        if (context.state !== 'running') resume = context.resume().catch(() => {})
      },
      { capture: true },
    )

    async function decode(url, levels) {
      const controller = new AbortController()
      const timeout = setTimeout(() => controller.abort(), 2400)
      try {
        const response = await fetch(url, { signal: controller.signal })
        if (!response.ok) return null
        const buffer = await context.decodeAudioData(await response.arrayBuffer())
        return { buffer, levels: levels || loudness(buffer) }
      } catch {
        return null
      } finally {
        clearTimeout(timeout)
      }
    }

    const fallback = clips.map((url, i) => decode(url, mumbles[i]))
    const voices = new Map()
    function load(url) {
      if (!voices.has(url)) {
        voices.set(
          url,
          decode(url).then((take) => {
            if (!take) voices.delete(url) // Allow a later replay to recover.
            return take
          }),
        )
      }
      return voices.get(url)
    }
    return { context, fallback, load, ready: () => resume }
  } catch {
    // Older browsers can still use the built-in media player.
  }
}
const audio = prepare()

export function speak(chapter, question) {
  const slot = chapter.moments.indexOf(question)
  const url = urlFor(chapter, slot)
  let resolve, source, started, levels, media, timer
  let stopped = false
  const finished = new Promise((done) => {
    resolve = done
  })

  function finish(reason) {
    if (stopped) return
    stopped = true
    clearTimeout(timer)
    if (source) {
      source.onended = null
      if (reason !== 'ended') source.stop()
      source.disconnect()
    }
    if (media) {
      media.onerror = media.onended = media.onplaying = null
      media.pause()
    }
    resolve(reason)
  }

  // Without Web Audio use the measured tracks for the saved takes.
  function playMedia(mumble = false) {
    if (stopped) return
    if (typeof Audio === 'undefined') return finish('failed')
    const player = (media = new Audio())
    levels = mumble ? mumbles[slot] : takes[slot]
    function failed(error) {
      if (stopped || player !== media) return
      clearTimeout(timer)
      player.onerror = player.onended = player.onplaying = null
      player.pause()
      if (error?.name === 'NotAllowedError') finish('blocked')
      else if (mumble) finish('failed')
      else playMedia(true)
    }
    player.onended = () => finish('ended')
    player.onerror = failed
    player.onplaying = () => clearTimeout(timer)
    timer = setTimeout(failed, 2400)
    player.src = mumble ? clips[slot].href : url
    player.play().catch(failed)
  }

  async function start() {
    if (!audio) return playMedia()
    const { context, load, fallback } = audio
    const current = load(url)
    // Warm the two other short answers even if autoplay needs a tap.
    if (slot === 0) chapter.moments.slice(1).forEach((_, i) => load(urlFor(chapter, i + 1)))
    await audio.ready()
    if (context.state !== 'running') return finish('blocked')
    const take = (await current) || (await fallback[slot])
    if (stopped) return
    if (!take) return playMedia(true)
    if (context.state !== 'running') return finish('blocked')
    levels = take.levels
    const node = context.createBufferSource()
    node.buffer = take.buffer
    node.connect(context.destination)
    node.onended = () => finish('ended')
    started = context.currentTime
    node.start(started)
    source = node
  }
  start().catch(() => playMedia(true))

  return {
    finished,
    pause() {
      finish('cancelled')
    },
    mouth() {
      if (stopped || !levels) return 0
      const seconds = source ? audio.context.currentTime - started : media?.currentTime
      if (!seconds) return 0
      const progress = seconds * 25
      const i = Math.floor(progress)
      const a = levels[i] || 0
      const b = levels[i + 1] || 0
      return a + (b - a) * (progress - i)
    },
  }
}

export async function hear(chapter, question) {
  return null
}

export async function improvise(chapter, question, said) {
  return question.english
}
