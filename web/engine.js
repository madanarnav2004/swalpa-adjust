// The bonus lesson is playable but never counts towards the 20 planks.
export const allPages = (book) => [...book.chapters, book.bonus]

export const timing = Object.freeze({ listen: 0.4, take: 0.3, hold: 0.5, payoff: 0.5 })
export function beats(duration) {
  const event = timing.listen + timing.take
  const hold = event + duration
  const headline = hold + timing.hold
  return { event, hold, headline, payoff: headline + timing.payoff }
}

export function replies(chapter, q) {
  // Rotate the key in the shared chapters. Keep Auto's hand-staged order.
  const choices = q.scene?.choices ?? ['wrong', 'right', 'english']
  const n = q.scene ? 0 : chapter.moments.indexOf(q)
  return [...choices.slice(n), ...choices.slice(0, n), 'silence'].map((id) => ({
    id,
    said: id === 'right' ? q.you.roman : q[id]?.said,
    outcome: id === 'silence' ? chapter.silence : q[id],
  }))
}

// A live reply can borrow any scene from this chapter, including its meter setting.
export function chapterScenes(chapter) {
  return [...chapter.moments.flatMap((q) => [q.right, q.wrong, q.english]), chapter.silence]
}

export function record(scores, index, reply) {
  // A replay should never erase a correct answer.
  if (scores[index]?.id !== 'right') scores[index] = reply
}

export function fill(pattern, data) {
  return pattern.replace(/\{(\w+)\}/g, (_, key) => data[key])
}
