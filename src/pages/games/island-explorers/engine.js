// Island Explorers: what each stop on the map asks. No React, so it can be
// tested.
//
// Pitched at Year 1 in Malta (5 and 6 year olds). To change what is taught,
// change the word lists and number ranges here; the page only draws them.
//
// A question is { id, kind, ask, say?, ... }:
//   ask      the words on screen; `say` replaces them when read aloud
//   maltese  a Maltese word to show big
//   show     a picture: { type: 'count' | 'line' | 'sum' | 'shape' | 'pattern' | 'clock' | 'picture' }
//   kind     'choose'  tap one of `choices` ({ id, and text, picture, colour, shape, cut or clock }); `answer` is its id
//            'spell'   tap `tiles` in order to make `answer`
//            'pay'     tap `coins` until they make `answer` cents

import { shuffle } from '../lib/deck'

export const ROUND = 6 // questions in a trip
export const PASS = 4 // right first time, to earn the star
export const LEVELS = [1, 2, 3]

export const STOPS = [
  { key: 'gozo', place: 'Gozo', emoji: '🗣️', skill: 'Maltese words', levels: ['Animals and colours', 'Numbers, food and things', 'Reading the words'] },
  { key: 'beach', place: 'Golden Bay', emoji: '🐚', skill: 'Adding and taking away', levels: ['Adding up to 5', 'Up to 10', 'Up to 20'] },
  { key: 'shop', place: 'Mosta', emoji: '🛒', skill: 'Shopping with coins', levels: ['Up to 5 cents', 'Up to 10 cents', 'Up to 20 cents'] },
  { key: 'clock', place: 'Valletta', emoji: '🕰️', skill: 'Clocks, days and seasons', levels: ["O'clock", 'Days and seasons', 'Half past'] },
  { key: 'shapes', place: 'Mdina', emoji: '🔺', skill: 'Shapes and patterns', levels: ['Finding shapes', 'Sides and patterns', 'Halves and trickier patterns'] },
  { key: 'words', place: 'Birgu', emoji: '🔤', skill: 'Sounds and spelling', levels: ['First letters', 'Three-letter words', 'Longer words'] },
  { key: 'farm', place: 'Dingli', emoji: '🐑', skill: 'Counting', levels: ['Up to 10', 'Up to 15', 'Up to 20'] },
  { key: 'boats', place: 'Marsaxlokk', emoji: '⛵', skill: 'Number order', levels: ['Next number, up to 10', 'Before, after and between', 'Counting back and in twos'] },
]

export const MALTESE = {
  animals: [
    ['kelb', '🐶', 'dog'], ['qattus', '🐱', 'cat'], ['ħuta', '🐟', 'fish'], ['għasfur', '🐦', 'bird'],
    ['baqra', '🐮', 'cow'], ['żiemel', '🐴', 'horse'], ['ħanżir', '🐷', 'pig'], ['fenek', '🐰', 'rabbit'],
    ['nagħġa', '🐑', 'sheep'], ['papra', '🦆', 'duck'], ['farfett', '🦋', 'butterfly'],
  ],
  things: [
    ['tuffieħa', '🍎', 'apple'], ['banana', '🍌', 'banana'], ['ħobż', '🍞', 'bread'], ['bajda', '🥚', 'egg'],
    ['larinġa', '🍊', 'orange'], ['frawla', '🍓', 'strawberry'], ['ħalib', '🥛', 'milk'], ['dar', '🏠', 'house'],
    ['xemx', '☀️', 'sun'], ['karozza', '🚗', 'car'], ['siġra', '🌳', 'tree'], ['fjura', '🌸', 'flower'],
    ['ktieb', '📕', 'book'], ['ballun', '⚽', 'ball'],
  ],
  colours: [
    ['aħmar', '#d5312a', 'red'], ['blu', '#2466c9', 'blue'], ['aħdar', '#2f9147', 'green'], ['isfar', '#f7cf1d', 'yellow'],
    ['iswed', '#1c1a1b', 'black'], ['abjad', '#ffffff', 'white'], ['roża', '#f58fb8', 'pink'], ['kannella', '#7b4a24', 'brown'],
  ],
  numbers: ['wieħed', 'tnejn', 'tlieta', 'erbgħa', 'ħamsa', 'sitta', 'sebgħa', 'tmienja', 'disgħa', 'għaxra'],
}

export const SHORT_WORDS = [
  ['cat', '🐱'], ['dog', '🐶'], ['pig', '🐷'], ['sun', '☀️'], ['bus', '🚌'], ['hat', '🎩'], ['bed', '🛏️'], ['fox', '🦊'],
  ['box', '📦'], ['van', '🚐'], ['bat', '🦇'], ['nut', '🥜'], ['map', '🗺️'], ['pen', '🖊️'], ['bag', '👜'], ['web', '🕸️'],
]
export const LONG_WORDS = [
  ['fish', '🐟'], ['ship', '🚢'], ['frog', '🐸'], ['drum', '🥁'], ['duck', '🦆'], ['star', '⭐'], ['milk', '🥛'], ['crab', '🦀'],
  ['tent', '⛺'], ['sock', '🧦'], ['bell', '🔔'], ['king', '🤴'], ['moon', '🌙'], ['tree', '🌳'], ['corn', '🌽'], ['snail', '🐌'],
]

const GOODS = [['apple', '🍎'], ['banana', '🍌'], ['balloon', '🎈'], ['pencil', '✏️'], ['biscuit', '🍪'], ['lolly', '🍭'], ['strawberry', '🍓'], ['ball', '⚽']]
const ANIMALS = [['sheep', '🐑'], ['hens', '🐔'], ['cows', '🐄'], ['rabbits', '🐇'], ['ducks', '🦆']]
const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']
const SEASONS = ['spring', 'summer', 'autumn', 'winter']
const SHAPES = { circle: 0, triangle: 3, square: 4, rectangle: 4, pentagon: 5, hexagon: 6 }
const PATTERN_BITS = ['🔴', '🔵', '🟡', '🟢', '⭐', '🌙', '🐚', '🐟']

const between = (rng, lo, hi) => lo + Math.floor(rng() * (hi - lo + 1))
const pick = (rng, list) => list[Math.floor(rng() * list.length)]

// The answer and two others, mixed up.
const three = (rng, right, all, id = (x) => x) =>
  shuffle([right, ...shuffle(all.filter((x) => id(x) !== id(right)), rng).slice(0, 2)], rng)

// A number and two others close to it.
function numbers(rng, right, lo, hi) {
  const near = []
  for (let n = Math.max(lo, right - 3); n <= Math.min(hi, right + 3); n++) near.push(n)
  return three(rng, right, near).map((n) => ({ id: String(n), text: String(n) }))
}
const words = (rng, right, all) => three(rng, right, all).map((w) => ({ id: w, text: w }))
const aloud = (ask, choices) => `${ask} ${choices[0].text}, ${choices[1].text}, or ${choices[2].text}?`

const MAKERS = {
  farm(level, rng) {
    const n = between(rng, ...[[3, 10], [8, 15], [11, 20]][level - 1])
    const [name, picture] = pick(rng, ANIMALS)
    return { id: `${n}`, kind: 'choose', ask: `How many ${name}?`, show: { type: 'count', picture, n }, answer: String(n), choices: numbers(rng, n, 1, 20) }
  },

  boats(level, rng) {
    let line, gap, ask
    if (level === 1) {
      const from = between(rng, 1, 7)
      line = [from, from + 1, from + 2, from + 3]
      gap = 3
      ask = `What comes after ${line[2]}?`
    } else if (level === 2) {
      const from = between(rng, 5, 17)
      line = [from, from + 1, from + 2, from + 3]
      gap = between(rng, 0, 3)
      ask = gap === 0 ? `What comes before ${line[1]}?` : gap === 3 ? `What comes after ${line[2]}?` : `What comes between ${line[gap - 1]} and ${line[gap + 1]}?`
    } else {
      const twos = rng() < 0.5
      const from = twos ? 2 * between(rng, 1, 7) : between(rng, 6, 20)
      line = [0, 1, 2, 3].map((i) => (twos ? from + 2 * i : from - i))
      gap = between(rng, 2, 3)
      ask = twos ? 'Count in twos. Which number is missing?' : 'Count back. Which number is missing?'
    }
    return { id: `${line}/${gap}`, kind: 'choose', ask, show: { type: 'line', line, gap }, answer: String(line[gap]), choices: numbers(rng, line[gap], 0, 20) }
  },

  beach(level, rng) {
    const top = [5, 10, 20][level - 1]
    const whole = between(rng, [2, 4, 11][level - 1], top)
    const part = between(rng, 1, Math.min(whole - 1, 9))
    const take = level > 1 && rng() < 0.5
    const [a, b, right] = take ? [whole, part, whole - part] : [whole - part, part, whole]
    return {
      id: `${a}${take ? '-' : '+'}${b}`,
      kind: 'choose',
      ask: take ? `${a} shells. Take away ${b}. How many are left?` : `${a} and ${b} more. How many altogether?`,
      show: { type: 'sum', a, b, take },
      answer: String(right),
      choices: numbers(rng, right, 0, 20),
    }
  },

  shop(level, rng) {
    const price = between(rng, ...[[2, 5], [5, 10], [11, 20]][level - 1])
    const [name, picture] = pick(rng, GOODS)
    return {
      id: `${price}`,
      kind: 'pay',
      ask: `The ${name} costs ${price} cents. Can you pay?`,
      show: { type: 'picture', picture, tag: `${price}c` },
      coins: [[1, 2], [1, 2, 5], [1, 2, 5, 10]][level - 1],
      answer: price,
    }
  },

  shapes(level, rng) {
    const patterned = rng() < 0.5
    if (level === 1 || (level === 2 && !patterned)) {
      if (level === 1) {
        const four = ['circle', 'triangle', 'square', 'rectangle']
        if (patterned) return pattern(rng, [0, 1])
        const shape = pick(rng, four)
        return { id: shape, kind: 'choose', ask: `Find the ${shape}.`, answer: shape, choices: three(rng, shape, four).map((s) => ({ id: s, shape: s })) }
      }
      const shape = pick(rng, ['triangle', 'square', 'rectangle', 'pentagon', 'hexagon'])
      const n = SHAPES[shape]
      return { id: shape, kind: 'choose', ask: `How many sides does the ${shape} have?`, show: { type: 'shape', shape }, answer: String(n), choices: numbers(rng, n, 1, 8) }
    }
    if (level === 2) return pattern(rng, pick(rng, [[0, 1], [0, 0, 1]]))
    if (patterned) return pattern(rng, pick(rng, [[0, 1, 1], [0, 1, 2], [0, 0, 1]]))
    // Three of the same shape; only one is cut down the middle.
    const shape = pick(rng, ['circle', 'square', 'rectangle'])
    const cuts = shuffle([50, 25, 75], rng)
    return { id: `half ${shape}`, kind: 'choose', ask: `Which ${shape} is cut in half?`, answer: '50', choices: cuts.map((cut) => ({ id: String(cut), shape, cut })) }
  },

  words(level, rng) {
    if (level === 1) {
      const [word, picture] = pick(rng, SHORT_WORDS)
      const letters = [...new Set(SHORT_WORDS.map(([w]) => w[0]))]
      return {
        id: word,
        kind: 'choose',
        ask: 'Which letter does it start with?',
        say: `${word}. Which letter does ${word} start with?`,
        show: { type: 'picture', picture, name: word },
        answer: word[0],
        // c and k, and s and z, can sound alike, but only one of each is here.
        choices: words(rng, word[0], letters),
      }
    }
    const [word, picture] = pick(rng, level === 2 ? SHORT_WORDS : LONG_WORDS)
    const extra = shuffle([...'abdeghimnoprstu'].filter((l) => !word.includes(l)), rng).slice(0, 2)
    return { id: word, kind: 'spell', ask: 'Spell the word.', say: `Spell ${word}.`, show: { type: 'picture', picture, name: word }, answer: word, tiles: shuffle([...word, ...extra], rng) }
  },

  gozo(level, rng) {
    if (level === 3) {
      const all = [...MALTESE.animals, ...MALTESE.things]
      const [word, picture, name] = pick(rng, all)
      const choices = words(rng, word, all.map(([w]) => w)).map((c) => ({ ...c, maltese: true }))
      return { id: word, kind: 'choose', ask: 'Which Maltese word is it?', show: { type: 'picture', picture, name }, answer: word, choices }
    }
    const list = level === 1 ? pick(rng, ['animals', 'colours']) : pick(rng, ['numbers', 'things'])
    if (list === 'numbers') {
      const n = between(rng, 1, 10)
      return { id: `n${n}`, kind: 'choose', ask: 'Which number is this?', maltese: MALTESE.numbers[n - 1], answer: String(n), choices: numbers(rng, n, 1, 10) }
    }
    const right = pick(rng, MALTESE[list])
    const choices = three(rng, right, MALTESE[list], (x) => x[0]).map(([, look, name]) => ({ id: name, name, [list === 'colours' ? 'colour' : 'picture']: look }))
    return { id: right[0], kind: 'choose', ask: list === 'colours' ? 'Which colour is this?' : 'Which picture is this?', maltese: right[0], answer: right[2], choices }
  },

  clock(level, rng) {
    if (level === 2) {
      const list = rng() < 0.75 ? DAYS : SEASONS
      const i = between(rng, 0, list.length - 1)
      const after = rng() < 0.6
      const right = list[(i + (after ? 1 : -1) + list.length) % list.length]
      const ask = `Which ${list === DAYS ? 'day' : 'season'} comes ${after ? 'after' : 'before'} ${list[i]}?`
      const choices = words(rng, right, list.filter((x) => x !== list[i]))
      return { id: ask, kind: 'choose', ask, say: aloud(ask, choices), answer: right, choices }
    }
    const hours = Array.from({ length: 12 }, (_, i) => i + 1)
    const half = level === 3 && rng() < 0.7
    const h = pick(rng, hours)
    const name = (x) => (half ? `half past ${x}` : `${x} o'clock`)
    const time = (x) => ({ h: x, m: half ? 30 : 0 })
    const three12 = three(rng, h, hours)
    if (level === 1 || rng() < 0.5) {
      return { id: `find ${name(h)}`, kind: 'choose', ask: `Which clock says ${name(h)}?`, answer: String(h), choices: three12.map((x) => ({ id: String(x), clock: time(x) })) }
    }
    const choices = three12.map((x) => ({ id: String(x), text: name(x) }))
    return { id: `read ${name(h)}`, kind: 'choose', ask: 'What time is it?', say: aloud('What time is it?', choices), show: { type: 'clock', clock: time(h) }, answer: String(h), choices }
  },
}

// Repeats `unit` (places in a list of pictures) and asks what comes next.
function pattern(rng, unit) {
  const bits = shuffle(PATTERN_BITS, rng).slice(0, 3)
  const length = unit.length * 2 + between(rng, 0, unit.length - 1)
  const row = Array.from({ length }, (_, i) => bits[unit[i % unit.length]])
  return { id: row.join(''), kind: 'choose', ask: 'What comes next?', show: { type: 'pattern', row }, answer: bits[unit[length % unit.length]], choices: shuffle(bits, rng).map((b) => ({ id: b, picture: b })) }
}

export const makeQuestion = (stop, level, rng = Math.random) => MAKERS[stop](level, rng)

// A trip's questions, all different where the stop has enough of them.
export function makeRound(stop, level, rng = Math.random) {
  const round = []
  for (let tries = 0; round.length < ROUND; tries++) {
    const q = makeQuestion(stop, level, rng)
    const last = round[round.length - 1]
    if (tries < 200 ? !round.some((r) => r.id === q.id) : q.id !== last?.id) round.push(q)
  }
  return round
}

// Progress is { stop key: [levels with a star] }.
export const starsAt = (progress, stop) => progress[stop]?.length ?? 0
export const allStars = (progress) => STOPS.reduce((n, s) => n + starsAt(progress, s.key), 0)
export const nextLevel = (progress, stop) => LEVELS.find((l) => !progress[stop]?.includes(l)) ?? 3
export function addStar(progress, stop, level) {
  const had = progress[stop] ?? []
  return had.includes(level) ? progress : { ...progress, [stop]: [...had, level].sort() }
}
export const isProgress = (p) =>
  !!p && typeof p === 'object' && !Array.isArray(p) && Object.values(p).every((l) => Array.isArray(l) && l.every((n) => LEVELS.includes(n)))
