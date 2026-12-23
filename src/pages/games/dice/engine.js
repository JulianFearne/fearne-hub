// src/pages/games/dice/engine.js
// Pure Family Dice rules: five dice, up to three rolls a turn, thirteen boxes
// to fill. No React.
//
// A game is a list of moves replayed into a table, the same way offline and
// online. A move is { seat, data } where data is
//   { roll: [5 numbers] }   the dice after the roll, kept ones included
//   { box: 'fours' }        write the dice into that box, ending the turn

const sum = (dice) => dice.reduce((a, b) => a + b, 0)
const counts = (dice) => [1, 2, 3, 4, 5, 6].map((n) => dice.filter((d) => d === n).length)
const most = (dice) => Math.max(...counts(dice))
const hasRun = (dice, length) => [1, 2, 3, 4, 5, 6].some((from) => Array.from({ length }, (_, i) => from + i).every((n) => dice.includes(n)))
const upper = (n) => (dice) => n * dice.filter((d) => d === n).length

export const BOXES = [
  { key: 'ones', label: 'Ones', upper: true, score: upper(1) },
  { key: 'twos', label: 'Twos', upper: true, score: upper(2) },
  { key: 'threes', label: 'Threes', upper: true, score: upper(3) },
  { key: 'fours', label: 'Fours', upper: true, score: upper(4) },
  { key: 'fives', label: 'Fives', upper: true, score: upper(5) },
  { key: 'sixes', label: 'Sixes', upper: true, score: upper(6) },
  { key: 'three', label: 'Three the same', hint: 'all dice', score: (d) => (most(d) >= 3 ? sum(d) : 0) },
  { key: 'four', label: 'Four the same', hint: 'all dice', score: (d) => (most(d) >= 4 ? sum(d) : 0) },
  { key: 'house', label: 'Full house', hint: '25', score: (d) => (counts(d).includes(3) && counts(d).includes(2) ? 25 : 0) },
  { key: 'short', label: 'Run of four', hint: '30', score: (d) => (hasRun(d, 4) ? 30 : 0) },
  { key: 'long', label: 'Run of five', hint: '40', score: (d) => (hasRun(d, 5) ? 40 : 0) },
  { key: 'fiver', label: 'All five!', hint: '50', score: (d) => (most(d) === 5 ? 50 : 0) },
  { key: 'chance', label: 'Anything', hint: 'all dice', score: sum },
]
const BY_KEY = Object.fromEntries(BOXES.map((b) => [b.key, b]))

export const ROLLS = 3
export const BONUS_AT = 63
export const BONUS = 35

export const upperTotal = (sheet) => BOXES.filter((b) => b.upper).reduce((t, b) => t + (sheet[b.key] ?? 0), 0)
export const total = (sheet) => sum(Object.values(sheet)) + (upperTotal(sheet) >= BONUS_AT ? BONUS : 0)
export const scoreFor = (key, dice) => BY_KEY[key].score(dice)

export function rollDice(kept = [], random = Math.random) {
  return Array.from({ length: 5 }, (_, i) => kept[i] ?? 1 + Math.floor(random() * 6))
}

export function replay(players, moves) {
  const state = { players, sheets: Array.from({ length: players }, () => ({})), turn: 0, dice: null, rolls: 0, over: false, winners: [], last: null, moves: 0 }
  for (const { seat, data } of moves) {
    if (state.over || seat !== state.turn || !data) continue
    if (data.roll) {
      if (state.rolls >= ROLLS || data.roll.length !== 5 || !data.roll.every((d) => d >= 1 && d <= 6)) continue
      state.dice = data.roll
      state.rolls += 1
    } else if (BY_KEY[data.box]) {
      const sheet = state.sheets[seat]
      if (!state.dice || sheet[data.box] != null) continue
      const points = scoreFor(data.box, state.dice)
      state.sheets[seat] = { ...sheet, [data.box]: points }
      state.last = { seat, box: data.box, points }
      state.dice = null
      state.rolls = 0
      state.turn = (seat + 1) % players
    } else continue
    state.moves += 1
  }
  state.over = state.sheets.every((s) => Object.keys(s).length === BOXES.length)
  if (state.over) {
    const totals = state.sheets.map(total)
    const top = Math.max(...totals)
    state.winners = totals.flatMap((t, i) => (t === top ? [i] : []))
    state.turn = null
  }
  return state
}
