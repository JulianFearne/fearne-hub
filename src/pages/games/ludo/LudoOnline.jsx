// src/pages/games/ludo/LudoOnline.jsx
// Online Ludo for 2-4 players. Every roll and every token move is one row in
// ludo_events and the board is worked out by replaying them. The lobby and
// the rest is shared: online/.

import { useMemo } from 'react'
import OnlineGame, { OnlineActions } from '../online/OnlineGame'
import { useOnlineGame, useResult } from '../online/useOnlineGame'
import LudoTable from './LudoTable'
import { applyMove, deriveOnline, rollDice } from './engine'

export default function LudoOnline(link) {
  const online = useOnlineGame('ludo', link)
  const { session, players, log, mySeat, nameOf } = online

  const count = session?.num_players ?? players.length
  const state = useMemo(() => (count >= 2 ? deriveOnline(count, log) : null), [count, log])
  useResult(online, state?.winner != null, state?.winner)

  function roll() {
    if (state.turn === mySeat && state.roll == null) online.send({ type: 'roll', value: rollDice() })
  }

  function pick(token) {
    if (state.turn === mySeat && state.roll != null && applyMove(state, token) !== state) online.send({ type: 'move', value: token })
  }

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
            {over && state.winner == null && <p className="gm-status">This game was ended early.</p>}
            <LudoTable
              state={state}
              names={Array.from({ length: count }, (_, seat) => nameOf(seat))}
              canAct={!over && state.turn === mySeat}
              onRoll={roll}
              onPick={pick}
              actions={<OnlineActions online={online} over={over} giveUp={{ label: 'End game', onClick: endGame }} />}
            />
          </div>
        )
      }}
    </OnlineGame>
  )
}
