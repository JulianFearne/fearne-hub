// src/pages/games/snakes-and-ladders/SnlOnline.jsx
// Online Snakes and Ladders for 2-4 players. Every roll is one row in
// snl_rolls and the board is worked out by replaying them. The lobby and the
// rest is shared: online/.

import { useMemo } from 'react'
import OnlineGame, { OnlineActions } from '../online/OnlineGame'
import { useOnlineGame, useResult } from '../online/useOnlineGame'
import SnlTable from './SnlTable'
import { deriveOnline, rollDice } from './engine'

export default function SnlOnline(link) {
  const online = useOnlineGame('snakes-and-ladders', link)
  const { session, players, log, mySeat, nameOf } = online

  const count = session?.num_players ?? players.length
  const state = useMemo(() => (count >= 2 ? deriveOnline(count, log) : null), [count, log])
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
            {over && state.winner == null && <p className="gm-status">This game was ended early.</p>}
            <SnlTable
              state={state}
              names={Array.from({ length: count }, (_, seat) => nameOf(seat))}
              canRoll={!over && state.turn === mySeat}
              onRoll={() => online.send({ value: rollDice() })}
              actions={<OnlineActions online={online} over={over} giveUp={{ label: 'End game', onClick: endGame }} />}
            />
          </div>
        )
      }}
    </OnlineGame>
  )
}
