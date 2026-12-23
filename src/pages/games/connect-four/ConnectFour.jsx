// src/pages/games/connect-four/ConnectFour.jsx
// Three ways to play: against the computer, two people on one phone, or online.

import GameModes, { COMPUTER, ONLINE, PASS } from '../lib/GameModes'
import ConnectFourLocal from './ConnectFourLocal'
import ConnectFourOnline from './ConnectFourOnline'
import './connect-four.css'

const MODES = [{ ...COMPUTER, sub: 'Easy, medium or hard. Works offline' }, { ...PASS, title: 'Two players, one phone' }, ONLINE]

export default function ConnectFour() {
  return (
    <GameModes className="connect-four" online="connect-four" modes={MODES}>
      {(mode, link) => (mode === 'online' ? <ConnectFourOnline {...link} /> : <ConnectFourLocal key={mode} mode={mode} />)}
    </GameModes>
  )
}
