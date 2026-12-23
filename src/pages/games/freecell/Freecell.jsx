// src/pages/games/freecell/Freecell.jsx
// Offline single-player, saved as you go, with undo and the same deal again.
// Tapping a selected card a second time sends it up if it can go. A win goes on the family high-score board as the
// number of moves (fewest is best, lib/scores.js). Tap-to-select then
// tap-to-place interaction (works equally well with touch and a mouse,
// no drag-and-drop library needed).

import { useEffect, useMemo, useState } from 'react'
import Button from '../../../components/ds/Button.jsx'
import { play } from '../../../lib/sound'
import { cardLabel, isRed } from '../lib/deck'
import {
  autoplaySafeMoves,
  dealGame,
  isWon,
  maxSupermoveSize,
  movableRunLength,
  moveFreeToFoundation,
  moveFreeToTableau,
  moveTableauToFoundation,
  moveTableauToFree,
  moveTableauToTableau,
} from './engine'
import { useHighScores } from '../lib/scores'
import Leaderboard from '../lib/Leaderboard'
import { readSaved, useSaved } from '../lib/saved'
import '../lib/game.css'
import './freecell.css'

const KEY = 'fc-state'
const newGame = (deal = dealGame()) => ({ deal, state: deal, past: [] })

function Card({ card, selected, dimmed }) {
  return (
    <div className={`fc-card ${isRed(card.suit) ? 'red' : 'black'} ${selected ? 'selected' : ''} ${dimmed ? 'dimmed' : ''}`}>
      {cardLabel(card)}
    </div>
  )
}

export default function Freecell() {
  const [game, setGame] = useState(() => readSaved(KEY, (g) => g?.state?.tableau && g.deal && Array.isArray(g.past)) ?? newGame())
  const [selection, setSelection] = useState(null) // { type: 'tableau', col, cardIndex } | { type: 'free', index }
  const { state, past } = game
  const moves = past.length
  const [error, setError] = useState('')
  const [record, setRecord] = useState(null)
  const family = useHighScores('freecell', 'moves')

  const won = useMemo(() => isWon(state), [state])
  useSaved(KEY, won ? null : game)

  useEffect(() => {
    if (error) {
      const t = setTimeout(() => setError(''), 1500)
      return () => clearTimeout(t)
    }
  }, [error])

  useEffect(() => {
    if (!won) return
    play('win')
    family.submit(moves).then(setRecord)
    // Once per win.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [won])

  function start(next) {
    if (moves && !won && !window.confirm('Start again? This game will be lost.')) return
    setGame(next)
    setSelection(null)
    setError('')
    setRecord(null)
  }

  function undo() {
    setGame({ ...game, state: past.at(-1), past: past.slice(0, -1) })
    setSelection(null)
  }

  function applyMove(next, label) {
    if (!next) {
      play('wrong')
      setError(label)
      return
    }
    const after = autoplaySafeMoves(next)
    const up = (s) => Object.values(s.foundations).reduce((a, b) => a + b, 0)
    play(up(after) > up(state) ? 'coin' : 'place')
    setGame({ ...game, state: after, past: [...past, state] })
    setSelection(null)
  }

  function selectTableauCard(col, cardIndex) {
    if (won) return
    const column = state.tableau[col]
    const runStart = column.length - movableRunLength(column)

    if (!selection) {
      if (column.length === 0 || cardIndex < runStart) return // nothing there to pick up
      setSelection({ type: 'tableau', col, cardIndex })
      return
    }

    if (selection.type === 'tableau' && selection.col === col) {
      if (cardIndex === selection.cardIndex) {
        // A second tap: up to its suit's pile if it can go, otherwise put down.
        const up = cardIndex === column.length - 1 && moveTableauToFoundation(state, col)
        if (up) applyMove(up)
        else setSelection(null)
        return
      }
      setSelection(cardIndex < runStart ? null : { type: 'tableau', col, cardIndex })
      return
    }

    // Attempt to move the current selection onto this column.
    if (selection.type === 'tableau') {
      applyMove(
        moveTableauToTableau(state, selection.col, selection.cardIndex, col),
        "That card can't go there."
      )
    } else if (selection.type === 'free') {
      applyMove(moveFreeToTableau(state, selection.index, col), "That card can't go there.")
    }
  }

  function selectFreeCell(index) {
    if (won) return
    const card = state.free[index]

    if (!selection) {
      if (card) setSelection({ type: 'free', index })
      return
    }

    if (selection.type === 'free' && selection.index === index) {
      const up = moveFreeToFoundation(state, index)
      if (up) applyMove(up)
      else setSelection(null)
      return
    }

    if (card) {
      // Occupied free cell tapped while something else is selected: just
      // switch the selection to this card instead of attempting a move.
      setSelection({ type: 'free', index })
      return
    }

    if (selection.type === 'tableau') {
      applyMove(moveTableauToFree(state, selection.col, index), 'No free cells open.')
    } else if (selection.type === 'free') {
      setSelection(null)
    }
  }

  function sendSelectionToFoundation() {
    if (!selection) return
    if (selection.type === 'tableau') {
      applyMove(moveTableauToFoundation(state, selection.col), "That card can't go up yet.")
    } else {
      applyMove(moveFreeToFoundation(state, selection.index), "That card can't go up yet.")
    }
  }

  const runStarts = state.tableau.map((col) => col.length - movableRunLength(col))
  const supermoveLimit = maxSupermoveSize(state)

  return (
    <div className="gm freecell">
      <div className="fc-panel">
        <div className="fc-top-row">
          <div className="fc-frees">
            {state.free.map((card, i) => (
              <div
                key={i}
                className={`fc-slot fc-free ${selection?.type === 'free' && selection.index === i ? 'target-selected' : ''}`}
                onClick={() => selectFreeCell(i)}
              >
                {card && <Card card={card} selected={selection?.type === 'free' && selection.index === i} />}
              </div>
            ))}
          </div>
          <div className="fc-foundations">
            {['S', 'H', 'D', 'C'].map((suit) => (
              <div key={suit} className={`fc-slot fc-foundation ${isRed(suit) ? 'red' : 'black'} ${state.foundations[suit] ? '' : 'is-empty'}`}>
                {state.foundations[suit] > 0
                  ? cardLabel({ rank: state.foundations[suit], suit })
                  : cardLabel({ rank: 1, suit }).slice(-1)}
              </div>
            ))}
          </div>
        </div>

        <div className="fc-tableau">
          {state.tableau.map((column, col) => (
            <div key={col} className="fc-column" onClick={() => column.length === 0 && selectTableauCard(col, 0)}>
              {column.map((card, cardIndex) => {
                const isSelected =
                  selection?.type === 'tableau' && selection.col === col && cardIndex >= selection.cardIndex
                const isMovable = cardIndex >= runStarts[col]
                return (
                  <div
                    key={card.id}
                    className="fc-card-wrap"
                    style={{ top: `${cardIndex * 26}px`, zIndex: cardIndex }}
                    onClick={(e) => {
                      e.stopPropagation()
                      selectTableauCard(col, cardIndex)
                    }}
                  >
                    <Card card={card} selected={isSelected} dimmed={!isMovable && !isSelected} />
                  </div>
                )
              })}
            </div>
          ))}
        </div>

        <p className="gm-status" aria-live="polite">
          {won ? `Solved in ${moves} moves! 🎉${record?.best ? ' A new personal best.' : ''}` : error || `${moves} ${moves === 1 ? 'move' : 'moves'}`}
        </p>
        <div className="gm-actions">
          {won ? (
            <Button onClick={() => start(newGame())}>New deal</Button>
          ) : (
            <>
              <Button variant="quiet" disabled={!moves} onClick={undo}>
                Undo
              </Button>
              {selection && (
                <Button variant="secondary" onClick={sendSelectionToFoundation}>
                  Send up ↑
                </Button>
              )}
              <Button variant="ghost" disabled={!moves} onClick={() => start(newGame(game.deal))}>
                Restart
              </Button>
              <Button variant="ghost" onClick={() => start(newGame())}>
                New deal
              </Button>
            </>
          )}
        </div>
        {!won && (
          <p className="gm-note">
            Tap a card, then where it should go. Up to {supermoveLimit} {supermoveLimit === 1 ? 'card' : 'cards'} can move together right now.
          </p>
        )}

        <Leaderboard scores={family} className="fc-leaderboard" />
      </div>
    </div>
  )
}
