import { sampleRate, synthesize } from '../audio/foley.js'

// Two bars of tamate for the street, written and played in code like the rest
// of the effects. A low drum, a slap, a rim and a short reed tune on top.
export const loopSeconds = (8 * 60) / 130

export function tamate() {
  const step = loopSeconds / 32
  const out = new Float32Array(Math.round(loopSeconds * sampleRate))
  let seed = 911
  const random = () => (seed = (seed * 16807) % 2147483647) / 1073741823 - 1
  function add(at, seconds, wave) {
    const start = Math.round(at * step * sampleRate)
    const n = Math.round(seconds * sampleRate)
    for (let i = 0; i < n; i++) out[(start + i) % out.length] += wave(i / sampleRate, i / n)
  }
  const low = (at, v = 1) =>
    add(
      at,
      0.24,
      (t, p) =>
        v * 0.52 * Math.sin(2 * Math.PI * (62 * t + 5.4 * (1 - Math.exp(-t * 26)))) * (1 - p) ** 2,
    )
  const slap = (at, v = 1) =>
    add(
      at,
      0.1,
      (t, p) => v * (0.22 * random() + 0.2 * Math.sin(2 * Math.PI * 318 * t)) * (1 - p) ** 3,
    )
  const rim = (at, v = 1) =>
    add(
      at,
      0.045,
      (t, p) => v * 0.15 * (random() + Math.sin(2 * Math.PI * 1240 * t)) * (1 - p) ** 2,
    )
  for (const bar of [0, 16]) {
    for (const at of [0, 3, 6, 8, 11, 14]) low(bar + at, at % 8 ? 0.78 : 1)
    for (const at of [4, 7, 12, 15]) slap(bar + at)
    for (const at of [2, 5, 9, 10, 13]) rim(bar + at)
  }
  for (const at of [28, 29, 30, 31]) slap(at, 0.72)
  const scale = [392, 440, 493.9, 587.3, 659.3, 784]
  const tune = [
    [0, 3, 3],
    [3, 4, 1],
    [4, 3, 2],
    [6, 2, 2],
    [8, 3, 3],
    [11, 1, 1],
    [12, 0, 4],
    [16, 3, 3],
    [19, 4, 1],
    [20, 5, 2],
    [22, 4, 2],
    [24, 3, 2],
    [26, 2, 2],
    [28, 3, 4],
  ]
  for (const [at, note, beats] of tune) {
    const hz = scale[note]
    add(at, beats * step * 0.94, (t, p) => {
      const phase = 2 * Math.PI * hz * t + 0.32 * Math.sin(2 * Math.PI * 6 * t)
      const reed = Math.sin(phase) + 0.62 * Math.sin(2 * phase) + 0.44 * Math.sin(3 * phase)
      return 0.075 * reed * Math.min(1, t * 60) * Math.min(1, (1 - p) * 7)
    })
  }
  let peak = 0
  for (const v of out) peak = Math.max(peak, Math.abs(v))
  return out.map((v) => (v * 0.72) / peak)
}

// [seconds, sample, speed, gain]. The film is one clock, so is the sound.
export const cues = [
  [0.25, 'thud', 1.3, 0.6],
  [0.45, 'thud', 1.42, 0.6],
  [0.65, 'thud', 1.36, 0.6],
  [0.85, 'thud', 1.5, 0.6],
  [1.15, 'horn', 1.05, 0.62],
  [1.4, 'motor', 1, 0.9],
  [2.35, 'launch', 0.8, 0.7],
  [4.1, 'swish', 0.6, 0.7],
  [5.5, 'tick', 1, 0.7],
  [5.8, 'tick', 1.1, 0.7],
  [6.1, 'tick', 1.2, 0.7],
  [6.4, 'tick', 1.3, 0.7],
  [6.7, 'coin', 0.9, 0.7],
  [7.5, 'launch', 0.55, 0.6],
  [8.1, 'swish', 0.9, 0.7],
  [8.7, 'swish', 1, 0.7],
  [9.3, 'swish', 1.1, 0.7],
  [10.2, 'crowd', 1, 0.8],
  [11, 'thud', 0.8, 1],
  [11.05, 'confetti', 1, 0.9],
  [13.5, 'confetti', 1.1, 0.6],
  [16, 'confetti', 0.95, 0.6],
  [18.5, 'zip', 0.8, 1],
  [19.15, 'thud', 0.6, 0.9],
  [19.4, 'thud', 0.62, 0.9],
  [19.65, 'thud', 0.6, 0.9],
  [20.4, 'clink', 0.7, 1],
  [21.2, 'cricket', 1, 1],
]
export const music = [11.1, 18.5]

export function score(context) {
  if (!context) return { at() {}, hush() {}, stop() {} }
  const playing = new Set()
  let next = 0,
    band
  function play(pcm, speed, volume, loop) {
    const buffer = context.createBuffer(1, pcm.length, sampleRate)
    buffer.getChannelData(0).set(pcm)
    const node = context.createBufferSource()
    const gain = context.createGain()
    node.buffer = buffer
    node.playbackRate.value = speed
    node.loop = !!loop
    gain.gain.value = volume
    node.connect(gain).connect(context.destination)
    node.onended = () => playing.delete(node)
    node.start()
    playing.add(node)
    return node
  }
  let drums
  function hush() {
    band?.stop()
    band = null
  }
  return {
    at(t) {
      const audible = context.state === 'running'
      while (next < cues.length && cues[next][0] <= t) {
        const [when, name, speed, volume] = cues[next++]
        if (audible && t - when < 0.4) play(synthesize(name), speed, volume)
      }
      const dancing = audible && t >= music[0] && t < music[1]
      if (dancing && !band) band = play((drums ??= tamate()), 1, 0.62, true)
      if (!dancing) hush()
    },
    hush,
    stop() {
      next = cues.length
      for (const node of playing) node.stop()
      playing.clear()
      band = null
    },
  }
}
