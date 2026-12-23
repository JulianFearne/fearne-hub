// src/pages/games/connect-four/ConnectFourLocal.jsx
// The two offline modes, one phone:
//
//   computer  you (Red) against the computer (Gold). A win goes on the family
//             high-score board for that level as the number of discs you used
//             (fewest is best).
//   pass      two people taking turns. Whoever lost starts the next one.
//
// The game is a list of columns played, so undo just drops the end of it.
// It's kept on the device, so leaving the page doesn't lose it.

import { useEffect, useMemo, useState } from 'react'
import Button from '../../../components/ds/Button.jsx'
import { play } from '../../../lib/sound'
import Leaderboard from '../lib/Leaderboard'
import { useHighScores } from '../lib/scores'
import { readSaved, useSaved } from '../lib/saved'
import Board from './Board'
import { chooseMove } from './ai'
import { SEAT_1, SEAT_2, deriveState, isValidMove } from './engine'

const LEVELS = [
  ['easy', 'Easy'],
  ['medium', 'Medium'],
  ['hard', 'Hard'],
]
const THINK_MS = 500

export default function ConnectFourLocal({ mode }) {
  const vsComputer = mode === 'computer'
  const key = `c4-local-${mode}`
  const [game, setGame] = useState(() => readSaved(key, (g) => Array.isArray(g?.cols)) ?? { cols: [], first: SEAT_1, level: 'medium' })
  const [tally, setTally] = useState({ [SEAT_1]: 0, [SEAT_2]: 0, draws: 0 })
  const [record, setRecord] = useState(null)
  const family = useHighScores('connect-four', game.level)

  // deriveState wants a seat per move and assumes seat 1 opens, so work out
  // whose turn it is here.
  const moves = useMemo(() => game.cols.map((column, i) => ({ column, move_number: i + 1, seat: i % 2 ? 3 - game.first : game.first })), [game])
  const state = useMemo(() => deriveState(moves), [moves])
  const over = !!state.winner || state.isDraw
  const turn = over ? null : game.cols.length % 2 ? 3 - game.first : game.first
  const computersTurn = vsComputer && turn === SEAT_2
  const names = vsComputer ? { [SEAT_1]: 'You', [SEAT_2]: 'Computer' } : { [SEAT_1]: 'Red', [SEAT_2]: 'Gold' }
  const discs = moves.filter((m) => m.seat === SEAT_1).length
  useSaved(key, game)

  function drop(column) {
    if (over || !isValidMove(state.board, column)) return
    play('place')
    if (navigator.vibrate) navigator.vibrate(15)
    setGame((g) => ({ ...g, cols: [...g.cols, column] }))
  }

  useEffect(() => {
    if (!computersTurn) return undefined
    const timer = setTimeout(() => drop(chooseMove(state.board, SEAT_2, game.level)), THINK_MS)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [computersTurn, game.cols.length])

  // `scored` is kept with the game, so coming back to a finished one doesn't
  // count it twice.
  useEffect(() => {
    if (!over || game.scored) return
    setGame((g) => ({ ...g, scored: true }))
    setTally((t) => (state.winner ? { ...t, [state.winner]: t[state.winner] + 1 } : { ...t, draws: t.draws + 1 }))
    play(!state.winner ? 'good' : vsComputer && state.winner === SEAT_2 ? 'lose' : 'win')
    if (vsComputer && state.winner === SEAT_1) family.submit(discs).then(setRecord)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [over])

  function restart(next = {}) {
    if (game.cols.length > 1 && !over && !window.confirm('Start a new game? This one will be lost.')) return
    setRecord(null)
    setGame((g) => ({ level: g.level, first: g.first, ...next, cols: [] }))
  }

  function playAgain() {
    if (vsComputer) restart()
    else restart({ first: state.winner ? 3 - state.winner : 3 - game.first })
  }

  // Against the computer, back to your own last go.
  const back = vsComputer && turn === SEAT_1 ? 2 : 1
  const canUndo = !over && game.cols.length >= back + (vsComputer && game.first === SEAT_2 ? 1 : 0)
  function undo() {
    play('tap')
    setGame((g) => ({ ...g, cols: g.cols.slice(0, -back) }))
  }

  let status
  if (state.isDraw) status = "It's a draw"
  else if (state.winner) {
    if (!vsComputer) status = `${names[state.winner]} wins! 🎉`
    else if (state.winner === SEAT_2) status = 'The computer wins this time'
    else status = `You win with ${discs} discs${record?.best ? ', a new personal best' : ''}! 🎉`
  } else if (computersTurn) status = 'Thinking…'
  else status = vsComputer ? 'Your turn' : `${names[turn]}'s turn`

  return (
    <div className="gm-panel">
      {vsComputer && (
        <>
          <div className="gm-chips" role="group" aria-label="Computer level">
            {LEVELS.map(([level, label]) => (
              <button key={level} className="fh-chip" aria-pressed={game.level === level} onClick={() => game.level !== level && restart({ level })}>
                {label}
              </button>
            ))}
          </div>
          <div className="gm-chips" role="group" aria-label="Who starts">
            {[
              [SEAT_1, 'You start'],
              [SEAT_2, 'Computer starts'],
            ].map(([seat, label]) => (
              <button key={seat} className="fh-chip" aria-pressed={game.first === seat} onClick={() => game.first !== seat && restart({ first: seat })}>
                {label}
              </button>
            ))}
          </div>
        </>
      )}

      <p className="gm-status" aria-live="polite">
        {!over && <span className={`c4-dot ${turn === SEAT_1 ? 'p1' : 'p2'}`} />} {status}
      </p>

      <Board board={state.board} last={state.last} winningLine={state.winningLine} turn={turn} onColumnClick={drop} disabled={over || computersTurn} />

      <div className="c4-tally">
        <span>
          <span className="c4-dot p1" /> {names[SEAT_1]} <strong>{tally[SEAT_1]}</strong>
        </span>
        <span>
          Draws <strong>{tally.draws}</strong>
        </span>
        <span>
          <span className="c4-dot p2" /> {names[SEAT_2]} <strong>{tally[SEAT_2]}</strong>
        </span>
      </div>

      <div className="gm-actions">
        {!over && (
          <Button variant="quiet" icon="undo-2" disabled={!canUndo} onClick={undo}>
            Undo
          </Button>
        )}
        <Button variant={over ? 'primary' : 'ghost'} onClick={playAgain}>
          {over ? 'Play again' : 'New game'}
        </Button>
      </div>

      {vsComputer && <Leaderboard scores={family} />}
    </div>
  )
}
