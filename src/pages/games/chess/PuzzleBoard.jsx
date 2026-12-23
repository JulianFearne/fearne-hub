// src/pages/games/chess/PuzzleBoard.jsx
// A board you can move on, for a position rather than a whole game.

import { useEffect, useMemo, useState } from 'react'
import ChessBoard from './ChessBoard'
import { kingSquare, trackPieces } from './engine'

export default function PuzzleBoard({ chess, canMove, flipped, hint, onMove }) {
  const [selected, setSelected] = useState(null)
  const legal = useMemo(() => (canMove ? chess.moves({ verbose: true }) : []), [chess, canMove])
  const movable = useMemo(() => new Set(legal.map((m) => m.from)), [legal])
  useEffect(() => setSelected(null), [chess])

  const mine = legal.filter((m) => m.from === selected)
  const last = chess.history({ verbose: true }).at(-1)

  function onSquare(square) {
    const move = mine.find((m) => m.to === square)
    if (move) {
      setSelected(null)
      onMove(move.from + move.to + (move.promotion ? 'q' : ''))
      return
    }
    setSelected(movable.has(square) && square !== selected ? square : null)
  }

  return (
    <div className="cs-board-wrap">
      <ChessBoard
        pieces={trackPieces(chess)}
        flipped={flipped}
        selected={selected}
        targets={[...new Map(mine.map((m) => [m.to, { square: m.to, capture: !!m.captured }])).values()]}
        last={last ? { from: last.from, to: last.to } : null}
        check={chess.inCheck() ? kingSquare(chess, chess.turn()) : null}
        hint={hint}
        movable={movable}
        onSquare={onSquare}
      />
    </div>
  )
}
