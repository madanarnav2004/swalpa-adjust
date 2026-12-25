import book from '../content/book.json' with { type: 'json' }
import { take, serveLines } from './_lib/recording.js'
import { withLimit } from './_lib/limit.js'

// These are the learner's replies. Never accept arbitrary text or a speaker.
const lines = new Map()
for (const chapter of book.chapters) {
  chapter.moments.forEach((_, i) => {
    lines.set('?chapter=' + chapter.id + '&question=' + (i + 1), take(chapter, i + 1, true))
  })
}
export default withLimit(serveLines(lines))
