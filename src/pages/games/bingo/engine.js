// src/pages/games/bingo/engine.js
// Pure 75-ball Bingo (US-style, 5x5 card, B-I-N-G-O columns, free centre)
// logic. No React. One device acts as the caller for everyone at the table;
// the caller's cards mark themselves as numbers are drawn, players' cards
// are marked by hand (toggleMark).
// "Tombola" and "Bingo" are the same call-and-mark game to most families,
// so this one screen covers both.

import { mulberry32 } from '../lib/deck'

export const LETTERS = ['B', 'I', 'N', 'G', 'O']
export const COLUMN_RANGES = [
  [1, 15],
  [16, 30],
  [31, 45],
  [46, 60],
  [61, 75],
]
export const POOL_SIZE = 75

function shuffledRange(min, max, rng) {
  const arr = []
  for (let n = min; n <= max; n++) arr.push(n)
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

// A card is a 5x5 grid of { value, marked }. Column c's values come from
// COLUMN_RANGES[c]; the centre cell (row 2, col 2) is a free space, already
// marked.
export function createCard(rng = Math.random) {
  const grid = Array.from({ length: 5 }, () => Array(5).fill(null))
  for (let c = 0; c < 5; c++) {
    const [min, max] = COLUMN_RANGES[c]
    const needed = c === 2 ? 4 : 5 // N column skips the free centre
    const values = shuffledRange(min, max, rng).slice(0, needed)
    let vi = 0
    for (let r = 0; r < 5; r++) {
      if (r === 2 && c === 2) {
        grid[r][c] = { value: 'FREE', marked: true }
      } else {
        grid[r][c] = { value: values[vi], marked: false }
        vi++
      }
    }
  }
  return grid
}

export function markNumber(card, number) {
  return card.map((row) =>
    row.map((cell) => (cell.value === number ? { ...cell, marked: true } : cell)),
  )
}

export function hasLine(card) {
  for (let r = 0; r < 5; r++) if (card[r].every((cell) => cell.marked)) return true
  for (let c = 0; c < 5; c++) if (card.every((row) => row[c].marked)) return true
  if ([0, 1, 2, 3, 4].every((i) => card[i][i].marked)) return true
  if ([0, 1, 2, 3, 4].every((i) => card[i][4 - i].marked)) return true
  return false
}

export function hasFullHouse(card) {
  return card.every((row) => row.every((cell) => cell.marked))
}

export function createGame(numCards, rng = Math.random) {
  return {
    cards: Array.from({ length: numCards }, () => createCard(rng)),
    queue: shuffledRange(1, POOL_SIZE, rng),
    drawn: [],
    lineWinners: [],
    fullHouseWinners: [],
    over: false,
  }
}

// Re-checks every card for a line / full house. Winners are recomputed from
// the marks each time (not just appended) so unmarking a mis-tap takes a
// card back off the winners list. `newly` lists card indices that have just
// reached a line / full house compared with the previous state.
function scoreCards(state, cards) {
  const lineWinners = []
  const fullHouseWinners = []
  cards.forEach((card, i) => {
    if (hasLine(card)) lineWinners.push(i)
    if (hasFullHouse(card)) fullHouseWinners.push(i)
  })
  const newly = {
    line: lineWinners.filter((i) => !state.lineWinners.includes(i)),
    fullHouse: fullHouseWinners.filter((i) => !state.fullHouseWinners.includes(i)),
  }
  return { cards, lineWinners, fullHouseWinners, over: fullHouseWinners.length > 0, newly }
}

// Returns { state, number, newly }, a NEW state, never mutates the input.
// `number` is null once the pool is exhausted or the game is over. Cards on
// the caller's phone are marked automatically.
export function drawNumber(state) {
  if (state.over || state.queue.length === 0) {
    return { state, number: null, newly: { line: [], fullHouse: [] } }
  }
  const [number, ...queue] = state.queue
  const drawn = [...state.drawn, number]
  const { newly, ...scored } = scoreCards(state, state.cards.map((card) => markNumber(card, number)))
  return { state: { ...state, ...scored, queue, drawn }, number, newly }
}

// Flips one cell's mark by hand (the free centre stays marked). Returns
// { state, newly } like drawNumber.
export function toggleMark(state, cardIndex, r, c) {
  const cell = state.cards[cardIndex][r][c]
  if (cell.value === 'FREE') return { state, newly: { line: [], fullHouse: [] } }
  const cards = state.cards.map((card, ci) =>
    ci !== cardIndex
      ? card
      : card.map((row, ri) => row.map((x, cj) => (ri === r && cj === c ? { ...x, marked: !x.marked } : x))),
  )
  const { newly, ...scored } = scoreCards(state, cards)
  return { state: { ...state, ...scored }, newly }
}

// Clears every hand-made mark (keeps the free centre).
export function clearMarks(state) {
  const cards = state.cards.map((card) => card.map((row) => row.map((x) => ({ ...x, marked: x.value === 'FREE' }))))
  const { newly, ...scored } = scoreCards(state, cards)
  return { ...state, ...scored }
}


// ---------- online ----------
// The host calls, everyone has a card, and the table is worked out from the
// log. Cards and the order of the balls come from the seed. A row is
// { seat, data }: { call: true } from the host, or { claim: 'line' | 'house' }.
// A claim only counts if every number in it really has been called.

export function onlineCard(seed, seat) {
  return createCard(mulberry32(seed + 1000 * (seat + 1)))
}

export function replayOnline(players, seed, log) {
  const queue = shuffledRange(1, POOL_SIZE, mulberry32(seed))
  const state = { drawn: [], line: null, house: null, last: null }
  const covered = (seat) => {
    const called = new Set(state.drawn)
    return onlineCard(seed, seat).map((row) => row.map((cell) => ({ ...cell, marked: cell.marked || called.has(cell.value) })))
  }
  for (const { seat, data } of log) {
    if (!data || state.house != null || seat >= players) continue
    if (data.call && seat === 0 && state.drawn.length < POOL_SIZE) {
      state.drawn = [...state.drawn, queue[state.drawn.length]]
      state.last = null
    } else if (data.claim === 'line' && state.line == null) {
      const good = hasLine(covered(seat))
      if (good) state.line = seat
      state.last = { seat, claim: 'line', good }
    } else if (data.claim === 'house') {
      const good = hasFullHouse(covered(seat))
      if (good) state.house = seat
      state.last = { seat, claim: 'house', good }
    }
  }
  return state
}
