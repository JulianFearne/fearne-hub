// src/pages/games/tic-tac-toe/engine.js
// Pure Tic Tac Toe logic. No React. Board is a flat 9-cell array, index
// 0..8 left-to-right, top-to-bottom.

export const X = 'X'
export const O = 'O'

export function createBoard() {
  return Array(9).fill(null)
}

export const WIN_LINES = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], // rows
  [0, 3, 6], [1, 4, 7], [2, 5, 8], // columns
  [0, 4, 8], [2, 4, 6],           // diagonals
]

export function getEmptyCells(board) {
  const cells = []
  for (let i = 0; i < board.length; i++) if (!board[i]) cells.push(i)
  return cells
}

export function isValidMove(board, index) {
  return index >= 0 && index < 9 && !board[index]
}

// Returns a NEW board, never mutates the input.
export function applyMove(board, index, mark) {
  if (!isValidMove(board, index)) return board
  const next = board.slice()
  next[index] = mark
  return next
}

// { winner: 'X' | 'O' | null, line: [i, i, i] | null }
export function getWinner(board) {
  for (const line of WIN_LINES) {
    const [a, b, c] = line
    if (board[a] && board[a] === board[b] && board[a] === board[c]) {
      return { winner: board[a], line }
    }
  }
  return { winner: null, line: null }
}

export function isBoardFull(board) {
  return board.every((cell) => cell !== null)
}

export function otherMark(mark) {
  return mark === X ? O : X
}

// ---------- Ultimate ----------
// Nine small boards make one big one. The square you pick sends the other
// player to that small board; win a small board to claim its square on the big
// one. If the board you're sent to is finished, you can go anywhere.

export function createUltimate(first = X) {
  return { cells: Array(81).fill(null), won: Array(9).fill(null), next: null, turn: first, winner: null, line: null, over: false, last: null }
}

const smallBoard = (cells, b) => cells.slice(b * 9, b * 9 + 9)
const finished = (state, b) => state.won[b] != null // X, O or 'draw'

export function ultimateMoves(state) {
  if (state.over) return []
  const boards = state.next != null ? [state.next] : [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((b) => !finished(state, b))
  return boards.flatMap((b) => getEmptyCells(smallBoard(state.cells, b)).map((c) => b * 9 + c))
}

// Returns a NEW state; an illegal move returns the same one.
export function playUltimate(state, index) {
  const board = Math.floor(index / 9)
  if (state.over || state.cells[index] || finished(state, board) || (state.next != null && state.next !== board)) return state
  const cells = state.cells.slice()
  cells[index] = state.turn
  const won = state.won.slice()
  const small = smallBoard(cells, board)
  if (getWinner(small).winner) won[board] = state.turn
  else if (isBoardFull(small)) won[board] = 'draw'
  const big = getWinner(won.map((w) => (w === 'draw' ? null : w)))
  const target = index % 9
  return {
    cells,
    won,
    next: won[target] == null ? target : null,
    turn: otherMark(state.turn),
    winner: big.winner,
    line: big.line,
    over: Boolean(big.winner) || won.every((w) => w != null),
    last: index,
  }
}
