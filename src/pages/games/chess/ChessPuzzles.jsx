// src/pages/games/chess/ChessPuzzles.jsx
// Find the checkmate: positions from puzzles.json, each with exactly one
// right first move (checked by computer; tests/engines.test.mjs re-checks
// them). In a two-move puzzle the other side answers and you finish it off.
// Which ones you've solved is kept on the device.

import { useEffect, useMemo, useState } from 'react'
import { Chess } from 'chess.js'
import Button from '../../../components/ds/Button.jsx'
import { play } from '../../../lib/sound'
import { readSaved, save } from '../lib/saved'
import PuzzleBoard from './PuzzleBoard'
import PUZZLES from './puzzles.json'

const SOLVED_KEY = 'cs-puzzles-solved'
const SETS = [
  ['one', 'Mate in 1'],
  ['two', 'Mate in 2'],
]
const REPLY_MS = 600

const uciOf = (m) => m.from + m.to + (m.promotion ?? '')
const apply = (chess, uci) => chess.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] })

// The defence that leaves the fewest ways to mate, so it isn't given away.
export function bestDefence(fen) {
  const chess = new Chess(fen)
  let best = null
  for (const m of chess.moves({ verbose: true })) {
    chess.move(m)
    const mates = chess.moves().filter((san) => san.endsWith('#')).length
    chess.undo()
    if (!best || mates < best.mates) best = { uci: uciOf(m), mates }
  }
  return best.uci
}

export default function ChessPuzzles() {
  const [set, setSet] = useState('one')
  const [solved, setSolved] = useState(() => readSaved(SOLVED_KEY, Array.isArray) ?? [])
  const firstUnsolved = (name) => Math.max(0, PUZZLES[name].findIndex((_, i) => !solved.includes(`${name}-${i}`)))
  const [index, setIndex] = useState(() => firstUnsolved('one'))
  const [moves, setMoves] = useState([])
  const [message, setMessage] = useState(null) // 'wrong' | 'hint'

  const puzzle = PUZZLES[set][index]
  const chess = useMemo(() => {
    const c = new Chess(puzzle.fen)
    moves.forEach((m) => apply(c, m))
    return c
  }, [puzzle, moves])
  const done = chess.isCheckmate()
  const side = puzzle.fen.split(' ')[1]
  const myTurn = chess.turn() === side && !done

  useEffect(() => {
    if (myTurn || done) return undefined
    const timer = setTimeout(() => {
      play('place')
      setMoves((m) => [...m, bestDefence(chess.fen())])
    }, REPLY_MS)
    return () => clearTimeout(timer)
  }, [chess, myTurn, done])

  function go(name, i) {
    setSet(name)
    setIndex(i)
    setMoves([])
    setMessage(null)
  }

  function tryMove(uci) {
    const after = new Chess(chess.fen())
    apply(after, uci)
    if (!after.isCheckmate() && (moves.length || uci !== puzzle.key)) {
      play('wrong')
      setMessage('wrong')
      return
    }
    setMessage(null)
    setMoves((m) => [...m, uci])
    if (!after.isCheckmate()) {
      play('good')
      return
    }
    play('win')
    const id = `${set}-${index}`
    if (!solved.includes(id)) {
      const next = [...solved, id]
      setSolved(next)
      save(SOLVED_KEY, next)
    }
  }

  const total = PUZZLES[set].length
  const count = solved.filter((id) => id.startsWith(`${set}-`)).length
  const hint = moves.length ? null : puzzle.key.slice(0, 2)

  let line = `${side === 'w' ? 'White' : 'Black'} to play. Checkmate in ${set === 'one' ? 'one move' : moves.length ? 'one more' : 'two moves'}.`
  if (done) line = 'Checkmate! 🎉'
  else if (!myTurn) line = 'Good move! They try to get away…'
  else if (message === 'wrong') line = "That doesn't do it. Try another move."

  return (
    <div className="gm-panel">
      <div className="gm-chips" role="group" aria-label="Puzzle length">
        {SETS.map(([name, label]) => (
          <button key={name} className="fh-chip" aria-pressed={set === name} onClick={() => go(name, firstUnsolved(name))}>
            {label}
          </button>
        ))}
      </div>
      <p className="cs-puzzle-count">
        Puzzle {index + 1} of {total}
        {solved.includes(`${set}-${index}`) ? ', solved ✓' : ''} · {count} solved
      </p>
      <p className="gm-status" aria-live="polite">
        {line}
      </p>
      <PuzzleBoard chess={chess} canMove={myTurn} flipped={side === 'b'} hint={message === 'hint' ? hint : null} onMove={tryMove} />
      <div className="gm-actions">
        {done ? (
          <Button onClick={() => go(set, (index + 1) % total)}>Next puzzle</Button>
        ) : (
          <>
            <Button variant="quiet" icon="lightbulb" disabled={!hint} onClick={() => setMessage('hint')}>
              Hint
            </Button>
            <Button variant="ghost" onClick={() => go(set, (index + 1) % total)}>
              Skip
            </Button>
          </>
        )}
        {index > 0 && (
          <Button variant="ghost" onClick={() => go(set, index - 1)}>
            Previous
          </Button>
        )}
      </div>
    </div>
  )
}
