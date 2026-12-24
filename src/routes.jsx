import { lazy } from 'react'
import { LIST_KINDS } from './pages/listsData'

// Every page in the hub: its address, its header and its component.
//
//   tab     a tab-bar destination, so no back button
//   back    where the header's back arrow goes
//   wide    use more of a big screen
//   fill    the page is exactly one screen tall (full-screen games)
//   role    only this role may open it
//
// Pages load on demand; the service worker saves them all for offline use.
const page = (path, load, options) => ({ path, Page: lazy(load), ...options })
const game = (key, title, load, options) => page(`/games/${key}`, load, { title, back: '/games', game: true, ...options })

export const ROUTES = [
  page('/', () => import('./pages/Home.jsx'), { wordmark: true, tab: true, wide: true }),

  page('/recipes', () => import('./pages/Recipes.jsx'), { title: 'Recipes', tab: true, wide: true }),
  page('/import', () => import('./pages/ImportRecipes.jsx'), { title: 'Import recipes', back: '/recipes' }),
  page('/planner', () => import('./pages/MealPlanner.jsx'), { title: "This week's meals", back: '/', wide: true }),
  page('/lists', () => import('./pages/Lists.jsx'), { title: 'Lists', tab: true, wide: true }),
  page('/lists/:kind', () => import('./pages/ListCollection.jsx'), { title: 'Lists', back: '/lists' }),
  page('/chores', () => import('./pages/Chores.jsx'), { title: 'Chores', back: '/lists' }),
  page('/calendar', () => import('./pages/Calendar.jsx'), { title: 'Calendar', back: '/' }),
  page('/settings', () => import('./pages/Settings.jsx'), { title: 'Settings', back: '/' }),
  page('/admin', () => import('./pages/Admin.jsx'), { title: 'Family admin', back: '/settings', role: 'admin' }),

  page('/workouts', () => import('./pages/WorkoutHub.jsx'), { title: 'Workouts', tab: true }),
  page('/workouts/tracker', () => import('./pages/WorkoutTracker.jsx'), { title: 'Workout', back: '/workouts' }),
  page('/workouts/history', () => import('./pages/WorkoutHistory.jsx'), { title: 'History', back: '/workouts' }),

  page('/games', () => import('./pages/games/GamesHub.jsx'), { title: 'Games', tab: true, wide: true }),
  page('/games/scores', () => import('./pages/games/HighScores.jsx'), { title: 'High scores', back: '/games' }),
  game('connect-four', 'Connect Four', () => import('./pages/games/connect-four/ConnectFour.jsx')),
  game('hangman', 'Hangman', () => import('./pages/games/hangman/Hangman.jsx')),
  game('sudoku', 'Sudoku', () => import('./pages/games/sudoku/Sudoku.jsx')),
  game('freecell', 'Freecell', () => import('./pages/games/freecell/Freecell.jsx')),
  game('go-fish', 'Go Fish', () => import('./pages/games/go-fish/GoFish.jsx')),
  game('tic-tac-toe', 'Tic Tac Toe', () => import('./pages/games/tic-tac-toe/TicTacToe.jsx')),
  game('pictionary', 'Pictionary', () => import('./pages/games/pictionary/Pictionary.jsx')),
  game('snakes-and-ladders', 'Snakes and Ladders', () => import('./pages/games/snakes-and-ladders/SnakesAndLadders.jsx')),
  game('battleship', 'Battleship', () => import('./pages/games/battleship/Battleship.jsx')),
  game('ludo', 'Ludo', () => import('./pages/games/ludo/Ludo.jsx')),
  game('bingo', 'Bingo', () => import('./pages/games/bingo/Bingo.jsx')),
  game('checkers', 'Checkers', () => import('./pages/games/checkers/Checkers.jsx')),
  game('chess', 'Chess', () => import('./pages/games/chess/Chess.jsx')),
  game('word', 'Fearne Five', () => import('./pages/games/word/WordPuzzle.jsx')),
  game('quiz', 'Family Quiz', () => import('./pages/games/quiz/Quiz.jsx')),
  game('pairs', 'Pairs', () => import('./pages/games/pairs/Pairs.jsx')),
  game('island-explorers', 'Island Explorers', () => import('./pages/games/island-explorers/IslandExplorers.jsx')),
  game('colour-clash', 'Colour Clash', () => import('./pages/games/colour-clash/ColourClash.jsx')),
  game('dice', 'Family Dice', () => import('./pages/games/dice/Dice.jsx')),
  game('sketch', 'Sketch and Guess', () => import('./pages/games/sketch/Sketch.jsx')),
  game('wobbly-towers', 'Wobbly Towers', () => import('./pages/games/wobbly-towers/WobblyTowers.jsx'), { fill: true }),
  game('snake', 'Snake', () => import('./pages/games/snake/Snake.jsx'), { fill: true }),
  game('car-dodge', 'Car Dodge', () => import('./pages/games/car-dodge/CarDodge.jsx'), { fill: true }),
  game('pong', 'Pong', () => import('./pages/games/pong/Pong.jsx'), { fill: true }),
  game('frogger', 'Frogger', () => import('./pages/games/frogger/Frogger.jsx'), { fill: true }),
  game('gem-clash', 'Gem Clash', () => import('./pages/games/gem-clash/GemClash.jsx'), { fill: true }),
  game('gravity-well', 'Gravity Well', () => import('./pages/games/gravity-well/GravityWell.jsx'), { fill: true }),
  game('iq-puzzler', 'IQ Puzzler Pro', () => import('./pages/games/iq-puzzler/IQPuzzler.jsx'), { fill: true }),
]

const byPath = new Map(ROUTES.map((r) => [r.path, r]))

// The entry for an address, with /lists/shopping etc. taking their title
// from LIST_KINDS. Undefined for a page that doesn't exist.
export function routeFor(pathname) {
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname
  const kind = path.match(/^\/lists\/([^/]+)$/)?.[1]
  if (kind) return LIST_KINDS[kind] && { ...byPath.get('/lists/:kind'), title: LIST_KINDS[kind].title }
  return byPath.get(path)
}
