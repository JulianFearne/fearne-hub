// src/pages/games/gravity-well/training.js
// The first flight: a real sector with one sleeping rival, and one thing to do
// at a time. No React; GravityWell.jsx shows the text and calls nextStep()
// after every step of the game.

import { createGame, dist, fighterOf } from './engine'

const speedOf = (ship) => Math.hypot(ship.vx, ship.vy)

// text(hasBrake) is what to show; done() moves on to the next one.
export const TRAINING = [
  {
    text: () => 'Hold Thrust to take off from your home planet.',
    done: ({ me }) => me && !me.landed,
  },
  {
    text: () => 'You keep drifting in space. Use ⟲ and ⟳ to turn the way you want to go.',
    done: ({ lesson }) => lesson.turned > 0.6,
  },
  {
    text: (brake) => (brake ? 'Now hold Brake until you have nearly stopped.' : 'Now turn right round and Thrust until you have nearly stopped.'),
    done: ({ me }) => me && !me.landed && speedOf(me) < 25,
  },
  {
    text: (brake) =>
      `Follow the arrow to a planet nobody owns and land on it gently. ${brake ? 'Brake as you get close.' : 'Slow down as you get close.'} The speed bar turns blue when you are slow enough.`,
    enter: ({ game, view }) => {
      const from = fighterOf(game, 0) ?? game.planets[game.empires[0].home]
      const free = game.planets.filter((p) => p.owner == null)
      view.waypoint = free.sort((a, b) => dist(a, from) - dist(b, from))[0]?.id ?? null
    },
    done: ({ game }) => game.planets.filter((p) => p.owner === 0).length > 1,
  },
  {
    text: () => "It's yours! Freighters will fly out and build on it by themselves. Now press Fire three times.",
    enter: ({ view, lesson }) => {
      view.waypoint = null
      lesson.shots = 0
    },
    done: ({ lesson }) => lesson.shots >= 3,
  },
  {
    text: () => "That's all there is to it. In a real game, claim planets, then shoot your rivals' buildings and freighters until there are none left.",
    done: () => false,
  },
]

export function startTraining(mode) {
  return { game: createGame(mode, { empires: 2 }), lesson: { step: 0, turned: 0, shots: 0 } }
}

// Moves the lesson on when the current step is done. True if it did.
export function nextStep(game, lesson, view, input) {
  if (input.left || input.right) lesson.turned += 1 / 60
  const me = fighterOf(game, 0)
  if (!TRAINING[lesson.step].done({ game, me, lesson, view })) return false
  lesson.step += 1
  TRAINING[lesson.step].enter?.({ game, view, lesson })
  return true
}
