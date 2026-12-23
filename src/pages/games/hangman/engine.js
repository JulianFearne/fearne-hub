// src/pages/games/hangman/engine.js
// Pure Hangman logic. No React. Word lists are data (wordLists.json), not
// hardcoded here, so new themes are a data change.

export const MAX_WRONG = 6

export function pickWord(words, rng = Math.random) {
  return words[Math.floor(rng() * words.length)]
}

export function createGame(word) {
  return { word: word.toUpperCase(), guessed: [], wrong: 0 }
}

// Returns a NEW state, never mutates the input. Guessing a letter already
// guessed, or guessing after the game is already over, is a no-op.
export function guessLetter(state, letter) {
  const L = letter.toUpperCase()
  if (state.guessed.includes(L) || isWon(state) || isLost(state)) return state
  const guessed = [...state.guessed, L]
  const wrong = state.word.includes(L) ? state.wrong : state.wrong + 1
  return { ...state, guessed, wrong }
}

// Spaces and hyphens are always shown; only letters are guessed.
const isLetter = (ch) => /[A-Z]/.test(ch)

// The words of the answer, each a list of letters (null while hidden).
export function getDisplayWords(state) {
  return state.word.split(' ').map((word) => [...word].map((ch) => (!isLetter(ch) || state.guessed.includes(ch) ? ch : null)))
}

export function isWon(state) {
  return [...state.word].every((ch) => !isLetter(ch) || state.guessed.includes(ch))
}

export function isLost(state) {
  return state.wrong >= MAX_WRONG
}

export function isOver(state) {
  return isWon(state) || isLost(state)
}

// ---------- setting a word for someone ----------
// The word travels in the link, scrambled just enough not to be read by
// accident.

export const cleanWord = (text) =>
  text
    .toUpperCase()
    .replace(/[^A-Z' -]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 30)

const turn = (text, by) => [...text].map((ch) => (/[A-Z]/.test(ch) ? String.fromCharCode(((ch.charCodeAt(0) - 65 + by) % 26) + 65) : ch)).join('')
export const hideWord = (word) => btoa(turn(cleanWord(word), 11)).replace(/=+$/, '')

export function revealWord(code) {
  try {
    const word = cleanWord(turn(atob(code), 15))
    return /[A-Z]/.test(word) ? word : null
  } catch {
    return null
  }
}
