import levels from './audio/levels.json' with { type: 'json' }
const clips = [
  new URL('./audio/driver-1.mp3', import.meta.url),
  new URL('./audio/driver-2.mp3', import.meta.url),
  new URL('./audio/driver-3.mp3', import.meta.url),
]
let player

// A user gesture may be required on mobile. The speech bubble doubles as replay.
export function speak(chapter, question) {
  player ??= new Audio()
  player.pause()
  const slot = chapter.moments.indexOf(question)
  player.src = clips[slot]
  player.play().catch(() => {}) // Autoplay denial must never block the tap game.
  return {
    pause: () => player.pause(),
    mouth() {
      if (player.paused) return 0
      const progress = player.currentTime * 25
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
