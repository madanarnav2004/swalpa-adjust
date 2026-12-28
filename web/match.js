import { replies } from './engine.js'

function words(text) {
  return (
    text
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f'’]/g, '')
      .replace(/\bi will\b/g, 'ill')
      .match(/[a-z0-9]+/g) || []
  )
}

// Roman Kannada varies by vowel length, aspiration and doubled consonants.
function sound(word) {
  // Saaras expands the clipped vowel in "ond" and "innond". Keep "hattu"
  // distinct and keep the strict edit threshold for other short words.
  return word
    .replace(/^(in+)?ondu$/, '$1ond')
    .replace(/ee/g, 'i')
    .replace(/oo/g, 'u')
    .replace(/([tdkgpb])h/g, '$1')
    .replace(/ai/g, 'ay')
    .replace(/yi/g, 'y')
    .replace(/([a-z])\1+/g, '$1')
}

function edits(a, b) {
  const row = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    let diagonal = row[0]
    row[0] = i
    for (let j = 1; j <= b.length; j++) {
      const previous = row[j]
      row[j] = Math.min(row[j] + 1, row[j - 1] + 1, diagonal + Number(a[i - 1] !== b[j - 1]))
      diagonal = previous
    }
  }
  return row[b.length]
}

// A different number is a different order, however close the rest of the line is.
const numbers = new Set(
  'ondu eradu mooru naalku aidu aaru elu entu ombattu hattu'.split(' ').map(sound),
)
function otherNumber(phonetic, parts) {
  const wanted = parts.map(sound).filter((word) => numbers.has(word))
  return wanted.length > 0 && phonetic.some((word) => numbers.has(word) && !wanted.includes(word))
}

// Find the distinguishing words from the script before scoring the phrase.
// An exact contrast takes priority even if a spelling rule joins two sounds.
export function matchReply(chapter, question, said) {
  const options = replies(chapter, question)
  const get = (id) => options.find((o) => o.id === id)
  if (!said.trim()) return get('silence')
  if (said.length > 256) return null
  const heard = words(said)
  const script = ['right', 'wrong', 'english'].map((id) => words(get(id).said))
  const exact = script.findIndex((parts) => parts.join(' ') === heard.join(' '))
  if (exact >= 0) return get(['right', 'wrong', 'english'][exact])
  const keys = [0, 1].map((i) => script[i].filter((w) => !script[1 - i].includes(w)))
  const phonetic = heard.map((word, i) => {
    // Saaras can write ಹಾಕಿ as "hockey". Only correct a shared word,
    // never the word that decides between the two answers.
    if (word === 'hockey' && script[0][i] === 'haaki' && script[1][i] === 'haaki')
      return sound('haaki')
    return sound(word)
  })
  const line = phonetic.join('')
  const targets = script.map((parts) => parts.map(sound).join(''))
  function rank(key) {
    if (heard.includes(key)) return 3
    const token = sound(key)
    if (phonetic.includes(token)) return 2
    if (token.length >= 4 && phonetic.some((w) => edits(w, token) <= 1)) return 1
    return 0
  }
  const [right, wrong] = keys.map((set) => Math.max(0, ...set.map(rank)))
  if (right && right === wrong) return null
  if (right || wrong) {
    const i = right > wrong ? 0 : 1
    if (otherNumber(phonetic, script[i])) return null
    // Every word that sets this line apart has to be there. "Edagade tirugi" shares
    // the turn with "Balagade tirugi", but it is the other way.
    if (!keys[i].every((key) => rank(key) || near(line, sound(key), 0.34))) return null
    if (edits(line, targets[i]) / targets[i].length <= 0.33) return get(i === 0 ? 'right' : 'wrong')
    return null
  }
  // Recognisers sometimes join two words. Require the complete line in that case.
  // A vowel shared by both words is only written once, as in "ellide".
  const joined = (text) => text.replace(/([a-z])\1+/g, '$1')
  if (joined(targets[0]) !== joined(targets[1])) {
    if (joined(line) === joined(targets[0])) return get('right')
    if (joined(line) === joined(targets[1])) return get('wrong')
  }
  const variants = (question.english.spoken || []).map((text) => words(text).map(sound).join(''))
  if ([targets[2], ...variants].some((target) => edits(line, target) / target.length <= 0.22))
    return get('english')
  return null
}

// The fewest edits needed to find a word anywhere in a line, joined words included.
function within(line, word) {
  let row = new Array(line.length + 1).fill(0)
  for (let i = 1; i <= word.length; i++) {
    const next = [i]
    for (let j = 1; j <= line.length; j++)
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (word[i - 1] !== line[j - 1]))
    row = next
  }
  return Math.min(...row)
}

function near(line, word, limit) {
  return within(line, word) / word.length <= limit
}

// Could this be a rough hearing of that scripted line? Loose about spelling, but
// the word that separates right from wrong has to be in there somewhere.
export function resembles(chapter, question, id, said) {
  const line = (key) => words(replies(chapter, question).find((option) => option.id === key).said)
  const parts = line(id)
  const other = line(id === 'right' ? 'wrong' : 'right')
  const phonetic = words(said).map(sound)
  const heard = phonetic.join('')
  const target = parts.map(sound).join('')
  if (!heard || otherNumber(phonetic, parts)) return false
  const keys = parts.filter((word) => !other.includes(word)).map(sound)
  return (
    edits(heard, target) / target.length <= 0.5 &&
    (keys.length === 0 || keys.every((key) => near(heard, key, key.length < 6 ? 0.4 : 0.34)))
  )
}

// Saaras listens twice: once knowing the two lines in the book, once knowing
// nothing. The first is better at telling those two apart, but it can bend any
// other sentence into one of them. Only believe it when the second agrees.
export function settle(chapter, question, guided, plain) {
  if (!guided || !plain) return guided || plain || ''
  const id = matchReply(chapter, question, guided)?.id
  const open = matchReply(chapter, question, plain)?.id
  if (id !== 'right' && id !== 'wrong') return plain
  if (open === 'english') return plain
  return open || resembles(chapter, question, id, plain) ? guided : plain
}
