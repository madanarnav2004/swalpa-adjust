export const timing = Object.freeze({ listen: 0.4, take: 0.3, hold: 0.5, payoff: 0.5 })
export function beats(duration) {
  const event = timing.listen + timing.take
  const hold = event + duration
  const headline = hold + timing.hold
  return { event, hold, headline, payoff: headline + timing.payoff }
}

export function replies(chapter, q) {
  return [...q.scene.choices, 'silence'].map((id) => ({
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
