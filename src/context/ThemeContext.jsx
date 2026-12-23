import { createContext, useContext, useEffect, useState } from 'react'

const ThemeContext = createContext(undefined)
const STORAGE_KEY = 'fh-theme'
const ORDER = ['system', 'light', 'dark']

function readStored() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY)
    return ORDER.includes(stored) ? stored : 'system'
  } catch {
    return 'system'
  }
}

export function ThemeProvider({ children }) {
  const [theme, setTheme] = useState(readStored)

  useEffect(() => {
    const root = document.documentElement
    if (theme === 'system') {
      root.removeAttribute('data-theme')
    } else {
      root.setAttribute('data-theme', theme)
    }
    try {
      localStorage.setItem(STORAGE_KEY, theme)
    } catch {
      // private browsing / storage disabled: the theme just won't persist
    }
  }, [theme])

  return (
    <ThemeContext.Provider value={{ theme, setTheme }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function useTheme() {
  const ctx = useContext(ThemeContext)
  if (ctx === undefined) throw new Error('useTheme must be used within ThemeProvider')
  return ctx
}
