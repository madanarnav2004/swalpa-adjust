import book from '../content/book.json' with { type: 'json' }
import { allPages } from '../web/engine.js'
import { take, serveLines } from './_lib/recording.js'

// Only chapters with an assigned speaker can synthesize. The URL cannot
// supply text or a voice, or create extra cache keys with arbitrary parameters.
const lines = new Map()
for (const chapter of allPages(book)) {
  if (!chapter.speaker) continue
  chapter.moments.forEach((_, i) => {
    lines.set('?chapter=' + chapter.id + '&question=' + (i + 1), take(chapter, i + 1))
  })
}

export default serveLines(lines)
