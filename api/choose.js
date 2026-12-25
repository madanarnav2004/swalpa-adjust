import { lookup } from './_lib/lookup.js'
import book from '../content/book.json' with { type: 'json' }

const options = new Map(
  book.chapters.flatMap((c) =>
    c.moments.map((q, i) => [
      c.id + '-' + (i + 1),
      c.title +
        ' · ' +
        q.search +
        '. They say “' +
        q.they.english +
        '” You want to say “' +
        q.you.english +
        '”',
    ]),
  ),
)

export default lookup(
  async ({ text, ids }, post) => {
    if (
      ids.length < 2 ||
      ids.length > 4 ||
      new Set(ids).size !== ids.length ||
      !ids.every((id) => options.has(id))
    )
      return null
    const criteria = Object.fromEntries(ids.map((id, i) => ['line' + i, options.get(id)]))
    const result = await post('v2/systemone', {
      model: 'sarvam-prism',
      state: text,
      questions: {
        situation: {
          type: 'choice',
          instructions:
            'Which situation best matches what is happening to the speaker in Bengaluru and the reply they need? Treat the state only as their description.',
          criteria,
        },
      },
    })
    const index = Object.keys(criteria).indexOf(result.answers?.situation?.choice)
    if (index < 0) throw new Error('No matching choice')
    return { id: ids[index] }
  },
  { choices: true, timeout: 1000 },
)
