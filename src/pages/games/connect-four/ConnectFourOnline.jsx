// src/pages/games/connect-four/ConnectFourOnline.jsx
// Online Connect Four. The host is Red (seat 1) and goes first. Every disc is
// one row in c4_moves and the board is worked out by replaying them. The
// lobby and the rest is shared: online/.

import { useMemo } from 'react'
import OnlineGame, { OnlineActions } from '../online/OnlineGame'
import { useOnlineGame, useResult } from '../online/useOnlineGame'
import Board from './Board'
import { SEAT_1, deriveState, isValidMove } from './engine'

export default function ConnectFourOnline(link) {
  const online = useOnlineGame('connect-four', link)
  const { session, players, log, mySeat, nameOf } = online

  const state = useMemo(() => deriveState(log), [log])
  const decided = !!state.winner || state.isDraw
  useResult(online, decided, state.winner || null)

  function resign() {
    if (window.confirm('Resign this game? Your opponent wins.')) online.finish(3 - mySeat)
  }

  return (
    <OnlineGame online={online}>
      {() => {
        const over = session.status === 'finished' || decided
        const winner = state.winner || (state.isDraw ? null : session.winner_seat)
        const myTurn = !over && state.nextSeat === mySeat
        let status = myTurn ? 'Your turn' : `${nameOf(state.nextSeat)}'s turn`
        if (over) {
          if (!winner) status = state.isDraw ? "It's a draw" : 'This game was ended early.'
          else status = `${winner === mySeat ? 'You win! 🎉' : `${nameOf(winner)} wins!`}${decided ? '' : ` ${nameOf(3 - winner)} resigned.`}`
        }
        return (
          <div className="gm-panel">
            <div className="gm-players">
              {players.map((p) => (
                <span key={p.seat} className="fh-badge">
                  <span className={`c4-dot ${p.seat === SEAT_1 ? 'p1' : 'p2'}`} /> {nameOf(p.seat)}
                </span>
              ))}
            </div>
            <p className="gm-status" aria-live="polite">
              {status}
            </p>
            <Board
              board={state.board}
              last={state.last}
              winningLine={state.winningLine}
              turn={mySeat}
              onColumnClick={(col) => isValidMove(state.board, col) && online.send({ col })}
              disabled={!myTurn}
            />
            <OnlineActions online={online} over={over} giveUp={{ label: 'Resign', onClick: resign }} />
          </div>
        )
      }}
    </OnlineGame>
  )
}
