// src/pages/games/wobbly-towers/WobblyOnline.jsx
// Online Wobbly Towers races for 2-4 players, all building at once on their
// own phones with the same pieces in the same order (a shared seed). First to
// the finish line wins, or the last one with lives left. In Power-ups races
// attacks go to whoever is in the lead.
//
// The towers never touch the database: heights and attacks go straight from
// phone to phone, and only knock-outs and the result are saved. A tower can't
// survive a reload, so coming back starts yours afresh. The lobby is shared:
// online/.

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import Button from '../../../components/ds/Button.jsx'
import OnlineGame from '../online/OnlineGame'
import { useOnlineGame } from '../online/useOnlineGame'
import { ATTACKS, LIVES, MODES, POWERS, towerHeightBlocks } from './engine'
import WobblyStage from './WobblyStage'

const GOALS = [15, 25, 40]
const STATUS_EVERY_MS = 300
const COUNTDOWN = 3
const FRESH = { height: 0, lives: LIVES, status: 'ready', best: 0 }

export default function WobblyOnline({ onExit, ...link }) {
  const [liveStatus, setLiveStatus] = useState({}) // seat -> { height, lives, status }
  const [countdown, setCountdown] = useState(null) // 3, 2, 1, then null once racing
  const [myState, setMyState] = useState(FRESH)

  const stage = useRef(null)
  const startedRaceRef = useRef(null) // session id whose countdown has run
  const lastSentRef = useRef(0)
  const playersRef = useRef([])
  const mySeatRef = useRef(null)
  const liveStatusRef = useRef(liveStatus)
  liveStatusRef.current = liveStatus

  const online = useOnlineGame('wobbly-towers', {
    ...link,
    onEnter() {
      setLiveStatus({})
      setCountdown(null)
      setMyState(FRESH)
    },
    hear: {
      status: (p) => setLiveStatus((prev) => ({ ...prev, [p.seat]: p })),
      attack(p) {
        if (p.to !== mySeatRef.current) return
        stage.current?.receive(p.power, playersRef.current.find((pl) => pl.seat === p.from)?.display_name)
      },
    },
  })
  const { session, players, mySeat, isHost, busy, error, nameOf, leave, finish, shout, updateMe } = online
  playersRef.current = players
  mySeatRef.current = mySeat

  // ---------- race flow ----------

  const status = session?.status
  const finished = status === 'finished'
  const racers = useMemo(() => players.filter((p) => session?.num_players == null || p.seat < session.num_players), [players, session])

  // When the host starts: count down, then everyone's game starts together.
  useEffect(() => {
    if (status !== 'active' || !session || startedRaceRef.current === session.id) return undefined
    startedRaceRef.current = session.id
    let n = COUNTDOWN
    setCountdown(n)
    const timer = setInterval(() => {
      n -= 1
      if (n > 0) {
        setCountdown(n)
        return
      }
      clearInterval(timer)
      setCountdown(null)
      stage.current?.start()
    }, 1000)
    return () => clearInterval(timer)
  }, [status, session?.id]) // not the whole session: a refresh mustn't stop the count

  // Someone won (or the race was called off): stop this tower where it is.
  useEffect(() => {
    if (status === 'finished') stage.current?.stop()
  }, [status])

  // Last one standing: everyone else is out and we're still building.
  useEffect(() => {
    if (status !== 'active' || mySeat == null || myState.status !== 'playing') return
    const others = racers.filter((p) => p.seat !== mySeat)
    if (others.length && others.every((p) => p.out)) finish(mySeat)
  }, [status, racers, mySeat, myState.status, session])

  // Everyone's out (the last two can go at once): best height wins.
  useEffect(() => {
    if (status !== 'active' || racers.length < 2 || !racers.every((p) => p.out)) return
    const top = [...racers].sort((a, b) => b.best - a.best || a.seat - b.seat)[0]
    finish(top.seat)
  }, [status, racers, session])

  const onFrame = useCallback((game) => {
    const now = performance.now()
    if (now - lastSentRef.current < STATUS_EVERY_MS || mySeatRef.current == null) return
    lastSentRef.current = now
    const mine = { seat: mySeatRef.current, height: towerHeightBlocks(game), lives: game.lives, status: game.status, best: game.best }
    shout('status', mine)
    setMyState((prev) =>
      prev.height === mine.height && prev.lives === mine.lives && prev.status === mine.status && prev.best === mine.best ? prev : mine,
    )
  }, [shout])

  const onGameEnd = useCallback(
    (game) => {
      const final = { seat: mySeatRef.current, height: towerHeightBlocks(game), lives: game.lives, status: game.status, best: game.best }
      shout('status', final)
      setMyState(final)
      if (game.status === 'won') finish(mySeatRef.current)
      else updateMe({ out: true, best: game.best }).catch(() => {})
    },
    [finish, shout, updateMe],
  )

  // Attacks go to whoever is highest (other than you) and still in.
  const onAttack = useCallback(
    (power) => {
      const targets = playersRef.current.filter((p) => p.seat !== mySeatRef.current && !p.out)
      if (!targets.length) return
      const height = (p) => liveStatusRef.current[p.seat]?.height ?? 0
      const best = Math.max(...targets.map(height))
      const leaders = targets.filter((p) => height(p) === best)
      const target = leaders[Math.floor(Math.random() * leaders.length)]
      shout('attack', { from: mySeatRef.current, to: target.seat, power })
    },
    [shout],
  )

  async function quitRace() {
    if (!finished && !window.confirm('Leave the race? You’ll be counted as out.')) return
    if (!finished && mySeat != null && myState.status !== 'over') await updateMe({ out: true, best: myState.best }).catch(() => {})
    leave()
    onExit()
  }

  // ---------- render ----------

  if (!session || status === 'waiting' || online.outdated) {
    const choices = (label, column, options) => (
      <div className="gm-chips" role="group" aria-label={label}>
        {options.map(([value, text]) => (
          <button
            key={value}
            className="fh-chip"
            aria-pressed={session?.[column] === value}
            disabled={!isHost}
            onClick={() => online.setSettings({ [column]: value })}
          >
            {text}
          </button>
        ))}
      </div>
    )
    const list = (powers) =>
      Object.values(powers)
        .map((p) => `${p.emoji} ${p.label}`)
        .join(', ')
    return (
      <div className="wt wt-online-menu">
        <OnlineGame
          online={online}
          intro="2 to 4 players build at the same time on their own phones. First to the finish line wins."
          options={
            <>
              {choices(
                'Mode',
                'mode',
                Object.entries(MODES).map(([key, m]) => [key, m.label]),
              )}
              {choices(
                'Finish line',
                'goal',
                GOALS.map((g) => [g, `${g} blocks`]),
              )}
              {session?.mode === 'powerups' && (
                <p className="gm-note">
                  Power-ups for you: {list(POWERS)}. Attacks on the leader: {list(ATTACKS)}.
                </p>
              )}
            </>
          }
        />
        {!session && (
          <Button variant="ghost" onClick={onExit}>
            Back to solo
          </Button>
        )}
      </div>
    )
  }

  // ---------- racing / finished ----------

  const goal = session.goal
  const rivals = racers
    .filter((p) => p.seat !== mySeat)
    .map((p) => ({ name: p.display_name, height: liveStatus[p.seat]?.height ?? 0 }))

  const standings = racers
    .map((p) => {
      const live = p.seat === mySeat ? myState : liveStatus[p.seat]
      return { ...p, height: live?.height ?? 0, lives: live?.lives ?? LIVES, best: Math.max(p.best, live?.best ?? 0) }
    })
    .sort((a, b) => (a.seat === session.winner_seat ? -1 : b.seat === session.winner_seat ? 1 : b.best - a.best))

  function overlay(hud) {
    if (countdown != null) {
      return (
        <div className="wt-overlay wt-countdown">
          <p className="wt-countdown-num" key={countdown}>
            {countdown}
          </p>
          <p className="wt-overlay-sub">First to {goal} blocks wins</p>
        </div>
      )
    }
    if (finished) {
      const iWon = session.winner_seat === mySeat
      return (
        <div className="wt-overlay">
          <p className="wt-overlay-title">
            {session.winner_seat == null ? 'Race called off' : iWon ? 'You win! 🏆' : `${nameOf(session.winner_seat)} wins!`}
          </p>
          <ol className="wt-board">
            {standings.map((p, i) => (
              <li key={p.seat} className={p.seat === mySeat ? 'is-new' : ''}>
                <span className="wt-board-rank">{i + 1}</span>
                <span className="wt-board-name">
                  {p.seat === mySeat ? 'You' : p.display_name}
                  {p.seat === session.winner_seat ? ' 🏆' : p.out ? ' (out)' : ''}
                </span>
                <span className="wt-board-medal" />
                <span className="wt-board-score">{p.best}</span>
              </li>
            ))}
          </ol>
          <div className="wt-overlay-actions">
            <button className="wt-btn primary" disabled={busy} onClick={() => online.rematch({ mode: session.mode, goal: session.goal })}>
              {online.rematchId ? 'Join the rematch' : 'Rematch'}
            </button>
            <button
              className="wt-btn"
              onClick={() => {
                leave()
                onExit()
              }}
            >
              Leave
            </button>
          </div>
          {error && <p className="wt-error">{error}</p>}
        </div>
      )
    }
    if (hud.status === 'over') {
      return (
        <div className="wt-overlay">
          <p className="wt-overlay-title">Timber! You're out</p>
          <p className="wt-overlay-sub">You got to {hud.best} blocks. Watch the others finish above.</p>
        </div>
      )
    }
    if (hud.status === 'ready') {
      return (
        <div className="wt-overlay">
          <p className="wt-overlay-sub">Getting ready…</p>
        </div>
      )
    }
    return null
  }

  return (
    <div className="wt">
      <div className="wt-rivals">
        <button type="button" className="wt-rivals-leave" onClick={quitRace} aria-label="Leave the race">
          ✕
        </button>
        {standings
          .slice()
          .sort((a, b) => a.seat - b.seat)
          .map((p) => (
            <div key={p.seat} className={`wt-rival ${p.seat === mySeat ? 'is-me' : ''} ${p.out ? 'is-out' : ''}`}>
              <span className="wt-rival-name">
                {p.seat === mySeat ? 'You' : p.display_name}
                {p.seat === session.winner_seat ? ' 🏆' : ''}
              </span>
              <span className="wt-rival-bar">
                <span style={{ width: `${Math.min(100, (p.height / goal) * 100)}%` }} />
              </span>
              <span className="wt-rival-meta">
                {p.out ? 'out' : `${p.height} · ${'♥'.repeat(Math.max(0, p.lives))}`}
              </span>
            </div>
          ))}
      </div>
      <WobblyStage
        ref={stage}
        mode={session.mode}
        options={{ seed: session.seed, goal, attacks: session.mode === 'powerups' }}
        rivals={rivals}
        allowPause={false}
        overlay={overlay}
        onFrame={onFrame}
        onGameEnd={onGameEnd}
        onAttack={onAttack}
      />
    </div>
  )
}
