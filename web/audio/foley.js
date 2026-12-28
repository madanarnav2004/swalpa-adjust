// Original mono effects. Mix just the short samples needed for this reaction,
// at speech bandwidth, so Lite and offline play don't need another download.
export const sampleRate = 24000
const tau = 2 * Math.PI

export function synthesize(name) {
  // A repeatable noise source keeps the levels stable on replay.
  let seed = 613
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const layers = []
  function layer(at, length, volume, wave, attack = 0.001, decay = 5) {
    layers.push({ at, length, volume, wave, attack, decay })
  }
  function tone(at, length, volume, hz, end = hz, attack, decay) {
    layer(
      at,
      length,
      volume,
      (t, p) => Math.sin(tau * t * (hz + ((end - hz) * p) / 2)),
      attack,
      decay,
    )
  }
  // Two one-pole filters give each burst a different texture, from cloth to steel.
  function noise(at, length, volume, low, high, attack, decay) {
    let slow = 0,
      fast = 0
    const a = 1 - Math.exp((-tau * low) / sampleRate)
    const b = 1 - Math.exp((-tau * high) / sampleRate)
    layer(
      at,
      length,
      volume,
      () => {
        const x = 2 * random() - 1
        slow += a * (x - slow)
        fast += b * (x - fast)
        return fast - slow
      },
      attack,
      decay,
    )
  }
  function knock(at, v, hz) {
    tone(at, 0.128, v, hz, hz * 0.42)
    tone(at, 0.054, v * 0.36, hz * 2.81)
    noise(at, 0.083, v * 1.5, 155, 4060)
  }
  function metal(at, v, hz) {
    // Inharmonic modes and a second, much shorter rim strike.
    noise(at, 0.047, v * 1.8, 1150, 9200)
    tone(at, 0.294, v, hz, hz * 0.997)
    tone(at, 0.19, v * 0.56, hz * 1.565)
    tone(at + 0.006, 0.123, v * 0.43, hz * 2.381)
  }
  switch (name) {
    case 'cups':
      knock(0, 0.23, 252)
      metal(0, 0.25, 826)
      metal(0.024, 0.16, 1492)
      metal(0.086, 0.12, 1126)
      noise(0.016, 0.19, 0.26, 1300, 7410)
      break
    case 'coin':
      metal(0, 0.25, 2561)
      metal(0.052, 0.16, 3226)
      metal(0.111, 0.08, 2407)
      break
    case 'clink':
      metal(0, 0.28, 1182)
      break
    case 'horn':
      // Twin reeds, a sharp attack and the little pitch sag on release.
      for (const hz of [391, 487]) {
        layer(
          0,
          0.202,
          0.16,
          (t, p) => {
            const phase = tau * hz * (t - 0.0018 * p ** 8) + 0.2 * Math.sin(64 * t)
            return Math.sin(phase) + 0.6 * Math.sin(2 * phase) + 0.42 * Math.sin(3 * phase)
          },
          0.014,
          0.72,
        )
      }
      noise(0, 0.065, 0.23, 680, 5500)
      break
    case 'motor':
      // Accelerating single-cylinder exhaust pulses, then a receding engine.
      layer(
        0,
        0.85,
        0.34,
        (t, p) => {
          const fire = tau * (23 * t + 31 * t * t - 10 * t ** 3) + 0.13 * Math.sin(87 * t)
          const pulse = (1 + Math.cos(fire)) ** 2 / 4
          return (
            pulse * (Math.sin(5 * fire) + 0.66 * Math.sin(9 * fire) + 0.6 * (random() - 0.5)) +
            0.32 * Math.sin(3 * fire)
          )
        },
        0.07,
        1.5,
      )
      noise(0.04, 0.74, 0.32, 76, 1550, 0.165, 2.3)
      break
    case 'brake':
      noise(0, 0.21, 0.43, 950, 5530, 0.012, 2.6)
      tone(0.012, 0.174, 0.15, 1394, 647, 0.026, 2.1)
      knock(0.138, 0.18, 151)
      break
    case 'confetti':
      knock(0, 0.46, 351)
      noise(0, 0.126, 0.68, 620, 8720)
      for (let i = 0; i < 54; i++)
        noise(0.02 + random() * 0.52, 0.013 + random() * 0.025, 0.1 + random() * 0.2, 1860, 9600)
      break
    case 'crowd':
      // Overlapping, wordless gasps with different formants, then scattered claps.
      for (let i = 0; i < 15; i++) {
        const hz = 129 + random() * 187
        const at = i * 0.017
        layer(
          at,
          0.43 + random() * 0.19,
          0.043,
          (t, p) => {
            const phase = tau * hz * (t + 0.32 * t * Math.sin(3 * p))
            return Math.sin(phase) + 0.66 * Math.sin(phase * 3) + 0.29 * Math.sin(phase * 5)
          },
          0.076,
          1.45,
        )
        noise(at, 0.58, 0.085, 432, 2250, 0.094, 2)
        noise(at + random() * 0.4, 0.064, 0.34, 710, 4820)
      }
      break
    case 'cricket':
      // One lonely chirrup, no looping ambience.
      for (let i = 0; i < 4; i++) tone(i * 0.032, 0.026, 0.088, 4110 + 27 * i, 4460, 0.006, 1.6)
      break
    case 'clipper':
      layer(
        0,
        0.398,
        0.196,
        (t, p) => {
          const phase = tau * (122 * t + 151 * t * t) + 0.84 * Math.sin(32 * t)
          return (
            (Math.sin(phase) + 0.48 * Math.sin(3 * phase) + 0.27 * Math.sin(7 * phase)) *
            (1 + 0.4 * Math.cos(tau * 64 * t))
          )
        },
        0.038,
        0.63,
      )
      noise(0.078, 0.28, 0.132, 1806, 7269)
      break
    case 'freeze':
      // Crystals run up the sides, then the lid sets with one sharp crack.
      noise(0, 0.39, 0.44, 1600, 7300, 0.098, 0.7)
      for (let i = 0; i < 10; i++) {
        const at = i * 0.032 + random() * 0.012
        noise(at, 0.027, 0.54, 810, 8750)
        tone(at, 0.076, 0.107, 1400 + i * 249, 1260 + i * 247)
      }
      metal(0.329, 0.246, 1791)
      break
    case 'zip':
      tone(0, 0.397, 0.254, 820, 151, 0.018, 0.99)
      tone(0, 0.397, 0.115, 1622, 397, 0.018, 1.14)
      noise(0, 0.316, 0.45, 615, 6300, 0.122, 1.47)
      break
    case 'moo':
      layer(
        0,
        0.583,
        0.28,
        (t, p) => {
          const phase = tau * (105 * t + 16 * t * Math.sin(4 * p)) + 0.16 * Math.sin(39 * t)
          return (
            Math.sin(phase) +
            0.85 * Math.sin(phase * 2) +
            0.48 * Math.sin(phase * 3) +
            0.25 * Math.sin(phase * 5)
          )
        },
        0.112,
        1.13,
      )
      break
    case 'water':
      noise(0, 0.722, 0.59, 126, 3700, 0.13, 2)
      for (let i = 0; i < 16; i++) {
        const hz = 297 + 989 * random()
        tone(0.04 + random() * 0.57, 0.075, 0.146, hz, hz * 1.91, 0.004)
      }
      break
    case 'swish':
      noise(0, 0.34, 0.53, 129, 1830, 0.138, 1.8)
      noise(0.061, 0.223, 0.24, 1190, 5570, 0.102, 2.4)
      break
    case 'paper':
      for (let i = 0; i < 13; i++)
        noise(i * 0.019, 0.07, 0.25 + 0.105 * random(), 1082, 7000, 0.005)
      break
    case 'launch':
      knock(0, 0.35, 193)
      tone(0, 0.494, 0.2, 370, 2430, 0.032, 2.4)
      noise(0, 0.45, 0.67, 91, 2807, 0.11, 3)
      break
    case 'squeak':
      tone(0, 0.101, 0.201, 529, 1350, 0.023, 1.3)
      tone(0.101, 0.142, 0.153, 1350, 477, 0.009, 2.7)
      break
    case 'shutter':
      knock(0, 0.3, 512)
      noise(0.007, 0.09, 0.33, 967, 7350)
      knock(0.089, 0.29, 265)
      break
    case 'chime':
      tone(0, 0.72, 0.25, 1077, 1077, 0.016)
      tone(0, 0.69, 0.127, 1081, 1081, 0.017)
      tone(0, 0.49, 0.137, 2709, 2709, 0.012)
      break
    case 'buzz':
      for (const hz of [124, 248, 372, 620]) tone(0, 0.265, 0.129, hz, hz * 0.89, 0.016, 1.6)
      break
    case 'step':
      noise(0, 0.137, 0.39, 183, 2872, 0.008)
      knock(0.016, 0.311, 169)
      break
    case 'thud':
      knock(0, 0.52, 145)
      noise(0.007, 0.235, 0.79, 78, 826)
      break
    case 'tick':
      knock(0, 0.23, 1071)
      break
    default:
      throw new Error('Unknown effect ' + name)
  }
  const seconds = Math.max(...layers.map((l) => l.at + l.length))
  const pcm = new Float32Array(Math.ceil(sampleRate * seconds))
  for (const { at, length, volume, wave, attack, decay } of layers) {
    const start = Math.floor(at * sampleRate)
    const size = Math.floor(length * sampleRate)
    for (let i = 0; i < size; i++) {
      const t = i / sampleRate,
        p = i / size
      const envelope = Math.min(1, t / attack, (1 - p) * 12) * Math.exp(-decay * p)
      pcm[start + i] += volume * wave(t, p) * envelope
    }
  }
  for (let i = 0; i < pcm.length; i++) pcm[i] = 0.79 * Math.tanh(pcm[i] * 1.35)
  return pcm
}
