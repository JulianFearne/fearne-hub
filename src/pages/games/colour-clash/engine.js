// src/pages/games/colour-clash/engine.js
// Pure Colour Clash rules: match the top card by colour, number or symbol,
// first to empty their hand wins. No React.
//
// A game is a player count, a seed and a list of moves, and the table is
// worked out by replaying them, so the offline and online games play by
// exactly the same code. A move is { seat, data } where data is one of
//   { play: cardId, colour }   colour only for wild cards
//   { draw: true }             take one card; you may then play it or pass
//   { pass: true }             only after drawing
// Anything out of turn or against the rules is ignored.

import { mulberry32, shuffle } from '../lib/deck'

export const COLOURS = ['red', 'yellow', 'green', 'blue']
export const HAND_SIZE = 7

// kind is '0'-'9', 'skip', 'reverse', 'two' (draw two), 'wild' or 'four'
// (wild, draw four).
function makePack() {
  const cards = []
  const add = (colour, kind) => cards.push({ id: cards.length, colour, kind })
  for (const colour of COLOURS) {
    add(colour, '0')
    for (let n = 1; n <= 9; n++) {
      add(colour, String(n))
      add(colour, String(n))
    }
    for (const kind of ['skip', 'reverse', 'two']) {
      add(colour, kind)
      add(colour, kind)
    }
  }
  for (let i = 0; i < 4; i++) {
    add(null, 'wild')
    add(null, 'four')
  }
  return cards
}
const PACK = makePack()

export const isWild = (card) => card.colour == null

export function canPlay(state, card) {
  return isWild(card) || card.colour === state.colour || card.kind === state.top.kind
}

function start(players, seed) {
  const rng = mulberry32(seed)
  const stock = shuffle(PACK, rng)
  const hands = Array.from({ length: players }, () => stock.splice(0, HAND_SIZE))
  // Open on a plain number, so nobody starts with a penalty.
  const first = stock.findIndex((c) => /^\d$/.test(c.kind))
  const [top] = stock.splice(first, 1)
  return { players, rng, hands, stock, pile: [], top, colour: top.colour, turn: 0, direction: 1, drawn: null, winner: null, last: null, moves: 0 }
}

// Hands `count` cards to a seat, shuffling the played cards back in when the
// stock runs dry.
function deal(state, seat, count) {
  const got = []
  while (got.length < count) {
    if (!state.stock.length) {
      if (!state.pile.length) break
      state.stock = shuffle(state.pile, state.rng)
      state.pile = []
    }
    got.push(state.stock.shift())
  }
  state.hands[seat] = [...state.hands[seat], ...got]
  return got
}

const seatAfter = (state, steps) => (((state.turn + steps * state.direction) % state.players) + state.players) % state.players

function apply(state, { seat, data }) {
  if (state.winner != null || seat !== state.turn || !data) return
  const hand = state.hands[seat]

  if (data.draw) {
    if (state.drawn != null) return
    const [card] = deal(state, seat, 1)
    state.last = { seat, type: 'draw' }
    state.moves += 1
    // Nothing left to take, or it can't be played: the turn moves on.
    if (!card || !canPlay(state, card)) state.turn = seatAfter(state, 1)
    else state.drawn = card.id
    return
  }

  if (data.pass) {
    if (state.drawn == null) return
    state.drawn = null
    state.last = { seat, type: 'pass' }
    state.moves += 1
    state.turn = seatAfter(state, 1)
    return
  }

  const card = hand.find((c) => c.id === data.play)
  if (!card || !canPlay(state, card)) return
  if (state.drawn != null && card.id !== state.drawn) return
  if (isWild(card) && !COLOURS.includes(data.colour)) return

  state.hands[seat] = hand.filter((c) => c !== card)
  state.pile.push(state.top)
  state.top = card
  state.colour = card.colour ?? data.colour
  state.drawn = null
  state.moves += 1
  state.last = { seat, type: 'play', card, colour: state.colour, hit: null }

  if (!state.hands[seat].length) {
    state.winner = seat
    return
  }
  if (card.kind === 'reverse' && state.players > 2) state.direction *= -1
  const next = seatAfter(state, 1)
  const penalty = { two: 2, four: 4 }[card.kind]
  if (penalty) deal(state, next, penalty)
  // With two players a reverse works like a skip.
  const misses = penalty || card.kind === 'skip' || (card.kind === 'reverse' && state.players === 2)
  if (misses) state.last.hit = next
  state.turn = seatAfter(state, misses ? 2 : 1)
}

export function replay(players, seed, moves) {
  const state = start(players, seed)
  for (const move of moves) apply(state, move)
  return state
}

export function playable(state, seat) {
  if (state.winner != null || state.turn !== seat) return []
  return state.hands[seat].filter((c) => (state.drawn == null || c.id === state.drawn) && canPlay(state, c))
}

// ---------- computer player ----------

const mostHeld = (hand) => {
  const count = (colour) => hand.filter((c) => c.colour === colour).length
  return [...COLOURS].sort((a, b) => count(b) - count(a))[0]
}

// Keeps wild cards for when they're needed, stays in its best colour, and
// turns nasty when the next player is nearly out.
export function chooseMove(state) {
  const seat = state.turn
  const hand = state.hands[seat]
  const options = playable(state, seat)
  if (!options.length) return state.drawn == null ? { draw: true } : { pass: true }
  const danger = state.hands[seatAfter(state, 1)].length <= 2
  const best = mostHeld(hand)
  const worth = (c) => {
    if (c.kind === 'four') return danger ? 9 : 0
    if (c.kind === 'wild') return danger ? 2 : 1
    const mean = ['two', 'skip', 'reverse'].includes(c.kind)
    return 3 + (c.colour === best ? 2 : 0) + (mean ? (danger ? 5 : 1) : 0)
  }
  const card = [...options].sort((a, b) => worth(b) - worth(a))[0]
  return isWild(card) ? { play: card.id, colour: best } : { play: card.id }
}
