import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App.jsx'
import { AuthProvider } from './context/AuthContext.jsx'
import { ThemeProvider } from './context/ThemeContext.jsx'
import './styles/global.css'

// Second half of the GitHub Pages SPA routing workaround (see public/404.html).
// If we arrived here via the 404 redirect, the real path is hiding in the
// query string as "?/path" -- decode it back into a normal URL before React
// Router ever sees it, using replaceState so it doesn't add a history entry.
;(function decodeRedirectedPath() {
  const { pathname, search, hash } = window.location
  if (search[1] === '/') {
    const decoded =
      search
        .slice(1)
        .split('&')
        .map((s) => s.replace(/~and~/g, '&'))
        .join('?')
    window.history.replaceState(null, '', pathname.slice(0, -1) + decoded + hash)
  }
})()

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <App />
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  </React.StrictMode>
)

// A page that was open during a deploy asks for page files that no longer
// exist. Reload once to pick up the new version (not in a loop, and not
// offline, where a reload wouldn't help).
window.addEventListener('vite:preloadError', () => {
  const last = Number(sessionStorage.getItem('fh-reloaded')) || 0
  if (!navigator.onLine || Date.now() - last < 60_000) return
  sessionStorage.setItem('fh-reloaded', String(Date.now()))
  window.location.reload()
})

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch((err) => {
      console.error('Service worker registration failed:', err)
    })
  })
}
