import './home.css'
import { fill } from './engine.js'
import { setupLookup } from './lookup.js'
import { showSunset } from './sunset.js'

const $ = (selector) => document.querySelector(selector)
const key = 'swalpa-adjust.chapters'

function progress(book) {
  let stored
  try {
    stored = JSON.parse(localStorage.getItem(key))
  } catch {
    /* Private session */
  }
  return new Set(
    book.chapters.filter((c) => Array.isArray(stored) && stored.includes(c.id)).map((c) => c.id),
  )
}

function writeBook(book, done, select) {
  const ui = book.ui.home
  $('.progress p').textContent = fill(ui.progress, book.flyover)
  $('.progress strong').textContent = fill(ui.planks, {
    count: done.size,
    total: book.chapters.length,
  })
  $('#contents h2').textContent = ui.contents
  $('#contents p').textContent = ui.intro
  const chapters = $('#chapters')
  chapters.textContent = ''
  for (const part of book.parts) {
    const heading = document.createElement('h3')
    heading.textContent = part
    chapters.append(heading)
    book.chapters.forEach((c, i) => {
      if (c.part !== part) return
      const row = document.createElement('button')
      const title = document.createElement('b')
      const dots = document.createElement('i')
      const page = document.createElement('span')
      const topic = document.createElement('small')
      title.textContent = c.title.replace(/ Basics$/, '')
      topic.textContent = fill(ui.learn, { topic: c.learn })
      page.textContent = done.has(c.id)
        ? ui.completed
        : i
          ? fill(ui.page, { number: 17 + (i - 1) * 9 })
          : ui.start
      row.classList.toggle('done', done.has(c.id))
      row.append(title, dots, page, topic)
      row.onclick = () => select(c)
      chapters.append(row)
    })
  }
}

export function openBook({ book, chapter, budget, reduced, start, leaveGame, micAccess }) {
  const front = $('#front')
  const done = progress(book)
  const ui = book.ui.home
  const title = book.ui.title
  let page = 'cover',
    savedScroll = 0,
    previous,
    goTop = false
  $('.masthead h1').textContent = title.replace(' ', '\n')
  $('.masthead p').textContent = ui.tagline
  const target = new URLSearchParams(location.search).get('play')
  const playable = (id) => book.chapters.find((c) => c.id === id && c.speaker)
  const direct = playable(target)
  front.hidden = !!direct
  let panorama
  function showCover() {
    panorama ??= showSunset({
      front,
      budget,
      reduced,
      count: done.size,
      total: book.chapters.length,
    })
  }
  if (!direct) showCover()
  $('#playAuto span').textContent = book.ui.autoButton
  $('#playAuto').onclick = () => play()
  const lookup = setupLookup({
    book,
    playable,
    open: openSearch,
    play,
    back,
    micAccess,
  })
  // The cover shows the lesson as well as the auto: real situations, real lines.
  $('#starters h2').textContent = ui.startersTitle
  $('#starters div').append(
    ...ui.starters.map(([id, number, when]) => {
      const card = document.createElement('button')
      const situation = document.createElement('span')
      const line = document.createElement('b')
      situation.textContent = when
      line.textContent = playable(id).moments[number - 1].you.roman
      card.append(situation, line)
      card.onclick = () => play(id)
      return card
    }),
  )
  const drawContents = () =>
    writeBook(book, done, (c) => {
      if (playable(c.id)) play(c.id)
      else {
        openSearch()
        lookup.openChapter(c)
      }
    })
  drawContents()

  // Keep the description and microphone data out of URLs and browser history.
  history.scrollRestoration = 'manual'
  history.replaceState(direct ? { page: 'game', direct: true, id: direct.id } : { page }, '')
  function navigate(next, id, questionIndex) {
    if (next === page) return
    const fullGame = next === 'game' && questionIndex == null
    const state = { page: next, id, questionIndex }
    const link = '/?play=' + encodeURIComponent(id)
    // Refusing the landing mic shouldn't leave an empty lookup on the back stack.
    if (fullGame && page === 'lookup') history.replaceState(state, '', link)
    else history.pushState(state, '', fullGame ? link : location.href)
    display(next, id, questionIndex)
  }
  function display(next, id, questionIndex) {
    if (page === 'cover') {
      savedScroll = front.scrollTop
      previous = document.activeElement
    }
    if (page === 'game') leaveGame()
    if (page === 'lookup') lookup.pause()
    page = next
    front.hidden = page === 'game'
    const search = page === 'lookup'
    front.classList.toggle('searching', search)
    $('#results').hidden = $('#closeSearch').hidden = !search
    $('#book').hidden = search
    if (page === 'game') {
      panorama?.refresh()
      start(playable(id) ?? chapter, questionIndex)
      return
    }
    document.title = title
    front.scrollTop = page === 'cover' && !goTop ? savedScroll : 0
    if (page === 'cover') {
      showCover()
      lookup.reset()
      if (!goTop && previous?.isConnected && previous.tagName === 'BUTTON')
        previous.focus({ preventScroll: true })
      goTop = false
    }
    panorama?.refresh()
  }
  function play(id = chapter.id, index) {
    navigate('game', id, index)
  }
  function openSearch() {
    navigate('lookup')
  }
  function back() {
    if (history.state?.direct) {
      history.replaceState({ page: 'cover' }, '', '/')
      display('cover')
      return
    }
    history.back()
  }
  window.addEventListener('popstate', (e) =>
    display(e.state?.page || 'cover', e.state?.id, e.state?.questionIndex),
  )
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && page === 'lookup') back()
  })
  return {
    launch() {
      if (direct) display('game', direct.id)
    },
    back,
    finish() {
      goTop = true
      back()
    },
    complete(id) {
      if (done.has(id)) return
      done.add(id)
      try {
        localStorage.setItem(key, JSON.stringify([...done]))
      } catch {
        /* Keep session progress */
      }
      drawContents()
      panorama?.setCount(done.size)
    },
  }
}
