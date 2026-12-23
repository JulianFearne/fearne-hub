// src/pages/games/sketch/Sketch.jsx
// Sketch and Guess: one person draws on their phone while everyone else types
// guesses on theirs. Online only; Pictionary has words for playing on paper.
//
// Finished lines, guesses and rounds are saved to the log (engine.js), so
// anyone who drops out catches up. Lines still being drawn are only sent live.

import { useEffect, useMemo, useRef, useState } from 'react'
import Button from '../../../components/ds/Button.jsx'
import { play } from '../../../lib/sound'
import { useGameLink } from '../lib/GameModes'
import OnlineGame, { OnlineActions } from '../online/OnlineGame'
import { useOnlineGame, useResult } from '../online/useOnlineGame'
import WORDS from '../pictionary/words.json'
import Canvas from './Canvas'
import { ROUND_SECONDS, replay } from './engine'
import './sketch.css'

const POOL = Object.values(WORDS).flatMap((c) => [...c.easy, ...c.medium])
const COLOURS = ['#1f1a1d', '#d0372c', '#e58a00', '#2f8f4e', '#2766b8', '#8a4fae', '#8a5a34', '#ffffff']
const NAMES = ['black', 'red', 'orange', 'green', 'blue', 'purple', 'brown', 'white, to rub out']
const WIDTHS = [6, 16, 40]

export default function Sketch() {
  const { link } = useGameLink('sketch')
  const [ink, setInk] = useState(null)
  const online = useOnlineGame('sketch', { ...link, hear: { ink: setInk } })
  return (
    <div className="gm sk">
      <OnlineGame online={online} intro="2 to 8 players. One draws, everyone else guesses, and you all take turns.">
        {() => <Game online={online} ink={ink} />}
      </OnlineGame>
    </div>
  )
}

function Game({ online, ink }) {
  const { session, players, log, mySeat, nameOf, send, shout, finish } = online
  const count = session.num_players ?? players.length
  const state = useMemo(() => (count > 1 ? replay(count, session.seed, log, POOL) : null), [count, session.seed, log])
  const over = session.status === 'finished' || state?.phase === 'over'
  useResult(online, state?.phase === 'over', state?.winners.length === 1 ? state.winners[0] : null)

  const [colour, setColour] = useState(COLOURS[0])
  const [width, setWidth] = useState(WIDTHS[1])
  const [text, setText] = useState('')
  const [waitingLines, setWaitingLines] = useState([]) // drawn but not saved yet
  const [left, setLeft] = useState(ROUND_SECONDS)
  const drawing = state?.drawer === mySeat && !over
  const { round, phase, at } = state ?? {}

  // Lines are saved one batch at a time, so quick scribbles go up together.
  const saving = useRef(false)
  useEffect(() => {
    if (saving.current || !waitingLines.length || phase !== 'draw' || !drawing) return
    saving.current = true
    const batch = waitingLines
    send({ data: { lines: batch } }).then(() => {
      saving.current = false
      setWaitingLines((l) => l.slice(batch.length))
    })
  }, [waitingLines, phase, drawing, send])
  useEffect(() => setWaitingLines([]), [round])

  // Everyone's clock runs from when the word was picked. The drawer's phone
  // calls time, and the others step in if it has gone quiet.
  useEffect(() => {
    if (phase !== 'draw' || over) return undefined
    let called = false
    const tick = () => {
      const now = Math.min(ROUND_SECONDS, Math.ceil(ROUND_SECONDS - (Date.now() - at) / 1000))
      setLeft(Math.max(0, now))
      if (now <= (drawing ? 0 : -4) && !called) {
        called = true
        send({ data: { end: round } }).then((ok) => {
          called = ok
        })
      }
    }
    tick()
    const timer = setInterval(tick, 500)
    return () => clearInterval(timer)
  }, [phase, over, at, round, drawing, send])

  const right = state?.guesses.filter((g) => g.right).length ?? 0
  useEffect(() => {
    if (right) play('coin')
  }, [right])
  useEffect(() => {
    if (round) play(over ? 'win' : 'turn')
  }, [round, over])

  if (!state) return <p className="gm-note">This game was called off.</p>

  const scores = (
    <ul className="gm-standings">
      {state.scores
        .map((score, seat) => ({ score, seat }))
        .sort((a, b) => b.score - a.score)
        .map(({ score, seat }, i) => (
          <li key={seat} className={seat === mySeat ? 'is-me' : ''}>
            <span>{i + 1}</span>
            <span>
              {nameOf(seat)}
              {!over && seat === state.drawer ? ' ✏️' : ''}
            </span>
            <span>{score}</span>
          </li>
        ))}
    </ul>
  )
  const actions = (
    <OnlineActions
      online={online}
      over={over}
      giveUp={{ label: 'End game', onClick: () => window.confirm('End this game for everyone?') && finish(null) }}
    />
  )
  const last = state.before && (
    <p className="gm-note">
      The last word was <strong>{state.before.word}</strong>.{' '}
      {state.before.right.length ? `${state.before.right.map(nameOf).join(', ')} got it.` : 'Nobody got it.'}
    </p>
  )

  if (over) {
    const { winners } = state
    return (
      <div className="gm-panel">
        <p className="gm-title">
          {!winners.length ? 'Game over' : winners.length > 1 ? "It's a tie!" : `${nameOf(winners[0])} ${winners[0] === mySeat ? 'win' : 'wins'}! 🎉`}
        </p>
        {last}
        {scores}
        {actions}
      </div>
    )
  }

  if (phase === 'choose') {
    return (
      <div className="gm-panel">
        <p className="gm-note">
          Round {round + 1} of {state.rounds}
        </p>
        <p className="gm-title">{drawing ? 'Your turn to draw. Pick a word:' : `${nameOf(state.drawer)} is choosing a word…`}</p>
        {drawing && (
          <div className="gm-actions">
            {state.choices.map((word, i) => (
              <Button key={word} variant="secondary" onClick={() => send({ data: { pick: i, at: Date.now() } })}>
                {word}
              </Button>
            ))}
          </div>
        )}
        {last}
        {scores}
        {actions}
      </div>
    )
  }

  const gotIt = state.guesses.some((g) => g.seat === mySeat && g.right)

  function guess(e) {
    e.preventDefault()
    const word = text.trim()
    if (!word) return
    setText('')
    send({ data: { guess: word } }).then((ok) => !ok && setText(word))
  }

  return (
    <div className="gm-panel">
      <div className="sk-top">
        <span>
          Round {round + 1} of {state.rounds}
        </span>
        <strong className={left <= 10 ? 'is-low' : ''}>{left}s</strong>
      </div>
      <p className="gm-title">
        {drawing || gotIt ? state.word : state.word.replace(/[A-Za-z0-9]/g, '_').split('').join(' ')}
      </p>
      <Canvas
        lines={drawing ? [...state.lines, ...waitingLines] : state.lines}
        live={!drawing && ink?.round === round && ink.after === state.lines.length ? ink.line : null}
        pen={drawing ? { colour, width } : null}
        onLine={(line) => setWaitingLines((l) => [...l, line])}
        onInk={(line) => shout('ink', { round, after: state.lines.length + waitingLines.length, line })}
      />

      {drawing ? (
        <>
          <div className="sk-pens" role="group" aria-label="Colour">
            {COLOURS.map((c, i) => (
              <button key={c} className="sk-pen" style={{ background: c }} aria-label={NAMES[i]} aria-pressed={c === colour} onClick={() => setColour(c)} />
            ))}
          </div>
          <div className="sk-pens" role="group" aria-label="Pen size">
            {WIDTHS.map((w, i) => (
              <button key={w} className="sk-size" aria-label={['Thin', 'Medium', 'Thick'][i]} aria-pressed={w === width} onClick={() => setWidth(w)}>
                <span style={{ width: 6 + i * 7, height: 6 + i * 7 }} />
              </button>
            ))}
            <Button variant="quiet" size="sm" disabled={!state.lines.length || !!waitingLines.length} onClick={() => send({ data: { undo: true } })}>
              Undo
            </Button>
            <Button variant="quiet" size="sm" disabled={!state.lines.length || !!waitingLines.length} onClick={() => send({ data: { wipe: true } })}>
              Clear
            </Button>
            <Button variant="ghost" size="sm" onClick={() => send({ data: { end: round } })}>
              Give up
            </Button>
          </div>
        </>
      ) : gotIt ? (
        <p className="gm-status">You got it! 🎉</p>
      ) : (
        <form className="sk-guess" onSubmit={guess}>
          <input className="fh-input" value={text} maxLength={40} placeholder="What is it?" aria-label="Your guess" autoComplete="off" onChange={(e) => setText(e.target.value)} />
          <Button type="submit">Guess</Button>
        </form>
      )}

      <ul className="sk-guesses" aria-live="polite">
        {state.guesses
          .slice(-6)
          .reverse()
          .map((g, i) => (
            <li key={state.guesses.length - i} className={g.right ? 'is-right' : ''}>
              <strong>{nameOf(g.seat)}</strong> {g.right ? 'got it!' : g.text}
              {g.close && (g.seat === mySeat || drawing) ? ' (so close!)' : ''}
            </li>
          ))}
      </ul>
      {scores}
      {actions}
    </div>
  )
}
