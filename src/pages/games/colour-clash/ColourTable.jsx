// src/pages/games/colour-clash/ColourTable.jsx
// The table every mode shares: the other players, the top card and the pack,
// your hand, and picking a colour for a wild card.
//
//   seat    whose hand is shown face up
//   canAct  true when that person can play now
//   onMove  (data) => void, see engine.js

import { useEffect, useRef, useState } from 'react'
import Button from '../../../components/ds/Button.jsx'
import { play } from '../../../lib/sound'
import { COLOURS, isWild, playable } from './engine'

const FACE = { skip: '⊘', reverse: '⇄', two: '+2', wild: '★', four: '+4' }
const NAME = { skip: 'skip', reverse: 'reverse', two: 'draw two', wild: 'wild', four: 'wild, draw four' }
// So colours never matter alone: each has its own corner mark too.
const MARK = { red: '♥', yellow: '▲', green: '♣', blue: '●' }

const label = (card) => (isWild(card) ? NAME[card.kind] : `${card.colour} ${NAME[card.kind] ?? card.kind}`)
const byColour = (a, b) => COLOURS.indexOf(a.colour) - COLOURS.indexOf(b.colour) || a.kind.localeCompare(b.kind)

function Card({ card, colour = card.colour, ...rest }) {
  const Tag = rest.onClick ? 'button' : 'span'
  return (
    <Tag className={`cc-card cc-${colour ?? 'wild'}`} aria-label={label(card)} {...rest}>
      <span className="cc-card__mark">{MARK[colour] ?? ''}</span>
      <span className="cc-card__face">{FACE[card.kind] ?? card.kind}</span>
    </Tag>
  )
}

function lastLine(state, nameOf) {
  const { last } = state
  if (!last) return ''
  const who = nameOf(last.seat)
  if (last.type === 'draw') return `${who} picked up a card.`
  if (last.type === 'pass') return `${who} kept it.`
  const what = `${who} played ${label(last.card)}${isWild(last.card) ? ` and chose ${last.colour}` : ''}.`
  if (last.hit == null) return what
  const hit = nameOf(last.hit)
  const cards = { two: 2, four: 4 }[last.card.kind]
  return `${what} ${hit} ${cards ? `${hit === 'You' ? 'pick' : 'picks'} up ${cards} and ` : ''}${hit === 'You' ? 'miss' : 'misses'} a go.`
}

export default function ColourTable({ state, seat, nameOf, canAct, onMove, status, actions }) {
  const [choosing, setChoosing] = useState(null) // the wild card waiting for a colour
  const over = state.winner != null
  const can = new Set(canAct ? playable(state, seat).map((c) => c.id) : [])

  const heard = useRef(state.moves)
  useEffect(() => {
    if (state.moves > heard.current) {
      if (state.winner != null) play(state.winner === seat ? 'win' : 'lose')
      else play(state.last.hit != null ? 'hit' : state.last.type === 'play' ? 'place' : 'tap')
    }
    heard.current = state.moves
    setChoosing(null)
  }, [state, seat])

  function tap(card) {
    if (!can.has(card.id)) return
    if (isWild(card)) setChoosing(card)
    else onMove({ play: card.id })
  }

  let line = status
  if (!line) {
    if (over) line = state.winner === seat ? 'You win! 🎉' : `${nameOf(state.winner)} wins!`
    else if (!canAct) line = `${nameOf(state.turn)}${nameOf(state.turn) === 'You' ? 'r' : "'s"} turn`
    else if (state.drawn != null) line = 'You can play the card you picked up, or keep it.'
    else line = can.size ? 'Your turn. Play a card.' : 'Nothing matches. Pick up a card.'
  }

  // Everyone else, in the order they play.
  const others = Array.from({ length: state.players - 1 }, (_, i) => (seat + 1 + i) % state.players)

  return (
    <div className="cc-table">
      <div className="cc-others">
        {others.map((s) => (
          <span key={s} className={`cc-other ${state.turn === s && !over ? 'is-turn' : ''}`}>
            <strong>{nameOf(s)}</strong>
            {state.hands[s].length === 1 ? 'Last card!' : `${state.hands[s].length} cards`}
          </span>
        ))}
      </div>

      <div className="cc-middle">
        <button className="cc-pack" disabled={!canAct || state.drawn != null} onClick={() => onMove({ draw: true })} aria-label="Pick up a card">
          <span>Pick up</span>
        </button>
        <Card key={state.moves} card={state.top} colour={state.colour} />
        <span className="cc-direction" aria-label={state.direction === 1 ? 'Play goes left to right' : 'Play goes right to left'}>
          {state.players > 2 ? (state.direction === 1 ? '↻' : '↺') : ''}
        </span>
      </div>

      <p className="gm-status" aria-live="polite">
        {line}
      </p>
      <p className="gm-note cc-last">{lastLine(state, nameOf)}</p>

      {choosing ? (
        <div className="cc-choose" role="group" aria-label="Choose a colour">
          {COLOURS.map((colour) => (
            <button key={colour} className={`cc-swatch cc-${colour}`} onClick={() => onMove({ play: choosing.id, colour })}>
              {MARK[colour]} {colour}
            </button>
          ))}
          <Button variant="ghost" size="sm" onClick={() => setChoosing(null)}>
            Cancel
          </Button>
        </div>
      ) : (
        <div className={`cc-hand ${canAct ? '' : 'is-waiting'}`}>
          {[...state.hands[seat]].sort(byColour).map((card) => (
            <Card key={card.id} card={card} onClick={() => tap(card)} disabled={!can.has(card.id)} />
          ))}
        </div>
      )}

      {canAct && state.drawn != null && !choosing && (
        <Button variant="secondary" onClick={() => onMove({ pass: true })}>
          Keep it
        </Button>
      )}
      {actions}
    </div>
  )
}
