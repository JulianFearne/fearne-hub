// Keeps a game on the device, so leaving the page (or a reload) loses nothing.

import { useEffect } from 'react'

// What was saved, if it still makes sense: `check` guards against something
// half-written or from an older version.
export function readSaved(key, check = Boolean) {
  try {
    const saved = JSON.parse(localStorage.getItem(key))
    return check(saved) ? saved : null
  } catch {
    return null
  }
}

export function save(key, value) {
  try {
    if (value == null) localStorage.removeItem(key)
    else localStorage.setItem(key, JSON.stringify(value))
  } catch {
    // Storage blocked or full: the game carries on, it just won't be kept.
  }
}

// Saves the value whenever it changes; null forgets it.
export function useSaved(key, value) {
  useEffect(() => save(key, value), [key, value])
}
