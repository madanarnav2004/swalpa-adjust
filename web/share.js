import { fill } from './engine.js'

// Never forward an Instagram tracking parameter or any other query value.
export function autoLink(id = 'auto') {
  return location.origin + '/?play=' + encodeURIComponent(id)
}

export function reportShare(ui, scores, chapter) {
  const right = scores.filter((answer) => answer.id === 'right').length
  return {
    title: ui.title,
    text: fill(!chapter || chapter.id === 'auto' ? ui.shareScore : ui.shareChapter, {
      right,
      total: scores.length,
      title: chapter?.title,
    }),
    url: autoLink(chapter?.id),
  }
}

export async function copyText(value, field) {
  try {
    await navigator.clipboard.writeText(value)
    return true
  } catch {
    field.hidden = false
    field.value = value
    field.focus()
    field.select()
    field.setSelectionRange(0, value.length)
    try {
      if (document.execCommand('copy')) {
        field.hidden = true
        return true
      }
    } catch {
      /* Leave the selected text available for a manual copy. */
    }
    return false
  }
}

export async function sendReport(data, field) {
  if (navigator.share) {
    try {
      await navigator.share(data)
      return 'sent'
    } catch (error) {
      if (error?.name === 'AbortError') return 'cancelled'
    }
  }
  return (await copyText(data.text + '\n' + data.url, field)) ? 'copied' : 'manual'
}
