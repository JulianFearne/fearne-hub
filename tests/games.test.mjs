import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mulberry32 } from '../src/pages/games/lib/deck'
import * as clash from '../src/pages/games/colour-clash/engine'
import * as dice from '../src/pages/games/dice/engine'
import * as sketch from '../src/pages/games/sketch/engine'
import * as bingo from '../src/pages/games/bingo/engine'
import * as word from '../src/pages/games/word/engine'
import { ANSWERS } from '../src/pages/games/word/words'
import * as ttt from '../src/pages/games/tic-tac-toe/engine'
import { chooseUltimate } from '../src/pages/games/tic-tac-toe/ai'
import * as hangman from '../src/pages/games/hangman/engine'
import * as sudoku from '../src/pages/games/sudoku/engine'
import * as freecell from '../src/pages/games/freecell/engine'
import * as c4 from '../src/pages/games/connect-four/engine'
import { chooseMove as c4Move } from '../src/pages/games/connect-four/ai'
import * as iq from '../src/pages/games/iq-puzzler/puzzle'
import * as gravity from '../src/pages/games/gravity-well/engine'
import { brake } from '../src/pages/games/gravity-well/ai'
import { TRAINING, nextStep, startTraining } from '../src/pages/games/gravity-well/training'

// ---------- games replayed from a log ----------

test('Colour Clash: whole games finish, and every card stays in play', () => {
  for (let seed = 1; seed <= 40; seed++) {
    const players = 2 + (seed % 3)
    const log = []
    let state = clash.replay(players, seed, log)
    const count = (s) => s.hands.flat().length + s.stock.length + s.pile.length + 1
    const all = count(state)
    while (state.winner == null && log.length < 1500) {
      log.push({ seat: state.turn, data: clash.chooseMove(state) })
      const next = clash.replay(players, seed, log)
      assert.ok(next.moves > state.moves, 'the computer made a move that counts')
      state = next
      assert.equal(count(state), all)
    }
    assert.notEqual(state.winner, null)
    assert.equal(state.hands[state.winner].length, 0)
  }
})

test('Colour Clash ignores moves out of turn', () => {
  const state = clash.replay(2, 5, [{ seat: 1, data: { draw: true } }])
  assert.equal(state.moves, 0)
  assert.equal(state.hands[1].length, clash.HAND_SIZE)
})

test('Family Dice: scoring', () => {
  const s = dice.scoreFor
  const key = (part) => dice.BOXES.find((b) => b.key.toLowerCase().includes(part) || b.label?.toLowerCase().includes(part)).key
  assert.equal(s(key('full'), [2, 2, 3, 3, 3]), 25)
  assert.equal(s(key('full'), [2, 2, 3, 3, 4]), 0)
  assert.equal(s(key('chance'), [1, 2, 3, 4, 6]), 16)
  const upper = Object.fromEntries(dice.BOXES.filter((b) => b.upper).map((b, i) => [b.key, (i + 1) * 3]))
  assert.equal(dice.upperTotal(upper), dice.BONUS_AT)
  assert.equal(dice.total(upper), dice.BONUS_AT + dice.BONUS)
})

test('Family Dice: a whole game ends with every box filled', () => {
  const rng = mulberry32(3)
  const log = []
  let state = dice.replay(3, log)
  while (!state.over) {
    const seat = state.turn
    log.push({ seat, data: { roll: dice.rollDice([], rng) } })
    log.push({ seat, data: { box: dice.BOXES.find((b) => state.sheets[seat][b.key] == null).key } })
    state = dice.replay(3, log)
    assert.ok(log.length < 500)
  }
  assert.equal(log.length, 3 * dice.BOXES.length * 2)
  assert.ok(state.winners.length >= 1)
})

test('Sketch and Guess: guesses score, late and early "time is up" rows are ignored', () => {
  const words = Array.from({ length: 30 }, (_, i) => `word number ${i}`)
  const start = sketch.replay(3, 9, [], words)
  const right = { guess: start.choices[1] }
  const log = [
    { seat: 1, data: { pick: 0 } }, // not the drawer
    { seat: 0, data: { pick: 1, at: 1 } },
    { seat: 0, data: right }, // the drawer can't guess
    { seat: 1, data: right },
    { seat: 1, data: right }, // twice counts once
    { seat: 2, data: { end: 4 } },
  ]
  const mid = sketch.replay(3, 9, log, words)
  assert.equal(mid.round, 0)
  assert.equal(mid.scores[1], sketch.GUESS_POINTS[0])
  assert.equal(mid.scores[0], sketch.DRAWER_POINTS)
  const done = sketch.replay(3, 9, [...log, { seat: 1, data: { end: 0 } }, { seat: 2, data: { end: 0 } }], words)
  assert.equal(done.round, 1)
  assert.equal(done.drawer, 1)
  assert.ok(sketch.sameWord('Ice-cream', 'ice creams'))
  assert.ok(sketch.isClose('elephent', 'elephant'))
  assert.ok(!sketch.isClose('elephant', 'elephant'))
})

test('Bingo online: a claim only counts when it is true', () => {
  const log = [{ seat: 1, data: { claim: 'house' } }]
  assert.deepEqual(bingo.replayOnline(2, 4, log).last, { seat: 1, claim: 'house', good: false })
  for (let i = 0; i < bingo.POOL_SIZE; i++) log.push({ seat: 0, data: { call: true } })
  log.push({ seat: 1, data: { claim: 'line' } }, { seat: 1, data: { claim: 'house' } })
  const end = bingo.replayOnline(2, 4, log)
  assert.equal(new Set(end.drawn).size, bingo.POOL_SIZE)
  assert.equal(end.line, 1)
  assert.equal(end.house, 1)
})

// ---------- puzzles ----------

test('Fearne Five: marks, including letters guessed twice', () => {
  assert.deepEqual(word.markGuess('crane', 'crane'), Array(5).fill('right'))
  assert.deepEqual(word.markGuess('speed', 'abide'), ['no', 'no', 'near', 'no', 'near'])
  assert.deepEqual(word.markGuess('allay', 'loyal'), ['no', 'near', 'near', 'right', 'near'])
  assert.equal(new Set(ANSWERS).size, ANSWERS.length)
  assert.ok(ANSWERS.every((w) => /^[a-z]{5}$/.test(w)))
  assert.equal(word.wordFor(0), word.wordFor(ANSWERS.length))
})

test('Sudoku: every puzzle has one answer', () => {
  for (const level of Object.keys(sudoku.DIFFICULTY_REMOVALS)) {
    const { puzzle, solution } = sudoku.generatePuzzle(level, mulberry32(8))
    assert.equal(sudoku.countSolutions([...puzzle]), 1)
    assert.ok(sudoku.isSolved(solution, solution))
  }
})

test('Freecell: a deal is 52 different cards', () => {
  const deal = freecell.dealGame(mulberry32(2))
  const cards = deal.tableau.flat()
  assert.equal(new Set(cards.map((c) => `${c.rank}${c.suit}`)).size, 52)
  assert.ok(!freecell.isWon(deal))
})

test('Hangman: a word sent by link comes back the same', () => {
  for (const text of ['ice cream', "ROCK 'N' ROLL", 'Zebra']) {
    const code = hangman.hideWord(text)
    assert.equal(hangman.revealWord(code), hangman.cleanWord(text))
    assert.ok(!code.toLowerCase().includes('cream'))
  }
  assert.ok(!hangman.revealWord('%%%'))
})

test('IQ Puzzler: every challenge is a full board', () => {
  for (const level of Object.keys(iq.LEVELS)) {
    for (let n = 1; n <= iq.CHALLENGES_PER_LEVEL; n++) {
      const c = iq.makeChallenge(level, n)
      assert.ok(iq.isSolved(c.solution))
      assert.equal(new Set(c.solution.flatMap((p) => iq.cellsOf(p).map(String))).size, iq.COLS * iq.ROWS)
      assert.equal(c.loose.length, iq.LEVELS[level].toPlace)
    }
  }
})

// ---------- computer players ----------

test('Ultimate Tic Tac Toe: computer games finish with legal moves', () => {
  const rng = mulberry32(5)
  for (let g = 0; g < 5; g++) {
    let state = ttt.createUltimate()
    let moves = 0
    while (ttt.ultimateMoves(state).length) {
      const move = chooseUltimate(state, g % 2 ? 'easy' : 'medium', rng)
      assert.ok(ttt.ultimateMoves(state).includes(move))
      state = ttt.playUltimate(state, move)
      assert.ok(++moves <= 81)
    }
  }
})

test('Connect Four: hard takes a win and blocks one', () => {
  const after = (cols) => cols.reduce((b, [col, side]) => c4.applyMove(b, col, side).board ?? c4.applyMove(b, col, side), c4.createBoard())
  const three = (side, other) => after([[0, side], [0, other], [1, side], [1, other], [2, side]])
  assert.equal(c4Move(three(1, 2), 1, 'hard', { ms: 200 }), 3)
  assert.equal(c4Move(three(2, 1), 1, 'hard', { ms: 200 }), 3)
})

// ---------- Gravity Well's first flight ----------

test('Gravity Well: the lesson can be flown from start to finish', () => {
  const { game, lesson } = startTraining('easy')
  const view = { waypoint: null }
  const input = { left: false, right: false }
  const run = (seconds, act) => {
    const from = lesson.step
    for (let i = 0; i < seconds * 60; i++) {
      const me = gravity.fighterOf(game, 0)
      if (me) act(me)
      gravity.step(game, gravity.STEP)
      for (const ev of gravity.takeEvents(game)) if (ev.type === 'shot' && ev.owner === 0) lesson.shots += 1
      if (nextStep(game, lesson, view, input)) break
    }
    assert.equal(lesson.step, from + 1, TRAINING[from].text(true))
  }
  run(5, (me) => (me.thrust = true))
  input.left = true
  run(3, (me) => {
    me.thrust = false
    me.turn = -1
  })
  input.left = false
  run(20, (me) => brake(game, me))
  assert.notEqual(view.waypoint, null)
  game.planets[view.waypoint].owner = 0 // landed
  run(1, () => {})
  run(10, (me) => {
    me.turn = 0
    me.fire = true
  })
  assert.equal(lesson.step, TRAINING.length - 1)
})
