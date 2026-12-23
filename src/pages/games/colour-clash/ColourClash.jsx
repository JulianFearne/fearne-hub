// src/pages/games/colour-clash/ColourClash.jsx
// Match colours and numbers, first to run out of cards wins. Against 1 to 3
// computer players offline, or online with up to 6.

import { useEffect, useMemo, useState } from 'react'
import Button from '../../../components/ds/Button.jsx'
import GameModes, { COMPUTER, ONLINE } from '../lib/GameModes'
import { readSaved, useSaved } from '../lib/saved'
import OnlineGame, { OnlineActions } from '../online/OnlineGame'
import { useOnlineGame, useResult } from '../online/useOnlineGame'
import ColourTable from './ColourTable'
import { chooseMove, replay } from './engine'
import './colour-clash.css'

const MODES = [
  { ...COMPUTER, sub: 'Against 1 to 3 computer players. Works offline' },
  { ...ONLINE, sub: '2 to 6 players, each on their own phone' },
]
const RULES = [
  'Play a card that matches the top one by colour, number or symbol.',
  "Can't? Pick one up. If it fits you can play it straight away.",
  '⊘ skips the next player, ⇄ turns the order round, and +2 makes them pick up two.',
  '★ and +4 can go on anything, and you choose the colour.',
  'First to run out of cards wins.',
]
const NAMES = ['You', 'Ruby', 'Jade', 'Sky']
const KEY = 'cc-local'
const COMPUTER_MS = 1100

const newGame = (rivals) => ({ rivals, seed: Math.floor(Math.random() * 2 ** 31), moves: [] })

export default function ColourClash() {
  return (
    <GameModes className="cc" online="colour-clash" modes={MODES} rules={RULES}>
      {(mode, link) => (mode === 'online' ? <Online {...link} /> : <Local />)}
    </GameModes>
  )
}

function Local() {
  const [game, setGame] = useState(() => readSaved(KEY, (g) => g?.rivals && Array.isArray(g.moves)) ?? newGame(2))
  const state = useMemo(() => replay(game.rivals + 1, game.seed, game.moves), [game])
  const over = state.winner != null
  useSaved(KEY, over ? null : game)

  const move = (seat, data) => setGame((g) => ({ ...g, moves: [...g.moves, { seat, data }] }))

  useEffect(() => {
    if (over || state.turn === 0) return undefined
    const timer = setTimeout(() => move(state.turn, chooseMove(state)), COMPUTER_MS)
    return () => clearTimeout(timer)
  }, [state, over])

  function restart(rivals = game.rivals) {
    if (game.moves.length && !over && !window.confirm('Start a new game? This one will be lost.')) return
    setGame(newGame(rivals))
  }

  return (
    <div className="gm-panel">
      <div className="gm-chips" role="group" aria-label="Computer players">
        {[1, 2, 3].map((n) => (
          <button key={n} className="fh-chip" aria-pressed={game.rivals === n} onClick={() => game.rivals !== n && restart(n)}>
            {n} {n === 1 ? 'opponent' : 'opponents'}
          </button>
        ))}
      </div>
      <ColourTable
        state={state}
        seat={0}
        nameOf={(s) => NAMES[s]}
        canAct={!over && state.turn === 0}
        onMove={(data) => move(0, data)}
        actions={
          <Button variant={over ? 'primary' : 'ghost'} onClick={() => restart()}>
            {over ? 'Play again' : 'New game'}
          </Button>
        }
      />
    </div>
  )
}

function Online(link) {
  const online = useOnlineGame('colour-clash', link)
  const { session, players, log, mySeat, nameOf } = online
  const count = session?.num_players ?? players.length
  const state = useMemo(() => (count > 1 ? replay(count, session.seed, log) : null), [count, session?.seed, log])
  useResult(online, state?.winner != null, state?.winner)

  function endGame() {
    if (window.confirm('End this game for everyone?')) online.finish(null)
  }

  return (
    <OnlineGame online={online}>
      {() => {
        if (!state) return <p className="gm-note">This game was called off.</p>
        const over = session.status === 'finished' || state.winner != null
        return (
          <div className="gm-panel">
            <ColourTable
              state={state}
              seat={mySeat}
              nameOf={nameOf}
              canAct={!over && state.turn === mySeat}
              onMove={(data) => online.send({ data })}
              status={over && state.winner == null ? 'This game was ended early.' : null}
              actions={<OnlineActions online={online} over={over} giveUp={{ label: 'End game', onClick: endGame }} />}
            />
          </div>
        )
      }}
    </OnlineGame>
  )
}
