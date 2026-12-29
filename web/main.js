import './style.css'
import { matchReply } from './match.js'
import book from '../content/book.json'
import { speak, hear, improvise, canRecord, within, reactionSound, soundContext } from './voice.js'
import { autoLink, copyText, reportShare, sendReport } from './share.js'
import { visits } from './visits.js'
import { beats, replies, record, fill } from './engine.js'
import { quality } from './quality.js'
import { flatScreen, screen, locationFor } from './playback.js'
import { shared, duration } from './catalog.js'
import { openBook } from './home.js'

const actions = import.meta.glob('./gags/*.js', { eager: true })
const auto = book.chapters.find((c) => c.id === 'auto')
let chapter = auto
const ui = book.ui
const $ = (selector) => document.querySelector(selector)
const text = (selector, value) => {
  $(selector).textContent = value
}
const phase = (name) => {
  $('#game').dataset.phase = name
}
const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const stats = $('#stats')
const params = new URLSearchParams(location.search)
const budget = quality(navigator, params, performance.getEntriesByName?.(import.meta.url)[0])
stats.hidden = !params.has('perf')
const card = $('#card')
const legacyCard = !card.showModal
card.classList.toggle('legacy', legacyCard)
const closeCard = () => (legacyCard ? card.removeAttribute('open') : card.close())
const game = $('#game')
const view = visits()
view('entry')
const instagram = /Instagram/i.test(navigator.userAgent)
const micAccess = {
  blocked: instagram && !canRecord(),
  refused() {
    if (instagram) micAccess.blocked = true
  },
}
let countedReport = false
function startChapter() {
  countedReport = false
  if (chapter === auto) view('auto')
}
let single = false,
  session = 0,
  primary,
  active,
  initialized = false

let stage,
  sound = true,
  recording,
  exercise = false,
  scores = [],
  index = 0,
  question
let action = null,
  transition = false,
  last = 0,
  elapsed = 0
let frames = 0,
  sample = 0,
  peakCalls = 0,
  peakTriangles = 0

function measure() {
  if (game.hidden || !stage) return
  const w = $('#game').clientWidth,
    h = $('#game').clientHeight
  const wide = matchMedia('(max-height:520px) and (orientation:landscape)').matches
  const above = $('#bubble').offsetTop + $('#bubble').offsetHeight + (wide ? 4 : 16)
  const below = $('#answers').offsetHeight
  stage.resize(w, h, above, wide ? 6 : below, wide)
  $('#game').style.setProperty('--panel', ($('#reaction').offsetHeight || below) + 'px')
}

function stopSound() {
  action?.track?.stop()
  if (recording) {
    recording.pause()
    stage.idle(elapsed, 0, reduced.matches)
    recording = null
  }
  $('#hearCue').hidden = true
}
function volume(value) {
  sound = value
  $('#volume').setAttribute('aria-pressed', String(sound))
  if (!sound) stopSound()
  else if ($('#game').dataset.phase === 'question') playLine()
}

let tapMode = false
let capture, finishClip
let missed = false
let retryAt = 0
function voiceUnavailable() {
  if (navigator.onLine === false) return ui.offline
  if (Date.now() < retryAt) return ui.limited
  if (micAccess.blocked) return ui.externalMic
}
function refreshVoiceOption() {
  const message = voiceUnavailable()
  const external = message === ui.externalMic
  $('#choices').classList.toggle('external', external)
  $('#copyLink').hidden = !external
  if (!external) $('#linkText').hidden = true
  $('#hint').hidden = !!message
  if (message) text('#prompt', message)
  else if ([ui.offline, ui.limited].includes($('#prompt').textContent)) text('#prompt', ui.tap)
}
const mic = $('#mic')
function micState(name, stop) {
  finishClip = stop
  mic.dataset.state = name
  mic.disabled = name === 'permission' || name === 'processing'
  mic.setAttribute('aria-label', stop ? ui.stopMic : ui.mic)
  text('#teach', ui[name])
}
function cancelMic() {
  capture?.abort()
  capture = null
  micState('teach')
}
function inputMode(taps, message) {
  cancelMic()
  tapMode = taps
  $('#lesson').hidden = taps
  $('#choices').hidden = !taps
  if (message) text('#prompt', message)
  refreshVoiceOption()
  if (document.hidden) return
  measure()
  stage.render()
}
function offerTaps(message) {
  inputMode(true, message)
  if (!document.hidden) $('#options button')?.focus({ preventScroll: true })
}
async function recordAnswer() {
  if (finishClip) return finishClip()
  if (capture || transition || action || tapMode || document.hidden) return
  const unavailable = voiceUnavailable()
  if (unavailable) return offerTaps(unavailable)
  stopSound()
  const session = new AbortController()
  capture = session
  let blocked = false
  const onLimit = () => {
    if (capture !== session) return
    retryAt = Date.now() + 60000
    setTimeout(refreshVoiceOption, 60000)
    offerTaps(ui.limited)
  }
  const said = await hear(chapter, question, {
    signal: session.signal,
    onLimit,
    onUnavailable() {
      blocked = true
      micAccess.refused()
    },
    state(name, stop) {
      if (capture === session) micState(name, stop)
    },
    meter(level) {
      if (capture === session) mic.style.setProperty('--level', level)
    },
  })
  if (capture !== session) return
  function retry() {
    const unavailable = voiceUnavailable()
    if (unavailable || blocked || missed) return offerTaps(unavailable || ui.micError)
    // One bad recording shouldn't take the mic away for the rest of the chapter.
    missed = true
    cancelMic()
    text('#teach', ui.micRetry)
  }
  if (said === null) return retry()
  let reply = matchReply(chapter, question, said)
  if (!reply) {
    let outcome = await improvise(chapter, question, said, session.signal, onLimit)
    if (capture !== session) return
    if (!outcome) return retry()
    if (outcome.live) {
      const set = locationFor(chapter, outcome)
      const shot = set === chapter ? primary : await screen(set, budget)
      if (shot.stage.warm) {
        const ready = await within(1500, session.signal, async () => {
          await shot.stage.warm(outcome.gag)
          return true
        })
        if (!ready) outcome = { ...outcome, gag: 'stare' }
      }
      if (capture !== session) {
        if (shot !== primary) shot.stage.dispose?.()
        return
      }
      if (shot !== primary) {
        install(shot)
        stage.reset(
          set.moments.find((q) =>
            [q.right, q.wrong, q.english].some((o) => o.gag === outcome.gag),
          ) ?? set.moments[0],
        )
        measure()
      }
    }
    const scripted = replies(chapter, question).find((item) => item.outcome === outcome)
    reply = { id: scripted?.id ?? 'other', outcome }
  }
  if (capture !== session) return
  missed = false
  answer({ ...reply, said })
}

function makeReplies(options) {
  $('#options').textContent = ''
  $('#options').append(
    ...options.map((reply) => {
      const button = document.createElement('button')
      button.textContent = reply.said || ui.silent
      button.onclick = () => answer(reply)
      return button
    }),
  )
}

function ask(nextIndex, wrong = false) {
  if (active !== primary) {
    active.stage.dispose?.()
    install(primary)
  }
  index = nextIndex
  $('#linkText').hidden = true
  text('#copyLink', ui.copyLink)
  question = chapter.moments[index]
  action = null
  missed = false
  closeCard()
  const unavailable = voiceUnavailable()
  if (unavailable) tapMode = true
  $('#lesson').hidden = tapMode
  $('#choices').hidden = !tapMode
  $('#reaction').hidden = true
  $('#lesson strong').hidden = exercise
  $('#translation').hidden = exercise || wrong
  $('#payoff').classList.add('waiting')
  $('#payoff').inert = true
  text(
    '#back span',
    fill(ui.count, {
      title: exercise ? ui.review : chapter.title,
      step: index + 1,
      total: chapter.moments.length,
    }),
  )
  text('#kannada', question.they.kannada)
  text('#roman', question.they.roman)
  text('#meaning', question.they.english)
  text('#lesson strong', wrong ? question.wrong.said : question.you.roman)
  text('#translation', question.you.english)
  text('#prompt', wrong ? ui.again : ui.tap)
  refreshVoiceOption()
  const options = replies(chapter, question)
  // Recall swaps the order as well as hiding the hint.
  if (exercise) options.unshift(options.splice(2, 1)[0])
  makeReplies(options)
  stage.reset(question)
  phase('question')
  measure()
  stage.idle(elapsed, 0, reduced.matches)
  stage.render()
}

async function playLine() {
  stopSound()
  if (document.hidden || game.hidden) return
  cancelMic()
  if (sound) {
    const line = (recording = speak(chapter, question))
    wake()
    const result = await line.finished
    if (recording !== line || action) return
    stopSound()
    if (result === 'blocked' || result === 'failed') {
      $('#hearCue').hidden = false
      return
    }
  }
}

async function change(index, wrong = false) {
  if (transition) return
  const current = session
  cancelMic()
  transition = true
  $('#answers').inert = true
  stopSound()
  closeCard()
  action = null
  phase('wipe')
  if (!reduced.matches && $('#curtain').animate) {
    const curtain = $('#curtain')
    const pos = (n) => ({ transform: 'translateX(' + n + '%) skewX(-8deg)' })
    const cover = curtain.animate([pos(-130), pos(0)], {
      duration: 210,
      easing: 'ease-out',
      fill: 'forwards',
    })
    await cover.finished.catch(() => {})
    if (session !== current) return
    ask(index, wrong)
    const uncover = curtain.animate([pos(0), pos(130)], {
      duration: 240,
      delay: 88,
      easing: 'ease-in',
      fill: 'both',
    })
    await uncover.finished.catch(() => {})
    if (session !== current) return
    cover.cancel()
    uncover.cancel()
  } else ask(index, wrong)
  transition = false
  $('#answers').inert = false
  playLine()
  wake()
}

function answer(reply) {
  if (action || transition || $('#game').dataset.phase !== 'question') return
  stopSound()
  cancelMic()
  phase('play')
  record(scores, index, reply)
  const { outcome, id } = reply
  const gag = shared(active.c)
    ? (stage.gag?.(outcome.gag) ?? { duration: duration(outcome.gag) })
    : actions['./gags/' + outcome.gag + '.js']
  action = {
    gag,
    outcome,
    time: 0,
    beats: beats(gag.duration),
    track: sound ? reactionSound(outcome.gag, shared(active.c)) : null,
    held: false,
    revealed: false,
    done: false,
  }
  stage.prepare?.(outcome)
  wake()
  text('#reaction h1', outcome.headline)
  text('#line', outcome.punchline)
  text('#correct', fill(ui.missed, { line: question.you.roman }))
  $('#correct').hidden = id === 'right' || exercise
  text(
    '#next',
    single ? ui.home.return : index + 1 === chapter.moments.length ? ui.result : ui.next,
  )
  text('#again', id === 'right' ? ui.wrong : ui.retry)
  $('#again').onclick = () => {
    if (action?.done && $('#game').dataset.phase === 'result') change(index, id === 'right')
  }
}

function tick(a, dt) {
  a.time += dt
  if (!a.held) {
    stage.reaction(a.gag, a.outcome, Math.min(a.time, a.beats.hold), reduced.matches)
    a.held = a.time >= a.beats.hold
    if (a.time >= a.beats.event && sound && !capture && !recording)
      a.track?.tick(a.held ? 1 : (a.time - a.beats.event) / a.gag.duration)
  }
  if (!a.revealed && a.time >= a.beats.headline) {
    a.revealed = true
    phase('result')
    $('#reaction').hidden = false
    $('#game').style.setProperty('--panel', $('#reaction').offsetHeight + 'px')
  }
  if (!a.done && a.time >= a.beats.payoff) {
    a.done = true
    $('#payoff').classList.remove('waiting')
    $('#payoff').inert = false
    $('#next').focus({ preventScroll: true })
  }
}
function draw(dt) {
  const { calls, triangles } = stage.render()
  frames++
  sample += dt
  peakCalls = Math.max(peakCalls, calls)
  peakTriangles = Math.max(peakTriangles, triangles)
  if (sample >= 1) {
    const fps = Math.round(frames / sample)
    if (!stats.hidden)
      stats.textContent = fps + ' fps · ' + peakCalls + ' calls · ' + peakTriangles + ' tris'
    if (fps < 28) stage.conserve()
    sample = frames = 0
  }
}
let pending
function wake() {
  if (!stage || pending != null || document.hidden || game.hidden) return
  last = performance.now()
  pending = requestAnimationFrame(frame)
}
function frame(now) {
  pending = null
  if (document.hidden || transition) return
  const animating = !action && (!stage.still || recording) && !reduced.matches
  if (!animating && (!action || action.done)) return
  pending = requestAnimationFrame(frame)
  // Charge the full elapsed time to acting even when skipping a render.
  const dt = Math.max(0, now - last) / 1000
  const interval = budget.low || stage.still ? 1 / 30 : 1 / 60
  if (dt < interval - 0.002) return
  last = now

  const playing = action && !action.held
  if (action && !action.done) tick(action, Math.min(0.08, dt))
  if (animating) {
    elapsed += dt
    const mouth = recording?.mouth() || 0
    stage.idle(elapsed, mouth, false)
  }
  if (!stage.still && (playing || animating)) draw(dt)
}

function report() {
  phase('card')
  if (!countedReport) {
    countedReport = true
    if (chapter === auto) view('report')
  }
  home.complete(chapter.id)
  const rows = scores.map(({ said, outcome }, i) => {
    const row = document.createElement('tr')
    const prompt = document.createElement('b')
    prompt.textContent = chapter.moments[i].they.roman
    row.insertCell().append(prompt, '“' + (said || ui.silenceSaid) + '”')
    row.insertCell().textContent = outcome.mark || ui.silenceMark
    return row
  })
  $('#card tbody').textContent = ''
  $('#card tbody').append(...rows)
  $('#card textarea').hidden = true
  text('#share', ui.sendCard)
  if (legacyCard) {
    card.setAttribute('open', '')
    $('#share').focus()
  } else card.showModal()
}
async function shareCard() {
  const button = $('#share')
  button.disabled = true
  try {
    const result = await sendReport(reportShare(ui, scores, chapter), $('#card textarea'))
    if (result === 'copied') text('#share', ui.copied)
  } finally {
    button.disabled = false
  }
}

function setup() {
  text('#hint', ui.talk)
  micState('teach')
  text('#hideHint', ui.noMic)
  text('.school b', ui.school)
  text('#congrats', ui.congrats)
  text('#remark', ui.remark)
  text('#restart', ui.restart)
  text('#finish', ui.home.finish)
  text('#review', ui.review)
  text('#curtain', ui.wipe)
  $('#volume').setAttribute('aria-label', ui.sound)
  $('#bubble').title = ui.replay
  text('#hearCue', ui.hear)
  $('#back').title = ui.home.back
  $('#volume').onclick = () => volume(!sound)
  $('#bubble').onclick = () => volume(true)
  mic.onclick = recordAnswer
  $('#hint').onclick = () => {
    const unavailable = voiceUnavailable()
    if (unavailable) return offerTaps(unavailable)
    inputMode(false)
    mic.focus({ preventScroll: true })
  }
  $('#hideHint').onclick = () => offerTaps()
  $('#next').onclick = () => {
    if (!action?.done || $('#game').dataset.phase !== 'result') return
    if (single) return home.back()
    if (index + 1 < chapter.moments.length) change(index + 1)
    else report()
  }
  $('#share').onclick = shareCard
  $('#copyLink').onclick = async () => {
    if (await copyText(autoLink(chapter.id), $('#linkText'))) text('#copyLink', ui.copied)
  }
  $('#back').onclick = home.back
  $('#finish').onclick = home.finish
  $('#restart').onclick = () => {
    startChapter()
    exercise = false
    scores = []
    change(0)
  }
  $('#review').onclick = () => {
    exercise = true
    scores = []
    change(0)
  }
  $('#card').onclose = () => {
    if ($('#game').dataset.phase === 'card') phase('result')
  }
  window.addEventListener('resize', () => {
    if (game.hidden || !stage) return
    measure()
    stage.render()
  })
  window.addEventListener('offline', () => {
    if (stage && !game.hidden && $('#game').dataset.phase === 'question') offerTaps(ui.offline)
  })
  window.addEventListener('online', refreshVoiceOption)
  function pause() {
    if (pending != null) cancelAnimationFrame(pending)
    pending = null
    action?.track?.stop()
    if (capture) inputMode(true, ui.interrupted)
    if (recording) {
      stopSound()
      $('#hearCue').hidden = false
    }
  }
  function resume() {
    if (document.hidden || game.hidden || !stage) return
    refreshVoiceOption()
    measure()
    stage.render()
    wake()
  }
  window.addEventListener('pagehide', pause)
  window.addEventListener('pageshow', resume)
  document.addEventListener('visibilitychange', () => (document.hidden ? pause() : resume()))
  reduced.addEventListener?.('change', wake)
}

function install(shot) {
  if ($('#world') !== shot.element) $('#world').replaceWith(shot.element)
  active = shot
  stage = shot.stage
  sample = frames = peakCalls = peakTriangles = 0
  if (!stats.hidden) stats.textContent = stage.still ? 'Still frames' : ''
  if (stage.still || shot.watching) return
  shot.watching = true
  shot.element.addEventListener(
    'webglcontextlost',
    () => {
      if (active !== shot) return
      stage = shot.stage = flatScreen(shot.element, shot.c)
      shot.element = $('#world')
      stage.reset(shot.c === chapter ? question : shot.c.moments[0])
      if (action) {
        stage.prepare(action.outcome)
        stage.reaction(action.gag, action.outcome, action.time)
      }
      measure()
    },
    { once: true },
  )
}

function leaveGame() {
  session++
  game.hidden = true
  phase('closed')
  if (active && active !== primary) {
    active.stage.dispose?.()
    install(primary)
  }
  cancelMic()
  stopSound()
  closeCard()
  if (pending != null) cancelAnimationFrame(pending)
  pending = null
  for (const animation of $('#curtain').getAnimations?.() || []) animation.cancel()
  transition = false
  $('#answers').inert = false
  action = null
}

async function start(selected, questionIndex) {
  chapter = selected
  text('.school span', chapter.title)
  text('#summary', chapter.done + ' ' + chapter.but)
  const current = ++session
  game.hidden = false
  document.title = chapter.title + ' · ' + ui.title
  single = questionIndex != null
  exercise = false
  scores = []
  $('#loader').hidden = false
  text('#loader p', chapter.title)
  $('#loader p').hidden = false
  $('#loader button').hidden = true
  try {
    if (primary?.c !== chapter) {
      if (primary) {
        primary.stage.dispose?.()
        primary = stage = active = null
      }
      const ready = await screen(chapter, budget)
      if (current !== session) {
        ready.stage.dispose?.()
        return
      }
      primary = ready
      install(primary)
    }
    if (!initialized) {
      setup()
      initialized = true
    }
    ask(questionIndex ?? 0)
    if (!single) startChapter()
    $('#loader').hidden = true
    playLine()
    wake()
    document.fonts?.ready.then(() => {
      if (current !== session) return
      measure()
      stage.render()
    })
  } catch (error) {
    console.error(error)
    text('#loader p', error.message.includes('WebGL') ? ui.unsupported : ui.failed)
    $('#loader button').hidden = false
  }
}
game.hidden = true
const home = openBook({
  book,
  chapter: auto,
  budget,
  reduced,
  start,
  leaveGame,
  micAccess,
  sound: soundContext,
})
home.launch()
// Check an existing denial without opening a permission prompt on entry.
async function checkPermission() {
  if (!instagram || micAccess.blocked || !navigator.permissions?.query) return
  const { state } = await navigator.permissions.query({ name: 'microphone' })
  if (state !== 'denied') return
  micAccess.refused()
  if (!game.hidden && game.dataset.phase === 'question' && stage) inputMode(true, ui.externalMic)
}
checkPermission().catch(() => {}) // Older WebViews don't support querying microphone access.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  // Don't make the offline cache compete with the first picture or the fonts.
  document.fonts.ready.then(() => navigator.serviceWorker.register('/offline.js')).catch(() => {})
}
