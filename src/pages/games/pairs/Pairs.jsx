// src/pages/games/pairs/Pairs.jsx
// Turn over two cards and find the matching pairs. On your own the fewest
// goes gets on the family board; with two to four people the most pairs wins.

import { useEffect, useState } from 'react'
import Button from '../../../components/ds/Button.jsx'
import { play } from '../../../lib/sound'
import { shuffle } from '../lib/deck'
import GameModes from '../lib/GameModes'
import Leaderboard from '../lib/Leaderboard'
import { useHighScores } from '../lib/scores'
import './pairs.css'

const MODES = [
  { key: 'solo', emoji: '🧠', title: 'On your own', sub: 'Find them all in the fewest goes. Works offline' },
  { key: 'pass', emoji: '📱', title: 'Together', sub: '2 to 4 players, one phone. Works offline' },
]
const RULES = ['Turn over two cards. If they match you keep them and go again.', "If they don't, remember where they were!"]
const SIZES = [
  { key: 'little', label: 'Little', pairs: 6, columns: 3 },
  { key: 'middle', label: 'Middle', pairs: 10, columns: 4 },
  { key: 'big', label: 'Big', pairs: 15, columns: 5 },
]
const PICTURES = [...'🐶🐱🦊🐼🐸🐵🦁🐷🐙🦄🐝🦋🐢🦉🐬🍓🍌🍉🥕🍩🚗🚀⛵🎈⭐🌈⚽🎁🌻🍄']
const BACK_MS = 1000

const deal = (pairs) => {
  const used = shuffle(PICTURES).slice(0, pairs)
  return { cards: shuffle([...used, ...used]), open: [], found: [], goes: 0, turn: 0 }
}

export default function Pairs() {
  return (
    <GameModes className="pr" modes={MODES} rules={RULES}>
      {(mode) => <Table key={mode} solo={mode === 'solo'} />}
    </GameModes>
  )
}

function Table({ solo }) {
  const [size, setSize] = useState(SIZES[0])
  const [players, setPlayers] = useState(solo ? 1 : 2)
  const [game, setGame] = useState(() => deal(SIZES[0].pairs))
  const [record, setRecord] = useState(null)
  const family = useHighScores('pairs', size.key)
  const { cards, open, found, goes, turn } = game // found: [{ picture, seat }]
  const over = found.length === size.pairs
  const scores = Array.from({ length: players }, (_, s) => found.filter((f) => f.seat === s).length)

  function restart(nextSize = size, nextPlayers = players) {
    setSize(nextSize)
    setPlayers(nextPlayers)
    setRecord(null)
    setGame(deal(nextSize.pairs))
  }

  // Two that don't match turn back over after a moment.
  useEffect(() => {
    if (open.length < 2) return undefined
    const timer = setTimeout(() => setGame((g) => ({ ...g, open: [], turn: (g.turn + 1) % players })), BACK_MS)
    return () => clearTimeout(timer)
  }, [open, players])

  useEffect(() => {
    if (!over) return
    play('win')
    if (solo) family.submit(goes).then(setRecord)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [over])

  function flip(i) {
    const showing = found.some((f) => f.picture === cards[i])
    if (open.length === 2 || open.includes(i) || showing) return
    if (!open.length) {
      play('tap')
      setGame({ ...game, open: [i] })
      return
    }
    const match = cards[open[0]] === cards[i]
    play(match ? 'good' : 'place')
    setGame({
      ...game,
      goes: goes + 1,
      open: match ? [] : [open[0], i],
      found: match ? [...found, { picture: cards[i], seat: turn }] : found,
    })
  }

  let line = solo ? `${goes} ${goes === 1 ? 'go' : 'goes'}` : `Player ${turn + 1}'s go`
  if (over && solo) line = record?.best ? `Done in ${goes}, a new personal best! 🎉` : `All found in ${goes} goes! 🎉`
  if (over && !solo) {
    const top = Math.max(...scores)
    const winners = scores.flatMap((s, i) => (s === top ? [i + 1] : []))
    line = winners.length > 1 ? `It's a tie between ${winners.join(' and ')}!` : `Player ${winners[0]} wins! 🎉`
  }

  return (
    <div className="gm-panel">
      <div className="gm-chips" role="group" aria-label="Size">
        {SIZES.map((s) => (
          <button key={s.key} className="fh-chip" aria-pressed={s === size} onClick={() => restart(s)}>
            {s.label}
          </button>
        ))}
      </div>
      {!solo && (
        <div className="gm-chips" role="group" aria-label="Players">
          {[2, 3, 4].map((n) => (
            <button key={n} className="fh-chip" aria-pressed={n === players} onClick={() => restart(size, n)}>
              {n} players
            </button>
          ))}
        </div>
      )}
      <p className="gm-status" aria-live="polite">
        {line}
      </p>
      {!solo && <p className="gm-note">{scores.map((s, i) => `Player ${i + 1}: ${s}`).join(' · ')}</p>}
      <div className="pr-board" style={{ '--columns': size.columns }}>
        {cards.map((picture, i) => {
          const done = found.some((f) => f.picture === picture)
          const up = done || open.includes(i)
          return (
            <button key={i} className={`pr-card ${up ? 'is-up' : ''} ${done ? 'is-done' : ''}`} aria-label={up ? picture : `Card ${i + 1}`} onClick={() => flip(i)}>
              <span className="pr-face">{up ? picture : ''}</span>
            </button>
          )
        })}
      </div>
      <Button variant={over ? 'primary' : 'ghost'} onClick={() => restart()}>
        {over ? 'Play again' : 'Start again'}
      </Button>
      {solo && <Leaderboard scores={family} />}
    </div>
  )
}
