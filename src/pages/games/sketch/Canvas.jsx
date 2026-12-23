// src/pages/games/sketch/Canvas.jsx
// The drawing, on a 1000 x 750 page scaled to fit. Lines are flat lists of
// whole numbers [x, y, x, y, ...] so they're small to send.
//
//   lines    finished lines
//   live     a line someone else is part-way through, or null
//   pen      { colour, width } when this person can draw
//   onLine   (line) => void when the pen lifts
//   onInk    (line) => void every so often while drawing

import { useEffect, useRef } from 'react'

const W = 1000
const H = 750
const INK_MS = 80
const MIN_STEP = 6 // skip points closer than this

function draw(ctx, { colour, width, points }) {
  ctx.strokeStyle = colour
  ctx.lineWidth = width
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  ctx.beginPath()
  ctx.moveTo(points[0], points[1])
  if (points.length === 2) ctx.lineTo(points[0] + 0.1, points[1])
  for (let i = 2; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1])
  ctx.stroke()
}

export default function Canvas({ lines, live, pen, onLine, onInk }) {
  const ref = useRef(null)
  const mine = useRef(null)
  const sentAt = useRef(0)

  function paint() {
    const ctx = ref.current.getContext('2d')
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, W, H)
    lines.forEach((l) => draw(ctx, l))
    if (live) draw(ctx, live)
    if (mine.current) draw(ctx, mine.current)
  }
  useEffect(paint)

  function point(e) {
    const box = ref.current.getBoundingClientRect()
    return [Math.round(((e.clientX - box.left) / box.width) * W), Math.round(((e.clientY - box.top) / box.height) * H)]
  }

  function down(e) {
    if (!pen || mine.current) return
    ref.current.setPointerCapture(e.pointerId)
    mine.current = { ...pen, points: point(e) }
    paint()
  }

  function move(e) {
    if (!mine.current) return
    const [x, y] = point(e)
    const { points } = mine.current
    if (Math.hypot(x - points.at(-2), y - points.at(-1)) < MIN_STEP) return
    points.push(x, y)
    paint()
    if (Date.now() - sentAt.current > INK_MS) {
      sentAt.current = Date.now()
      onInk?.(mine.current)
    }
  }

  function up() {
    if (!mine.current) return
    const line = mine.current
    mine.current = null
    onLine(line)
  }

  return (
    <canvas
      ref={ref}
      className={`sk-canvas ${pen ? 'can-draw' : ''}`}
      width={W}
      height={H}
      role="img"
      aria-label={pen ? 'Draw here' : 'The drawing so far'}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
    />
  )
}
