// The drawings: shapes, clocks, the boat, and what a question shows.

import { useState } from 'react'
import { play } from '../../../lib/sound'
import { say } from './speak'

const OUTLINES = {
  triangle: '50,12 92,86 8,86',
  square: '16,16 84,16 84,84 16,84',
  rectangle: '6,28 94,28 94,72 6,72',
  pentagon: '50,8 93,40 77,90 23,90 7,40',
  hexagon: '28,12 72,12 95,50 72,88 28,88 5,50',
}

// `cut` is how far across to slice it, as a percentage of its width.
export function Shape({ shape, cut }) {
  const [left, right] = { circle: [10, 90], rectangle: [6, 94] }[shape] ?? [16, 84]
  const x = left + ((right - left) * cut) / 100
  return (
    <svg viewBox="0 0 100 100" className="ie-shape" aria-hidden="true">
      {shape === 'circle' ? <circle cx="50" cy="50" r="40" /> : <polygon points={OUTLINES[shape]} />}
      {cut && <line x1={x} x2={x} y1="4" y2="96" />}
    </svg>
  )
}

export function Clock({ h, m }) {
  const hand = (turn, length) => ({ x2: 50 + length * Math.sin(turn * 2 * Math.PI), y2: 50 - length * Math.cos(turn * 2 * Math.PI) })
  return (
    <svg viewBox="0 0 100 100" className="ie-clock" aria-hidden="true">
      <circle cx="50" cy="50" r="47" />
      {Array.from({ length: 12 }, (_, i) => {
        const at = hand((i + 1) / 12, 37)
        return (
          <text key={i} x={at.x2} y={at.y2}>
            {i + 1}
          </text>
        )
      })}
      <line className="ie-clock__hour" x1="50" y1="50" {...hand((h + m / 60) / 12, 19)} />
      <line className="ie-clock__minute" x1="50" y1="50" {...hand(m / 60, 29)} />
      <circle className="ie-clock__pin" cx="50" cy="50" r="3" />
    </svg>
  )
}

// A luzzu, the painted fishing boat, with its lucky eye.
export function Luzzu() {
  return (
    <svg viewBox="0 0 100 60" className="ie-luzzu" aria-hidden="true">
      <path d="M4 14 Q12 30 18 30 H80 Q88 28 96 8 Q98 36 80 54 H24 Q6 44 4 14Z" fill="#1f63b5" />
      <path d="M8 25 Q13 32 18 32 H81 Q89 30 94 20 L93 27 Q88 39 80 39 H18 Q11 36 8 25Z" fill="#f6c927" />
      <path d="M14 43 H89 L85 49 H18Z" fill="#cf3a2c" />
      <path d="M72 35 Q79 28 87 34 Q80 41 72 35Z" fill="#fff" stroke="#1c1a1b" strokeWidth="1.5" />
      <circle cx="80" cy="34.5" r="2.6" fill="#1c1a1b" />
      <path d="M34 30 V16 H56 V30Z" fill="#fff" stroke="#1f63b5" strokeWidth="2" />
      <path d="M30 17 H60 V12 H30Z" fill="#2f9147" />
    </svg>
  )
}

export function Show({ show }) {
  switch (show.type) {
    case 'count':
      return <Count {...show} />
    case 'line':
      return (
        <div className="ie-line">
          {show.line.map((n, i) => (
            <span key={i} className={i === show.gap ? 'is-gap' : ''}>
              {i === show.gap ? '?' : n}
            </span>
          ))}
        </div>
      )
    case 'sum':
      return <Sum {...show} />
    case 'pattern':
      return (
        <div className="ie-pattern">
          {show.row.map((bit, i) => (
            <span key={i}>{bit}</span>
          ))}
          <span className="is-gap">?</span>
        </div>
      )
    case 'shape':
      return (
        <div className="ie-big">
          <Shape shape={show.shape} />
        </div>
      )
    case 'clock':
      return (
        <div className="ie-big">
          <Clock {...show.clock} />
        </div>
      )
    default:
      return (
        <div className="ie-picture" role="img" aria-label={show.name}>
          {show.picture}
          {show.tag && <b>{show.tag}</b>}
        </div>
      )
  }
}

// Tap each animal to count it: it's numbered and the number is said.
function Count({ picture, n }) {
  const [counted, setCounted] = useState([])
  return (
    <div className="ie-count">
      {Array.from({ length: n }, (_, i) => {
        const at = counted.indexOf(i) + 1
        return (
          <button
            key={i}
            className={at ? 'is-counted' : ''}
            aria-label={at ? `Counted, ${at}` : 'Count this one'}
            onClick={() => {
              if (at) return
              play('tap')
              say(String(counted.length + 1))
              setCounted([...counted, i])
            }}
          >
            {picture}
            {at > 0 && <b>{at}</b>}
          </button>
        )
      })}
    </div>
  )
}

function Sum({ a, b, take }) {
  const shells = (n, gone = 0) => (
    <span className="ie-shells" style={{ gridTemplateColumns: `repeat(${Math.min(n, 5)}, auto)` }}>
      {Array.from({ length: n }, (_, i) => (
        <span key={i} className={i >= n - gone ? 'is-gone' : ''}>
          🐚
        </span>
      ))}
    </span>
  )
  return (
    <div className="ie-sum">
      <div className="ie-sum__shells" aria-hidden="true">
        {take ? shells(a, b) : (
          <>
            {shells(a)}
            <b>+</b>
            {shells(b)}
          </>
        )}
      </div>
      <p>
        {a} {take ? '−' : '+'} {b} = ?
      </p>
    </div>
  )
}
