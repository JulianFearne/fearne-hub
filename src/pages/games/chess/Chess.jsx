// src/pages/games/chess/Chess.jsx
// Three ways to play: against the computer, two people on one phone, or
// online. Plus a set of puzzles.

import GameModes, { COMPUTER, ONLINE, PASS } from '../lib/GameModes'
import ChessLocal from './ChessLocal'
import ChessOnline from './ChessOnline'
import ChessPuzzles from './ChessPuzzles'
import './chess.css'

const MODES = [
  { ...COMPUTER, sub: 'Easy, medium or hard, with undo. Works offline' },
  { ...PASS, title: 'Two players, one phone' },
  ONLINE,
  { key: 'puzzles', emoji: '🧩', title: 'Puzzles', sub: 'Find the checkmate, in one move or two' },
]

const RULES = [
  'Tap one of your pieces to see where it can go, then tap the square.',
  'Pawns move forward one square (two on their first move) and take diagonally.',
  'Knights jump in an L. Bishops go diagonally, rooks straight, the queen any way. The king moves one square.',
  "Put the king in check and leave it no escape: that's checkmate, and you win.",
  'Castling, en passant and promotion all work. A pawn on the far side becomes any piece you pick.',
]

export default function Chess() {
  return (
    <GameModes className="cs" online="chess" modes={MODES} rules={RULES}>
      {(mode, link) => {
        if (mode === 'online') return <ChessOnline {...link} />
        if (mode === 'puzzles') return <ChessPuzzles />
        return <ChessLocal key={mode} mode={mode} />
      }}
    </GameModes>
  )
}
