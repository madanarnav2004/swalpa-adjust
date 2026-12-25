import gags from '../content/gags.json' with { type: 'json' }

export const autoScenes = gags.hand_made_scenes.street_auto

function line(text, words, length) {
  return (
    typeof text === 'string' &&
    text.trim().length > 0 &&
    text.length <= length &&
    text.trim().split(/\s+/).length <= words &&
    !/[\x00-\x1f<>]/.test(text)
  )
}

// Both sides check the reply. Only copy display text and a known scene name.
export function validReply(reply) {
  return (
    reply !== null &&
    typeof reply === 'object' &&
    Object.keys(reply).length === 5 &&
    ['right', 'wrong', 'other'].includes(reply.meant) &&
    typeof reply.gag === 'string' &&
    Object.keys(autoScenes).includes(reply.gag) &&
    line(reply.headline, 4, 42) &&
    line(reply.punchline, 16, 150) &&
    typeof reply.mark === 'string' &&
    /^[-−]?(?:10|[0-9])\/10$/.test(reply.mark)
  )
}
