// src/pages/games/quiz/Quiz.jsx
// A quiz to pass round: one to six players or teams, taking a question each
// in turn. Questions come from questions.json plus any the family has written
// (quizData.js). The same question doesn't come back until the rest are used.

import { useEffect, useMemo, useState } from 'react'
import Button from '../../../components/ds/Button.jsx'
import IconButton from '../../../components/ds/IconButton.jsx'
import { useAuth } from '../../../context/AuthContext.jsx'
import { play } from '../../../lib/sound'
import { shuffle } from '../lib/deck'
import { readSaved, useSaved } from '../lib/saved'
import { addQuestion, cachedQuestions, deleteQuestion, fetchQuestions } from './quizData'
import BANK from './questions.json'
import '../lib/game.css'
import './quiz.css'

const SETUP_KEY = 'qz-setup'
const EACH = [3, 5, 10]
const FAMILY = 'family'

export default function Quiz() {
  const [family, setFamily] = useState(cachedQuestions)
  const [round, setRound] = useState(null)
  const [writing, setWriting] = useState(false)
  const [setup, setSetup] = useState(
    () => readSaved(SETUP_KEY, (s) => Array.isArray(s?.topics) && s.players && s.each) ?? { topics: Object.keys(BANK), players: 1, each: 5 },
  )
  const [used, setUsed] = useState(() => readSaved('qz-used', Array.isArray) ?? [])
  useSaved(SETUP_KEY, setup)
  useSaved('qz-used', used)

  const load = () => fetchQuestions().then(setFamily)
  useEffect(() => {
    load().catch(() => {}) // no signal, or the table isn't there yet
  }, [])

  const pool = useMemo(() => {
    const own = family.map((f) => ({ q: f.question, a: f.answer, wrong: f.wrong, topic: '🏡 Our family' }))
    return setup.topics.flatMap((t) =>
      t === FAMILY ? own : (BANK[t]?.questions ?? []).map((q) => ({ ...q, topic: `${BANK[t].emoji} ${BANK[t].label}` })),
    )
  }, [setup.topics, family])

  function begin() {
    const want = Math.min(setup.each * setup.players, pool.length)
    const fresh = shuffle(pool.filter((q) => !used.includes(q.q)))
    const again = fresh.length < want
    const picked = again ? [...fresh, ...shuffle(pool.filter((q) => used.includes(q.q)))].slice(0, want) : fresh.slice(0, want)
    setUsed([...(again ? [] : used), ...picked.map((q) => q.q)])
    // Everyone gets the same number of questions.
    const even = picked.slice(0, Math.floor(picked.length / setup.players) * setup.players)
    setRound({ players: setup.players, questions: even.map((q) => ({ ...q, options: shuffle([q.a, ...q.wrong]) })) })
  }

  if (round) return <Round key={round.questions[0].q} round={round} onDone={() => setRound(null)} onAgain={begin} />
  if (writing) return <Writer family={family} reload={load} onDone={() => setWriting(false)} />

  const topics = [...Object.entries(BANK), [FAMILY, { emoji: '🏡', label: `Our family (${family.length})` }]]
  const toggle = (key) =>
    setSetup((s) => ({ ...s, topics: s.topics.includes(key) ? s.topics.filter((t) => t !== key) : [...s.topics, key] }))

  return (
    <div className="gm qz">
      <div className="gm-panel">
        <p className="gm-title">What about?</p>
        <div className="gm-chips">
          {topics.map(([key, t]) => (
            <button key={key} className="fh-chip" aria-pressed={setup.topics.includes(key)} disabled={key === FAMILY && !family.length} onClick={() => toggle(key)}>
              {t.emoji} {t.label}
            </button>
          ))}
        </div>
        <Pick label="Players or teams" options={[1, 2, 3, 4, 5, 6]} value={setup.players} onPick={(players) => setSetup({ ...setup, players })} />
        <Pick label="Questions each" options={EACH} value={setup.each} onPick={(each) => setSetup({ ...setup, each })} />
        <Button size="lg" disabled={pool.length < setup.players} onClick={begin}>
          Start
        </Button>
        <Button variant="quiet" icon="pencil" onClick={() => setWriting(true)}>
          Write our own questions
        </Button>
      </div>
    </div>
  )
}

function Pick({ label, options, value, onPick }) {
  return (
    <div className="gm-chips" role="group" aria-label={label}>
      <span className="gm-note qz-label">{label}</span>
      {options.map((n) => (
        <button key={n} className="fh-chip" aria-pressed={value === n} onClick={() => onPick(n)}>
          {n}
        </button>
      ))}
    </div>
  )
}

function Round({ round, onDone, onAgain }) {
  const { players, questions } = round
  const [at, setAt] = useState(0)
  const [chosen, setChosen] = useState(null)
  const [scores, setScores] = useState(() => Array(players).fill(0))
  const seat = at % players
  const question = questions[at]
  const over = at >= questions.length
  const each = questions.length / players
  const name = (i) => (players === 1 ? 'You' : `Player ${i + 1}`)

  useEffect(() => {
    if (over) play('win')
  }, [over])

  if (over) {
    const top = Math.max(...scores)
    const winners = scores.flatMap((s, i) => (s === top ? [i] : []))
    return (
      <div className="gm qz">
        <div className="gm-panel">
          <p className="gm-title">
            {players === 1 ? `${scores[0]} out of ${each}${scores[0] * 2 > each ? '! 🎉' : '. Have another go!'}` : winners.length > 1 ? "It's a tie!" : `${name(winners[0])} wins! 🎉`}
          </p>
          {players > 1 && (
            <ul className="gm-standings">
              {scores
                .map((score, i) => ({ score, i }))
                .sort((a, b) => b.score - a.score)
                .map(({ score, i }, place) => (
                  <li key={i}>
                    <span>{place + 1}</span>
                    <span>{name(i)}</span>
                    <span>
                      {score}/{each}
                    </span>
                  </li>
                ))}
            </ul>
          )}
          <div className="gm-actions">
            <Button onClick={onAgain}>Another round</Button>
            <Button variant="quiet" onClick={onDone}>
              Change the quiz
            </Button>
          </div>
        </div>
      </div>
    )
  }

  function answer(option) {
    if (chosen) return
    const right = option === question.a
    play(right ? 'good' : 'wrong')
    setChosen(option)
    if (right) setScores((all) => all.map((s, i) => (i === seat ? s + 1 : s)))
  }

  return (
    <div className="gm qz">
      <div className="gm-panel">
        <p className="gm-note">
          Question {at + 1} of {questions.length} · {question.topic}
          {players > 1 && (
            <>
              {' '}
              · <strong>{name(seat)}</strong>
            </>
          )}
        </p>
        <p className="gm-title">{question.q}</p>
        <div className="qz-options">
          {question.options.map((option) => {
            const mark = chosen && (option === question.a ? 'is-right' : option === chosen ? 'is-wrong' : 'is-other')
            return (
              <button key={option} className={`qz-option ${mark ?? ''}`} disabled={!!chosen} onClick={() => answer(option)}>
                {option}
                {mark === 'is-right' && ' ✓'}
                {mark === 'is-wrong' && ' ✗'}
              </button>
            )
          })}
        </div>
        {chosen ? (
          <Button
            onClick={() => {
              setChosen(null)
              setAt(at + 1)
            }}
          >
            {at + 1 === questions.length ? 'See the scores' : players > 1 ? `Pass to ${name((seat + 1) % players)}` : 'Next'}
          </Button>
        ) : (
          <Button variant="ghost" onClick={onDone}>
            Stop the quiz
          </Button>
        )}
      </div>
    </div>
  )
}

const EMPTY = { question: '', answer: '', wrong: ['', '', ''] }

function Writer({ family, reload, onDone }) {
  const { user, isAdmin } = useAuth()
  const [draft, setDraft] = useState(EMPTY)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function run(action) {
    setBusy(true)
    setError('')
    try {
      await action()
      await reload()
      return true
    } catch (e) {
      setError(navigator.onLine === false ? 'No signal. Try again when you have some.' : e.message || "That didn't save.")
      return false
    } finally {
      setBusy(false)
    }
  }

  async function submit(e) {
    e.preventDefault()
    const clean = {
      question: draft.question.trim(),
      answer: draft.answer.trim(),
      wrong: [...new Set(draft.wrong.map((w) => w.trim()).filter(Boolean))],
    }
    if (clean.wrong.includes(clean.answer)) {
      setError('The right answer is in the wrong ones too.')
      return
    }
    if (await run(() => addQuestion(clean))) setDraft(EMPTY)
  }

  return (
    <div className="gm qz">
      <form className="gm-panel qz-form" onSubmit={submit}>
        <p className="gm-title">Write a question</p>
        <label>
          Question
          <input className="fh-input" required maxLength={200} value={draft.question} placeholder="Where did we go on holiday in 2019?" onChange={(e) => setDraft({ ...draft, question: e.target.value })} />
        </label>
        <label>
          Right answer
          <input className="fh-input" required maxLength={80} value={draft.answer} onChange={(e) => setDraft({ ...draft, answer: e.target.value })} />
        </label>
        {draft.wrong.map((w, i) => (
          <label key={i}>
            {i ? 'Another wrong answer (if you like)' : 'A wrong answer'}
            <input className="fh-input" required={!i} maxLength={80} value={w} onChange={(e) => setDraft({ ...draft, wrong: draft.wrong.map((x, j) => (j === i ? e.target.value : x)) })} />
          </label>
        ))}
        {error && (
          <p className="gm-error" role="alert">
            {error}
          </p>
        )}
        <div className="gm-actions">
          <Button type="submit" disabled={busy}>
            Save question
          </Button>
          <Button variant="ghost" onClick={onDone}>
            Done
          </Button>
        </div>
      </form>
      {family.length > 0 && (
        <ul className="qz-list">
          {family.map((f) => (
            <li key={f.id}>
              <span>{f.question}</span>
              {(isAdmin || f.user_id === user?.id) && (
                <IconButton
                  icon="trash-2"
                  label={`Delete: ${f.question}`}
                  disabled={busy}
                  onClick={() => window.confirm(`Delete "${f.question}"?`) && run(() => deleteQuestion(f.id))}
                />
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
