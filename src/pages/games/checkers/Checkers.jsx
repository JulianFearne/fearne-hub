// src/pages/games/checkers/Checkers.jsx
// Three ways to play: against the computer, two people on one phone, or online.

import GameModes, { COMPUTER, ONLINE, PASS } from '../lib/GameModes'
import CheckersLocal from './CheckersLocal'
import CheckersOnline from './CheckersOnline'
import './checkers.css'

const MODES = [{ ...COMPUTER, sub: 'Easy, medium or hard, with undo. Works offline' }, { ...PASS, title: 'Two players, one phone' }, ONLINE]

const RULES = [
  'Pieces move one square diagonally forwards, on the dark squares only.',
  'Jump over an enemy piece to take it. If you can keep jumping, keep going.',
  'If you can take a piece, you must (you can switch this off when playing on one phone).',
  'Reach the far side to become a king 👑. Kings move backwards too.',
  "Take all the other side's pieces, or leave them with no move, to win.",
]

export default function Checkers() {
  return (
    <GameModes className="ck" online="checkers" modes={MODES} rules={RULES}>
      {(mode, link) => (mode === 'online' ? <CheckersOnline {...link} /> : <CheckersLocal key={mode} mode={mode} />)}
    </GameModes>
  )
}
