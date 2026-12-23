// src/pages/games/sketch/engine.js
// Pure Sketch and Guess rules, worked out by replaying the log. No React.
// Everyone draws ROUNDS_EACH times. Rows in the log are { seat, data }:
//   { pick, at }     the drawer chose word 0, 1 or 2 (at = when, for the clock)
//   { lines: [] }    what the drawer drew: [{ colour, width, points: [x, y, ...] }]
//   { undo: true }   the drawer took back the last line
//   { wipe: true }   the drawer started again
//   { guess: text }  anyone else
//   { end: round }   time's up, or the drawer gave up
//
// The words come from the seed, so they're the same on every phone.

import { mulberry32, shuffle } from '../lib/deck'

export const ROUNDS_EACH = 2
export const ROUND_SECONDS = 90
export const GUESS_POINTS = [5, 4, 3] // by order, then 2
export const DRAWER_POINTS = 2 // for each person who gets it

const plain = (text) =>
  String(text)
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
export const sameWord = (a, b) => plain(a) === plain(b) || plain(a) === `${plain(b)}s` || `${plain(a)}s` === plain(b)

// One letter out, or the right word inside a longer guess.
export function isClose(guess, word) {
  const a = plain(guess)
  const b = plain(word)
  if (b.length < 4 || sameWord(a, b)) return false
  if (a.includes(b)) return true
  if (Math.abs(a.length - b.length) > 1) return false
  let i = 0
  while (i < a.length && a[i] === b[i]) i++
  return a.slice(i + 1) === b.slice(i + 1) || a.slice(i) === b.slice(i + 1) || a.slice(i + 1) === b.slice(i)
}

export function replay(players, seed, log, words) {
  const bag = shuffle(words, mulberry32(seed))
  const rounds = players * ROUNDS_EACH
  const state = {
    round: 0,
    rounds,
    drawer: 0,
    phase: 'choose', // 'choose' | 'draw' | 'over'
    choices: bag.slice(0, 3),
    word: null,
    at: null,
    lines: [],
    guesses: [], // this round: { seat, text, right, close }
    scores: Array(players).fill(0),
    before: null, // the round just gone: { word, drawer, right }
  }

  function endRound() {
    state.before = { word: state.word, drawer: state.drawer, right: state.guesses.filter((g) => g.right).map((g) => g.seat) }
    state.round += 1
    state.word = null
    state.at = null
    state.lines = []
    state.guesses = []
    if (state.round >= rounds) {
      state.phase = 'over'
      return
    }
    state.phase = 'choose'
    state.drawer = state.round % players
    state.choices = [0, 1, 2].map((i) => bag[(state.round * 3 + i) % bag.length])
  }

  for (const { seat, data } of log) {
    if (!data || state.phase === 'over') continue
    const drawing = seat === state.drawer
    if (state.phase === 'choose') {
      if (drawing && state.choices[data.pick]) {
        state.word = state.choices[data.pick]
        state.at = data.at
        state.phase = 'draw'
      }
      continue
    }
    if (data.end === state.round) endRound()
    else if (drawing && Array.isArray(data.lines)) state.lines = [...state.lines, ...data.lines]
    else if (drawing && data.undo) state.lines = state.lines.slice(0, -1)
    else if (drawing && data.wipe) state.lines = []
    else if (!drawing && data.guess && !state.guesses.some((g) => g.seat === seat && g.right)) {
      const right = sameWord(data.guess, state.word)
      if (right) {
        const place = state.guesses.filter((g) => g.right).length
        state.scores[seat] += GUESS_POINTS[place] ?? 2
        state.scores[state.drawer] += DRAWER_POINTS
      }
      state.guesses = [...state.guesses, { seat, text: String(data.guess).slice(0, 40), right, close: !right && isClose(data.guess, state.word) }]
      if (state.guesses.filter((g) => g.right).length === players - 1) endRound()
    }
  }
  const top = Math.max(...state.scores)
  state.winners = state.phase === 'over' && top > 0 ? state.scores.flatMap((s, i) => (s === top ? [i] : [])) : []
  return state
}
