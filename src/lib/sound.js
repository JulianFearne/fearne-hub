// Little game sounds, made on the spot with Web Audio so there are no files
// to download. On by default; the choice is kept on the device (Settings, or
// the speaker button inside a game).

const KEY = 'fh-muted'
let muted = read()
let ctx = null
const listeners = new Set()

function read() {
  try {
    return localStorage.getItem(KEY) === '1'
  } catch {
    return false
  }
}

export const isMuted = () => muted

export function setMuted(next) {
  muted = next
  try {
    localStorage.setItem(KEY, next ? '1' : '0')
  } catch {
    // Storage blocked: the choice lasts until the page closes.
  }
  listeners.forEach((fn) => fn())
}

export function onMuteChange(fn) {
  listeners.add(fn)
  return () => listeners.delete(fn)
}

// Each sound is a list of notes: [frequency, start, length, options]. Times
// are in seconds; `to` slides the pitch, `type` is the wave shape.
const SOUNDS = {
  tap: [[520, 0, 0.05, { vol: 0.5 }]],
  place: [[300, 0, 0.09, { to: 190, type: 'triangle' }]],
  wrong: [[190, 0, 0.18, { to: 130, type: 'square', vol: 0.35 }]],
  good: [[620, 0, 0.09], [930, 0.08, 0.14]],
  coin: [[990, 0, 0.06, { type: 'square', vol: 0.25 }], [1320, 0.06, 0.13, { type: 'square', vol: 0.25 }]],
  hop: [[320, 0, 0.09, { to: 560, vol: 0.6 }]],
  hit: [[240, 0, 0.14, { to: 90, type: 'triangle' }]],
  shoot: [[880, 0, 0.1, { to: 220, type: 'square', vol: 0.18 }]],
  boom: [[130, 0, 0.35, { to: 40, type: 'sawtooth', vol: 0.5 }]],
  dice: [[420, 0, 0.03, { type: 'square', vol: 0.3 }], [360, 0.07, 0.03, { type: 'square', vol: 0.3 }], [460, 0.14, 0.04, { type: 'square', vol: 0.3 }]],
  turn: [[660, 0, 0.1], [880, 0.12, 0.16]],
  win: [[523, 0, 0.12], [659, 0.11, 0.12], [784, 0.22, 0.12], [1047, 0.33, 0.28]],
  lose: [[392, 0, 0.16], [330, 0.15, 0.16], [262, 0.3, 0.3]],
}

export function play(name) {
  const notes = SOUNDS[name]
  if (muted || !notes) return
  try {
    const Audio = window.AudioContext || window.webkitAudioContext
    if (!Audio) return
    ctx ??= new Audio()
    // Browsers keep sound off until the page has been touched.
    if (ctx.state === 'suspended') ctx.resume()
    const now = ctx.currentTime
    for (const [freq, at, length, { to, type = 'sine', vol = 1 } = {}] of notes) {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = type
      osc.frequency.setValueAtTime(freq, now + at)
      if (to) osc.frequency.exponentialRampToValueAtTime(to, now + at + length)
      gain.gain.setValueAtTime(0.0001, now + at)
      gain.gain.exponentialRampToValueAtTime(0.14 * vol, now + at + 0.008)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + at + length)
      osc.connect(gain).connect(ctx.destination)
      osc.start(now + at)
      osc.stop(now + at + length + 0.02)
    }
  } catch {
    // No sound is never a reason to stop a game.
  }
}
