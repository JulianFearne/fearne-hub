// src/pages/games/ludo/Ludo.jsx
// Three ways to play: against the computer, pass and play, or online.

import GameModes, { COMPUTER, ONLINE, PASS } from '../lib/GameModes'
import LudoLocal from './LudoLocal'
import LudoOnline from './LudoOnline'
import './ludo.css'

const MODES = [
  { ...COMPUTER, sub: 'Against 1 to 3 computer players. Works offline' },
  { ...PASS, sub: '2 to 4 players, one phone. Works offline' },
  { ...ONLINE, sub: '2 to 4 players, each on their own phone' },
]

const RULES = [
  'Roll a six to bring a token out of home, and to roll again.',
  'Land on a rival to send them back home. Tokens on the four coloured start squares are safe.',
  'Three sixes in a row and you lose your turn.',
  'First to get all four tokens to the middle wins.',
]

export default function Ludo() {
  return (
    <GameModes className="ludo" online="ludo" modes={MODES} rules={RULES}>
      {(mode, link) => (mode === 'online' ? <LudoOnline {...link} /> : <LudoLocal key={mode} mode={mode} />)}
    </GameModes>
  )
}
