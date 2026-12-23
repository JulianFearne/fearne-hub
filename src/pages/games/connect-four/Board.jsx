// src/pages/games/connect-four/Board.jsx
// The board, for every mode. Discs drop in behind the frame; pointing at or
// focusing a column shows whose disc would go there.
//
//   turn   the seat about to play, for the preview above the columns
//   last   { row, col } of the newest disc, the one that drops

import { COLS, ROWS, SEAT_1 } from './engine'

export default function Board({ board, last, winningLine = null, turn, onColumnClick = () => {}, disabled = false }) {
  const line = new Set((winningLine ?? []).map(([r, c]) => `${r}-${c}`))
  const colour = (seat) => (seat === SEAT_1 ? 'p1' : 'p2')

  return (
    <div className={`c4-board ${disabled ? 'is-disabled' : ''} ${line.size ? 'is-won' : ''}`}>
      {Array.from({ length: COLS }, (_, c) => (
        <button
          key={c}
          type="button"
          className="c4-column"
          disabled={disabled || !!board[0][c]}
          onClick={() => onColumnClick(c)}
          aria-label={`Column ${c + 1}`}
        >
          <span className={`c4-hint-disc ${colour(turn)}`} />
          {Array.from({ length: ROWS }, (_, r) => {
            const seat = board[r][c]
            const isLast = last?.row === r && last?.col === c
            return (
              <span key={r} className="c4-cell">
                {seat ? (
                  <span
                    className={`c4-disc ${colour(seat)} ${line.has(`${r}-${c}`) ? 'win' : ''} ${isLast ? 'is-new' : ''}`}
                    style={{ '--drop': r + 1 }}
                  />
                ) : null}
              </span>
            )
          })}
        </button>
      ))}
    </div>
  )
}
