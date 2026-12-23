// src/pages/games/gem-clash/GemOnline.jsx
// Online Gem Clash for 2-4 players, each playing their own well on their own
// phone at the same time. After a countdown everyone gets the same pairs in
// the same order (a shared seed). Smashing gems throws junk at whoever is
// doing best (the lowest stack); the last well standing wins.
//
// The wells never touch the database. A few times a second each phone sends
// the others a small picture of its well (engine.snapshot), and junk goes the
// same way. Only knock-outs and the result are saved. A well can't survive a
// reload, so coming back starts yours afresh. The lobby is shared: online/.

import { useEffect, useMemo, useRef, useState } from 'react'
import { play as sound } from '../../../lib/sound'
import Button from '../../../components/ds/Button.jsx'
import OnlineGame from '../online/OnlineGame'
import { useOnlineGame } from '../online/useOnlineGame'
import { createGame, fromSnapshot, receive, snapshot, takeEvents, update } from './engine'
import GemStage from './GemStage'

const SNAPSHOT_EVERY_MS = 250
const COUNTDOWN = 3
const ONLINE_MODES = {
  versus: { label: 'Normal', blurb: 'Four colours, the full game.' },
  easy: { label: 'Easy', blurb: 'Three colours and more breakers: good for little ones.' },
}

export default function GemOnline({ onExit, ...link }) {
  const [countdown, setCountdown] = useState(null) // 3, 2, 1, then null once playing
  const [playing, setPlaying] = useState(false)
  const [mine, setMine] = useState({ score: 0, chain: 0, out: false })
  const [liveScores, setLiveScores] = useState({}) // seat -> score, from snapshots

  const startedRef = useRef(null) // session id whose countdown has run
  const worldRef = useRef({ game: createGame('versus'), rivals: [] })
  const rivalGames = useRef(new Map()) // seat -> drawable well from their last snapshot
  const rivalHeights = useRef(new Map()) // seat -> stack height
  const lastSentRef = useRef(0)
  const knockedRef = useRef(false)
  const mySeatRef = useRef(null)

  const online = useOnlineGame('gem-clash', {
    ...link,
    onEnter() {
      setCountdown(null)
      setPlaying(false)
      setMine({ score: 0, chain: 0, out: false })
      setLiveScores({})
      rivalGames.current = new Map()
      rivalHeights.current = new Map()
      knockedRef.current = false
    },
    hear: {
      well(p) {
        if (p.seat === mySeatRef.current) return
        rivalGames.current.set(p.seat, fromSnapshot(p, `s${p.seat}`))
        rivalHeights.current.set(p.seat, p.x ? Infinity : p.h)
        setLiveScores((prev) => (prev[p.seat] === p.s ? prev : { ...prev, [p.seat]: p.s }))
      },
      junk(p) {
        if (p.to === mySeatRef.current) receive(worldRef.current.game, p.n)
      },
    },
  })
  const { session, players, mySeat, isHost, busy, error, nameOf, leave, finish, shout, updateMe } = online
  mySeatRef.current = mySeat

  // ---------- match flow ----------

  const status = session?.status
  const finished = status === 'finished'
  const racers = useMemo(() => players.filter((p) => session?.num_players == null || p.seat < session.num_players), [players, session])
  const racersRef = useRef(racers)
  racersRef.current = racers

  // When the host starts: count down, then everyone's well starts together.
  useEffect(() => {
    if (status !== 'active' || !session || mySeat == null || startedRef.current === session.id) return undefined
    startedRef.current = session.id
    worldRef.current = { game: createGame(session.mode, { seed: session.seed, junkPattern: mySeat % 2 }), rivals: [] }
    knockedRef.current = false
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
      setPlaying(true)
    }, 1000)
    return () => clearInterval(timer)
  }, [status, session?.id, mySeat]) // not the whole session: a refresh mustn't stop the count

  useEffect(() => {
    if (finished) setPlaying(false)
  }, [finished])

  // Last one standing: everyone else is out and we're still going.
  useEffect(() => {
    if (status !== 'active' || mySeat == null || mine.out || !playing) return
    const others = racers.filter((p) => p.seat !== mySeat)
    if (others.length && others.every((p) => p.out)) finish(mySeat)
  }, [status, racers, mySeat, mine.out, playing, session])

  // Everyone's out (the last two can go together): the best score wins.
  useEffect(() => {
    if (status !== 'active' || racers.length < 2 || !racers.every((p) => p.out)) return
    const top = [...racers].sort((a, b) => b.score - a.score || a.seat - b.seat)[0]
    finish(top.seat)
  }, [status, racers, session])

  // Junk goes to whoever's doing best: the opponent still in with the
  // lowest stack.
  function pickTarget() {
    const targets = racersRef.current.filter((p) => p.seat !== mySeatRef.current && !p.out && rivalHeights.current.get(p.seat) !== Infinity)
    if (!targets.length) return null
    const height = (p) => rivalHeights.current.get(p.seat) ?? 0
    const low = Math.min(...targets.map(height))
    const best = targets.filter((p) => height(p) === low)
    return best[Math.floor(Math.random() * best.length)].seat
  }

  function tick(dt, now, feedback) {
    const game = worldRef.current.game
    if (game.phase !== 'over') {
      update(game, dt)
      feedback(takeEvents(game))
    }
    if (game.outbox > 0) {
      const to = pickTarget()
      if (to != null) shout('junk', { from: mySeatRef.current, to, n: game.outbox })
      game.outbox = 0
    }
    if (now - lastSentRef.current >= SNAPSHOT_EVERY_MS || (game.phase === 'over' && !knockedRef.current)) {
      lastSentRef.current = now
      shout('well', { seat: mySeatRef.current, ...snapshot(game) })
      setMine((prev) =>
        prev.score === game.score && prev.chain === game.biggestChain && prev.out === (game.phase === 'over')
          ? prev
          : { score: game.score, chain: game.biggestChain, out: game.phase === 'over' },
      )
    }
    if (game.phase === 'over' && !knockedRef.current) {
      knockedRef.current = true
      sound('lose')
      if (navigator.vibrate) navigator.vibrate([60, 40, 60])
      updateMe({ out: true, score: game.score }).catch(() => {})
    }
  }

  // Keep the opponents' wells in the world the stage draws.
  useEffect(() => {
    const id = setInterval(() => {
      worldRef.current.rivals = racersRef.current
        .filter((p) => p.seat !== mySeatRef.current)
        .map((p) => ({
          key: `s${p.seat}`,
          name: p.display_name.split(' ')[0].slice(0, 10),
          game: rivalGames.current.get(p.seat) ?? fromSnapshot(null, `s${p.seat}`),
          out: p.out,
        }))
    }, 100)
    return () => clearInterval(id)
  }, [])

  async function quitMatch() {
    if (!finished && !window.confirm('Leave the match? You’ll be counted as out.')) return
    if (!finished && mySeat != null && !knockedRef.current) await updateMe({ out: true, score: worldRef.current.game.score }).catch(() => {})
    leave()
    onExit()
  }

  // ---------- render ----------

  if (!session || status === 'waiting' || online.outdated) {
    return (
      <div className="gc gc-online-menu">
        <OnlineGame
          online={online}
          intro="2 to 4 players, each on their own phone. Smash gems to bury the others in junk. Last well standing wins."
          options={
            <>
              <div className="gm-chips" role="group" aria-label="Gems">
                {Object.entries(ONLINE_MODES).map(([key, m]) => (
                  <button
                    key={key}
                    className="fh-chip"
                    aria-pressed={session?.mode === key}
                    disabled={!isHost}
                    onClick={() => online.setSettings({ mode: key })}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
              <p className="gm-note">{ONLINE_MODES[session?.mode]?.blurb}</p>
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

  // ---------- playing / finished ----------

  const standings = racers
    .map((p) => ({ ...p, score: p.seat === mySeat ? mine.score : Math.max(p.score, liveScores[p.seat] ?? 0) }))
    .sort((a, b) => (a.seat === session.winner_seat ? -1 : b.seat === session.winner_seat ? 1 : b.score - a.score))

  let overlay = null
  if (countdown != null) {
    overlay = (
      <div className="gc-overlay">
        <p className="gc-countdown" key={countdown}>
          {countdown}
        </p>
      </div>
    )
  } else if (finished) {
    const iWon = session.winner_seat === mySeat
    overlay = (
      <div className="gc-overlay">
        <div className="gc-card">
          <p className="gc-overlay-title">
            {session.winner_seat == null ? 'Match called off' : iWon ? 'You win! 🏆' : `${nameOf(session.winner_seat)} wins!`}
          </p>
          <ol className="gc-standings">
            {standings.map((p, i) => (
              <li key={p.seat} className={p.seat === mySeat ? 'is-me' : ''}>
                <span>{i + 1}</span>
                <span>
                  {p.seat === mySeat ? 'You' : p.display_name}
                  {p.seat === session.winner_seat ? ' 🏆' : p.out ? ' (out)' : ''}
                </span>
                <span>{p.score.toLocaleString()}</span>
              </li>
            ))}
          </ol>
          <div className="gc-overlay-actions">
            <button className="gc-btn primary" disabled={busy} onClick={() => online.rematch({ mode: session.mode })}>
              {online.rematchId ? 'Join the rematch' : 'Rematch'}
            </button>
            <button
              className="gc-btn"
              onClick={() => {
                leave()
                onExit()
              }}
            >
              Leave
            </button>
          </div>
          {error && <p className="gc-error">{error}</p>}
        </div>
      </div>
    )
  } else if (mine.out) {
    overlay = (
      <div className="gc-overlay">
        <div className="gc-card">
          <p className="gc-overlay-title">Your well's full</p>
          <p className="gc-overlay-sub">You scored {mine.score.toLocaleString()}. Watch the others battle it out.</p>
        </div>
      </div>
    )
  }

  const inCount = racers.filter((p) => !p.out).length

  return (
    <div className="gc">
      <div className="gc-hud">
        <div className="gc-stat">
          <span className="gc-stat-label">Score</span>
          <span className="gc-stat-value">{mine.score.toLocaleString()}</span>
        </div>
        <div className="gc-stat">
          <span className="gc-stat-label">Best chain</span>
          <span className="gc-stat-value">{mine.chain > 0 ? `×${mine.chain}` : '-'}</span>
        </div>
        <div className="gc-stat">
          <span className="gc-stat-label">Still in</span>
          <span className="gc-stat-value">
            {inCount}/{racers.length}
          </span>
        </div>
        <button className="gc-icon-btn" onClick={quitMatch} aria-label="Leave the match">
          ✕
        </button>
      </div>

      <GemStage worldRef={worldRef} active={playing && !finished} onTick={tick} overlay={overlay} />
    </div>
  )
}
