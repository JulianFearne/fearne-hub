// src/pages/games/dice/Dice.jsx
// Family Dice: five dice, three rolls, thirteen boxes. On your own for the
// high-score board, passing one phone round, or online.

import { useEffect, useMemo, useState } from 'react'
import Button from '../../../components/ds/Button.jsx'
import GameModes, { ONLINE, PASS } from '../lib/GameModes'
import Leaderboard from '../lib/Leaderboard'
import { readSaved, useSaved } from '../lib/saved'
import { useHighScores } from '../lib/scores'
import OnlineGame, { OnlineActions } from '../online/OnlineGame'
import { useOnlineGame, useResult } from '../online/useOnlineGame'
import DiceTable from './DiceTable'
import { replay, total } from './engine'
import './dice.css'

const MODES = [
  { key: 'solo', emoji: '🎲', title: 'On your own', sub: 'Beat the family high score. Works offline' },
  { ...PASS, sub: '2 to 6 players, one phone. Works offline' },
  { ...ONLINE, sub: '2 to 6 players, each on their own phone' },
]
const RULES = [
  'Roll all five dice, keep the ones you like, and roll the rest up to twice more.',
  'Then fill one box on your sheet. Every box can only be used once, even for nothing.',
  'Ones to Sixes add up just that number. Reach 63 there for 35 extra.',
  'The rest are poker-style: three or four the same, a full house, runs, and All five for 50.',
  'When every box is full, the biggest total wins.',
]

export default function Dice() {
  return (
    <GameModes className="dc" online="dice" modes={MODES} rules={RULES}>
      {(mode, link) => (mode === 'online' ? <Online {...link} /> : <Local key={mode} solo={mode === 'solo'} />)}
    </GameModes>
  )
}

function Local({ solo }) {
  const key = solo ? 'dc-solo' : 'dc-pass'
  const [game, setGame] = useState(() => readSaved(key, (g) => g?.players && Array.isArray(g.moves)) ?? { players: solo ? 1 : 2, moves: [] })
  const [record, setRecord] = useState(null)
  const family = useHighScores('dice', 'solo')
  const state = useMemo(() => replay(game.players, game.moves), [game])
  useSaved(key, state.over ? null : game)

  useEffect(() => {
    if (solo && state.over) family.submit(total(state.sheets[0])).then(setRecord)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.over])

  function restart(players = game.players) {
    if (game.moves.length && !state.over && !window.confirm('Start a new game? This one will be lost.')) return
    setRecord(null)
    setGame({ players, moves: [] })
  }

  return (
    <div className="gm-panel">
      {!solo && (
        <div className="gm-chips" role="group" aria-label="Players">
          {[2, 3, 4, 5, 6].map((n) => (
            <button key={n} className="fh-chip" aria-pressed={game.players === n} onClick={() => game.players !== n && restart(n)}>
              {n}
            </button>
          ))}
        </div>
      )}
      <DiceTable
        state={state}
        names={solo ? ['You'] : Array.from({ length: game.players }, (_, i) => `P${i + 1}`)}
        canAct={!state.over}
        onMove={(data) => setGame((g) => ({ ...g, moves: [...g.moves, { seat: state.turn, data }] }))}
        status={record?.best ? `${total(state.sheets[0])}, a new personal best! 🎉` : null}
        actions={
          <Button variant={state.over ? 'primary' : 'ghost'} onClick={() => restart()}>
            {state.over ? 'Play again' : 'New game'}
          </Button>
        }
      />
      {solo && <Leaderboard scores={family} />}
    </div>
  )
}

function Online(link) {
  const online = useOnlineGame('dice', link)
  const { session, players, log, mySeat, nameOf } = online
  const count = session?.num_players ?? players.length
  const state = useMemo(() => (count > 1 ? replay(count, log) : null), [count, log])
  useResult(online, !!state?.over, state?.winners.length === 1 ? state.winners[0] : null)

  function endGame() {
    if (window.confirm('End this game for everyone?')) online.finish(null)
  }

  return (
    <OnlineGame online={online}>
      {() => {
        if (!state) return <p className="gm-note">This game was called off.</p>
        const over = session.status === 'finished' || state.over
        return (
          <div className="gm-panel">
            <DiceTable
              state={state}
              names={Array.from({ length: count }, (_, s) => nameOf(s))}
              canAct={!over && state.turn === mySeat}
              onMove={(data) => online.send({ data })}
              status={over && !state.over ? 'This game was ended early.' : null}
              actions={<OnlineActions online={online} over={over} giveUp={{ label: 'End game', onClick: endGame }} />}
            />
          </div>
        )
      }}
    </OnlineGame>
  )
}
