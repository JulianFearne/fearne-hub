// Pure rules for the daily word puzzle. No React.

import { ANSWERS } from './words'

export const GUESSES = 6

export const wordFor = (day) => ANSWERS[((day % ANSWERS.length) + ANSWERS.length) % ANSWERS.length]

// A mark for each letter: 'right' place, 'near' (in the word, wrong place) or
// 'no'. A letter guessed twice is only marked as often as it's in the word.
export function markGuess(guess, answer) {
  const marks = [...guess].map((letter, i) => (letter === answer[i] ? 'right' : 'no'))
  const left = [...answer].filter((_, i) => marks[i] !== 'right')
  marks.forEach((mark, i) => {
    if (mark === 'right') return
    const at = left.indexOf(guess[i])
    if (at < 0) return
    marks[i] = 'near'
    left.splice(at, 1)
  })
  return marks
}

// The best thing known about each letter, for the keyboard.
export function letterMarks(guesses, answer) {
  const rank = { no: 0, near: 1, right: 2 }
  const known = {}
  for (const guess of guesses) {
    markGuess(guess, answer).forEach((mark, i) => {
      if (!(rank[known[guess[i]]] >= rank[mark])) known[guess[i]] = mark
    })
  }
  return known
}

const SQUARE = { right: '🟩', near: '🟨', no: '⬛' }
export function shareText(day, guesses, answer) {
  const score = guesses.at(-1) === answer ? guesses.length : 'X'
  return [`Fearne Five #${day + 1} ${score}/${GUESSES}`, ...guesses.map((g) => markGuess(g, answer).map((m) => SQUARE[m]).join(''))].join('\n')
}
