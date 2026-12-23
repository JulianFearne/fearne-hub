// src/pages/games/tic-tac-toe/ai.js
// Minimax with alpha-beta pruning. The board is 9 cells, so an exhaustive
// search is instant, no depth limiting needed.

import { WIN_LINES, applyMove, getEmptyCells, otherMark, playUltimate, ultimateMoves } from './engine'

function checkWinner(board) {
  for (const [a, b, c] of WIN_LINES) {
    if (board[a] && board[a] === board[b] && board[a] === board[c]) return board[a]
  }
  return null
}

function minimax(board, mark, ai, depth, alpha, beta) {
  const winner = checkWinner(board)
  if (winner === ai) return 10 - depth
  if (winner && winner !== ai) return depth - 10
  const empty = getEmptyCells(board)
  if (empty.length === 0) return 0

  const maximizing = mark === ai
  let best = maximizing ? -Infinity : Infinity

  for (const index of empty) {
    const next = applyMove(board, index, mark)
    const score = minimax(next, otherMark(mark), ai, depth + 1, alpha, beta)
    if (maximizing) {
      best = Math.max(best, score)
      alpha = Math.max(alpha, score)
    } else {
      best = Math.min(best, score)
      beta = Math.min(beta, score)
    }
    if (beta <= alpha) break
  }
  return best
}

// Public: pick the AI's cell index.
export function chooseMove(board, ai, human, difficulty = 'medium') {
  const empty = getEmptyCells(board)
  if (empty.length === 0) return null

  // Easy: mostly random, so kids can actually win.
  if (difficulty === 'easy' && Math.random() < 0.7) {
    return empty[Math.floor(Math.random() * empty.length)]
  }

  // Medium: take an immediate win, block an immediate loss, otherwise random.
  if (difficulty === 'medium') {
    for (const index of empty) {
      if (checkWinner(applyMove(board, index, ai)) === ai) return index
    }
    for (const index of empty) {
      if (checkWinner(applyMove(board, index, human)) === human) return index
    }
    return empty[Math.floor(Math.random() * empty.length)]
  }

  // Hard: perfect play via full-depth minimax.
  let best = { index: empty[0], score: -Infinity }
  for (const index of empty) {
    const next = applyMove(board, index, ai)
    const score = minimax(next, human, ai, 0, -Infinity, Infinity)
    if (score > best.score) best = { index, score }
  }
  return best.index
}

// ---------- Ultimate ----------
// Too big to search to the end, so it looks a few moves ahead and scores the
// position: small boards won, and lines of two on the big board and small ones.

const DEPTH = { easy: 1, medium: 3, hard: 5 }
const VALUE = [3, 2, 3, 2, 4, 2, 3, 2, 3] // corners and centre are worth more

function lines(board, me, them) {
  let score = 0
  for (const line of WIN_LINES) {
    let mine = 0
    let theirs = 0
    for (const i of line) {
      if (board[i] === me) mine++
      else if (board[i] === them) theirs++
      else if (board[i] === 'draw') mine = theirs = -9
    }
    if (mine > 0 && theirs === 0) score += mine * mine
    else if (theirs > 0 && mine === 0) score -= theirs * theirs
  }
  return score
}

function rate(state, me) {
  const them = otherMark(me)
  if (state.winner) return state.winner === me ? 100000 : -100000
  let score = 25 * lines(state.won, me, them)
  for (let b = 0; b < 9; b++) {
    if (state.won[b] === me) score += 20 * VALUE[b]
    else if (state.won[b] === them) score -= 20 * VALUE[b]
    else if (!state.won[b]) score += VALUE[b] * lines(state.cells.slice(b * 9, b * 9 + 9), me, them) * 0.5
  }
  return score
}

function search(state, me, depth, alpha, beta) {
  if (state.over || depth === 0) return rate(state, me) + (state.winner ? (state.winner === me ? depth : -depth) : 0)
  const mine = state.turn === me
  let best = mine ? -Infinity : Infinity
  for (const move of ultimateMoves(state)) {
    const score = search(playUltimate(state, move), me, depth - 1, alpha, beta)
    if (mine) alpha = Math.max(alpha, (best = Math.max(best, score)))
    else beta = Math.min(beta, (best = Math.min(best, score)))
    if (beta <= alpha) break
  }
  return best
}

export function chooseUltimate(state, difficulty = 'medium', random = Math.random) {
  const moves = ultimateMoves(state)
  if (difficulty === 'easy' && random() < 0.5) return moves[Math.floor(random() * moves.length)]
  // A free choice of board has far more moves to look at.
  const depth = DEPTH[difficulty] - (state.next == null && difficulty === 'hard' ? 1 : 0)
  let best = []
  let top = -Infinity
  for (const move of moves) {
    const score = search(playUltimate(state, move), state.turn, depth - 1, -Infinity, Infinity)
    if (score > top) [top, best] = [score, []]
    if (score === top) best.push(move)
  }
  return best[Math.floor(random() * best.length)]
}
