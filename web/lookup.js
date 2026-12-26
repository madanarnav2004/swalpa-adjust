import { makeIndex, search, translate } from './search.js'
import { find, playReply } from './voice.js'
import { readPhoto } from './board.js'
import { fill } from './engine.js'

const $ = (selector) => document.querySelector(selector)
export function setupLookup({ book, playable, open, play, back, micAccess }) {
  const ui = book.ui.home,
    index = makeIndex(book)
  const input = $('#situation'),
    mic = $('#describe'),
    hear = $('#hearLine')
  const status = $('#lookupStatus'),
    match = $('#match'),
    list = $('#suggestions')
  const picker = $('#boardPicker'),
    board = $('#boardText'),
    photo = $('#boardPhoto'),
    camera = $('#readBoard')
  camera.title = ui.board.title
  camera.setAttribute('aria-label', ui.board.title)
  $('#boardPicker h2').textContent = ui.board.title
  $('#boardPicker p').textContent = ui.board.privacy
  $('#takeBoard span').textContent = ui.board.take
  $('#pickBoard').textContent = ui.board.pick
  $('#nextBoard').textContent = ui.board.again
  $('#boardText summary').textContent = ui.board.all
  input.placeholder = ui.question
  input.setAttribute('aria-label', ui.question)
  $('#closeSearch span').textContent = ui.back
  $('#closeSearch').onclick = back
  $('#submitQuery').setAttribute('aria-label', ui.submit)
  $('#practise').textContent = ui.try
  $('#construction').textContent = ui.construction
  let active, finishClip, speaking, reading
  function buttons(state, stop) {
    finishClip = stop
    mic.disabled = !!state && !stop
    mic.classList.toggle('recording', !!stop)
    mic.setAttribute('aria-label', stop ? book.ui.stopMic : ui.speak)
    $('#submitQuery').hidden = !!state || !input.value.trim()
    if (state) status.textContent = book.ui[state]
  }
  function stopAudio() {
    speaking?.abort()
    speaking = null
    $('#hearLine span').textContent = ui.play
    hear.setAttribute('aria-pressed', 'false')
  }
  function cancel() {
    stopAudio()
    if (active) status.textContent = ''
    active?.abort()
    reading = false
    active = null
    buttons()
  }
  function suggestions(heading, items) {
    $('#suggestionTitle').textContent = heading
    list.textContent = ''
    for (const { title, subtitle, action } of items) {
      const button = document.createElement('button')
      const bold = document.createElement('b')
      bold.textContent = title
      button.append(bold)
      if (subtitle) {
        const caption = document.createElement('small')
        caption.textContent = subtitle
        button.append(caption)
      }
      button.onclick = action
      list.append(button)
    }
  }
  function hideBoard() {
    picker.hidden = board.hidden = true
    for (const field of board.querySelectorAll('h2, p, ol')) field.textContent = ''
    $('#boardText details').open = false
    $('#results').classList.remove('withBoard')
    showPhoto()
  }
  // The preview stays in this tab. Forget it as soon as the reader moves on.
  function showPhoto(blob) {
    const image = photo.querySelector('img')
    if (image.src) URL.revokeObjectURL(image.src)
    if (blob) image.src = URL.createObjectURL(blob)
    else image.removeAttribute('src')
    photo.hidden = !blob
    photo.classList.toggle('reading', !!blob)
  }
  function showBoard(result) {
    const heading = $('#boardText h2')
    heading.textContent = result.kannada
    heading.classList.toggle('long', result.kannada.length > 22)
    $('#boardText .roman').textContent = result.roman
    $('#boardText .says').textContent = result.says
    $('#boardText .tip').textContent = result.tip
    $('#boardText .partial').textContent = result.partial ? ui.board.partial : ''
    $('#boardText .whole').textContent = result.english
    $('#boardText ol').replaceChildren(
      ...result.lines.map((line) => {
        const item = document.createElement('li')
        for (const [tag, text] of [
          ['b', line.english],
          ['span', line.kannada],
          ['small', line.roman === line.kannada ? '' : line.roman],
        ]) {
          if (!text) continue
          const part = document.createElement(tag)
          part.textContent = text
          if (tag === 'span') part.lang = 'kn'
          item.append(part)
        }
        return item
      }),
    )
    // A one-line board is already all there.
    $('#boardText details').hidden = result.lines.length < 2 && !result.english && !result.partial
    $('#results').classList.add('withBoard')
    photo.classList.remove('reading')
    board.hidden = false
    $('#front').scrollTop = 0
    heading.focus({ preventScroll: true })
  }
  function examples(message = '') {
    hideBoard()
    match.hidden = true
    status.textContent = message
    suggestions(
      ui.example,
      ui.examples.map((text) => ({ title: text, action: () => submit(text) })),
    )
  }
  function show(entry, others, forBoard = false) {
    cancel()
    if (!forBoard) hideBoard()
    const line = entry ? entry.q.you : ui.help
    status.textContent = ''
    $('#cue').textContent = entry
      ? fill(ui.cue, { title: entry.chapter.title, line: entry.q.they.roman })
      : ui.noMatch
    if (forBoard) $('#cue').textContent = ui.board.reply
    $('#match h2').textContent = line.kannada
    $('#say').textContent = line.roman
    $('#english').textContent = line.english
    const built = entry && playable(entry.chapter.id)
    $('#practise').hidden = !built
    $('#construction').hidden = !entry || !!built
    $('#practise').onclick = built ? () => play(entry.chapter.id, entry.index) : null
    hear.onclick = async () => {
      if (speaking) return stopAudio()
      const session = (speaking = new AbortController())
      status.textContent = ''
      $('#hearLine span').textContent = ui.stop
      hear.setAttribute('aria-pressed', 'true')
      const result = await playReply(
        entry?.chapter.id ?? 'help',
        entry ? entry.index + 1 : 1,
        session.signal,
      )
      if (session !== speaking) return
      stopAudio()
      if (result !== 'ended') status.textContent = result === 'limited' ? ui.busy : ui.noAudio
    }
    match.hidden = false
    $('#submitQuery').hidden = true
    options(others.length ? ui.more : '', others, entry ? [entry, ...others] : others)
    if (forBoard) return
    $('#front').scrollTop = 0
    $('#match h2').focus({ preventScroll: true })
  }
  function options(heading, rows, all = rows) {
    suggestions(
      heading,
      rows.map((entry) => ({
        title: entry.q.you.roman,
        subtitle: entry.q.you.english + ' · ' + entry.chapter.title,
        action: () => show(entry, all.filter((other) => other !== entry).slice(0, 2)),
      })),
    )
  }
  function choosePhoto(message = '') {
    open()
    cancel()
    hideBoard()
    input.value = ''
    buttons()
    match.hidden = true
    suggestions('', [])
    status.textContent = message
    picker.hidden = false
    $('#front').scrollTop = 0
    $('#boardPicker h2').focus({ preventScroll: true })
  }
  camera.onclick = $('#nextBoard').onclick = () => choosePhoto()
  const [take, pick] = picker.querySelectorAll('input')
  $('#takeBoard').onclick = () => take.click()
  $('#pickBoard').onclick = () => pick.click()
  take.onchange = pick.onchange = async ({ target }) => {
    const file = target.files[0]
    target.value = ''
    if (!file || picker.hidden) return
    cancel()
    picker.hidden = true
    const session = (active = new AbortController())
    reading = true
    status.textContent = ui.board.waiting
    const result = await readPhoto(file, session.signal, (blob) => {
      if (active === session) showPhoto(blob)
    })
    if (active !== session) return
    reading = false
    if (!result || result.limited)
      return choosePhoto(result?.limited ? ui.board.busy : ui.board.failed)

    status.textContent = ''
    showBoard(result)
    // Let the reader see the board immediately, even on a slow book search.
    const answer = await search(index, result.says, { signal: session.signal })
    if (active !== session) return
    if (answer?.match) show(answer.match, [], true)
    else cancel()
  }
  function openChapter(chapter) {
    hideBoard()
    input.value = ''
    cancel()
    match.hidden = true
    status.textContent = ui.construction
    options(
      chapter.title + ' · ' + ui.pick,
      index.entries.filter((x) => x.chapter === chapter),
    )
  }
  async function submit(text, voice = false) {
    open()
    cancel()
    hideBoard()
    input.blur()
    input.value = text
    const session = (active = new AbortController())
    let busy = false
    const settings = {
      signal: session.signal,
      onLimit() {
        busy = true
      },
    }
    buttons('processing')
    match.hidden = true
    suggestions('', [])
    if (voice) {
      text = await find({
        ...settings,
        onUnavailable: micAccess.refused,
        state(name, stop) {
          if (active === session) buttons(name, stop)
        },
        meter(level) {
          if (active === session) mic.style.setProperty('--level', level)
        },
      })
      if (active !== session) return
      if (micAccess.blocked) {
        cancel()
        examples()
        play()
        return
      }
      if (text) input.value = text
    } else {
      text = await translate(index, text, settings)
    }
    if (active !== session) return
    const result = text ? await search(index, text, settings) : null
    if (active !== session) return
    cancel()
    if (result) show(result.match, result.alternatives)
    else examples(busy ? ui.busy : voice ? ui.noMic : ui.noTranslation)
  }
  input.onfocus = () => {
    open()
    if (active || !picker.hidden || !board.hidden) examples()
    cancel()
  }
  input.oninput = () => {
    open()
    cancel()
    hideBoard()
    const text = input.value.trim()
    match.hidden = true
    status.textContent = ''
    const rows = index
      .rank(text)
      .filter((x) => x.score > 0)
      .slice(0, 4)
      .map((x) => x.entry)
    if (!rows.length) examples()
    else options(ui.matches, rows)
  }
  $('#lookup').onsubmit = (e) => {
    e.preventDefault()
    const text = input.value.trim()
    if (!active && text) submit(text)
    else if (!active) input.focus()
  }
  mic.onclick = () => {
    if (finishClip) return finishClip()
    if (micAccess.blocked) return play()
    if (reading || !board.hidden) cancel()
    if (!active) submit('', true)
  }
  function pause() {
    const interruptedPhoto = reading
    const interrupted = !!active && board.hidden
    cancel()
    if (interruptedPhoto) examples(ui.board.failed)
    else if (interrupted) examples(ui.noMic)
    if (!match.hidden) $('#submitQuery').hidden = true
  }
  window.addEventListener('pagehide', pause)
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause()
  })
  function reset() {
    input.blur()
    input.value = ''
    cancel()
    examples()
  }
  reset()
  return { pause, openChapter, reset }
}
