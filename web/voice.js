import { chapterScenes } from './engine.js'
import { validReply } from './live.js'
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

// The analyser never leaves the browser. MediaRecorder supplies a single native
// file on stop, including the container metadata Safari writes at the end.
function recordClip(stream, context, { signal, state, meter }) {
  const recorder = new MediaRecorder(stream)
  const input = context.createMediaStreamSource(stream)
  const analyser = context.createAnalyser()
  analyser.fftSize = 2048
  input.connect(analyser)
  const samples = new Float32Array(analyser.fftSize)
  const chunks = []
  let heard = false
  let interval, deadline, quietTimer
  let background,
    loudFrames = 0
  const initial = []
  function clearTimers() {
    clearInterval(interval)
    clearTimeout(deadline)
    clearTimeout(quietTimer)
  }
  function stop() {
    clearTimers()
    if (recorder.state !== 'inactive') recorder.stop()
  }

  function sample() {
    analyser.getFloatTimeDomainData(samples)
    let power = 0
    for (let i = 0; i < samples.length; i++) power += samples[i] ** 2
    const rms = Math.sqrt(power / samples.length)

    // Record from the first frame. Use the median of the first 200 ms so a
    // startup click or an empty analyser frame cannot set the noise floor.
    if (background === undefined) {
      initial.push(rms)
      if (initial.length < 5) return
      background = initial.sort((a, b) => a - b)[2]
    }

    // Follow gradual changes in traffic without training on the answer.
    // A small absolute margin keeps tiny fluctuations in quiet rooms out.
    const threshold = background * 1.5 + 0.003
    meter(Math.min(1, Math.max(0, rms - threshold) * 10))
    if (rms <= threshold) {
      background += (rms - background) * 0.12
      loudFrames = 0
      return
    }
    // Require two consecutive frames so a lone bump won't start or prolong a turn.
    loudFrames++
    if (loudFrames < 2) return
    heard = true
    clearTimeout(quietTimer)
    quietTimer = setTimeout(stop, 800)
  }
  return new Promise((resolve, reject) => {
    recorder.ondataavailable = (event) => {
      if (event.data.size) chunks.push(event.data)
    }
    recorder.onerror = () => reject(new Error('Recording failed'))
    recorder.onstop = () => {
      if (!stream.active || (heard && !chunks.length))
        return reject(new Error('Recording interrupted'))
      const type = chunks[0].type || recorder.mimeType
      resolve(heard ? new Blob(chunks, { type }) : null)
    }
    recorder.start()
    signal.addEventListener('abort', stop, { once: true })
    deadline = setTimeout(stop, 8000)
    quietTimer = setTimeout(stop, 5000)
    interval = setInterval(sample, 40)
    state('listening', stop)
  }).finally(() => {
    clearTimers()
    signal.removeEventListener('abort', stop)
    input.disconnect()
    analyser.disconnect()
    meter(0)
  })
}

// null means unavailable or cancelled. Only genuine silence earns the silent gag.
export async function hear(
  chapter,
  question,
  { signal = new AbortController().signal, state = () => {}, meter = () => {} } = {},
) {
  if (!audio || !navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return null
  let stream, clip
  const release = () => stream?.getTracks().forEach((track) => track.stop())
  try {
    state('permission')
    stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    })
    if (signal.aborted) return null
    signal.addEventListener('abort', release, { once: true })
    if (audio.context.state !== 'running') await audio.context.resume()
    if (signal.aborted) return null
    clip = await recordClip(stream, audio.context, { signal, state, meter })
  } catch {
    return null
  } finally {
    signal.removeEventListener('abort', release)
    release()
  }
  if (signal.aborted) return null
  if (!clip) return ''
  state('processing')
  const request = new AbortController()
  const cancel = () => request.abort()
  signal.addEventListener('abort', cancel, { once: true })
  const timeout = setTimeout(cancel, 14000)
  try {
    const number = chapter.moments.indexOf(question) + 1
    const response = await fetch(
      '/api/hear?chapter=' + encodeURIComponent(chapter.id) + '&question=' + number,
      {
        method: 'POST',
        body: clip,
        signal: request.signal,
      },
    )
    if (!response.ok) return null
    const { transcript } = await response.json()
    return typeof transcript === 'string' ? transcript.trim() : null
  } catch {
    return null
  } finally {
    clearTimeout(timeout)
    signal.removeEventListener('abort', cancel)
  }
}

async function liveOutcome(chapter, question, said, signal) {
  const response = await fetch('/api/reply', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chapter: chapter.id,
      question: chapter.moments.indexOf(question) + 1,
      said,
    }),
    signal,
  })
  if (!response.ok) return question.english
  const result = await response.json()
  if (!validReply(result)) return question.english
  if (result.meant !== 'other') return question[result.meant]

  const { gag, headline, punchline, mark } = result
  const scene = chapterScenes(chapter).find((item) => item.gag === gag)
  if (!scene) return question.english
  return { gag, headline, punchline, mark, fare: scene.fare }
}

export async function improvise(chapter, question, said, signal) {
  if (signal?.aborted) return question.english
  const controller = new AbortController()
  const cancel = () => controller.abort()
  signal?.addEventListener('abort', cancel, { once: true })
  // Bound both the initial fetch and reading the response body, even on browsers
  // which don't promptly reject a read after we abort the connection.
  const stopped = new Promise((resolve) => {
    controller.signal.addEventListener('abort', () => resolve(question.english), { once: true })
  })
  const timeout = setTimeout(cancel, 6000)
  try {
    return await Promise.race([liveOutcome(chapter, question, said, controller.signal), stopped])
  } catch {
    return question.english
  } finally {
    clearTimeout(timeout)
    signal?.removeEventListener('abort', cancel)
  }
}
