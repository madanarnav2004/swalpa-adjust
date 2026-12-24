import levels from './audio/levels.json' with { type: 'json' }

const clips = [
  new URL('./audio/driver-1.mp3', import.meta.url),
  new URL('./audio/driver-2.mp3', import.meta.url),
  new URL('./audio/driver-3.mp3', import.meta.url),
]

// Decode the short recordings once, alongside the scene. No media fetch on replay.
function prepare() {
  if (typeof window === 'undefined' || !window.AudioContext) return
  try {
    const context = new window.AudioContext({ latencyHint: 'interactive' })
    const buffers = clips.map(async (url) => {
      try {
        const data = await (await fetch(url)).arrayBuffer()
        return await context.decodeAudioData(data)
      } catch {
        return null
      }
    })
    // The next question appears after the wipe, outside iOS's user gesture.
    let resume
    document.addEventListener(
      'click',
      () => {
        if (context.state !== 'running') resume = context.resume().catch(() => {})
      },
      { capture: true },
    )
    return { context, buffers, ready: () => resume }
  } catch {
    // Older browsers can still use the built-in media player.
  }
}
const audio = prepare()
let player

export function speak(chapter, question) {
  const slot = chapter.moments.indexOf(question)
  let stopped = false,
    source,
    started,
    media
  function fallback() {
    if (stopped) return
    media = player ??= new Audio()
    if (media.src !== clips[slot].href) media.src = clips[slot].href
    else media.currentTime = 0
    media.play().catch(() => {})
  }
  if (!audio) fallback()
  else {
    const { context, buffers } = audio
    // Never queue a blocked greeting to start on an unrelated tap later.
    Promise.all([buffers[slot], audio.ready()])
      .then(([buffer]) => {
        if (stopped || context.state !== 'running') return
        if (!buffer) return fallback()
        const node = context.createBufferSource()
        node.buffer = buffer
        node.connect(context.destination)
        started = context.currentTime
        node.start(started)
        source = node
      })
      .catch(fallback)
  }
  return {
    pause() {
      if (stopped) return
      stopped = true
      source?.stop()
      media?.pause()
    },
    mouth() {
      if (stopped) return 0
      const seconds = source ? audio.context.currentTime - started : media?.currentTime
      if (!seconds) return 0
      const progress = seconds * 25
      const sample = Math.floor(progress)
      const a = levels[slot][sample] || 0
      const b = levels[slot][sample + 1] || 0
      return a + (b - a) * (progress - sample)
    },
  }
}

export async function hear(chapter, question) {
  return null
}

export async function improvise(chapter, question, said) {
  return question.english
}
