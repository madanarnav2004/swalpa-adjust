import book from '../content/book.json' with { type: 'json' }
import { audio } from './_lib/audio.js'
import { withLimit } from './_lib/limit.js'

function moment(query) {
  const chapter = book.chapters.find((c) => c.id === query.get('chapter') && c.speaker)
  const number = query.get('question')
  if (query.size !== 2 || !/^[1-9]\d*$/.test(number)) return null
  return chapter?.moments[Number(number) - 1]
}

export default withLimit((req, res, started) => audio(req, res, started, moment))
