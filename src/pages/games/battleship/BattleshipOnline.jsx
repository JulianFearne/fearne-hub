// src/pages/games/battleship/BattleshipOnline.jsx
// Online Battleship. Both captains place their fleets (the host can while
// waiting), then take turns. Fleets are saved once on each player's row and
// every shot is one row in bs_shots; hits, sinkings, whose turn it is and the
// winner are worked out from those. The lobby and the rest is shared: online/.

import { useMemo, useState } from 'react'
import Button from '../../../components/ds/Button.jsx'
import { play } from '../../../lib/sound'
import OnlineGame, { Invite, OnlineActions } from '../online/OnlineGame'
import { useOnlineGame, useResult } from '../online/useOnlineGame'
import BattleView from './BattleView'
import DeployView from './DeployView'
import { bareFleet, describeShot, deriveOnline, otherSeat, placeFleet } from './engine'

export default function BattleshipOnline(link) {
  const online = useOnlineGame('battleship', { ...link, onEnter: () => setDraft(placeFleet()) })
  const { players, log, me } = online
  const [draft, setDraft] = useState(() => placeFleet())
  const [saving, setSaving] = useState(false)

  const state = useMemo(() => deriveOnline(Object.fromEntries(players.map((p) => [p.seat, p.fleet])), log), [players, log])
  useResult(online, !!state.winner, state.winner)

  const ready = players.length === 2 && players.every((p) => p.fleet)

  async function commitFleet() {
    setSaving(true)
    online.setError('')
    try {
      await online.updateMe({ fleet: bareFleet(draft) })
    } catch {
      online.setError("Your fleet wasn't saved. Check your signal and try again.")
    } finally {
      setSaving(false)
    }
  }

  // Leaving before the battle closes the game, so nobody is left waiting for
  // a fleet that never comes.
  async function callOff() {
    await online.finish(null)
    online.leave()
  }

  function setup() {
    const waitingForJoin = online.session.status === 'waiting'
    return (
      <div className="gm-panel">
        {waitingForJoin && <Invite online={online} />}
        {me?.fleet ? (
          <div className="gm-result">
            <span className="gm-result__mark">⚓</span>
            <p className="gm-result__title">Fleet ready</p>
            <p className="gm-note">
              {waitingForJoin ? 'The battle starts once someone joins and places their fleet.' : 'Waiting for the other captain to place their fleet…'}
            </p>
          </div>
        ) : (
          <DeployView title="Position your fleet" ships={draft} onShuffle={() => setDraft(placeFleet())} onReady={commitFleet} busy={saving} />
        )}
        {online.error && <p className="gm-error">{online.error}</p>}
        <div className="gm-actions">
          {!waitingForJoin && (
            <Button variant="quiet" onClick={online.leave}>
              Back to my games
            </Button>
          )}
          <Button variant="ghost" onClick={callOff}>
            Call it off
          </Button>
        </div>
      </div>
    )
  }

  return (
    <OnlineGame online={online} waiting={setup}>
      {() => {
        if (ready) return <Battle online={online} state={state} />
        if (online.session.status !== 'finished') return setup()
        return (
          <div className="gm-panel">
            <div className="gm-result">
              <span className="gm-result__mark">🌊</span>
              <p className="gm-result__title">This game was called off</p>
              <p className="gm-note">Someone left before the battle started.</p>
            </div>
            <Button onClick={online.leave}>Back</Button>
          </div>
        )
      }}
    </OnlineGame>
  )
}

function Battle({ online, state: derived }) {
  const { session, players, log, mySeat } = online
  const theirSeat = otherSeat(mySeat)
  const oppName = online.nameOf(theirSeat)
  const winnerSeat = derived.winner ?? (session.status === 'finished' ? session.winner_seat : null)
  const finished = session.status === 'finished' || !!derived.winner
  const resigned = finished && !derived.winner && winnerSeat != null
  const myTurn = !finished && derived.nextSeat === mySeat

  function fire(r, c) {
    if (!myTurn || derived.shots[mySeat][r][c] != null) return
    const shot = { cell_row: r, cell_col: c }
    const fleets = Object.fromEntries(players.map((p) => [p.seat, p.fleet]))
    const after = deriveOnline(fleets, [...log, { ...shot, seat: mySeat, shot_number: derived.shotCount + 1 }])
    const { hit } = after.lastShot.result
    play(hit ? 'boom' : 'place')
    if (navigator.vibrate) navigator.vibrate(hit ? [15, 60, 15] : 15)
    online.send(shot)
  }

  function resign() {
    if (window.confirm('Resign this game? Your opponent wins.')) online.finish(theirSeat)
  }

  const last = derived.lastShot
  let banner
  let tone = ''
  if (finished) {
    const iWon = winnerSeat === mySeat
    if (winnerSeat == null) banner = 'This game was ended early'
    else if (resigned) banner = iWon ? `${oppName} resigned. You win! 🎉` : 'You resigned'
    else banner = iWon ? 'You win! 🎉' : `${oppName} sank your whole fleet`
    tone = iWon ? 'win' : 'lose'
  } else if (myTurn) {
    banner = last ? `${describeShot(oppName, 'you', last.r, last.c, last.result)}. Your shot.` : `Your shot. Tap ${oppName}'s waters to fire.`
    tone = last?.result.hit ? 'incoming' : ''
  } else {
    banner = last ? `${describeShot('You', 'them', last.r, last.c, last.result)} ${oppName} is aiming…` : `${oppName} fires first…`
    tone = last?.result.hit ? 'hit' : ''
  }

  const lastMine = last && last.seat === mySeat ? [last.r, last.c] : null
  const lastTheirs = last && last.seat !== mySeat ? [last.r, last.c] : null

  return (
    <div className="gm-panel">
      <p className={`bsh-status ${tone}`} aria-live="polite">
        {banner}
      </p>

      <BattleView
        enemyName={oppName}
        enemyShips={derived.ships[theirSeat]}
        myShots={derived.shots[mySeat]}
        myShips={derived.ships[mySeat]}
        theirShots={derived.shots[theirSeat]}
        onFire={fire}
        canFire={myTurn}
        lastMine={lastMine}
        lastTheirs={lastTheirs}
        reveal={finished}
      />

      <OnlineActions online={online} over={finished} giveUp={{ label: 'Resign', onClick: resign }} />
    </div>
  )
}
