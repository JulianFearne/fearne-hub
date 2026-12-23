import { Suspense, lazy, useEffect } from 'react'
import { Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom'
import ErrorBoundary from './components/ErrorBoundary.jsx'
import MuteButton from './components/MuteButton.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import HubHeader from './components/ds/HubHeader.jsx'
import TabBar from './components/ds/TabBar.jsx'
import IconButton from './components/ds/IconButton.jsx'
import NotFound from './pages/NotFound.jsx'
import { ROUTES, routeFor } from './routes.jsx'

const Login = lazy(() => import('./pages/Login.jsx'))
const PendingApproval = lazy(() => import('./pages/PendingApproval.jsx'))
const AnimalPlaceThing = lazy(() => import('./pages/AnimalPlaceThing.jsx'))

const TAB_ITEMS = [
  { to: '/', label: 'Home', icon: 'house', end: true },
  { to: '/recipes', label: 'Cook', icon: 'soup' },
  { to: '/lists', label: 'Lists', icon: 'clipboard-list' },
  { to: '/workouts', label: 'Move', icon: 'dumbbell' },
  { to: '/games', label: 'Play', icon: 'gamepad-2' },
]

const NOT_FOUND = { title: 'Fearne Hub', back: '/' }

// Pages outside the hub's header and tabs. Animal Place Thing is here because
// guests with no account can play it.
const STANDALONE = {
  '/login': Login,
  '/pending': PendingApproval,
  '/games/animal-place-thing': AnimalPlaceThing,
}

// Leaves the React app for a static page served alongside it (a game build
// in public/), replacing the history entry so Back returns to the hub.
function FullPageRedirect({ href }) {
  useEffect(() => {
    window.location.replace(href)
  }, [href])
  return null
}

const loading = <p className="fh-loading">Loading…</p>

function HubShell({ children }) {
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const meta = routeFor(pathname) ?? NOT_FOUND
  // Inside a game the only chrome is the header's back arrow: no tab bar for
  // small fingers to hit by accident mid-game.
  const classes = ['fh-app', meta.wide && 'fh-app--wide', meta.fill && 'fh-app--fill', meta.game && 'fh-app--game']

  return (
    <div className={classes.filter(Boolean).join(' ')}>
      <HubHeader
        wordmark={meta.wordmark}
        title={meta.title}
        onBack={meta.back ? () => navigate(meta.back) : null}
        actions={
          meta.game ? (
            <MuteButton />
          ) : (
            pathname === '/' && <IconButton icon="settings" label="Settings" onClick={() => navigate('/settings')} />
          )
        }
      />
      <div className="fh-app__body">
        <ErrorBoundary key={pathname}>
          <Suspense fallback={loading}>{children}</Suspense>
        </ErrorBoundary>
      </div>
      {!meta.game && <TabBar items={TAB_ITEMS} />}
    </div>
  )
}

export default function App() {
  const { pathname } = useLocation()
  const Standalone = STANDALONE[pathname]

  if (Standalone) {
    return (
      <ErrorBoundary key={pathname}>
        <Suspense fallback={loading}>
          <Standalone />
        </Suspense>
      </ErrorBoundary>
    )
  }

  return (
    <HubShell>
      <Routes>
        {ROUTES.map(({ path, Page, role }) => (
          <Route
            key={path}
            path={path}
            element={
              <ProtectedRoute requireRole={role}>
                <Page />
              </ProtectedRoute>
            }
          />
        ))}
        <Route path="/shopping" element={<Navigate to="/lists/shopping" replace />} />
        {/* Emberdelve moved to its own repo and lives at /emberdelve/; old links still land there. */}
        <Route path="/games/emberdelve" element={<FullPageRedirect href="/emberdelve/" />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </HubShell>
  )
}
