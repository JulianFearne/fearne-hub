// The ball, the board of called numbers and a card, for every way to play.

import { LETTERS } from './engine'
import { letterFor } from './speak'

export function BingoBall({ number, status, called }) {
  return (
    <div className="bgo-caller">
      <div className={`bgo-ball ${number ? 'has-number' : ''}`}>
        {number ? (
          <>
            <span className="bgo-ball-letter">{letterFor(number)}</span>
            <span className="bgo-ball-number">{number}</span>
          </>
        ) : (
          <span className="bgo-ball-hint">?</span>
        )}
      </div>
      <div className="bgo-caller-info">
        <p className="bgo-status" aria-live="polite">
          {status}
        </p>
        <p className="bgo-drawn-count">{called}/75 called</p>
      </div>
    </div>
  )
}

export function CalledBoard({ drawn }) {
  const called = new Set(drawn)
  const latest = drawn.at(-1)
  return (
    <div className="bgo-board" aria-label="Called numbers">
      {LETTERS.map((letter, row) => (
        <div key={letter} className="bgo-board-row">
          <span className="bgo-board-letter">{letter}</span>
          {Array.from({ length: 15 }, (_, i) => row * 15 + i + 1).map((n) => (
            <span key={n} className={`bgo-board-num ${called.has(n) ? 'called' : ''} ${n === latest ? 'latest' : ''}`}>
              {n}
            </span>
          ))}
        </div>
      ))}
    </div>
  )
}

export function BingoCard({ title, card, line, house, onTap }) {
  return (
    <div className={`bgo-card ${house ? 'won' : ''}`}>
      <div className="bgo-card-header">
        <span>{title}</span>
        {house ? <span className="bgo-badge full">Full house!</span> : line && <span className="bgo-badge line">Line!</span>}
      </div>
      <div className="bgo-card-letters">
        {LETTERS.map((l) => (
          <span key={l}>{l}</span>
        ))}
      </div>
      <div className={`bgo-card-grid ${onTap ? 'is-tappable' : ''}`}>
        {card.flatMap((row, r) =>
          row.map((cell, c) => {
            const free = cell.value === 'FREE'
            const cls = `bgo-cell ${cell.marked ? 'marked' : ''} ${free ? 'free' : ''}`
            return onTap && !free ? (
              <button key={`${r}-${c}`} type="button" className={cls} aria-pressed={cell.marked} onClick={() => onTap(r, c)}>
                {cell.value}
              </button>
            ) : (
              <span key={`${r}-${c}`} className={cls}>
                {free ? '★' : cell.value}
              </span>
            )
          }),
        )}
      </div>
    </div>
  )
}
