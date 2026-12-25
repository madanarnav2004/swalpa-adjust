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

export function openBook({ book, chapter, budget, reduced, start, leaveGame }) {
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
  front.hidden = false
  const panorama = showSunset({
    front,
    budget,
    reduced,
    count: done.size,
    total: book.chapters.length,
  })
  const lookup = setupLookup({ book, playable: chapter.id, open: openSearch, play, back })
  const drawContents = () =>
    writeBook(book, done, (c) => {
      if (c.id === chapter.id) play()
      else {
        openSearch()
        lookup.openChapter(c)
      }
    })
  drawContents()

  // Keep the description and microphone data out of URLs and browser history.
  history.scrollRestoration = 'manual'
  history.replaceState({ page }, '')
  function navigate(next, questionIndex) {
    if (next === page) return
    history.pushState({ page: next, questionIndex }, '')
    display(next, questionIndex)
  }
  function display(next, questionIndex) {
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
      panorama.refresh()
      start(questionIndex)
      return
    }
    document.title = title
    front.scrollTop = page === 'cover' && !goTop ? savedScroll : 0
    if (page === 'cover') {
      lookup.reset()
      if (!goTop && previous?.isConnected && previous.tagName === 'BUTTON')
        previous.focus({ preventScroll: true })
      goTop = false
    }
    panorama.refresh()
  }
  function play(index) {
    navigate('game', index)
  }
  function openSearch() {
    navigate('lookup')
  }
  function back() {
    history.back()
  }
  window.addEventListener('popstate', (e) =>
    display(e.state?.page || 'cover', e.state?.questionIndex),
  )
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && page === 'lookup') back()
  })
  return {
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
      panorama.setCount(done.size)
    },
  }
}
