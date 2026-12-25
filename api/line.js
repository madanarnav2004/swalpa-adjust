import book from '../content/book.json' with { type: 'json' }
import { learnerTake, serveLines } from './_lib/recording.js'
import { withLimit } from './_lib/limit.js'

// These are the learner's replies. Never accept arbitrary text or a speaker.
const lines = new Map()
lines.set('?chapter=help&question=1', learnerTake('help', 1, book.ui.home.help.kannada))
for (const chapter of book.chapters) {
  chapter.moments.forEach(({ you }, i) => {
    lines.set(
      '?chapter=' + chapter.id + '&question=' + (i + 1),
      learnerTake(chapter.id, i + 1, you.kannada),
    )
  })
}
export default withLimit(serveLines(lines))
