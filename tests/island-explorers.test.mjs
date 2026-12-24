import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mulberry32 } from '../src/pages/games/lib/deck'
import * as island from '../src/pages/games/island-explorers/engine'

const every = (fn) => {
  for (const { key } of island.STOPS) for (const level of island.LEVELS) for (let seed = 1; seed <= 150; seed++) fn(key, level, mulberry32(seed))
}

test('Island Explorers: every question can be answered, one way only', () => {
  every((stop, level, rng) => {
    const q = island.makeQuestion(stop, level, rng)
    const where = `${stop} ${level}: ${JSON.stringify(q)}`
    if (q.kind === 'choose') {
      assert.equal(q.choices.length, 3, where)
      assert.equal(new Set(q.choices.map((c) => c.id)).size, 3, where)
      assert.equal(q.choices.filter((c) => c.id === q.answer).length, 1, where)
    } else if (q.kind === 'spell') {
      const tiles = [...q.tiles]
      for (const letter of q.answer) {
        assert.ok(tiles.includes(letter), where)
        tiles.splice(tiles.indexOf(letter), 1)
      }
    } else {
      assert.ok(q.coins.includes(1) && q.answer > 0, where)
    }
  })
})

test('Island Explorers: the sums, counts and number lines are right and stay within 20', () => {
  every((stop, level, rng) => {
    const { show, answer, ask } = island.makeQuestion(stop, level, rng)
    if (show?.type === 'count') assert.equal(answer, String(show.n))
    if (show?.type === 'sum') {
      assert.equal(Number(answer), show.take ? show.a - show.b : show.a + show.b)
      assert.ok(Math.max(show.a, Number(answer)) <= [5, 10, 20][level - 1])
    }
    if (show?.type === 'line') {
      const step = show.line[1] - show.line[0]
      show.line.forEach((n, i) => assert.ok(n >= 0 && n <= 20 && n === show.line[0] + i * step, ask))
      assert.equal(answer, String(show.line[show.gap]))
    }
  })
})

test('Island Explorers: a trip never asks the same thing twice running', () => {
  every((stop, level, rng) => {
    const round = island.makeRound(stop, level, rng)
    assert.equal(round.length, island.ROUND)
    round.slice(1).forEach((q, i) => assert.notEqual(q.id, round[i].id))
  })
})

test('Island Explorers: stars add up and open the next level', () => {
  let p = island.addStar({}, 'farm', 1)
  assert.equal(island.addStar(p, 'farm', 1), p)
  assert.equal(island.nextLevel(p, 'farm'), 2)
  p = island.addStar(island.addStar(p, 'farm', 3), 'farm', 2)
  assert.deepEqual(p, { farm: [1, 2, 3] })
  assert.equal(island.allStars(p), 3)
  assert.ok(island.isProgress(p) && !island.isProgress([]) && !island.isProgress({ farm: 2 }))
})
