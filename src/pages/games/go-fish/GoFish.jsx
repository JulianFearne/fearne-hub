// src/pages/games/go-fish/GoFish.jsx
// Two ways to play: against the computer (offline), or online with 2-4 of the
// family on their own phones.

import GameModes, { COMPUTER, ONLINE } from '../lib/GameModes'
import GoFishComputer from './GoFishComputer'
import GoFishOnline from './GoFishOnline'
import './go-fish.css'

const MODES = [
  { ...COMPUTER, sub: 'Against 1 to 3 computer players. Works offline' },
  { ...ONLINE, sub: '2 to 4 players, each on their own phone' },
]

const RULES = [
  'On your turn, tap a card in your hand, then the player you want to ask.',
  'If they have any of that number you get them all, and another go.',
  "If they don't, you go fish: pick one up from the pond.",
  'Four of a kind makes a book. Most books at the end wins.',
]

export default function GoFish() {
  return (
    <GameModes className="go-fish" online="go-fish" modes={MODES} rules={RULES}>
      {(mode, link) => (mode === 'online' ? <GoFishOnline {...link} /> : <GoFishComputer />)}
    </GameModes>
  )
}
