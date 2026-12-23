// src/pages/games/battleship/Battleship.jsx
// Three ways to play: against the computer, pass and play, or online.

import GameModes, { COMPUTER, ONLINE, PASS } from '../lib/GameModes'
import BattleshipLocal from './BattleshipLocal'
import BattleshipOnline from './BattleshipOnline'
import './battleship.css'

const MODES = [{ ...COMPUTER, sub: 'Easy, medium or hard. Works offline' }, PASS, ONLINE]

export default function Battleship() {
  return (
    <GameModes className="bsh" online="battleship" modes={MODES}>
      {(mode, link) => (mode === 'online' ? <BattleshipOnline {...link} /> : <BattleshipLocal key={mode} mode={mode} />)}
    </GameModes>
  )
}
