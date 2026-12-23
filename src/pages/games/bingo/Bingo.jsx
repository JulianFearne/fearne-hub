// src/pages/games/bingo/Bingo.jsx
// Each phone picks a job:
//
//   Caller  draws the numbers for everyone. Can hold cards too, which are
//           marked automatically as numbers are drawn.
//   Player  just your card(s). Numbers are called out loud from the caller's
//           phone, so you tap them yourself; any number can be marked, and
//           tapping again undoes a mis-tap.
//
//   Online  the host calls and everyone has a card on their own phone
//           (BingoOnline.jsx).
//
// Numbers are read aloud on the caller's phone. 75-ball US-style cards (B-I-N-G-O, free centre) since they're simple to
// generate correctly; "Tombola" and "Bingo" are the same game to most
// families, so this one screen covers both names. The game is saved on the
// device so a reload mid-game doesn't lose your card.

import { useEffect, useState } from 'react'
import Button from '../../../components/ds/Button.jsx'
import { play } from '../../../lib/sound'
import GameModes, { ONLINE } from '../lib/GameModes'
import { BingoBall, BingoCard, CalledBoard } from './parts'
import BingoOnline from './BingoOnline'
import { sayNumber } from './speak'
import { clearMarks, createGame, drawNumber, toggleMark } from './engine'
import { readSaved, useSaved } from '../lib/saved'
import './bingo.css'

const STORAGE_KEY = 'bgo-state-v1'
const CALLER_CARD_COUNTS = [0, 1, 2, 3, 4, 5, 6]
const PLAYER_CARD_COUNTS = [1, 2, 3, 4, 5, 6]

const MODES = [
  { key: 'caller', emoji: '📣', title: 'Caller', sub: 'Draws the numbers and reads them out. Works offline' },
  { key: 'player', emoji: '🎟️', title: 'Player', sub: 'Your card, to mark as numbers are called. Works offline' },
  { ...ONLINE, sub: '2 to 8 players, a card each on your own phone' },
]
const RULES = [
  'Around one table: one phone is the caller and everybody else opens Player.',
  'Mark each number on your card as it is called. The star in the middle is free.',
  'Shout out for a full line in any direction, and again when the whole card is covered.',
]

function freshState(role, numCards) {
  return { role, numCards, game: createGame(numCards), lastNumber: null }
}

const validGame = (role) => (s) => s?.role === role && Array.isArray(s.game?.cards)
const startCards = (role) => (role === 'player' ? 1 : 2)

function winnersText(indices, total) {
  if (total === 1) return ''
  return ` Card ${indices.map((i) => i + 1).join(', ')}`
}

export default function Bingo() {
  return (
    <GameModes className="bgo" online="bingo" modes={MODES} rules={RULES}>
      {(mode, link) => (mode === 'online' ? <BingoOnline {...link} /> : <Table key={mode} role={mode} />)}
    </GameModes>
  )
}

function Table({ role }) {
  const [saved, setSaved] = useState(() => readSaved(STORAGE_KEY, validGame(role)) ?? freshState(role, startCards(role)))
  const [announcement, setAnnouncement] = useState('')
  const { numCards, game, lastNumber } = saved
  const isCaller = role === 'caller'
  const handMarking = !isCaller // the caller's cards mark themselves

  useSaved(STORAGE_KEY, saved)

  // Anything that deals new cards checks first if there's a game to lose.
  const inProgress =
    !game.over &&
    (isCaller ? game.drawn.length > 0 : game.cards.some((card) => card.some((row) => row.some((x) => x.marked && x.value !== 'FREE'))))

  function restart(count = numCards) {
    if (inProgress && !window.confirm('Start again? This game and its cards will be lost.')) return
    setSaved(freshState(role, count))
    setAnnouncement('')
  }

  function announce(newly) {
    const bits = []
    if (newly.fullHouse.length > 0) bits.push(`Full house!${winnersText(newly.fullHouse, numCards)}`)
    else if (newly.line.length > 0) bits.push(`Line!${winnersText(newly.line, numCards)}`)
    if (bits.length && !isCaller) bits.push('Shout it out!')
    if (bits.length) {
      setAnnouncement(bits.join(' '))
      play('win')
      if (navigator.vibrate) navigator.vibrate([30, 60, 30])
    }
    return bits.length > 0
  }

  function draw() {
    const { state, number, newly } = drawNumber(game)
    if (number == null) return
    setSaved((s) => ({ ...s, game: state, lastNumber: number }))
    if (navigator.vibrate) navigator.vibrate(15)
    sayNumber(number)
    if (!announce(newly)) setAnnouncement('')
  }

  function tapCell(ci, r, c) {
    if (!handMarking) return
    const cell = game.cards[ci][r][c]
    if (cell.value === 'FREE') return
    const { state, newly } = toggleMark(game, ci, r, c)
    setSaved((s) => ({ ...s, game: state }))
    if (navigator.vibrate) navigator.vibrate(10)
    play('tap')
    if (!announce(newly)) setAnnouncement('')
  }

  function wipeMarks() {
    setSaved((s) => ({ ...s, game: clearMarks(s.game) }))
    setAnnouncement('')
  }

  const poolEmpty = game.queue.length === 0
  const canDraw = !game.over && !poolEmpty

  let status
  if (game.over) status = announcement || 'Full house! Game over.'
  else if (poolEmpty) status = 'All 75 numbers called.'
  else if (announcement) status = announcement
  else if (!lastNumber) status = 'Tap draw to start'
  else status = 'Call it out!'

  return (
    <div className="gm-panel">
      <div className="gm-chips" role="group" aria-label="Cards on this phone">
        {(isCaller ? CALLER_CARD_COUNTS : PLAYER_CARD_COUNTS).map((count) => (
          <button key={count} className="fh-chip" aria-pressed={numCards === count} onClick={() => numCards !== count && restart(count)}>
            {count === 0 ? 'No cards' : `${count} ${count === 1 ? 'card' : 'cards'}`}
          </button>
        ))}
      </div>

      {isCaller ? (
        <>
          <BingoBall number={lastNumber} status={status} called={game.drawn.length} />
          <Button size="lg" onClick={draw} disabled={!canDraw}>
            Draw a number
          </Button>
          {game.drawn.length > 0 && <CalledBoard drawn={game.drawn} />}
        </>
      ) : (
        <p className="gm-status" aria-live="polite">
          {announcement || 'Tap a number when it’s called out. Tap again to undo.'}
        </p>
      )}

      {numCards > 0 && (
        <div className="bgo-cards">
          {game.cards.map((card, ci) => (
            <BingoCard
              key={ci}
              title={`Card ${ci + 1}`}
              card={card}
              line={game.lineWinners.includes(ci)}
              house={game.fullHouseWinners.includes(ci)}
              onTap={handMarking ? (r, c) => tapCell(ci, r, c) : null}
            />
          ))}
        </div>
      )}

      <div className="gm-actions">
        {handMarking && (
          <Button variant="quiet" onClick={wipeMarks}>
            Clear marks
          </Button>
        )}
        {(!isCaller || game.drawn.length > 0) && (
          <Button variant={isCaller && !canDraw ? 'primary' : 'ghost'} onClick={() => restart()}>
            {isCaller ? (canDraw ? 'Start again' : 'Play again') : 'New cards'}
          </Button>
        )}
      </div>
    </div>
  )
}
