// src/pages/games/checkers/CheckersOnline.jsx
// Online Checkers. The host plays Red and the game starts as soon as someone
// joins as White. Every move is one row in ck_moves (the squares it passes
// through) and the board is worked out by replaying them. The lobby and the
// rest is shared: online/.

import { useMemo } from 'react'
import OnlineGame, { OnlineActions } from '../online/OnlineGame'
import { useOnlineGame, useResult } from '../online/useOnlineGame'
import CheckersTable from './CheckersTable'
import { deriveOnline, moveKey } from './engine'

export default function CheckersOnline(link) {
  const online = useOnlineGame('checkers', link)
  const { session, log, mySeat, nameOf } = online

  const state = useMemo(() => deriveOnline(log), [log])
  const decided = state.winner != null || state.draw
  useResult(online, decided, state.winner)

  function resign() {
    if (window.confirm('Resign this game? Your opponent wins.')) online.finish(1 - mySeat)
  }

  return (
    <OnlineGame online={online}>
      {() => {
        const over = session.status === 'finished' || decided
        let status = null
        if (over && !decided) {
          const winner = session.winner_seat
          status = winner == null ? 'This game was ended early.' : `${nameOf(1 - winner)} resigned. ${nameOf(winner)} ${winner === mySeat ? 'win' : 'wins'}!`
        }
        return (
          <div className="gm-panel">
            <CheckersTable
              state={state}
              names={[nameOf(0), nameOf(1)]}
              canAct={!over && state.turn === mySeat}
              flipped={mySeat === 1}
              onMove={(move) => online.send({ path: moveKey(move) })}
              status={status}
              actions={<OnlineActions online={online} over={over} giveUp={{ label: 'Resign', onClick: resign }} />}
            />
          </div>
        )
      }}
    </OnlineGame>
  )
}
