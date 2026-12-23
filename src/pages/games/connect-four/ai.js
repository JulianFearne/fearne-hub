// src/pages/games/connect-four/ai.js
// The computer player. It looks ahead with alpha-beta search, one move deeper
// at a time until its thinking time runs out, remembering positions it has
// already scored. Easy looks two moves ahead and sometimes plays anywhere;
// Medium looks five ahead; Hard thinks for as long as it's allowed, which on
// a phone is around a dozen moves, and to the very end once the board fills.

import { COLS, ROWS, getValidColumns, SEAT_1 } from './engine'

const WIN = 1000000
const ORDER = [3, 2, 4, 1, 5, 0, 6] // the middle first: it's usually best
const LEVELS = {
  easy: { depth: 2, random: 0.35 },
  medium: { depth: 5, random: 0 },
  hard: { depth: 42, random: 0, ms: 700 },
}

// Every line of four, as cell numbers (row * 7 + column, from the top), and
// for each cell the lines that pass through it.
const LINES = []
for (let r = 0; r < ROWS; r++) {
  for (let c = 0; c < COLS; c++) {
    for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) {
      const er = r + dr * 3
      const ec = c + dc * 3
      if (er < ROWS && ec >= 0 && ec < COLS) LINES.push([0, 1, 2, 3].map((i) => (r + dr * i) * COLS + c + dc * i))
    }
  }
}
const LINES_AT = Array.from({ length: ROWS * COLS }, (_, cell) => LINES.filter((l) => l.includes(cell)))

// Two random numbers per cell and side, to give every position its own key.
const KEYS = (() => {
  let s = 12345
  const next = () => (s = (Math.imul(s, 1103515245) + 12345) >>> 0)
  return Array.from({ length: 3 }, () => Array.from({ length: ROWS * COLS }, () => [next() & 0x1fffff, next()]))
})()

class OutOfTime extends Error {}

function makeSearch(board, deadline) {
  const cells = Int8Array.from(board.flat())
  const free = Array.from({ length: COLS }, (_, c) => {
    let r = ROWS - 1
    while (r >= 0 && cells[r * COLS + c]) r--
    return r
  })
  let empties = cells.filter((v) => !v).length
  let hi = 0
  let lo = 0
  let nodes = 0
  let seen = new Map()

  const toggle = (cell, side) => {
    hi ^= KEYS[side][cell][0]
    lo = (lo ^ KEYS[side][cell][1]) >>> 0
  }
  cells.forEach((side, cell) => side && toggle(cell, side))

  function wins(cell, side) {
    for (const [a, b, c, d] of LINES_AT[cell]) {
      if ((cells[a] === side || a === cell) && (cells[b] === side || b === cell) && (cells[c] === side || c === cell) && (cells[d] === side || d === cell)) return true
    }
    return false
  }

  function put(col, side) {
    const cell = free[col] * COLS + col
    cells[cell] = side
    free[col] -= 1
    empties -= 1
    toggle(cell, side)
  }

  function takeBack(col, side) {
    free[col] += 1
    const cell = free[col] * COLS + col
    cells[cell] = 0
    empties += 1
    toggle(cell, side)
  }

  // How good the position looks to `side`: lines still open to one side only.
  function judge(side) {
    let score = 0
    for (const [a, b, c, d] of LINES) {
      let mine = 0
      let theirs = 0
      for (const v of [cells[a], cells[b], cells[c], cells[d]]) {
        if (v === side) mine++
        else if (v) theirs++
      }
      if (mine && theirs) continue
      if (mine) score += mine === 3 ? 12 : mine === 2 ? 3 : 1
      else if (theirs) score -= theirs === 3 ? 12 : theirs === 2 ? 3 : 1
    }
    return score
  }

  function search(side, depth, alpha, beta) {
    if (deadline && (++nodes & 1023) === 0 && performance.now() > deadline) throw new OutOfTime()
    if (!empties) return 0
    for (const c of ORDER) if (free[c] >= 0 && wins(free[c] * COLS + c, side)) return WIN + empties // sooner is better
    if (!depth) return judge(side)

    const key = hi * 4294967296 + lo
    const known = seen.get(key)
    if (known && known.depth >= depth) {
      if (known.bound === 0) return known.score
      if (known.bound > 0 && known.score >= beta) return known.score
      if (known.bound < 0 && known.score <= alpha) return known.score
    }
    const from = alpha
    let best = -Infinity
    for (const c of ORDER) {
      if (free[c] < 0) continue
      put(c, side)
      let score
      try {
        score = -search(3 - side, depth - 1, -beta, -alpha)
      } finally {
        takeBack(c, side)
      }
      if (score > best) best = score
      if (best > alpha) alpha = best
      if (alpha >= beta) break
    }
    seen.set(key, { depth, score: best, bound: best >= beta ? 1 : best <= from ? -1 : 0 })
    return best
  }

  // The best column at one depth, trying last time's best first.
  function bestAt(side, depth, first) {
    const cols = [first, ...ORDER].filter((c, i, all) => c != null && free[c] >= 0 && all.indexOf(c) === i)
    let best = { col: cols[0], score: -Infinity }
    for (const c of cols) {
      if (wins(free[c] * COLS + c, side)) return { col: c, score: WIN + empties }
      put(c, side)
      let score
      try {
        score = -search(3 - side, depth - 1, -Infinity, -best.score)
      } finally {
        takeBack(c, side)
      }
      if (score > best.score) best = { col: c, score }
    }
    return best
  }

  return {
    bestAt,
    empties,
    forget: () => {
      seen = new Map()
    },
  }
}

// The column the computer plays, or null on a full board.
export function chooseMove(board, side = SEAT_1, difficulty = 'medium', { ms, random = Math.random } = {}) {
  const valid = getValidColumns(board)
  if (!valid.length) return null
  const level = LEVELS[difficulty] ?? LEVELS.medium
  const budget = ms ?? level.ms

  const search = makeSearch(board, budget && performance.now() + budget)
  let best = search.bestAt(side, 1)
  if (best.score >= WIN) return best.col // a win on the spot
  const deepest = Math.min(level.depth, search.empties)
  try {
    for (let depth = 2; depth <= deepest; depth++) {
      if (!budget) search.forget()
      best = search.bestAt(side, depth, best.col)
      if (Math.abs(best.score) >= WIN) break // settled either way
    }
  } catch (e) {
    if (!(e instanceof OutOfTime)) throw e
  }
  // Easy slips up now and then, but still blocks a line of three.
  if (level.random && best.score > -WIN && random() < level.random) return valid[Math.floor(random() * valid.length)]
  return best.col
}
