// src/pages/games/go-fish/GoFishOnline.jsx
// Online Go Fish for 2-4 players. Every ask is one row in gf_events; hands,
// pond, turns and books are all worked out from those rows plus the deck's
// seed. The lobby and the rest is shared: online/.

import { useMemo, useState } from 'react'
import OnlineGame, { OnlineActions } from '../online/OnlineGame'
import { useOnlineGame, useResult } from '../online/useOnlineGame'
import GoFishTable from './GoFishTable'
import { deriveState } from './engine'

export default function GoFishOnline(link) {
  const online = useOnlineGame('go-fish', link)
  const { session, players, log, userId } = online
  const [rank, setRank] = useState(null)

  const started = session && session.status !== 'waiting' && players.length > 1
  const state = useMemo(() => (started ? deriveState(players, session.deck_seed, log) : null), [started, players, session?.deck_seed, log])
  useResult(online, !!state?.isOver, null)

  async function ask(targetId) {
    if (rank == null || state.currentTurnUserId !== userId) return
    setRank(null)
    await online.send({ type: 'ask', target_id: targetId, rank })
  }

  function endGame() {
    if (window.confirm('End this game for everyone?')) online.finish(null)
  }

  return (
    <OnlineGame online={online}>
      {() => {
        if (!state) return <p className="gm-note">This game was called off.</p>
        const over = session.status === 'finished' || state.isOver
        return (
          <div className="gm-panel">
            <GoFishTable
              players={players}
              meId={userId}
              derived={{ ...state, isOver: over }}
              selectedRank={rank}
              onSelectRank={setRank}
              onAsk={ask}
              actions={<OnlineActions online={online} over={over} giveUp={{ label: 'End game', onClick: endGame }} />}
            />
          </div>
        )
      }}
    </OnlineGame>
  )
}
