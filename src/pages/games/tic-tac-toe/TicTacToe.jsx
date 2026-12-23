// src/pages/games/tic-tac-toe/TicTacToe.jsx
// Noughts and crosses against the computer or passing the phone, on the
// ordinary board or the Ultimate one (nine boards in one). Works offline.

import { useEffect, useState } from 'react'
import Button from '../../../components/ds/Button.jsx'
import { play } from '../../../lib/sound'
import GameModes, { COMPUTER, PASS } from '../lib/GameModes'
import { chooseMove, chooseUltimate } from './ai'
import { O, X, applyMove, createBoard, createUltimate, getWinner, isBoardFull, otherMark, playUltimate, ultimateMoves } from './engine'
import './tic-tac-toe.css'

const LEVELS = [
  { key: 'easy', label: 'Easy' },
  { key: 'medium', label: 'Medium' },
  { key: 'hard', label: 'Hard' },
]
const RULES = [
  'Three in a row wins, across, down or corner to corner.',
  'Ultimate: win three small boards in a row. The square you choose decides which board the other player must use next.',
  "If that board is finished, they can go anywhere.",
]
const COMPUTER_MS = 450

// Both boards behind one shape: { turn, winner, over }, play and choose.
const BOARDS = {
  classic: {
    label: 'Classic',
    create: (first) => ({ cells: createBoard(), turn: first, winner: null, line: null, over: false }),
    play(state, index) {
      const cells = applyMove(state.cells, index, state.turn)
      if (state.over || cells === state.cells) return state
      const { winner, line } = getWinner(cells)
      return { cells, turn: otherMark(state.turn), winner, line, over: Boolean(winner) || isBoardFull(cells) }
    },
    choose: (state, level) => chooseMove(state.cells, state.turn, otherMark(state.turn), level),
  },
  ultimate: { label: 'Ultimate', create: createUltimate, play: playUltimate, choose: chooseUltimate },
}

export default function TicTacToe() {
  return (
    <GameModes className="ttt" modes={[COMPUTER, PASS]} rules={RULES}>
      {(mode) => <Game key={mode} computer={mode === 'computer'} />}
    </GameModes>
  )
}

function Game({ computer }) {
  const [kind, setKind] = useState('classic')
  const [level, setLevel] = useState('medium')
  const [first, setFirst] = useState(X) // takes turns, so both get to start
  const [state, setState] = useState(() => BOARDS.classic.create(X))
  const [tally, setTally] = useState({ [X]: 0, [O]: 0, draws: 0 })
  const board = BOARDS[kind]
  const waiting = computer && state.turn === O && !state.over

  function restart(nextKind = kind, nextFirst = X) {
    setKind(nextKind)
    setFirst(nextFirst)
    setState(BOARDS[nextKind].create(nextFirst))
  }

  function go(index) {
    const next = board.play(state, index)
    if (next === state) return
    setState(next)
    if (navigator.vibrate) navigator.vibrate(15)
    if (!next.over) play('place')
    else {
      play(!next.winner ? 'good' : computer && next.winner === O ? 'lose' : 'win')
      const key = next.winner ?? 'draws'
      setTally((t) => ({ ...t, [key]: t[key] + 1 }))
    }
  }

  useEffect(() => {
    if (!waiting) return undefined
    const timer = setTimeout(() => go(board.choose(state, level)), COMPUTER_MS)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [waiting, state, level])

  const name = (mark) => (computer ? (mark === X ? 'You' : 'Computer') : mark)
  let line = computer ? (waiting ? 'The computer is thinking…' : 'Your turn') : `${state.turn}'s turn`
  if (state.over) line = !state.winner ? "It's a draw" : computer ? (state.winner === X ? 'You win! 🎉' : 'The computer wins') : `${state.winner} wins! 🎉`
  if (kind === 'ultimate' && !state.over && !waiting) line += state.next == null ? ', on any board' : ', on the glowing board'

  return (
    <div className="gm-panel">
      <div className="gm-chips" role="group" aria-label="Board">
        {Object.entries(BOARDS).map(([key, b]) => (
          <button key={key} className="fh-chip" aria-pressed={kind === key} onClick={() => restart(key)}>
            {b.label}
          </button>
        ))}
      </div>
      {computer && (
        <div className="gm-chips" role="group" aria-label="Level">
          {LEVELS.map((l) => (
            <button
              key={l.key}
              className="fh-chip"
              aria-pressed={level === l.key}
              onClick={() => {
                setLevel(l.key)
                restart()
              }}
            >
              {l.label}
            </button>
          ))}
        </div>
      )}
      <p className="gm-status" aria-live="polite">
        {line}
      </p>

      {kind === 'classic' ? (
        <div className="ttt-board">
          {state.cells.map((mark, i) => (
            <button
              key={i}
              className={`ttt-cell ${mark ? mark.toLowerCase() : ''} ${state.line?.includes(i) ? 'win' : ''}`}
              aria-label={`Square ${i + 1}, ${mark ?? 'empty'}`}
              disabled={state.over || Boolean(mark) || waiting}
              onClick={() => go(i)}
            >
              {mark}
            </button>
          ))}
        </div>
      ) : (
        <Ultimate state={state} canPlay={!waiting} onPlay={go} />
      )}

      <p className="gm-note">
        {name(X)} {tally[X]} · {name(O)} {tally[O]} · Draws {tally.draws}
      </p>
      <Button variant={state.over ? 'primary' : 'ghost'} onClick={() => restart(kind, state.over ? otherMark(first) : first)}>
        {state.over ? 'Play again' : 'Start again'}
      </Button>
    </div>
  )
}

function Ultimate({ state, canPlay, onPlay }) {
  const moves = new Set(canPlay ? ultimateMoves(state) : [])
  return (
    <div className="ttt-big">
      {state.won.map((won, b) => {
        const open = !state.over && !won && (state.next == null || state.next === b)
        return (
          <div key={b} className={`ttt-small ${open ? 'is-open' : ''} ${state.line?.includes(b) ? 'win' : ''}`}>
            {state.cells.slice(b * 9, b * 9 + 9).map((mark, c) => {
              const index = b * 9 + c
              return (
                <button
                  key={c}
                  className={`ttt-tiny ${mark ? mark.toLowerCase() : ''} ${state.last === index ? 'is-last' : ''}`}
                  aria-label={`Board ${b + 1}, square ${c + 1}, ${mark ?? 'empty'}`}
                  disabled={!moves.has(index)}
                  onClick={() => onPlay(index)}
                >
                  {mark}
                </button>
              )
            })}
            {won && <span className={`ttt-claimed ${won.toLowerCase()}`}>{won === 'draw' ? '–' : won}</span>}
          </div>
        )
      })}
    </div>
  )
}
