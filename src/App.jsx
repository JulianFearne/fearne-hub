import { useEffect } from 'react'
import { Routes, Route, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from './context/AuthContext.jsx'
import ProtectedRoute from './components/ProtectedRoute.jsx'
import HubHeader from './components/ds/HubHeader.jsx'
import TabBar from './components/ds/TabBar.jsx'
import IconButton from './components/ds/IconButton.jsx'
import ThemeToggle from './components/ds/ThemeToggle.jsx'
import Home from './pages/Home.jsx'
import Login from './pages/Login.jsx'
import PendingApproval from './pages/PendingApproval.jsx'
import Admin from './pages/Admin.jsx'
import Recipes from './pages/Recipes.jsx'
import Chores from './pages/Chores.jsx'
import Calendar from './pages/Calendar.jsx'
import Settings from './pages/Settings.jsx'
import GamesHub from './pages/games/GamesHub.jsx'
import ConnectFour from './pages/games/connect-four/ConnectFour.jsx'
import Hangman from './pages/games/hangman/Hangman.jsx'
import Sudoku from './pages/games/sudoku/Sudoku.jsx'
import Freecell from './pages/games/freecell/Freecell.jsx'
import GoFish from './pages/games/go-fish/GoFish.jsx'
import TicTacToe from './pages/games/tic-tac-toe/TicTacToe.jsx'
import Pictionary from './pages/games/pictionary/Pictionary.jsx'
import SnakesAndLadders from './pages/games/snakes-and-ladders/SnakesAndLadders.jsx'
import Battleship from './pages/games/battleship/Battleship.jsx'
import Ludo from './pages/games/ludo/Ludo.jsx'
import Bingo from './pages/games/bingo/Bingo.jsx'
import WobblyTowers from './pages/games/wobbly-towers/WobblyTowers.jsx'
import Snake from './pages/games/snake/Snake.jsx'
import CarDodge from './pages/games/car-dodge/CarDodge.jsx'
import Pong from './pages/games/pong/Pong.jsx'
import Frogger from './pages/games/frogger/Frogger.jsx'
import Checkers from './pages/games/checkers/Checkers.jsx'
import GemClash from './pages/games/gem-clash/GemClash.jsx'
import GravityWell from './pages/games/gravity-well/GravityWell.jsx'
import IQPuzzler from './pages/games/iq-puzzler/IQPuzzler.jsx'
import Chess from './pages/games/chess/Chess.jsx'
import HighScores from './pages/games/HighScores.jsx'
import AnimalPlaceThing from './pages/AnimalPlaceThing.jsx'
import ImportRecipes from './pages/ImportRecipes.jsx'
import MealPlanner from './pages/MealPlanner.jsx'
import Lists from './pages/Lists.jsx'
import ListCollection from './pages/ListCollection.jsx'
import { LIST_KINDS } from './pages/listsData'
import WorkoutHub from './pages/WorkoutHub.jsx'
import WorkoutTracker from './pages/WorkoutTracker.jsx'
import WorkoutHistory from './pages/WorkoutHistory.jsx'

const TAB_ITEMS = [
  { to: '/', label: 'Home', icon: 'house', end: true },
  { to: '/recipes', label: 'Cook', icon: 'soup' },
  { to: '/lists', label: 'Lists', icon: 'clipboard-list' },
  { to: '/workouts', label: 'Move', icon: 'dumbbell' },
  { to: '/games', label: 'Play', icon: 'gamepad-2' },
]

// Header per route. `tab: true` marks a tab-bar destination (no back
// button); everything else gets a back arrow to the path given. `fill: true`
// makes the body exactly one screen tall (no page scroll) for full-screen games.
const ROUTE_HEADERS = {
  '/': { wordmark: true, tab: true },
  '/recipes': { title: 'Recipes', tab: true },
  '/import': { title: 'Import recipes', back: '/recipes' },
  '/planner': { title: "This week's meals", back: '/', wide: true },
  '/lists': { title: 'Lists', tab: true },
  ...Object.fromEntries(Object.entries(LIST_KINDS).map(([kind, k]) => [`/lists/${kind}`, { title: k.title, back: '/lists' }])),
  '/chores': { title: 'Chores', back: '/lists' },
  '/calendar': { title: 'Calendar', back: '/' },
  '/settings': { title: 'Settings', back: '/' },
  '/games': { title: 'Games', tab: true },
  '/games/connect-four': { title: 'Connect Four', back: '/games' },
  '/games/hangman': { title: 'Hangman', back: '/games' },
  '/games/sudoku': { title: 'Sudoku', back: '/games' },
  '/games/freecell': { title: 'Freecell', back: '/games' },
  '/games/go-fish': { title: 'Go Fish', back: '/games' },
  '/games/tic-tac-toe': { title: 'Tic Tac Toe', back: '/games' },
  '/games/pictionary': { title: 'Pictionary', back: '/games' },
  '/games/snakes-and-ladders': { title: 'Snakes and Ladders', back: '/games' },
  '/games/battleship': { title: 'Battleship', back: '/games' },
  '/games/ludo': { title: 'Ludo', back: '/games' },
  '/games/bingo': { title: 'Bingo', back: '/games' },
  '/games/wobbly-towers': { title: 'Wobbly Towers', back: '/games', fill: true },
  '/games/snake': { title: 'Snake', back: '/games', fill: true },
  '/games/car-dodge': { title: 'Car Dodge', back: '/games', fill: true },
  '/games/pong': { title: 'Pong', back: '/games', fill: true },
  '/games/frogger': { title: 'Frogger', back: '/games', fill: true },
  '/games/checkers': { title: 'Checkers', back: '/games' },
  '/games/gem-clash': { title: 'Gem Clash', back: '/games', fill: true },
  '/games/gravity-well': { title: 'Gravity Well', back: '/games', fill: true },
  '/games/iq-puzzler': { title: 'IQ Puzzler Pro', back: '/games', fill: true },
  '/games/chess': { title: 'Chess', back: '/games' },
  '/games/scores': { title: 'High scores', back: '/games' },
  '/admin': { title: 'Family admin', back: '/' },
  '/workouts': { title: 'Workouts', tab: true },
  '/workouts/tracker': { title: 'Workout', back: '/workouts' },
  '/workouts/history': { title: 'History', back: '/workouts' },
}

// Leaves the React app for a static page served alongside it (a game build
// in public/), replacing the history entry so Back returns to the hub.
function FullPageRedirect({ href }) {
  useEffect(() => {
    window.location.replace(href)
  }, [href])
  return null
}

function HubShell({ children }) {
  const { isAdmin, signOut } = useAuth()
  const location = useLocation()
  const navigate = useNavigate()
  const meta = ROUTE_HEADERS[location.pathname] ?? { title: 'Fearne Hub', back: '/' }
  // Inside a game the only chrome is the header's back arrow: no tab bar or
  // theme toggle for small fingers to hit by accident mid-game.
  const inGame = location.pathname.startsWith('/games/') && location.pathname !== '/games/scores'

  const actions = inGame ? null : (
    <>
      <ThemeToggle />
      {location.pathname === '/' && (
        <>
          <IconButton icon="settings" label="Settings" onClick={() => navigate('/settings')} />
          {isAdmin && <IconButton icon="shield" label="Admin" onClick={() => navigate('/admin')} />}
          <IconButton icon="log-out" label="Sign out" onClick={() => signOut()} />
        </>
      )}
    </>
  )

  return (
    <div className={`fh-app${meta.wide ? ' fh-app--wide' : ''}${meta.fill ? ' fh-app--fill' : ''}${inGame ? ' fh-app--game' : ''}`}>
      <HubHeader
        wordmark={meta.wordmark}
        title={meta.title}
        onBack={meta.back ? () => navigate(meta.back) : null}
        actions={actions}
      />
      <div className="fh-app__body">{children}</div>
      {!inGame && <TabBar items={TAB_ITEMS} />}
    </div>
  )
}

export default function App() {
  const location = useLocation()

  // The game is playable by guests too (no account needed), so it gets no
  // hub chrome at all — see the route below.
  if (location.pathname === '/games/animal-place-thing') {
    return <AnimalPlaceThing />
  }

  if (location.pathname === '/login') {
    return <Login />
  }

  if (location.pathname === '/pending') {
    return <PendingApproval />
  }

  return (
    <HubShell>
      <Routes>
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <Home />
            </ProtectedRoute>
          }
        />
        <Route
          path="/recipes"
          element={
            <ProtectedRoute>
              <Recipes />
            </ProtectedRoute>
          }
        />
        <Route
          path="/import"
          element={
            <ProtectedRoute>
              <ImportRecipes />
            </ProtectedRoute>
          }
        />
        <Route
          path="/planner"
          element={
            <ProtectedRoute>
              <MealPlanner />
            </ProtectedRoute>
          }
        />
        <Route
          path="/lists"
          element={
            <ProtectedRoute>
              <Lists />
            </ProtectedRoute>
          }
        />
        <Route
          path="/lists/:kind"
          element={
            <ProtectedRoute>
              <ListCollection />
            </ProtectedRoute>
          }
        />
        {/* Old address from before lists were generalised; keeps bookmarks working. */}
        <Route path="/shopping" element={<Navigate to="/lists/shopping" replace />} />
        <Route
          path="/chores"
          element={
            <ProtectedRoute>
              <Chores />
            </ProtectedRoute>
          }
        />
        <Route
          path="/calendar"
          element={
            <ProtectedRoute>
              <Calendar />
            </ProtectedRoute>
          }
        />
        <Route
          path="/settings"
          element={
            <ProtectedRoute>
              <Settings />
            </ProtectedRoute>
          }
        />
        <Route
          path="/games"
          element={
            <ProtectedRoute>
              <GamesHub />
            </ProtectedRoute>
          }
        />
        <Route
          path="/games/connect-four"
          element={
            <ProtectedRoute>
              <ConnectFour />
            </ProtectedRoute>
          }
        />
        <Route
          path="/games/hangman"
          element={
            <ProtectedRoute>
              <Hangman />
            </ProtectedRoute>
          }
        />
        <Route
          path="/games/sudoku"
          element={
            <ProtectedRoute>
              <Sudoku />
            </ProtectedRoute>
          }
        />
        <Route
          path="/games/freecell"
          element={
            <ProtectedRoute>
              <Freecell />
            </ProtectedRoute>
          }
        />
        <Route
          path="/games/go-fish"
          element={
            <ProtectedRoute>
              <GoFish />
            </ProtectedRoute>
          }
        />
        <Route
          path="/games/tic-tac-toe"
          element={
            <ProtectedRoute>
              <TicTacToe />
            </ProtectedRoute>
          }
        />
        <Route
          path="/games/pictionary"
          element={
            <ProtectedRoute>
              <Pictionary />
            </ProtectedRoute>
          }
        />
        <Route
          path="/games/snakes-and-ladders"
          element={
            <ProtectedRoute>
              <SnakesAndLadders />
            </ProtectedRoute>
          }
        />
        <Route
          path="/games/battleship"
          element={
            <ProtectedRoute>
              <Battleship />
            </ProtectedRoute>
          }
        />
        <Route
          path="/games/ludo"
          element={
            <ProtectedRoute>
              <Ludo />
            </ProtectedRoute>
          }
        />
        <Route
          path="/games/bingo"
          element={
            <ProtectedRoute>
              <Bingo />
            </ProtectedRoute>
          }
        />
        <Route
          path="/games/wobbly-towers"
          element={
            <ProtectedRoute>
              <WobblyTowers />
            </ProtectedRoute>
          }
        />
        <Route
          path="/games/snake"
          element={
            <ProtectedRoute>
              <Snake />
            </ProtectedRoute>
          }
        />
        <Route
          path="/games/car-dodge"
          element={
            <ProtectedRoute>
              <CarDodge />
            </ProtectedRoute>
          }
        />
        <Route
          path="/games/pong"
          element={
            <ProtectedRoute>
              <Pong />
            </ProtectedRoute>
          }
        />
        <Route
          path="/games/frogger"
          element={
            <ProtectedRoute>
              <Frogger />
            </ProtectedRoute>
          }
        />
        <Route
          path="/games/checkers"
          element={
            <ProtectedRoute>
              <Checkers />
            </ProtectedRoute>
          }
        />
        <Route
          path="/games/gem-clash"
          element={
            <ProtectedRoute>
              <GemClash />
            </ProtectedRoute>
          }
        />
        <Route
          path="/games/iq-puzzler"
          element={
            <ProtectedRoute>
              <IQPuzzler />
            </ProtectedRoute>
          }
        />
        <Route
          path="/games/gravity-well"
          element={
            <ProtectedRoute>
              <GravityWell />
            </ProtectedRoute>
          }
        />
        {/* Emberdelve moved to its own repo and lives at /emberdelve/; old links still land there. */}
        <Route path="/games/emberdelve" element={<FullPageRedirect href="/emberdelve/" />} />
        <Route
          path="/games/chess"
          element={
            <ProtectedRoute>
              <Chess />
            </ProtectedRoute>
          }
        />
        <Route
          path="/games/scores"
          element={
            <ProtectedRoute>
              <HighScores />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <ProtectedRoute requireRole="admin">
              <Admin />
            </ProtectedRoute>
          }
        />
        <Route
          path="/workouts"
          element={
            <ProtectedRoute>
              <WorkoutHub />
            </ProtectedRoute>
          }
        />
        <Route
          path="/workouts/tracker"
          element={
            <ProtectedRoute>
              <WorkoutTracker />
            </ProtectedRoute>
          }
        />
        <Route
          path="/workouts/history"
          element={
            <ProtectedRoute>
              <WorkoutHistory />
            </ProtectedRoute>
          }
        />
      </Routes>
    </HubShell>
  )
}
