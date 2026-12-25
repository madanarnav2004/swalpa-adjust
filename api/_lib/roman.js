// A spelling guide, in the Latin alphabet. Read the actual
// letters, including vowel length and conjuncts, without translating names.
const vowels = {
  ಅ: 'a', ಆ: 'aa', ಇ: 'i', ಈ: 'ee', ಉ: 'u', ಊ: 'oo', ಋ: 'ri', ೠ: 'ree',
  ಎ: 'e', ಏ: 'ē', ಐ: 'ai', ಒ: 'o', ಓ: 'ō', ಔ: 'au',
}
const marks = {
  'ಾ': 'aa', 'ಿ': 'i', 'ೀ': 'ee', 'ು': 'u', 'ೂ': 'oo', 'ೃ': 'ri', 'ೄ': 'ree',
  'ೆ': 'e', 'ೇ': 'ē', 'ೈ': 'ai', 'ೊ': 'o', 'ೋ': 'ō', 'ೌ': 'au', '್': '',
}
const consonants = {
  ಕ: 'k', ಖ: 'kh', ಗ: 'g', ಘ: 'gh', ಙ: 'ng',
  ಚ: 'ch', ಛ: 'chh', ಜ: 'j', ಝ: 'jh', ಞ: 'ny',
  ಟ: 't', ಠ: 'th', ಡ: 'd', ಢ: 'dh', ಣ: 'n',
  ತ: 't', ಥ: 'th', ದ: 'd', ಧ: 'dh', ನ: 'n',
  ಪ: 'p', ಫ: 'f', ಬ: 'b', ಭ: 'bh', ಮ: 'm',
  ಯ: 'y', ರ: 'r', ಲ: 'l', ವ: 'v', ಶ: 'sh', ಷ: 'sh', ಸ: 's', ಹ: 'h', ಳ: 'l',
}

export function romanize(text) {
  const chars = text.normalize('NFC').replace(/[\u200c\u200d]/g, '')
  let result = ''
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i]
    const next = chars[i + 1]
    if (consonants[ch]) {
      result += consonants[ch]
      result += next in marks ? marks[chars[++i]] : 'a'
    } else if (vowels[ch]) result += vowels[ch]
    else if (ch === 'ಂ') result += next && /[ಕ-ನ]/u.test(next) ? 'n' : 'm'
    else if (ch === 'ಃ') result += 'h'
    else if (/[೦-೯]/u.test(ch)) result += ch.charCodeAt(0) - 0x0ce6
    else if (/\p{Script=Kannada}/u.test(ch)) return null
    else result += ch
  }
  return result.replace(/^[a-zēō]/gm, (c) => c.toUpperCase())
}
