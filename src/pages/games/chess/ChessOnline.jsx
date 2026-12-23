// src/pages/games/chess/ChessOnline.jsx
// Online Chess. The host plays White and the game starts as soon as someone
// joins as Black. Every move is one row in ch_moves (UCI form, 'e2e4') and
// the board is worked out by replaying them. The lobby, rematches and
// keeping both phones in step are shared by every online game: online/.

import { useMemo } from 'react'
import OnlineGame, { OnlineActions } from '../online/OnlineGame'
import { useOnlineGame, useResult } from '../online/useOnlineGame'
import ChessTable from './ChessTable'
import { replay, resultOf } from './engine'

const SEATS = { w: 0, b: 1 }

export default function ChessOnline(link) {
  const online = useOnlineGame('chess', link)
  const { session, log, mySeat, nameOf } = online

  const moves = useMemo(() => log.map((m) => m.uci), [log])
  const chess = useMemo(() => replay(moves), [moves])
  const result = useMemo(() => resultOf(chess), [chess])
  useResult(online, result.over, result.winner && SEATS[result.winner])

  function resign() {
    if (window.confirm('Resign this game? Your opponent wins.')) online.finish(1 - mySeat)
  }

  return (
    <OnlineGame online={online}>
      {() => {
        const over = session.status === 'finished' || result.over
        let status = null
        if (over && !result.over) {
          const winner = session.winner_seat
          status = winner == null ? 'This game was ended early.' : `${nameOf(1 - winner)} resigned. ${nameOf(winner)} ${winner === mySeat ? 'win' : 'wins'}!`
        }
        return (
          <div className="gm-panel">
            <ChessTable
              moves={moves}
              names={{ w: nameOf(0), b: nameOf(1) }}
              canMove={!over && SEATS[chess.turn()] === mySeat}
              flipped={mySeat === 1}
              onMove={(uci) => online.send({ uci })}
              status={status}
              actions={<OnlineActions online={online} over={over} giveUp={{ label: 'Resign', onClick: resign }} />}
            />
          </div>
        )
      }}
    </OnlineGame>
  )
}
