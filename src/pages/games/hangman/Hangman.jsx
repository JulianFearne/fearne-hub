// src/pages/games/hangman/Hangman.jsx
// Guess the word: on your own with themes and levels, or one that somebody
// has set, by passing the phone or sending a link (?w=...).
//
// Words come from Pictionary's lists plus wordLists.json, and don't come back
// until the rest of the theme is used up. Words guessed in a row make a
// streak, which goes on the family board when it ends.

import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import Button from '../../../components/ds/Button.jsx'
import { play } from '../../../lib/sound'
import GameModes from '../lib/GameModes'
import Leaderboard from '../lib/Leaderboard'
import { readSaved, useSaved } from '../lib/saved'
import { useHighScores } from '../lib/scores'
import { buildPool, pickWord } from '../pictionary/engine'
import DRAWING_WORDS from '../pictionary/words.json'
import { MAX_WRONG, cleanWord, createGame, getDisplayWords, guessLetter, hideWord, isLost, isOver, isWon, revealWord } from './engine'
import Gallows from './Gallows'
import EXTRA_WORDS from './wordLists.json'
import './hangman.css'

const LETTERS = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ']
const LEVELS = ['easy', 'medium', 'hard']
const KEY = 'hm-state'
const REMEMBER = 600

// Both sets of lists as one: { label, emoji, easy, medium, hard }.
const THEMES = Object.fromEntries(
  [...new Set([...Object.keys(DRAWING_WORDS), ...Object.keys(EXTRA_WORDS)])].map((key) => {
    const drawing = DRAWING_WORDS[key]
    const extra = EXTRA_WORDS[key]
    const levels = LEVELS.map((level) => [
      level,
      [...(drawing?.[level] ?? []), ...(level === 'medium' || !drawing ? (extra?.words ?? []) : [])].map(cleanWord),
    ])
    return [key, { ...extra, ...drawing, ...Object.fromEntries(levels) }]
  }),
)

const MODES = [
  { key: 'solo', emoji: '🔤', title: 'Guess on your own', sub: 'Themes and three levels. Works offline' },
  { key: 'set', emoji: '🤫', title: 'Set a word for someone', sub: 'Pass the phone, or send them a link' },
]

export default function Hangman() {
  const [params, setParams] = useSearchParams()
  const sent = revealWord(params.get('w') ?? '')

  if (sent) {
    return (
      <div className="gm hangman">
        <div className="gm-panel">
          <p className="gm-note">Somebody set you this word</p>
          <Guess key={sent} word={sent}>
            {(over) => (
              <Button variant={over ? 'primary' : 'ghost'} onClick={() => setParams({}, { replace: true })}>
                {over ? 'Play some more' : 'Leave'}
              </Button>
            )}
          </Guess>
        </div>
      </div>
    )
  }
  return (
    <GameModes className="hangman" modes={MODES}>
      {(mode) => (mode === 'set' ? <SetWord /> : <Solo />)}
    </GameModes>
  )
}

// The gallows, the word and the keyboard. `start` carries on a saved round.
function Guess({ word, start, onChange, onOver, children }) {
  const [game, setGame] = useState(() => start ?? createGame(word))
  const won = isWon(game)
  const lost = isLost(game)
  const over = won || lost

  const guess = useCallback(
    (letter) => {
      const next = guessLetter(game, letter)
      if (next === game) return
      setGame(next)
      onChange?.(next)
      if (isOver(next)) {
        play(isWon(next) ? 'win' : 'lose')
        onOver?.(isWon(next))
      } else play(next.wrong > game.wrong ? 'wrong' : 'good')
    },
    [game, onChange, onOver],
  )

  useEffect(() => {
    function onKey(e) {
      if (/^[a-z]$/i.test(e.key) && !e.ctrlKey && !e.metaKey && !e.altKey) guess(e.key.toUpperCase())
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [guess])

  const left = MAX_WRONG - game.wrong
  return (
    <>
      <Gallows wrong={game.wrong} />
      <div className="hm-word">
        {getDisplayWords(game).map((letters, w) => (
          <span key={w} className="hm-part">
            {letters.map((ch, i) => (
              <span key={i} className={`hm-slot ${ch ? 'filled' : ''}`}>
                {ch ?? ''}
              </span>
            ))}
          </span>
        ))}
      </div>
      <p className="gm-status" aria-live="polite">
        {won ? 'You got it! 🎉' : lost ? `It was ${game.word}` : `${left} wrong ${left === 1 ? 'guess' : 'guesses'} left`}
      </p>
      {!over && (
        <div className="hm-keyboard">
          {LETTERS.map((letter) => {
            const used = game.guessed.includes(letter)
            return (
              <button key={letter} className={`hm-key ${used ? (game.word.includes(letter) ? 'right' : 'wrong') : ''}`} disabled={used} onClick={() => guess(letter)}>
                {letter}
              </button>
            )
          })}
        </div>
      )}
      {children?.(over)}
    </>
  )
}

function deal(theme, level, used) {
  const pool = buildPool(THEMES, theme, level)
  const next = pickWord(pool, used)
  return { theme, level, used: next.used.slice(-REMEMBER), game: createGame(next.word) }
}

function Solo() {
  const [round, setRound] = useState(() => readSaved(KEY, (r) => THEMES[r?.theme] && LEVELS.includes(r.level) && r.game?.word) ?? { ...deal('animals', 'easy', []), streak: 0 })
  const [record, setRecord] = useState(null)
  const family = useHighScores('hangman', 'streak')
  useSaved(KEY, round)
  const { theme, level, streak, game } = round
  const number = useRef(0)

  function next(nextTheme = theme, nextLevel = level) {
    // Giving up on a word part-way ends the streak, or it could never end.
    const quit = !isOver(game) && game.wrong > 0
    if (quit && streak > 0) family.submit(streak).then((r) => setRecord({ ...r, streak }))
    else setRecord(null)
    number.current += 1
    setRound({ ...deal(nextTheme, nextLevel, round.used), streak: quit ? 0 : streak })
  }

  function finished(won) {
    if (!won && streak > 0) family.submit(streak).then((r) => setRecord({ ...r, streak }))
    setRound((r) => ({ ...r, streak: won ? r.streak + 1 : 0 }))
  }

  return (
    <div className="gm-panel">
      <div className="gm-chips" role="group" aria-label="Theme">
        {Object.entries(THEMES).map(([key, t]) => (
          <button key={key} className="fh-chip" aria-pressed={theme === key} onClick={() => key !== theme && next(key)}>
            {t.emoji} {t.label}
          </button>
        ))}
      </div>
      {DRAWING_WORDS[theme] && (
        <div className="gm-chips" role="group" aria-label="Level">
          {LEVELS.map((l) => (
            <button key={l} className="fh-chip" aria-pressed={level === l} onClick={() => l !== level && next(theme, l)}>
              {l[0].toUpperCase() + l.slice(1)}
            </button>
          ))}
        </div>
      )}
      <Guess key={number.current} start={game} onChange={(g) => setRound((r) => ({ ...r, game: g }))} onOver={finished}>
        {(over) => (
          <>
            <p className="gm-note">
              {record
                ? `${record.best ? 'New best streak' : 'Streak'}: ${record.streak} in a row${record.rank ? `, number ${record.rank} in the family` : ''}.`
                : `Streak: ${streak}`}
            </p>
            <Button variant={over ? 'primary' : 'ghost'} onClick={() => next()}>
              {over ? 'Next word' : 'Different word'}
            </Button>
          </>
        )}
      </Guess>
      <Leaderboard scores={family} />
    </div>
  )
}

function SetWord() {
  const [text, setText] = useState('')
  const [word, setWord] = useState(null)
  const [copied, setCopied] = useState(false)
  const clean = cleanWord(text)
  const ready = /[A-Z]{2}/.test(clean)

  if (word) {
    return (
      <div className="gm-panel">
        <Guess word={word}>
          {(over) => (
            <Button
              variant={over ? 'primary' : 'ghost'}
              onClick={() => {
                setWord(null)
                setText('')
              }}
            >
              {over ? 'Set another word' : 'Stop'}
            </Button>
          )}
        </Guess>
      </div>
    )
  }

  async function send() {
    const url = `${window.location.origin}/games/hangman?w=${encodeURIComponent(hideWord(clean))}`
    try {
      if (navigator.share) await navigator.share({ title: 'Hangman', text: 'Can you guess my word?', url })
      else {
        await navigator.clipboard.writeText(url)
        setCopied(true)
      }
    } catch {
      // Closed the share sheet.
    }
  }

  return (
    <form
      className="gm-panel"
      onSubmit={(e) => {
        e.preventDefault()
        if (ready) setWord(clean)
      }}
    >
      <p className="gm-title">Your secret word</p>
      <input
        className="fh-input"
        value={text}
        maxLength={30}
        placeholder="A word or a short phrase"
        aria-label="Secret word"
        autoComplete="off"
        onChange={(e) => {
          setText(e.target.value)
          setCopied(false)
        }}
      />
      <div className="gm-actions">
        <Button type="submit" disabled={!ready}>
          Pass the phone
        </Button>
        <Button variant="secondary" icon="share-2" disabled={!ready} onClick={send}>
          {copied ? 'Link copied!' : 'Send a link'}
        </Button>
      </div>
    </form>
  )
}
