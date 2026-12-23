// src/pages/games/bingo/BingoOnline.jsx
// Bingo with a card each on your own phone. The host's phone calls, by tap or
// by itself every few seconds. You mark your own card (kept on this phone) and
// press the button to claim; the engine checks the claim against the numbers
// that were really called.

import { useEffect, useMemo, useRef, useState } from 'react'
import Button from '../../../components/ds/Button.jsx'
import { play } from '../../../lib/sound'
import { readSaved, useSaved } from '../lib/saved'
import OnlineGame, { OnlineActions } from '../online/OnlineGame'
import { useOnlineGame, useResult } from '../online/useOnlineGame'
import { POOL_SIZE, hasFullHouse, hasLine, onlineCard, replayOnline } from './engine'
import { BingoBall, BingoCard, CalledBoard } from './parts'
import { sayNumber } from './speak'

const AUTO_MS = 6000

export default function BingoOnline(link) {
  const online = useOnlineGame('bingo', link)
  return (
    <OnlineGame online={online} intro="2 to 8 players. The host calls the numbers and everyone gets a card.">
      {() => (online.session.num_players ? <Play key={online.session.id} online={online} /> : <p className="gm-note">This game was called off.</p>)}
    </OnlineGame>
  )
}

function Play({ online }) {
  const { session, log, mySeat, nameOf, isHost, send, finish } = online
  const state = useMemo(() => replayOnline(session.num_players, session.seed, log), [session.num_players, session.seed, log])
  const over = session.status === 'finished' || state.house != null
  useResult(online, state.house != null, state.house)

  const key = `bgo-online-${mySeat}`
  const [marks, setMarks] = useState(() => readSaved(key, (m) => m?.id === session.id)?.marks ?? [])
  useSaved(key, useMemo(() => (over ? null : { id: session.id, marks }), [over, session.id, marks]))
  const card = useMemo(
    () => onlineCard(session.seed, mySeat).map((row) => row.map((cell) => ({ ...cell, marked: cell.marked || marks.includes(cell.value) }))),
    [session.seed, mySeat, marks],
  )

  const [auto, setAuto] = useState(false)
  const count = state.drawn.length
  const latest = state.drawn.at(-1)
  const canCall = isHost && !over && count < POOL_SIZE

  useEffect(() => {
    if (!auto || !canCall) return undefined
    const timer = setTimeout(() => send({ data: { call: true } }), AUTO_MS)
    return () => clearTimeout(timer)
  }, [auto, canCall, count, log.length, send])

  const heard = useRef(count)
  useEffect(() => {
    if (count > heard.current && !over) sayNumber(latest)
    heard.current = count
  }, [count, latest, over])
  useEffect(() => {
    if (state.last) play(state.last.good ? 'win' : 'wrong')
  }, [state.last?.seat, state.last?.claim, state.last?.good])

  function tap(r, c) {
    const { value } = card[r][c]
    play('tap')
    setMarks((m) => (m.includes(value) ? m.filter((v) => v !== value) : [...m, value]))
  }

  let status = count ? 'Mark it if you have it!' : isHost ? 'Call the first number' : 'Waiting for the first number…'
  if (state.last) {
    const { seat, claim, good } = state.last
    const what = claim === 'house' ? 'a full house' : 'a line'
    status = good ? `${nameOf(seat)} got ${what}! 🎉` : `${nameOf(seat)} called ${what}, but it isn't right yet.`
  }
  if (session.status === 'finished' && state.house == null) status = 'This game was ended early.'

  return (
    <div className="gm-panel">
      <BingoBall number={latest} status={status} called={count} />
      {isHost && !over && (
        <div className="gm-actions">
          <Button disabled={!canCall || auto} onClick={() => send({ data: { call: true } })}>
            Call a number
          </Button>
          <Button variant="quiet" aria-pressed={auto} onClick={() => setAuto((on) => !on)}>
            {auto ? 'Stop calling by itself' : 'Call by itself'}
          </Button>
        </div>
      )}
      <BingoCard title="Your card" card={card} line={state.line === mySeat} house={state.house === mySeat} onTap={over ? null : tap} />
      {!over && (
        <div className="gm-actions">
          <Button variant="secondary" disabled={state.line != null || !hasLine(card)} onClick={() => send({ data: { claim: 'line' } })}>
            {state.line != null ? `Line: ${nameOf(state.line)}` : 'Line!'}
          </Button>
          <Button variant="secondary" disabled={!hasFullHouse(card)} onClick={() => send({ data: { claim: 'house' } })}>
            Full house!
          </Button>
        </div>
      )}
      {count > 0 && <CalledBoard drawn={state.drawn} />}
      <OnlineActions
        online={online}
        over={over}
        giveUp={isHost ? { label: 'End game', onClick: () => window.confirm('End this game for everyone?') && finish(null) } : null}
      />
    </div>
  )
}
