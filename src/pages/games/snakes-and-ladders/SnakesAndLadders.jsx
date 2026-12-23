// src/pages/games/snakes-and-ladders/SnakesAndLadders.jsx
// Three ways to play: against the computer, pass and play, or online.

import GameModes, { COMPUTER, ONLINE, PASS } from '../lib/GameModes'
import SnlLocal from './SnlLocal'
import SnlOnline from './SnlOnline'
import './snakes-and-ladders.css'

const MODES = [
  { ...COMPUTER, sub: 'Against 1 to 3 computer players. Works offline' },
  { ...PASS, sub: '2 to 4 players, one phone. Works offline' },
  { ...ONLINE, sub: '2 to 4 players, each on their own phone' },
]

export default function SnakesAndLadders() {
  return (
    <GameModes className="snl" online="snakes-and-ladders" modes={MODES}>
      {(mode, link) => (mode === 'online' ? <SnlOnline {...link} /> : <SnlLocal key={mode} mode={mode} />)}
    </GameModes>
  )
}
