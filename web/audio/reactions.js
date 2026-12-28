import { built, kind } from '../catalog.js'
import { sampleRate, synthesize } from './foley.js'

// Positions are fractions of the event in the corresponding gag, after the
// listen and take. Each cue is [position, sample, playback rate, gain].
const auto = {
  yes: [
    [0.25, 'confetti'],
    [0.908, 'step', 1.12, 0.65],
  ],
  leave: [
    [0, 'motor'],
    [0.075, 'horn', 1.11, 0.68],
  ],
  reject: [0, 1, 2, 3].map((i) => [0.037 * i, 'brake', 1.17 + i * 0.113, 0.55]),
  drop: [
    [0.08, 'swish', 0.8],
    [0.676, 'coin', 0.89],
    [0.97, 'tick'],
  ],
  rise: [
    [0, 'launch', 1.49, 0.76],
    [0.384, 'coin'],
    [0.56, 'horn', 1.21, 0.62],
    [0.77, 'horn', 0.95, 0.73],
  ],
  app: [
    [0, 'swish'],
    [0.313, 'tick'],
    [0.639, 'buzz'],
  ],
  deal: [
    [0.19, 'swish'],
    [0.29, 'coin'],
    [0.42, 'motor'],
    [0.48, 'thud', 1.28],
  ],
  dance: [
    [0, 'horn', 1.19, 0.69],
    [0.385, 'thud'],
    [0.49, 'coin'],
    [0.769, 'thud', 1.16],
  ],
  walk: [
    [0.12, 'motor', 0.75, 0.42],
    [0.24, 'step'],
    [0.52, 'step', 1.21],
    [0.79, 'step'],
  ],
  aunty: [
    [0.14, 'swish'],
    [0.48, 'step'],
    [0.56, 'horn', 1.16, 0.64],
    [0.615, 'motor', 1.37],
  ],
}

function impact(prop) {
  if (['coffee', 'cup'].includes(prop)) return 'cups'
  if (['nail', 'key', 'tap', 'spoon', 'bucket'].includes(prop)) return 'clink'
  if (['cash', 'leaf', 'garland', 'hair', 'coriander'].includes(prop)) return 'paper'
  if (prop === 'coin') return 'coin'
  if (['tomato', 'onion'].includes(prop)) return 'squeak'
  return 'thud'
}

const traffic = {
  honk: [
    [0, 'horn', 0.657],
    [0.248, 'horn', 0.945],
    [0.496, 'horn', 1.197],
    [0.683, 'horn', 1.163, 0.72],
  ],
  squeeze: [
    [0.03, 'squeak', 0.733],
    [0.278, 'motor'],
    [0.846, 'swish', 1.4],
  ],
  dance: [
    [0, 'horn', 0.92, 0.56],
    [0.212, 'thud'],
    [0.424, 'horn', 1.33, 0.59],
    [0.636, 'thud', 1.23],
    [0.848, 'step'],
  ],
  cow: [
    [0.064, 'step'],
    [0.218, 'step', 1.19],
    [0.39, 'step'],
    [0.59, 'moo'],
    [0.847, 'thud', 0.891],
  ],
  jump: [
    [0, 'motor', 1.23, 0.66],
    [0.117, 'launch', 0.883],
    [0.901, 'thud'],
    [0.943, 'clink', 0.68, 0.52],
  ],
}

const passing = {
  bus: [
    [0, 'motor', 0.85, 0.69],
    [0.104, 'horn', 0.724],
    [0.384, 'step'],
    [0.531, 'clink', 0.69],
    [0.712, 'swish', 0.81],
  ],
  scooter: [
    [0, 'motor', 1.46],
    [0.169, 'horn', 1.43, 0.59],
    [0.467, 'motor', 1.091, 0.63],
    [0.785, 'swish', 1.33],
  ],
  auto: [0.018, 0.259, 0.501].flatMap((p, i) => [
    [p, 'motor', 1.42 + i * 0.076, 0.364],
    [p + 0.118, 'horn', 0.92 + i * 0.116, 0.67],
  ]),
}

const shared = {
  yes: [
    [0.196, 'confetti'],
    [0.301, 'crowd', 1.183, 0.592],
    [0.827, 'step', 0.925],
  ],
  bald: [
    [0.044, 'clipper'],
    [0.275, 'swish'],
    [0.591, 'paper', 1.134],
    [0.797, 'chime', 1.472, 0.781],
  ],
  spin: [
    [0.103, 'swish', 0.864],
    [0.462, 'swish', 1.127],
    [0.831, 'squeak', 1.218],
    [0.894, 'tick'],
  ],
  tache: [
    [0.098, 'paper', 0.91],
    [0.343, 'squeak', 1.319],
    [0.708, 'tick', 1.617],
  ],
  cow: traffic.cow,
  weigh: [
    [0.231, 'swish'],
    [0.632, 'thud', 1.21],
    [0.701, 'squeak', 1.61, 0.55],
  ],
  grow: [
    [0.109, 'launch', 0.673],
    [0.706, 'thud', 0.698],
    [0.823, 'step', 0.812],
  ],
  shrink: [
    [0.095, 'zip'],
    [0.521, 'squeak', 1.413],
    [0.763, 'step', 1.958],
  ],
  uncle: [
    [0.092, 'swish'],
    [0.466, 'thud', 1.552, 0.74],
    [0.582, 'clink', 1.389],
    [0.749, 'paper', 1.275],
  ],
  ice: [
    [0.048, 'water', 1.423],
    [0.223, 'freeze', 0.863],
    [0.668, 'step', 1.33],
    [0.852, 'squeak', 1.199],
  ],
  parachute: [
    [0.128, 'swish', 0.589],
    [0.774, 'step'],
    [0.813, 'clink', 1.38, 0.64],
  ],
  shutter: [
    [0, 'paper', 0.7],
    [0.173, 'brake', 0.72],
    [0.558, 'thud'],
    [0.626, 'clink', 0.61],
  ],
  cut: [
    [0, 'paper'],
    [0.35, 'swish'],
    [0.539, 'swish', 1.195],
    [0.716, 'coin'],
  ],
  scale: [
    [0.231, 'swish'],
    [0.632, 'thud', 1.21],
    [0.684, 'chime', 1.327],
  ],
  keys: [
    [0.145, 'swish', 0.77],
    [0.784, 'clink'],
    [0.842, 'coin', 0.816],
  ],
  disco: [
    [0.177, 'confetti'],
    [0.23, 'crowd', 1.153, 0.77],
  ],
  cameras: [
    ...Array.from({ length: 9 }, (_, i) => [i * 0.058, 'tick', 1.01 + i * 0.045, 0.74]),
    [0.856, 'shutter'],
  ],
  stare: [[0.93, 'cricket']],
  crowd: [
    [0.14, 'crowd'],
    [0.822, 'step', 0.87],
  ],
  sign: [
    [0.18, 'swish'],
    [0.64, 'thud'],
    [0.97, 'tick', 0.68, 0.67],
  ],
  photo: [
    [0.18, 'swish'],
    [0.64, 'shutter'],
  ],
  cry: [
    [0.116, 'water', 1.23],
    [0.52, 'water', 0.96],
  ],
  flood: [
    [0.036, 'water', 0.79],
    [0.46, 'water', 1.09],
  ],
  launch: [[0.237, 'launch']],
  hug: [
    [0.19, 'step'],
    [0.49, 'thud', 1.29, 0.6],
    [0.59, 'squeak'],
  ],
  halo: [
    [0.06, 'chime', 0.83],
    [0.32, 'swish', 0.63, 0.62],
  ],
  scroll: [
    [0.06, 'paper'],
    [0.28, 'paper', 0.92],
    [0.52, 'paper', 0.755],
    [0.9, 'step'],
  ],
  age: [0.11, 0.27, 0.43, 0.59, 0.75, 0.91].map((p, i) => [p, 'tick', i % 2 ? 0.73 : 1.06]),
  exit: Array.from({ length: 7 }, (_, i) => [
    ((i + 2) * Math.PI) / 27,
    'step',
    1 + 0.19 * (i % 2),
    1 - i * 0.116,
  ]),
  price: [
    ...Array.from({ length: 9 }, (_, i) => [0.13 + i * 0.078, 'tick', 0.81 + i * 0.06, 0.67]),
    [0.856, 'coin'],
  ],
}

// A scripted reaction and its live equivalent use the same stage clock.
export function cues(command, ensemble) {
  if (!ensemble) return auto[command]
  if (!built(command)) return shared.stare
  const name = kind(command)
  const prop = command.slice(command.indexOf(':') + 1)
  switch (name) {
    case 'pass':
      return passing[prop]
    case 'jam':
      return traffic[prop]
    case 'tree':
      return [
        [0.043, 'thud', 0.857, 0.65],
        ...Array.from({ length: Number(prop) }, (_, i) => [
          0.22 + i * 0.082,
          'paper',
          0.62 + i * 0.135,
          0.76,
        ]),
        [0.63, 'swish', 0.89],
      ]

    case 'drop':
      return [
        [0.2, 'swish'],
        [0.622, impact(prop)],
        [0.89, 'thud', 1.32, 0.6],
      ]
    case 'rain':
      return Array.from({ length: 9 }, (_, i) => [
        0.378 + (0.537 * i) / 8,
        impact(prop),
        0.86 + ((i * 7) % 9) * 0.056,
        0.76,
      ])
    case 'fling':
      return [
        [0.145, 'swish', 0.68],
        [0.797, impact(prop), 1.13],
      ]
    case 'tower':
      return Array.from({ length: 6 }, (_, i) => [
        0.062 + i * 0.15,
        impact(prop),
        0.85 + i * 0.091,
        0.81,
      ])
    case 'phone': {
      const pages = prop.split('|')
      return pages.map((_, i) => [0.156 + (i * 0.844) / pages.length, 'chime', 1.4, 0.69])
    }
    default:
      return shared[name]
  }
}

export function reactionTrack(context, command, ensemble) {
  if (!context) return
  const notes = cues(command, ensemble)
  const samples = new Map()
  const playing = new Set()
  let next = 0
  function stop() {
    next = notes.length
    for (const node of playing) {
      node.stop()
      node.disconnect()
    }
    playing.clear()
    samples.clear()
  }
  try {
    // A shower of cups uses one small buffer at different speeds.
    for (const [, name] of notes) {
      if (samples.has(name)) continue
      const pcm = synthesize(name)
      const sample = context.createBuffer(1, pcm.length, sampleRate)
      sample.getChannelData(0).set(pcm)
      samples.set(name, sample)
    }
  } catch {
    // Audio is optional on older devices.
    return
  }
  function tick(progress) {
    // Advance on the same frames as the action. No timers to outlive the
    // question, drift through a slow frame, or fire after a tab is restored.
    while (next < notes.length && notes[next][0] <= progress) {
      const [, name, speed = 1, volume = 1] = notes[next++]
      if (context.state !== 'running') continue
      try {
        const node = context.createBufferSource()
        const gain = context.createGain()
        node.buffer = samples.get(name)
        node.playbackRate.value = speed
        gain.gain.value = volume
        node.connect(gain)
        gain.connect(context.destination)
        node.onended = () => {
          playing.delete(node)
          node.disconnect()
          gain.disconnect()
        }
        node.start()
        playing.add(node)
      } catch {
        return stop()
      }
    }
  }
  return { tick, stop }
}
