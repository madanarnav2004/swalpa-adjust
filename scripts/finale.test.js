import test from 'node:test'
import assert from 'node:assert/strict'
import { access } from 'node:fs/promises'
import book from '../content/book.json' with { type: 'json' }
import { allPages, chapterScenes, replies } from '../web/engine.js'
import { built, frameKey, shared } from '../web/catalog.js'
import { matchReply, settle } from '../web/match.js'
import { cues, loopSeconds, music, tamate } from '../web/finale/score.js'
import { sampleRate, synthesize } from '../web/audio/foley.js'

const bonus = book.bonus

test('the bonus lesson is playable without becoming a twenty-first plank', () => {
  assert.equal(book.chapters.length, 20)
  assert.equal(allPages(book).at(-1), bonus)
  assert.ok(shared(bonus))
  assert.equal(bonus.moments.length, 3)
  for (const { gag } of chapterScenes(bonus)) assert.ok(built(gag), gag)
})

test('every way to be turned away has a Lite frame, and so does the party', async () => {
  const keys = chapterScenes(bonus).map(({ gag }) => frameKey(bonus, gag))
  for (const key of [...keys, 'base', 'base-talk', 'stare', 'party'])
    await access('public/frames/stag/' + key + '.webp')
})

test('the bouncer hears each scripted line, and your mother is not your family', () => {
  for (const q of bonus.moments)
    for (const { id, said } of replies(bonus, q).filter((r) => r.id !== 'silence'))
      assert.equal(matchReply(bonus, q, settle(bonus, q, said, said))?.id, id, said)
  assert.equal(matchReply(bonus, bonus.moments[1], 'Amma barthare').id, 'wrong')
})

test('the film and its sound share one clock', () => {
  for (const [i, [at, name]] of cues.entries()) {
    assert.ok(i === 0 || at >= cues[i - 1][0], 'Cues must be in order')
    assert.ok(synthesize(name).length > 0)
  }
  assert.ok(music[1] - music[0] > loopSeconds)
  const loop = tamate()
  assert.equal(loop.length, Math.round(loopSeconds * sampleRate))
  assert.ok(loop.every((v) => Number.isFinite(v) && Math.abs(v) <= 0.73))
})
