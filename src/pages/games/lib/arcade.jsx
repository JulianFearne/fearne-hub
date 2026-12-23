// src/pages/games/lib/arcade.jsx
// What the arcade games share: a small challenge each day, the stars you get
// for finishing them, and the looks those stars unlock. Kept on the device.
//
//   const arcade = useArcade('snake')
//   arcade.look                    the chosen { body, dark, light }
//   arcade.finish(mode, score)     when a game ends; true if it won a star
//   <ArcadePanel arcade={arcade} /> on the start and results screens

import { useCallback, useState } from 'react'
import { dayNumber } from '../../../lib/dates'
import { play } from '../../../lib/sound'
import { readSaved, save } from './saved'
import './arcade.css'

// One a day, in turn. `mode` is the only one that counts, if it has one.
const GOALS = {
  snake: [
    { mode: 'classic', target: 12, text: 'Eat 12 fruit in Classic' },
    { mode: 'rush', target: 15, text: 'Eat 15 fruit in Fruit rush' },
    { mode: 'maze', target: 10, text: 'Eat 10 fruit in Maze' },
    { target: 8, text: 'Eat 8 fruit in any mode' },
  ],
  'car-dodge': [
    { target: 150, text: 'Score 150 in any mode' },
    { mode: 'normal', target: 200, text: 'Score 200 on Normal' },
    { mode: 'easy', target: 300, text: 'Score 300 on Easy' },
    { mode: 'hard', target: 100, text: 'Score 100 on Hard' },
  ],
  frogger: [
    { target: 300, text: 'Score 300 in any mode' },
    { mode: 'classic', target: 400, text: 'Score 400 on Classic' },
    { mode: 'easy', target: 700, text: 'Score 700 on Easy' },
  ],
  pong: [
    { mode: 'wall', target: 12, text: 'Reach 12 hits in Wall rally' },
    { mode: 'cpu', target: 1, text: 'Beat the computer at any level' },
    { mode: 'wall', target: 20, text: 'Reach 20 hits in Wall rally' },
  ],
}

// `need` is how many stars it takes.
const EXTRAS = [
  { key: 'gold', label: 'Gold', need: 2, body: '#e0a100', dark: '#7a5600', light: '#fff0b3' },
  { key: 'ice', label: 'Ice', need: 5, body: '#6ed3e8', dark: '#1d6d80', light: '#f0fdff' },
  { key: 'midnight', label: 'Midnight', need: 10, body: '#3a3a6a', dark: '#14142e', light: '#b8b8ff' },
]
const look = (key, label, body, dark, light) => ({ key, label, need: 0, body, dark, light })
const green = look('green', 'Green', '#43a047', '#1b5e20', '#a5d6a7')
const blue = look('blue', 'Blue', '#1e88e5', '#0d47a1', '#90caf9')
const pink = look('pink', 'Pink', '#e2336b', '#880e4f', '#f8bbd0')
const orange = look('orange', 'Orange', '#fb8c00', '#bf360c', '#ffcc80')
const purple = look('purple', 'Purple', '#8e24aa', '#4a148c', '#e1bee7')
const cyan = look('cyan', 'Neon blue', '#3fe0ff', '#127a90', '#c9f7ff')

// The first is the one you start with.
const LOOKS = {
  snake: [green, blue, pink, orange, purple, ...EXTRAS],
  'car-dodge': [pink, blue, green, ...EXTRAS],
  frogger: [green, orange, purple, ...EXTRAS],
  pong: [cyan, orange, green, ...EXTRAS],
}

const keyOf = (game) => `fh-arcade-${game}`

export function useArcade(game) {
  const [state, setState] = useState(() => readSaved(keyOf(game), (s) => s?.stars >= 0) ?? { stars: 0, day: null, look: null })
  const today = dayNumber()
  const goal = GOALS[game][((today % GOALS[game].length) + GOALS[game].length) % GOALS[game].length]
  const looks = LOOKS[game]

  const update = useCallback(
    (patch) =>
      setState((s) => {
        const next = { ...s, ...patch(s) }
        save(keyOf(game), next)
        return next
      }),
    [game],
  )

  return {
    goal,
    looks,
    stars: state.stars,
    done: state.day === today,
    look: looks.find((l) => l.key === state.look && l.need <= state.stars) ?? looks[0],
    choose: (key) => update(() => ({ look: key })),
    finish(mode, score) {
      if (state.day === today || (goal.mode && goal.mode !== mode) || score < goal.target) return false
      update((s) => ({ stars: s.stars + 1, day: today }))
      play('win')
      return true
    },
  }
}

export function ArcadePanel({ arcade }) {
  const { goal, done, stars, looks, look: chosen, choose } = arcade
  const next = looks.find((l) => l.need > stars)
  return (
    <div className="ar-panel">
      <p className="ar-goal">
        <strong>{done ? "Today's challenge done! ⭐" : "Today's challenge"}</strong>
        {!done && <span>{goal.text}</span>}
      </p>
      <div className="ar-looks" role="group" aria-label="Colour">
        {looks.map((l) => (
          <button
            key={l.key}
            type="button"
            className="ar-look"
            style={{ background: l.body, borderColor: l.dark }}
            aria-pressed={l === chosen}
            aria-label={l.need > stars ? `${l.label}, needs ${l.need} stars` : l.label}
            disabled={l.need > stars}
            onClick={() => choose(l.key)}
          >
            {l.need > stars && '🔒'}
          </button>
        ))}
      </div>
      <p className="ar-stars">
        ⭐ {stars} {next ? `· ${next.label} at ${next.need}` : '· every colour unlocked'}
      </p>
    </div>
  )
}
