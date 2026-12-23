// src/pages/games/dice/DiceTable.jsx
// The dice and the score sheet, for every mode. Tap a die to keep it, roll the
// rest, then tap a box to write it down.

import { useEffect, useState } from 'react'
import Button from '../../../components/ds/Button.jsx'
import { play } from '../../../lib/sound'
import { BONUS, BONUS_AT, BOXES, ROLLS, rollDice, scoreFor, total, upperTotal } from './engine'

const PIPS = { 1: [5], 2: [1, 9], 3: [1, 5, 9], 4: [1, 3, 7, 9], 5: [1, 3, 5, 7, 9], 6: [1, 3, 4, 6, 7, 9] }

function Die({ value, kept, ...rest }) {
  return (
    <button className={`dc-die ${kept ? 'is-kept' : ''}`} aria-pressed={kept} aria-label={value ? `${value}${kept ? ', kept' : ''}` : 'Not rolled yet'} {...rest}>
      {value && PIPS[value].map((p) => <span key={p} className="dc-pip" style={{ gridArea: `${Math.ceil(p / 3)} / ${((p - 1) % 3) + 1}` }} />)}
    </button>
  )
}

export default function DiceTable({ state, names, canAct, onMove, status, actions }) {
  const [kept, setKept] = useState([false, false, false, false, false])
  const { dice, rolls, turn, over } = state

  useEffect(() => setKept([false, false, false, false, false]), [turn, state.moves === 0])
  useEffect(() => {
    if (over) play('win')
  }, [over])

  function roll() {
    play('dice')
    if (navigator.vibrate) navigator.vibrate(15)
    onMove({ roll: rollDice(dice ? dice.map((d, i) => (kept[i] ? d : null)) : []) })
  }

  function write(key) {
    const points = scoreFor(key, dice)
    play(points >= 25 ? 'good' : points ? 'place' : 'wrong')
    onMove({ box: key })
  }

  let line = status
  if (!line) {
    const who = names[turn]
    if (over) line = state.winners.length > 1 ? "It's a tie!" : names.length === 1 ? `You scored ${total(state.sheets[0])}!` : `${names[state.winners[0]]} ${names[state.winners[0]] === 'You' ? 'win' : 'wins'}! 🎉`
    else if (!canAct) line = `${who} ${dice ? 'is rolling…' : 'is up next'}`
    else if (!dice) line = names.length === 1 || who === 'You' ? 'Your turn. Roll the dice.' : `${who}, roll the dice.`
    else if (rolls < ROLLS) line = 'Tap dice to keep them, then roll again or pick a box.'
    else line = 'Pick a box to fill.'
  }

  return (
    <div className="dc-table">
      <p className="gm-status" aria-live="polite">
        {line}
      </p>

      {!over && (
        <>
          <div className="dc-dice" key={rolls}>
            {(dice ?? [null, null, null, null, null]).map((d, i) => (
              <Die
                key={i}
                value={d}
                kept={!!dice && kept[i]}
                disabled={!canAct || !dice || rolls >= ROLLS}
                onClick={() => {
                  play('tap')
                  setKept((k) => k.map((v, j) => (j === i ? !v : v)))
                }}
              />
            ))}
          </div>
          <Button size="lg" icon="dice-5" disabled={!canAct || rolls >= ROLLS || (!!dice && kept.every(Boolean))} onClick={roll}>
            {dice ? `Roll again (${ROLLS - rolls} left)` : 'Roll'}
          </Button>
        </>
      )}

      <div className="dc-scroll">
        <table className="dc-sheet">
          <thead>
            <tr>
              <td />
              {names.map((name, i) => (
                <th key={i} scope="col" className={turn === i ? 'is-turn' : ''}>
                  {name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {BOXES.map((box, row) => [
              row === 6 && (
                <tr key="bonus" className="dc-bonus">
                  <th scope="row">
                    Bonus <small>{BONUS_AT} above gives {BONUS}</small>
                  </th>
                  {state.sheets.map((s, i) => (
                    <td key={i}>{upperTotal(s) >= BONUS_AT ? `+${BONUS}` : `${upperTotal(s)}/${BONUS_AT}`}</td>
                  ))}
                </tr>
              ),
              <tr key={box.key}>
                <th scope="row">
                  {box.label} {box.hint && <small>{box.hint}</small>}
                </th>
                {state.sheets.map((sheet, i) => {
                  if (sheet[box.key] != null) return <td key={i}>{sheet[box.key]}</td>
                  if (!canAct || turn !== i || !dice) return <td key={i} />
                  return (
                    <td key={i}>
                      <button className="dc-option" onClick={() => write(box.key)} aria-label={`${box.label}, ${scoreFor(box.key, dice)} points`}>
                        {scoreFor(box.key, dice)}
                      </button>
                    </td>
                  )
                })}
              </tr>,
            ])}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row">Total</th>
              {state.sheets.map((s, i) => (
                <td key={i}>{total(s)}</td>
              ))}
            </tr>
          </tfoot>
        </table>
      </div>
      {actions}
    </div>
  )
}
