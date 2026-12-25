import vectors from '../content/search.json' with { type: 'json' }
import { within } from './voice.js'

const stop = new Set(
  'a all am an and are as at be been by can could did do does for from get give go has have he her here him his i im in is it its me my of on one our please she so some t that the their there they this to us was we what when where who will with you your'.split(
    ' ',
  ),
)
const aliases = {
  10: 'ten',
  5: 'five',
  kg: 'kilo',
  kilogram: 'kilo',
  tomatoes: 'tomato',
  dripping: 'leak',
  leaking: 'leak',
  bathroom: 'bath',
  renting: 'rent',
  licence: 'license',
  trip: 'ride',
  fares: 'fare',
  300: 'hundred',
  married: 'marriage',
  marry: 'marriage',
  auntie: 'aunty',
  wont: 'not',
  let: 'letting',
  rejected: 'reject',
  refuses: 'refuse',
  cancelled: 'cancel',
  cancelling: 'cancel',
  costs: 'cost',
}
function words(text) {
  const tokens =
    text
      .toLowerCase()
      .replace(/['’]/g, '')
      .match(/[a-z0-9]+/g) || []
  return [...new Set(tokens.filter((x) => !stop.has(x)).map((x) => aliases[x] || x))]
}
function unit(values) {
  const norm = Math.hypot(...values)
  return values.map((x) => x / norm)
}
const byScore = (a, b) => b.score - a.score
// The ten translated examples start at 5.94. An isolated word like "cut"
// can score 4.98 even when the rest of the situation is unrelated.
const minKeywords = 5.5
// Cosine similarity plus the small keyword bonus is on a different scale.
const minSimilarity = 0.8

// Score the situation and its chapter separately. A word in the actual
// question is more specific than a word shared by the entire chapter.
export function makeIndex(book) {
  const freq = new Map()
  const entries = book.chapters.flatMap((chapter) =>
    chapter.moments.map((q, index) => {
      const terms = new Map()
      for (const [weight, text] of [
        [0.55, q.you.english + ' ' + q.they.english],
        [1, chapter.search],
        [1.45, q.search],
      ]) {
        for (const word of words(text)) terms.set(word, weight)
      }
      for (const word of terms.keys()) freq.set(word, (freq.get(word) || 0) + 1)
      return { chapter, q, index, id: chapter.id + '-' + (index + 1), terms }
    }),
  )
  for (const { terms } of entries) {
    for (const [word, w] of terms)
      // A single rare word shouldn't qualify a whole sentence on its own.
      terms.set(word, w * Math.log(1 + entries.length / Math.max(2, freq.get(word))))
  }
  function rank(text) {
    const query = words(text)
    return entries
      .map((entry) => ({
        entry,
        score: query.reduce((sum, w) => sum + (entry.terms.get(w) || 0), 0),
      }))
      .sort(byScore)
  }
  // Known English phrases work offline. Ask Language ID about unfamiliar
  // Latin-script input too, so romanised Indian languages can be translated.
  function needsTranslation(text) {
    if (/[^\x00-\x7f]/.test(text.replace(/[\s\p{P}₹]/gu, ''))) return true
    const tokens =
      text
        .toLowerCase()
        .replace(/['’]/g, '')
        .match(/[a-z]+/g) || []
    const unknown = words(text).filter((w) => !freq.has(w) && /[a-z]/.test(w))
    return (
      unknown.length > 0 &&
      (tokens.every((w) => !stop.has(w)) || unknown.length > tokens.length / 2)
    )
  }
  return { entries, rank, needsTranslation }
}

async function request(route, data, ms, { signal, onLimit }) {
  return within(ms, signal, async (timeout) => {
    const response = await fetch('/api/' + route, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
      signal: timeout,
    })
    if (response.status === 429 && !timeout.aborted) onLimit?.()
    return response.ok ? response.json() : null
  })
}

export async function translate(index, text, options = {}) {
  if (!index.needsTranslation(text)) return text
  const result = await request('translate', { text }, 5300, options)
  if (typeof result?.english === 'string' && result.english.trim()) return result.english.trim()
  // A failed language check mustn't disable an English keyword search.
  return /[a-z]/i.test(text) && index.rank(text)[0].score > 0 ? text : null
}

// All sixty scores, including cosine similarities, are computed locally.
// Only a close shortlist of fixed IDs can ever go to the tie-breaker.
export async function search(index, text, options = {}) {
  const ranked = index.rank(text)
  const best = ranked[0].score
  let close = Math.max(0.8, best * 0.2)
  let minimum = minKeywords
  if (best < minimum && !options.signal?.aborted) {
    const { vector } = (await request('embed', { text }, 1750, options)) || {}
    if (
      Array.isArray(vector) &&
      vector.length === 768 &&
      vector.every(Number.isFinite) &&
      Math.hypot(...vector) > 0
    ) {
      const query = unit(vector)
      for (const match of ranked) {
        const { entry } = match
        entry.vector ??= unit(
          Float32Array.from(atob(vectors[entry.id]), (c) => c.charCodeAt(0) - 128),
        )
        const similarity = entry.vector.reduce((dot, x, i) => dot + x * query[i], 0)
        match.score = similarity + match.score * 0.025
      }
      ranked.sort(byScore)
      close = 0.035
      minimum = minSimilarity
    }
  }
  if (options.signal?.aborted) return null
  // A choice question always has a winner. Only ask it once the book has
  // a good match, and never promote a candidate below the same cutoff.
  if (ranked[0].score < minimum) {
    return { match: null, alternatives: ranked.slice(0, 2).map((x) => x.entry) }
  }
  const ids = ranked
    .slice(0, 4)
    .filter((x) => x.score >= minimum && ranked[0].score - x.score <= close)
    .map((x) => x.entry.id)
  if (ids.length > 1) {
    const decision = await request('choose', { text, ids }, 1450, options)
    const pick = ids.indexOf(decision?.id)
    if (pick > 0) ranked.unshift(...ranked.splice(pick, 1))
  }
  const alternatives = ranked
    .slice(1)
    .filter((x) => x.score > 0)
    .slice(0, 2)
    .map((x) => x.entry)
  return { match: ranked[0].entry, alternatives }
}
