// Reads bingo numbers aloud with the phone's own voice, unless sounds are off.
import { isMuted } from '../../../lib/sound'
import { LETTERS } from './engine'

export const letterFor = (number) => LETTERS[Math.floor((number - 1) / 15)]

export function sayNumber(number) {
  if (isMuted() || !window.speechSynthesis) return
  const words = new SpeechSynthesisUtterance(`${letterFor(number)}, ${number}`)
  words.lang = 'en-GB'
  words.rate = 0.9
  window.speechSynthesis.cancel()
  window.speechSynthesis.speak(words)
}
