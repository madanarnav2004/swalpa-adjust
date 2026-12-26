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
    if (edits(line, targets[i]) / targets[i].length <= 0.33) return get(i === 0 ? 'right' : 'wrong')
    return null
  }
  // Recognisers sometimes join two words. Require the complete line in that case.
  if (targets[0] !== targets[1]) {
    if (line === targets[0]) return get('right')
    if (line === targets[1]) return get('wrong')
  }
  const variants = (question.english.spoken || []).map((text) => words(text).map(sound).join(''))
  if ([targets[2], ...variants].some((target) => edits(line, target) / target.length <= 0.22))
    return get('english')
  return null
}
