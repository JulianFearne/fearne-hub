// Reads the questions aloud with the device's own voice, unless sounds are off.
import { isMuted } from '../../../lib/sound'

const synth = () => (isMuted() ? null : window.speechSynthesis)

// Few devices have a Maltese voice, and an English one would teach the wrong
// sounds, so without one the Maltese words are left for a grown-up to read.
export const malteseVoice = () => window.speechSynthesis?.getVoices().find((v) => /^mt\b/i.test(v.lang))

function speak(text, lang, voice) {
  const words = new SpeechSynthesisUtterance(text)
  words.lang = lang
  if (voice) words.voice = voice
  words.rate = 0.85
  synth()?.speak(words)
}

export function hush() {
  window.speechSynthesis?.cancel()
}

export function say(text) {
  hush()
  if (synth()) speak(text, 'en-GB')
}

export function sayQuestion(q) {
  say(q.say ?? q.ask)
  const voice = malteseVoice()
  if (q.maltese && voice && synth()) speak(q.maltese, 'mt-MT', voice)
}
