// src/pages/games/sudoku/Sudoku.jsx
// Sudoku in three levels, made on the phone (engine.js). The puzzle, notes,
// moves and clock are saved, so leaving loses nothing. Undo takes back
// anything. A solved puzzle's time goes on the family board for its level, as
// long as no hints were used.

import { useCallback, useEffect, useMemo, useState } from 'react'
import Button from '../../../components/ds/Button.jsx'
import { play } from '../../../lib/sound'
import Leaderboard from '../lib/Leaderboard'
import { readSaved, useSaved } from '../lib/saved'
import { useHighScores } from '../lib/scores'
import { findConflicts, generatePuzzle, isSolved, peersOf } from './engine'
import '../lib/game.css'
import './sudoku.css'

const LEVELS = ['easy', 'medium', 'hard']
const KEY = 'su-state'
const KEEP = 200 // moves you can undo

const formatTime = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

function newGame(level) {
  const { puzzle, solution, given } = generatePuzzle(level)
  return { level, solution, given, grid: puzzle, notes: Array(81).fill(''), past: [], hints: 0, seconds: 0 }
}

const looksRight = (g) => g?.grid?.length === 81 && g.notes?.length === 81 && Array.isArray(g.past) && LEVELS.includes(g.level)

export default function Sudoku() {
  const [game, setGame] = useState(() => readSaved(KEY, looksRight) ?? newGame('medium'))
  const [selected, setSelected] = useState(null)
  const [noting, setNoting] = useState(false)
  const [record, setRecord] = useState(null)
  const { level, grid, notes, given, solution, past, hints, seconds } = game
  const family = useHighScores('sudoku', level)

  const solved = useMemo(() => isSolved(grid, solution), [grid, solution])
  const conflicts = useMemo(() => findConflicts(grid), [grid])
  const started = past.length > 0
  useSaved(KEY, solved ? null : game)

  // The clock stops while the page is out of sight.
  useEffect(() => {
    if (solved) return undefined
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') setGame((g) => ({ ...g, seconds: g.seconds + 1 }))
    }, 1000)
    return () => clearInterval(timer)
  }, [solved])

  function start(next) {
    if (started && !solved && !window.confirm('Start a new puzzle? This one will be lost.')) return
    setGame(newGame(next))
    setSelected(null)
    setRecord(null)
  }

  // Changes one square. Putting a number in also rubs it out of the notes in
  // the same row, column and box.
  const change = useCallback(
    (pos, value, extra = {}) => {
      const next = { ...game, ...extra, past: [...past.slice(-(KEEP - 1)), { grid, notes }] }
      next.grid = grid.slice()
      next.grid[pos] = value
      next.notes = notes.slice()
      next.notes[pos] = ''
      if (value) for (const p of peersOf(pos)) next.notes[p] = next.notes[p].replace(value, '')
      setGame(next)
      if (isSolved(next.grid, solution)) {
        play('win')
        if (!next.hints) family.submit(seconds).then(setRecord)
      } else if (value) play(findConflicts(next.grid).has(pos) ? 'wrong' : 'place')
    },
    [game, past, grid, notes, solution, seconds, family],
  )

  const enter = useCallback(
    (n) => {
      if (selected == null || solved || given[selected]) return
      if (noting && n) {
        if (grid[selected]) return
        const mine = notes[selected]
        const next = notes.slice()
        next[selected] = mine.includes(n) ? mine.replace(n, '') : [...mine, n].sort().join('')
        play('tap')
        setGame({ ...game, notes: next, past: [...past.slice(-(KEEP - 1)), { grid, notes }] })
        return
      }
      if (grid[selected] === n && !notes[selected]) return
      change(selected, grid[selected] === n ? 0 : n)
    },
    [selected, solved, given, noting, grid, notes, game, past, change],
  )

  function undo() {
    setGame({ ...game, ...past.at(-1), past: past.slice(0, -1) })
  }

  // Fills in the square you're on, or puts right the first one that's wrong.
  function hint() {
    const open = grid.flatMap((v, i) => (v === solution[i] ? [] : [i]))
    const pos = open.includes(selected) ? selected : (open.find((i) => grid[i]) ?? open[Math.floor(Math.random() * open.length)])
    setSelected(pos)
    change(pos, solution[pos], { hints: hints + 1 })
  }

  useEffect(() => {
    function onKey(e) {
      if (e.ctrlKey || e.metaKey || e.altKey) return
      const step = { ArrowUp: -9, ArrowDown: 9, ArrowLeft: -1, ArrowRight: 1 }[e.key]
      if (/^[1-9]$/.test(e.key)) enter(Number(e.key))
      else if (['Backspace', 'Delete', '0'].includes(e.key)) enter(0)
      else if (e.key === 'n') setNoting((on) => !on)
      else if (step) {
        e.preventDefault()
        setSelected((s) => (s == null ? 40 : (s + step + 81) % 81))
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [enter])

  const near = useMemo(() => new Set(selected == null ? [] : peersOf(selected)), [selected])
  const value = selected == null ? 0 : grid[selected]
  const placed = (n) => grid.filter((v) => v === n).length

  let line = hints ? `${hints} ${hints === 1 ? 'hint' : 'hints'} used` : ''
  if (solved) line = `Solved in ${formatTime(seconds)}! 🎉${record?.best ? ' A new personal best.' : ''}`

  return (
    <div className="gm sudoku">
      <div className="gm-panel">
        <div className="su-toolbar">
          <div className="gm-chips">
            {LEVELS.map((l) => (
              <button key={l} className="fh-chip" aria-pressed={level === l} onClick={() => start(l)}>
                {l[0].toUpperCase() + l.slice(1)}
              </button>
            ))}
          </div>
          <span className="su-timer">{formatTime(seconds)}</span>
        </div>

        <div className={`su-grid ${solved ? 'is-solved' : ''}`}>
          {grid.map((v, pos) => {
            const row = Math.floor(pos / 9)
            const col = pos % 9
            const classes = [
              'su-cell',
              given[pos] ? 'given' : 'entry',
              pos === selected && 'selected',
              pos !== selected && near.has(pos) && 'in-line',
              pos !== selected && value && v === value && 'same-value',
              conflicts.has(pos) && 'conflict',
              col % 3 === 0 && 'box-left',
              row % 3 === 0 && 'box-top',
            ]
            return (
              <button
                key={pos}
                className={classes.filter(Boolean).join(' ')}
                aria-label={`Row ${row + 1}, column ${col + 1}, ${v || (notes[pos] ? `notes ${[...notes[pos]].join(' ')}` : 'empty')}`}
                onClick={() => setSelected(pos)}
              >
                {v ||
                  (notes[pos] && (
                    <span className="su-notes">
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                        <i key={n}>{notes[pos].includes(n) ? n : ''}</i>
                      ))}
                    </span>
                  )) ||
                  ''}
              </button>
            )
          })}
        </div>

        <p className="gm-note" aria-live="polite">
          {solved ? <strong>{line}</strong> : line}
        </p>

        {!solved && (
          <>
            <div className="su-tools">
              <Button variant="quiet" size="sm" disabled={!started} onClick={undo}>
                Undo
              </Button>
              <Button variant="quiet" size="sm" onClick={() => enter(0)}>
                Rub out
              </Button>
              <Button variant={noting ? 'primary' : 'quiet'} size="sm" icon="pencil" aria-pressed={noting} onClick={() => setNoting(!noting)}>
                Notes
              </Button>
              <Button variant="quiet" size="sm" icon="lightbulb" onClick={hint}>
                Hint
              </Button>
            </div>
            <div className="su-numpad">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => (
                <button key={n} className={`su-num ${placed(n) === 9 ? 'is-done' : ''}`} onClick={() => enter(n)}>
                  {n}
                </button>
              ))}
            </div>
          </>
        )}

        <Button variant={solved ? 'primary' : 'ghost'} onClick={() => start(level)}>
          New puzzle
        </Button>
        <Leaderboard scores={family} />
      </div>
    </div>
  )
}
