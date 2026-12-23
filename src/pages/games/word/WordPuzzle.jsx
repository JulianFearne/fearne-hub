// src/pages/games/word/WordPuzzle.jsx
// Fearne Five: one five-letter word a day, the same for the whole family.
// Finished days go on a board for that day, so you can see how everyone did.

import { useCallback, useEffect, useMemo, useState } from 'react'
import Button from '../../../components/ds/Button.jsx'
import { dayNumber, localISO } from '../../../lib/dates'
import { play } from '../../../lib/sound'
import { Rules } from '../lib/GameModes'
import Leaderboard from '../lib/Leaderboard'
import { readSaved, save } from '../lib/saved'
import { useHighScores } from '../lib/scores'
import { GUESSES, letterMarks, markGuess, shareText, wordFor } from './engine'
import { ALLOWED } from './words'
import '../lib/game.css'
import './word.css'

const KEY = 'wd-state'
const ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm']
const RULES = [
  'Guess the five-letter word in six goes. There is a new one every day.',
  'Green with a tick: right letter, right place. Yellow with a dot: in the word, somewhere else.',
  'Everyone in the family gets the same word, so no spoilers!',
]
const MARK_NAME = { right: 'right place', near: 'wrong place', no: 'not in the word' }
const PRAISE = ['Incredible!', 'Amazing!', 'Brilliant!', 'Well done!', 'Got it!', 'Phew!']

function load(day) {
  const saved = readSaved(KEY, (s) => Array.isArray(s?.guesses)) ?? { day, guesses: [], streak: 0, wonDay: null }
  if (saved.day === day) return saved
  return { day, guesses: [], streak: saved.wonDay === day - 1 ? saved.streak : 0, wonDay: saved.wonDay }
}

export default function WordPuzzle() {
  const [today, setToday] = useState(() => ({ day: dayNumber(), date: localISO() }))
  const [state, setState] = useState(() => load(today.day))
  const [typed, setTyped] = useState('')
  const [message, setMessage] = useState('')
  const [copied, setCopied] = useState(false)
  const family = useHighScores('word', `daily-${today.date}`)
  const answer = wordFor(today.day)
  const { guesses, streak } = state
  const won = guesses.at(-1) === answer
  const over = won || guesses.length === GUESSES
  const known = useMemo(() => letterMarks(guesses, answer), [guesses, answer])

  // Left open overnight: move on to the new day's word.
  useEffect(() => {
    const wake = () => {
      const day = dayNumber()
      if (document.visibilityState !== 'visible' || day === today.day) return
      setToday({ day, date: localISO() })
      setState(load(day))
      setTyped('')
      setMessage('')
    }
    document.addEventListener('visibilitychange', wake)
    return () => document.removeEventListener('visibilitychange', wake)
  }, [today.day])

  const press = useCallback(
    (key) => {
      if (over) return
      setMessage('')
      if (key === 'back') setTyped((t) => t.slice(0, -1))
      else if (key !== 'enter') setTyped((t) => (t.length < 5 ? t + key : t))
      else if (typed.length < 5) setMessage('Five letters, please.')
      else if (!ALLOWED.has(typed)) {
        setMessage("That word isn't in the list.")
        play('wrong')
      } else {
        const right = typed === answer
        const next = { ...state, guesses: [...guesses, typed] }
        if (right) Object.assign(next, { streak: streak + 1, wonDay: today.day })
        else if (next.guesses.length === GUESSES) next.streak = 0
        play(right ? 'win' : next.guesses.length === GUESSES ? 'lose' : 'place')
        setState(next)
        save(KEY, next)
        setTyped('')
        if (right) family.submit(next.guesses.length)
      }
    },
    [over, typed, answer, state, guesses, streak, today.day, family],
  )

  useEffect(() => {
    function onKey(e) {
      if (e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input, textarea')) return
      if (e.key === 'Backspace') press('back')
      else if (/^[a-z]$/i.test(e.key)) press(e.key.toLowerCase())
      else if (e.key === 'Enter' && !e.target.closest?.('button, a')) press('enter')
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [press])

  async function share() {
    const text = shareText(today.day, guesses, answer)
    try {
      if (navigator.share) await navigator.share({ text })
      else {
        await navigator.clipboard.writeText(text)
        setCopied(true)
      }
    } catch {
      // Closed the share sheet.
    }
  }

  const rows = Array.from({ length: GUESSES }, (_, i) => guesses[i] ?? (i === guesses.length ? typed : ''))

  return (
    <div className="gm wd">
      <div className="gm-panel">
        <p className="gm-status" aria-live="polite">
          {message || (won ? `${PRAISE[guesses.length - 1]}${streak > 1 ? ` ${streak} days in a row.` : ''}` : over ? `It was "${answer}".` : `Puzzle ${today.day + 1}`)}
        </p>
        <div className="wd-grid">
          {rows.map((word, r) => {
            const marks = r < guesses.length ? markGuess(word, answer) : []
            return (
              <div key={r} className="wd-row" role="img" aria-label={marks.length ? [...word].map((l, i) => `${l} ${MARK_NAME[marks[i]]}`).join(', ') : word || 'Empty row'}>
                {[0, 1, 2, 3, 4].map((i) => (
                  <span key={i} className={`wd-tile ${marks[i] ? `is-${marks[i]}` : word[i] ? 'is-typed' : ''}`} style={marks[i] && { animationDelay: `${i * 90}ms` }}>
                    {word[i] ?? ''}
                  </span>
                ))}
              </div>
            )
          })}
        </div>
        {over ? (
          <>
            <Button icon="share-2" onClick={share}>
              {copied ? 'Copied!' : 'Share how you did'}
            </Button>
            <p className="gm-note">A new word at midnight.</p>
          </>
        ) : (
          <div className="wd-keys">
            {ROWS.map((row, r) => (
              <div key={row} className="wd-keyrow">
                {r === 2 && (
                  <button className="wd-key is-wide" onClick={() => press('enter')}>
                    Enter
                  </button>
                )}
                {[...row].map((letter) => (
                  <button key={letter} className={`wd-key ${known[letter] ? `is-${known[letter]}` : ''}`} onClick={() => press(letter)} aria-label={known[letter] ? `${letter}, ${MARK_NAME[known[letter]]}` : letter}>
                    {letter}
                  </button>
                ))}
                {r === 2 && (
                  <button className="wd-key is-wide" onClick={() => press('back')} aria-label="Delete a letter">
                    ⌫
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
        <Leaderboard scores={family} />
      </div>
      <Rules lines={RULES} />
    </div>
  )
}
