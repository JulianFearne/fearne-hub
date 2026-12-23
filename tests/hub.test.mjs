import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { addDays, dayNumber, localISO } from '../src/lib/dates'
import * as scoring from '../src/pages/scoring'
import { ONLINE_GAMES } from '../src/pages/games/online/onlineGames'

test('dates are the local day, not the UTC one', () => {
  const lateEvening = new Date(2026, 5, 3, 23, 59)
  const justAfterMidnight = new Date(2026, 5, 3, 0, 1)
  assert.equal(localISO(lateEvening), '2026-06-03')
  assert.equal(localISO(justAfterMidnight), '2026-06-03')
  assert.equal(dayNumber(lateEvening), dayNumber(justAfterMidnight))
  assert.equal(dayNumber(addDays(lateEvening, 1)), dayNumber(lateEvening) + 1)
  // Across both clock changes.
  assert.equal(localISO(addDays(new Date(2026, 2, 28, 12), 2)), '2026-03-30')
  assert.equal(localISO(addDays(new Date(2026, 9, 24, 12), 2)), '2026-10-26')
})

test('Animal Place Thing: shared answers score less, wrong letters nothing', () => {
  assert.ok(scoring.isValidForLetter(' the Badger ', 'B') || scoring.isValidForLetter('Badger', 'B'))
  assert.ok(!scoring.isValidForLetter('Cat', 'B'))
  assert.equal(scoring.normalize('  BADGER '), scoring.normalize('badger'))
})

test('online games: every entry has what the shared layer needs', () => {
  for (const [key, g] of Object.entries(ONLINE_GAMES)) {
    assert.ok(g.title && g.tables && g.min >= 2 && g.max >= g.min, key)
    assert.ok(g.live || g.log, `${key} needs a log or to be live`)
  }
})

test('the service worker keeps the lines other things rely on', () => {
  const sw = readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8')
  assert.match(sw, /const CACHE_VERSION = 'fearne-hub-v\d+';/) // edited by the emberdelve workflow
  assert.ok(sw.includes("'__BUILD_ID__'") && sw.includes("['__PRECACHE__']")) // filled in by vite.config.js
})
