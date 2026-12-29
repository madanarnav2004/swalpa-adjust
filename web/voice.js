import book from '../content/book.json' with { type: 'json' }
import { reactionTrack } from './audio/reactions.js'
import { chapterScenes } from './engine.js'
import { validReply, autoScenes } from './live.js'
import mumbles from './audio/levels.json' with { type: 'json' }
import takes from './audio/cast-levels.json' with { type: 'json' }

const bookAuto = book.chapters.find((c) => c.id === 'auto')
const clips = [
  new URL('./audio/driver-1.mp3', import.meta.url),
  new URL('./audio/driver-2.mp3', import.meta.url),
  new URL('./audio/driver-3.mp3', import.meta.url),
]

const urlFor = (chapter, index) =>
  '/api/speak?chapter=' + encodeURIComponent(chapter.id) + '&question=' + (index + 1)

// A permission sheet, decoder or stalled response body may ignore abort.
// Release the caller on time as well as cancelling work where possible.
export async function within(ms, parent, run) {
  if (parent?.aborted) return null
  const controller = new AbortController()
  const cancel = () => controller.abort()
  const stopped = new Promise((resolve) => {
    controller.signal.addEventListener('abort', () => resolve(null), { once: true })
  })
  parent?.addEventListener('abort', cancel, { once: true })
  const timer = setTimeout(cancel, ms)
  try {
    return await Promise.race([run(controller.signal), stopped])
  } catch {
    return null
  } finally {
    clearTimeout(timer)
    parent?.removeEventListener('abort', cancel)
  }
}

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

    function decode(url, levels) {
      return within(2400, null, async (signal) => {
        const response = await fetch(url, { signal })
        if (!response.ok) return null
        const buffer = await context.decodeAudioData(await response.arrayBuffer())
        return { buffer, levels: levels || loudness(buffer) }
      })
    }

    const decoded = []
    const fallback = (i) => (decoded[i] ??= decode(clips[i], mumbles[i]))
    const voices = new Map()
    function load(url) {
      if (!voices.has(url)) {
        if (navigator.onLine === false) return null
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

export const soundContext = () => audio?.context
export function reactionSound(command, ensemble) {
  return reactionTrack(audio?.context, command, ensemble)
}

// Resume the shared context on the button tap, before waiting for the MP3.
export function playReply(chapter, number, signal) {
  const url = '/api/line?chapter=' + encodeURIComponent(chapter) + '&question=' + number
  return within(12000, signal, async (request) => {
    if (!audio) {
      const media = new Audio(url)
      request.addEventListener('abort', () => media.pause(), { once: true })
      return new Promise((resolve) => {
        media.onended = () => resolve('ended')
        media.onerror = () => resolve(null)
        media.play().catch(() => resolve(null))
      })
    }
    const response = await fetch(url, { signal: request })
    if (response.status === 429) return 'limited'
    if (!response.ok) return null
    const buffer = await audio.context.decodeAudioData(await response.arrayBuffer())
    await audio.ready()
    if (request.aborted || audio.context.state !== 'running') return null
    return new Promise((resolve) => {
      const source = audio.context.createBufferSource()
      source.buffer = buffer
      source.connect(audio.context.destination)
      source.onended = () => {
        source.disconnect()
        resolve('ended')
      }
      request.addEventListener('abort', () => source.stop(), { once: true })
      source.start()
    })
  })
}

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
    levels = mumble ? mumbles[slot] : takes[chapter.id]?.[slot]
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
    player.onplaying = () => {
      clearTimeout(timer)
      timer = setTimeout(() => finish('failed'), 8000)
    }
    timer = setTimeout(failed, 2400)
    player.src = mumble ? clips[slot].href : url
    player.play().catch(failed)
  }

  async function start() {
    if (!audio) return playMedia(typeof navigator !== 'undefined' && navigator.onLine === false)
    const { context, load, fallback } = audio
    const current = load(url)
    // Warm the two other short answers even if autoplay needs a tap.
    if (slot === 0) chapter.moments.slice(1).forEach((_, i) => load(urlFor(chapter, i + 1)))
    await within(1500, null, () => audio.ready())
    if (stopped) return
    if (context.state !== 'running') return finish('blocked')
    const take = (await current) || (await fallback(slot))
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
    timer = setTimeout(() => finish('failed'), 8000)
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

// People pause inside a sentence they are still learning. Wait longer than a
// breath before ending the turn, and time the limit from the first word.
const pause = 1400
const longest = 8000

// The analyser never leaves the browser. MediaRecorder supplies a single native
// file on stop, including the container metadata Safari writes at the end.
function recordClip(stream, context, { signal, state, meter }) {
  const recorder = new MediaRecorder(stream)
  const samples = new Float32Array(2048)
  let input, analyser
  // Some phones won't restart Web Audio while the mic opens. The recorder still
  // works without it, so a missing level meter must not cost the player a turn.
  if (context.state === 'running') {
    try {
      input = context.createMediaStreamSource(stream)
      analyser = context.createAnalyser()
      analyser.fftSize = samples.length
      input.connect(analyser)
    } catch {
      analyser = null
    }
  }
  const chunks = []
  let heard = false
  let measured = false
  let finished = false
  let interval, deadline, quietTimer, flushTimer, fail
  let background,
    opening,
    quietest = Infinity,
    loudFrames = 0
  const initial = []
  const recent = []
  function clearTimers() {
    clearInterval(interval)
    clearTimeout(deadline)
    clearTimeout(quietTimer)
  }
  function stop() {
    if (flushTimer) return
    clearTimers()
    // Safari may delay the final chunk. A missing stop event must not keep
    // the microphone open indefinitely.
    flushTimer = setTimeout(fail, 1000)
    try {
      if (recorder.state !== 'inactive') recorder.stop()
    } catch {
      fail()
    }
  }
  function cancel() {
    stop()
    fail()
  }

  function sample() {
    analyser.getFloatTimeDomainData(samples)
    let power = 0
    for (let i = 0; i < samples.length; i++) power += samples[i] ** 2
    const rms = Math.sqrt(power / samples.length)

    if (rms > 0) measured = true

    // Smooth three frames so one empty reading can't pass for a quiet room.
    recent.push(rms)
    if (recent.length > 3) recent.shift()
    if (recent.length === 3) quietest = Math.min(quietest, [...recent].sort((a, b) => a - b)[1])

    // Record from the first frame. Use the median of the first 200 ms so a
    // startup click or an empty analyser frame cannot set the noise floor.
    if (background === undefined) {
      initial.push(rms)
      if (initial.length < 5) return
      background = opening = initial.sort((a, b) => a - b)[2]
    }
    // People often talk while the mic is still opening. A clear drop from those
    // first frames means they were speech, not the room, so count that answer.
    if (!heard && opening > quietest * 3 + 0.01) {
      background = quietest
      speaking()
    }

    // Follow gradual changes in traffic without training on the answer.
    // A small absolute margin keeps tiny fluctuations in quiet rooms out.
    const threshold = background * 1.5 + 0.003
    meter(Math.min(1, Math.max(0, rms - threshold) * 10))
    if (rms <= threshold) {
      // The end of a word is softer than its start. Once someone is talking,
      // a fading syllable keeps the turn open and is not mistaken for the room.
      if (heard && rms > background * 1.3 + 0.002) {
        if (++loudFrames >= 2) speaking()
        return
      }
      background += (rms - background) * 0.12
      loudFrames = 0
      return
    }
    // Require two consecutive frames so a lone bump won't start or prolong a turn.
    loudFrames++
    if (loudFrames < 2) return
    speaking()
  }
  function speaking() {
    if (!heard) {
      heard = true
      clearTimeout(deadline)
      deadline = setTimeout(stop, longest)
    }
    clearTimeout(quietTimer)
    quietTimer = setTimeout(stop, pause)
  }
  return new Promise((resolve, reject) => {
    fail = () => reject(new Error('Recording interrupted'))
    recorder.ondataavailable = (event) => {
      if (event.data?.size) chunks.push(event.data)
    }
    recorder.onerror = fail
    recorder.onstop = () => {
      if (signal.aborted || !stream.active || !chunks.length) return fail()
      const type = chunks[0].type || recorder.mimeType
      // Only call it silence when we could measure the room and nobody spoke.
      // A tap on the mic to finish means they did.
      resolve(heard || finished || !measured ? new Blob(chunks, { type }) : null)
    }
    recorder.start()
    signal.addEventListener('abort', cancel, { once: true })
    deadline = setTimeout(stop, longest)
    quietTimer = setTimeout(stop, 5000)
    if (analyser) interval = setInterval(sample, 40)
    state('listening', () => {
      finished = true
      stop()
    })
  }).finally(() => {
    clearTimers()
    clearTimeout(flushTimer)
    recorder.onstop = recorder.onerror = recorder.ondataavailable = null
    signal.removeEventListener('abort', cancel)
    input?.disconnect()
    analyser?.disconnect()
    meter(0)
  })
}

// null means unavailable or cancelled. Only genuine silence earns the silent gag.
export function hear(chapter, question, options) {
  const number = chapter.moments.indexOf(question) + 1
  return listen(
    '/api/hear?chapter=' + encodeURIComponent(chapter.id) + '&question=' + number,
    options,
  )
}
export function find(options) {
  return listen('/api/find', options)
}
export function canRecord() {
  return !!(audio && navigator.mediaDevices?.getUserMedia && window.MediaRecorder)
}
async function listen(
  url,
  {
    signal = new AbortController().signal,
    state = () => {},
    meter = () => {},
    onLimit,
    onUnavailable,
  } = {},
) {
  if (signal.aborted) return null
  if (!canRecord()) {
    onUnavailable?.()
    return null
  }
  let stream, clip
  const release = (source) => source?.getTracks().forEach((track) => track.stop())
  try {
    state('permission')
    stream = await within(8000, signal, async (waiting) => {
      const source = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      })
      // The user can approve a system prompt after leaving this question.
      if (waiting.aborted) release(source)
      return source
    })
    if (signal.aborted) return null
    if (!stream) {
      onUnavailable?.()
      return null
    }
    if (audio.context.state !== 'running') await within(1500, signal, () => audio.context.resume())
    if (signal.aborted) return null
    clip = await recordClip(stream, audio.context, { signal, state, meter })
  } catch {
    return null
  } finally {
    release(stream)
  }
  if (signal.aborted) return null
  if (!clip) return ''
  state('processing')
  return within(9000, signal, async (request) => {
    const response = await fetch(url, {
      method: 'POST',
      body: clip,
      signal: request,
    })
    if (response.status === 429 && !request.aborted) onLimit?.()
    if (!response.ok) return null
    const { transcript } = await response.json()
    return typeof transcript === 'string' ? transcript.trim() : null
  })
}

async function liveOutcome(chapter, question, said, signal, onLimit) {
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
  if (response.status === 429 && !signal.aborted) onLimit?.()
  if (!response.ok) return null
  const result = await response.json()
  if (!validReply(result)) return null
  if (result.meant !== 'other') return question[result.meant]

  const { gag, headline, punchline, mark } = result
  const scene = chapterScenes(chapter).find((item) => item.gag === gag)
  // Hand-made reactions keep their meter cues. A guest reaction cuts to
  // the set it was staged on only when it needs the driver's auto.
  const custom = Object.prototype.hasOwnProperty.call(autoScenes, gag)
  const fare = custom ? chapterScenes(bookAuto).find((item) => item.gag === gag)?.fare : scene?.fare
  return { gag, headline, punchline, mark, fare, live: true }
}

// null means there is no reply to play. Ask again rather than act out a line
// the player never said.
export function improvise(chapter, question, said, signal, onLimit) {
  return within(6000, signal, (request) => liveOutcome(chapter, question, said, request, onLimit))
}
