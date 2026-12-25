import { lookup } from './_lib/lookup.js'

// Translate v1 needs an explicit source. Resolve shared scripts such as
// Devanagari and romanised text with Language Identification.
const languages = new Set(
  'hi bn kn ml mr od pa ta te gu as brx doi kok ks mai mni ne sa sat sd ur'
    .split(' ')
    .map((x) => x + '-IN'),
)
const scripts = [
  [/\p{Script=Kannada}/u, 'kn-IN'],
  [/\p{Script=Telugu}/u, 'te-IN'],
  [/\p{Script=Tamil}/u, 'ta-IN'],
  [/\p{Script=Malayalam}/u, 'ml-IN'],
  [/\p{Script=Gujarati}/u, 'gu-IN'],
  [/\p{Script=Gurmukhi}/u, 'pa-IN'],
  [/\p{Script=Oriya}/u, 'od-IN'],
  [/\p{Script=Ol_Chiki}/u, 'sat-IN'],
  [/\p{Script=Meetei_Mayek}/u, 'mni-IN'],
]
export default lookup(async ({ text }, post) => {
  let source = scripts.find(([pattern]) => pattern.test(text))?.[1]
  if (!source) {
    const detection = await post('text-lid', { input: text })
    source = detection.language_code
    if (source === 'en-IN') return { english: text }
    if (!languages.has(source)) throw new Error('No source language')
  }
  const result = await post('translate', {
    input: text,
    source_language_code: source,
    target_language_code: 'en-IN',
    model: 'sarvam-translate:v1',
  })
  const english = result.translated_text
  if (typeof english !== 'string' || !english.trim() || english.length > 500)
    throw new Error('No translation')
  // Language ID can mistake short English queries for romanised input.
  // Keep the original keywords if Translate writes an explanation instead.
  if (
    /^[\x00-\x7f]+$/.test(text) &&
    english.trim().split(/\s+/).length > Math.max(8, 3 * text.split(/\s+/).length)
  )
    return { english: text }
  return { english: english.trim() }
})
