// src/pages/games/island-explorers/IslandExplorers.jsx
// A trip round Malta for Year 1: each stop on the map practises one thing
// (engine.js). No clock and no losing: a wrong answer can be tried again, and
// after two the right one glows. Stars are kept on the device for each person.

import { useEffect, useRef, useState } from 'react'
import Button from '../../../components/ds/Button.jsx'
import IconButton from '../../../components/ds/IconButton.jsx'
import { useAuth } from '../../../context/AuthContext.jsx'
import { play } from '../../../lib/sound'
import { readSaved, useSaved } from '../lib/saved'
import '../lib/game.css'
import { LEVELS, PASS, ROUND, STOPS, addStar, allStars, isProgress, makeRound, nextLevel, starsAt } from './engine'
import { Clock, Luzzu, Shape, Show } from './Pictures.jsx'
import { hush, malteseVoice, say, sayQuestion } from './speak'
import './island-explorers.css'

const NEXT_MS = 1400
const GLOW_AFTER = 2 // wrong tries before the answer is pointed out
const CHEERS = ['Well done!', 'Brilliant!', 'Prosit!', 'You did it!', 'Super!']
const TOTAL = STOPS.length * LEVELS.length

export default function IslandExplorers() {
  const { user } = useAuth()
  const key = `fh-island-explorers-${user?.id ?? 'guest'}`
  return <Trip key={key} saveKey={key} />
}

function Trip({ saveKey }) {
  const [progress, setProgress] = useState(() => readSaved(saveKey, isProgress) ?? {})
  const [at, setAt] = useState(null) // { stop, level, go }
  useSaved(saveKey, progress)
  useEffect(() => hush, [])

  const visit = (stop, level = nextLevel(progress, stop.key)) => setAt((was) => ({ stop, level, go: (was?.go ?? 0) + 1 }))
  const leave = () => {
    hush()
    setAt(null)
  }

  if (!at) return <IslandMap progress={progress} onVisit={visit} />
  return (
    <div className="gm ie">
      <div className="gm-bar">
        <span className="gm-bar__name">
          {at.stop.emoji} {at.stop.place}
        </span>
        <Button variant="ghost" size="sm" onClick={leave}>
          Back to the map
        </Button>
      </div>
      <Round
        key={at.go}
        stop={at.stop}
        level={at.level}
        onStar={() => setProgress((p) => addStar(p, at.stop.key, at.level))}
        onAgain={() => visit(at.stop, at.level)}
        onNext={at.level < 3 ? () => visit(at.stop, at.level + 1) : null}
        onMap={leave}
      />
    </div>
  )
}

function IslandMap({ progress, onVisit }) {
  const stars = allStars(progress)
  return (
    <div className="gm ie">
      <p className="gm-status">{stars === TOTAL ? 'You explored all of Malta! 🏆' : 'Where shall we go?'}</p>
      <div className="ie-map">
        <svg viewBox="0 0 100 120" preserveAspectRatio="none" aria-hidden="true">
          <path className="ie-land" d="M5 14 Q8 4 22 4 Q40 3 43 13 Q44 24 30 27 Q10 30 5 14Z" />
          <path className="ie-land" d="M46 29 Q50 26 53 29 Q54 34 49 34 Q45 33 46 29Z" />
          <path className="ie-land" d="M8 43 Q20 34 34 39 Q48 34 62 40 Q78 38 92 50 Q99 62 96 78 Q99 96 90 108 Q80 118 64 113 Q48 116 34 110 Q14 108 10 92 Q5 78 9 64 Q3 52 8 43Z" />
        </svg>
        <div className="ie-map__boat">
          <Luzzu />
        </div>
        {STOPS.map((s) => {
          const n = starsAt(progress, s.key)
          return (
            <button key={s.key} className={`ie-stop ie-stop--${s.key} ${n === 3 ? 'is-done' : ''}`} aria-label={`${s.place}: ${s.skill}, ${n} of 3 stars`} onClick={() => onVisit(s)}>
              <span className="ie-stop__pin">{s.emoji}</span>
              <span className="ie-stop__name">{s.place}</span>
              <span className="ie-stars">
                {LEVELS.map((l) => (
                  <i key={l} className={progress[s.key]?.includes(l) ? 'is-on' : ''}>
                    ★
                  </i>
                ))}
              </span>
            </button>
          )
        })}
      </div>
      <p className="gm-note">
        <strong>{stars}</strong> of {TOTAL} stars
      </p>
      <details className="gm-rules">
        <summary>For grown-ups</summary>
        <p>
          Every trip is {ROUND} questions with no timer. {PASS} right first time earns the star and opens the next level. Pick any level here.
          Questions are read aloud unless sounds are off. Most devices have no Maltese voice, so read those words together.
        </p>
        <div className="ie-plan">
          {STOPS.map((s) => (
            <div key={s.key}>
              <h3>
                {s.emoji} {s.skill}
              </h3>
              {s.levels.map((name, i) => (
                <button key={name} className="fh-chip" onClick={() => onVisit(s, i + 1)}>
                  {i + 1}. {name} {progress[s.key]?.includes(i + 1) ? '★' : ''}
                </button>
              ))}
            </div>
          ))}
        </div>
      </details>
    </div>
  )
}

function Round({ stop, level, onStar, onAgain, onNext, onMap }) {
  const [questions] = useState(() => makeRound(stop.key, level))
  const [index, setIndex] = useState(0)
  const [misses, setMisses] = useState(0)
  const [right, setRight] = useState(false)
  const [first, setFirst] = useState(0) // right at the first try
  const title = useRef(null)
  const q = questions[index]
  const over = index === ROUND
  const star = first >= PASS

  useEffect(() => {
    if (q) sayQuestion(q)
    title.current?.focus({ preventScroll: true })
  }, [q])

  useEffect(() => {
    if (!right) return undefined
    const timer = setTimeout(() => {
      setRight(false)
      setMisses(0)
      setIndex((i) => i + 1)
    }, NEXT_MS)
    return () => clearTimeout(timer)
  }, [right])

  useEffect(() => {
    if (!over) return
    play(star ? 'win' : 'good')
    say(star ? 'You won a star!' : 'Good practice! Shall we try again?')
    if (star) onStar()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [over])

  function onRight() {
    if (right) return
    play('good')
    if (misses === 0) setFirst(first + 1)
    setRight(true)
  }
  function onWrong() {
    play('place')
    setMisses(misses + 1)
  }

  if (over) {
    return (
      <div className="gm-panel gm-result">
        <div className={`ie-prize ${star ? 'is-won' : ''}`} aria-hidden="true">
          {star ? '⭐' : '🐚'}
        </div>
        <h2 className="gm-result__title" tabIndex={-1} ref={title}>
          {star ? 'You won a star!' : 'Good practice!'}
        </h2>
        <p className="gm-note">
          {first} of {ROUND} right first time
        </p>
        <div className="gm-actions">
          {star && onNext ? <Button onClick={onNext}>Next level</Button> : <Button onClick={onAgain}>Play again</Button>}
          <Button variant="secondary" onClick={onMap}>
            Back to the map
          </Button>
        </div>
      </div>
    )
  }

  const Answer = { choose: Choose, spell: Spell, pay: Pay }[q.kind]
  return (
    <div className="gm-panel ie-round">
      <div className="ie-sail" role="img" aria-label={`Question ${index + 1} of ${ROUND}`}>
        <span className="ie-sail__boat" style={{ '--along': (index + (right ? 1 : 0)) / ROUND }}>
          <Luzzu />
        </span>
        <span aria-hidden="true">🏁</span>
      </div>
      <div className="ie-ask">
        <h2 tabIndex={-1} ref={title}>
          {q.ask}
        </h2>
        <IconButton icon="volume-2" label="Hear it again" onClick={() => sayQuestion(q)} />
      </div>
      {q.maltese && (
        <p className="ie-maltese" lang="mt">
          {q.maltese}
        </p>
      )}
      {q.show && <Show key={`show-${index}`} show={q.show} />}
      <Answer key={index} q={q} done={right} glow={misses >= GLOW_AFTER} onRight={onRight} onWrong={onWrong} />
      <p className="gm-status" aria-live="polite">
        {right ? CHEERS[index % CHEERS.length] : misses ? 'Nearly! Try again.' : ''}
      </p>
      {q.kind === 'choose' && stop.key === 'gozo' && !malteseVoice() && <p className="gm-note">Read the Maltese word with a grown-up.</p>}
    </div>
  )
}

function Choose({ q, done, glow, onRight, onWrong }) {
  const [tried, setTried] = useState([])
  const wordy = q.choices.some((c) => c.text?.length > 2)
  return (
    <div className={`ie-choices ${wordy ? 'is-wordy' : ''}`}>
      {q.choices.map((c, i) => {
        const right = c.id === q.answer
        const wrong = tried.includes(c.id)
        const label = c.name ?? (c.shape && !c.cut ? c.shape : c.clock ? `Clock ${i + 1}` : c.cut ? `Picture ${i + 1}` : undefined)
        return (
          <button
            key={c.id}
            className={`ie-choice ${wrong ? 'is-wrong' : ''} ${right && done ? 'is-right' : ''} ${right && glow && !done ? 'is-glowing' : ''}`}
            aria-label={label}
            lang={c.maltese ? 'mt' : undefined}
            disabled={done || wrong}
            onClick={() => {
              if (right) return onRight()
              setTried([...tried, c.id])
              onWrong()
            }}
          >
            {c.text}
            {c.picture && <span className="ie-emoji">{c.picture}</span>}
            {c.colour && <span className="ie-colour" style={{ background: c.colour }} />}
            {c.shape && <Shape shape={c.shape} cut={c.cut} />}
            {c.clock && <Clock {...c.clock} />}
          </button>
        )
      })}
    </div>
  )
}

// Only the letter that comes next goes in, so a wrong one is noticed at once.
function Spell({ q, done, glow, onRight, onWrong }) {
  const [used, setUsed] = useState([])
  const [wrong, setWrong] = useState(null) // { i, n }, n restarts the wobble
  const next = q.answer[used.length]

  function tap(i) {
    if (q.tiles[i] !== next) {
      setWrong({ i, n: (wrong?.n ?? 0) + 1 })
      return onWrong()
    }
    setWrong(null)
    setUsed([...used, i])
    if (used.length + 1 < q.answer.length) return play('tap')
    say(q.answer)
    onRight()
  }

  return (
    <>
      <div className="ie-slots" role="img" aria-label={`So far: ${used.map((i) => q.tiles[i]).join(' ') || 'nothing'}`}>
        {[...q.answer].map((letter, i) => (
          <span key={i} className={i < used.length ? 'is-full' : ''}>
            {i < used.length ? letter : ''}
          </span>
        ))}
      </div>
      <div className="ie-tiles">
        {q.tiles.map((letter, i) => (
          <button
            key={wrong?.i === i ? `${i}-${wrong.n}` : i}
            className={`ie-tile ${wrong?.i === i ? 'is-wobbling' : ''} ${glow && letter === next && !used.includes(i) ? 'is-glowing' : ''}`}
            disabled={done || used.includes(i)}
            onClick={() => tap(i)}
          >
            {letter}
          </button>
        ))}
      </div>
    </>
  )
}

function Pay({ q, done, onRight, onWrong }) {
  const [paid, setPaid] = useState([])
  const total = paid.reduce((a, b) => a + b, 0)
  const over = total > q.answer

  function add(coin) {
    const now = total + coin
    setPaid([...paid, coin])
    if (now === q.answer) {
      say(`${now} cents. Thank you!`)
      return onRight()
    }
    if (now > q.answer) {
      say('Too much! Take a coin back.')
      return onWrong()
    }
    play('coin')
    say(String(now))
  }
  function takeBack(i) {
    const left = paid.filter((_, j) => j !== i)
    setPaid(left)
    // Taking one back can leave exactly the right money.
    if (left.reduce((a, b) => a + b, 0) === q.answer) onRight()
    else play('tap')
  }

  return (
    <>
      <div className={`ie-till ${over ? 'is-over' : ''}`}>
        <p>{over ? `${total}c is too much. Tap a coin to take it back.` : `You have paid ${total}c`}</p>
        <div className="ie-coins">
          {paid.map((coin, i) => (
            <Coin key={i} coin={coin} small disabled={done} label={`Take back ${coin} cents`} onClick={() => takeBack(i)} />
          ))}
        </div>
      </div>
      <div className="ie-coins">
        {q.coins.map((coin) => (
          <Coin key={coin} coin={coin} disabled={done || over} label={`Pay ${coin} ${coin === 1 ? 'cent' : 'cents'}`} onClick={() => add(coin)} />
        ))}
      </div>
    </>
  )
}

function Coin({ coin, small, label, ...rest }) {
  return (
    <button className={`ie-coin ${coin >= 10 ? 'is-gold' : ''} ${small ? 'is-small' : ''}`} aria-label={label} {...rest}>
      {coin}c
    </button>
  )
}
