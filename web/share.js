import { fill } from './engine.js'

// Never forward an Instagram tracking parameter or any other query value.
export function autoLink() {
  return location.origin + '/?play=auto'
}

export function reportShare(ui, scores) {
  const right = scores.filter((answer) => answer.id === 'right').length
  return {
    title: ui.title,
    text: fill(ui.shareScore, { right, total: scores.length }),
    url: autoLink(),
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
