import book from '../content/book.json' with { type: 'json' }
import { chapterScenes } from './engine.js'

// The server and renderer share the same finite vocabulary. Labels and amounts
// come from the book, never from an untrusted URL, transcript or model path.
// Keep the still renderer on precisely the same beats without importing Three.
const seconds = {
  sign: 0.82,
  stare: 0.91,
  drop: 0.954,
  rain: 1.2,
  price: 1.18,
  crowd: 1.038,
  exit: 0.903,
  phone: 1.2,
  age: 1.2,
  cry: 1.112,
  scroll: 1.134,
  photo: 0.949,
  hug: 1.136,
  flood: 1.18,
  launch: 0.977,
  fling: 1.144,
  halo: 1.105,
  tower: 1.135,
  parachute: 1.2,
  shutter: 0.94,
  cut: 1.12,
  scale: 1.06,
  keys: 1.144,
  disco: 1.2,
  cameras: 1.14,
  tree: 1.2,
  jam: 1.2,
  grow: 1.06,
  shrink: 0.98,
  uncle: 1.16,
  ice: 1.2,
  pass: 1.2,
  tache: 0.925,
  cow: 1.19,
  weigh: 1.06,
  bald: 1.195,
  spin: 1.2,
  yes: 1.1,
}
export const sharedNames = Object.keys(seconds)
export const duration = (command) => (built(command) ? seconds[kind(command)] : seconds.stare)
export const shared = (c) => !!c.speaker && !c.set
// The original book and the two newer chapters name a few actions differently.
// Keep the author's command (and its arguments) when choosing a Lite frame.
const aliases = new Map([
  ['shut', 'shutter'],
  ['party', 'disco'],
  ['cctv', 'cameras'],
  ['mother', 'parachute'],
])
export function kind(command) {
  const name = command.split(':', 1)[0]
  return aliases.get(name) ?? name
}
export const built = (command) => sharedNames.includes(kind(command))
export const commands = [
  ...new Set(
    book.chapters
      .filter(shared)
      .flatMap(chapterScenes)
      .map((o) => o.gag)
      .filter(built),
  ),
]
// Only poses with different staging need extra Lite frames.
export function poseKey(c, q) {
  const n = c.moments.indexOf(q)
  if (c.decor === 'salon' && n > 0) return ['', 'massage', 'mirror'][n]
  if (c.decor === 'beds' && n === 0) return 'chapati'
  if (c.decor === 'wedding' && n === 1) return 'pour'
  return 'base'
}
export function frameKey(chapter, command) {
  if (!built(command) || command === 'stare') return 'stare'
  const index = chapterScenes(chapter).findIndex((x) => x.gag === command)
  return index === -1 ? null : String(index)
}
