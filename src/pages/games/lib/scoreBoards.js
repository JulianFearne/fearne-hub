// src/pages/games/lib/scoreBoards.js
// Every family high-score board in one place. A game's scores are stored in
// the shared game_scores table (_reference/game-scores-schema.sql) under
// `game` + `board`, and this registry says how to rank and show them:
//
//   order   'high' (bigger is better) or 'low' (smaller is better, e.g. a
//           time or a number of moves)
//   format  score => text for the table
//
// The High scores page (/games/scores) lists the games in this order.

const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`

export function formatTime(seconds) {
  const m = Math.floor(seconds / 60)
  const s = String(seconds % 60).padStart(2, '0')
  return `${m}:${s}`
}

const points = (n) => plural(n, 'point')

// Emberdelve's daily delve has one board per day (daily-YYYY-MM-DD, by the
// player's local date), so the High scores page shows today's.
// And its weekly challenge has one board per ISO week (weekly-2026-W51),
// worked out exactly as the game does, so the challenge turns over on Mondays.
function weekKey(date = new Date()) {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
  const day = d.getUTCDay() || 7
  d.setUTCDate(d.getUTCDate() + 4 - day)
  const start = new Date(Date.UTC(d.getUTCFullYear(), 0, 1))
  const n = Math.ceil(((d - start) / 86400000 + 1) / 7)
  return `weekly-${d.getUTCFullYear()}-W${String(n).padStart(2, '0')}`
}

function todayKey() {
  const d = new Date()
  const two = (n) => String(n).padStart(2, '0')
  return `daily-${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`
}

export const SCORE_GAMES = {
  word: {
    title: 'Fearne Five',
    to: '/games/word',
    boards: {
      [todayKey()]: { label: "Today's word", order: 'low', format: (n) => plural(n, 'guess', 'guesses') },
    },
  },
  dice: {
    title: 'Family Dice',
    to: '/games/dice',
    boards: {
      solo: { label: 'On your own', order: 'high', format: points },
    },
  },
  pairs: {
    title: 'Pairs',
    to: '/games/pairs',
    boards: {
      little: { label: 'Little', order: 'low', format: (n) => plural(n, 'go', 'goes') },
      middle: { label: 'Middle', order: 'low', format: (n) => plural(n, 'go', 'goes') },
      big: { label: 'Big', order: 'low', format: (n) => plural(n, 'go', 'goes') },
    },
  },
  snake: {
    title: 'Snake',
    to: '/games/snake',
    boards: {
      kids: { label: 'Kids', order: 'high', format: (n) => plural(n, 'fruit', 'fruit') },
      classic: { label: 'Classic', order: 'high', format: (n) => plural(n, 'fruit', 'fruit') },
      maze: { label: 'Maze', order: 'high', format: (n) => plural(n, 'fruit', 'fruit') },
      rush: { label: 'Fruit rush', order: 'high', format: (n) => plural(n, 'fruit', 'fruit') },
    },
  },
  'car-dodge': {
    title: 'Car Dodge',
    to: '/games/car-dodge',
    boards: {
      easy: { label: 'Easy', order: 'high', format: points },
      normal: { label: 'Normal', order: 'high', format: points },
      hard: { label: 'Hard', order: 'high', format: points },
    },
  },
  frogger: {
    title: 'Frogger',
    to: '/games/frogger',
    boards: {
      easy: { label: 'Easy', order: 'high', format: points },
      classic: { label: 'Classic', order: 'high', format: points },
    },
  },
  'gem-clash': {
    title: 'Gem Clash',
    to: '/games/gem-clash',
    boards: {
      easy: { label: 'Easy', order: 'high', format: points },
      solo: { label: 'Solo', order: 'high', format: points },
    },
  },
  'iq-puzzler': {
    title: 'IQ Puzzler Pro',
    to: '/games/iq-puzzler',
    boards: {
      starter: { label: 'Starter', order: 'low', format: formatTime },
      junior: { label: 'Junior', order: 'low', format: formatTime },
      expert: { label: 'Expert', order: 'low', format: formatTime },
      master: { label: 'Master', order: 'low', format: formatTime },
      wizard: { label: 'Wizard', order: 'low', format: formatTime },
    },
  },
  // Emberdelve lives in its own repo and is served from public/emberdelve/
  // (`href`, a full page load); its board ids must match that repo's
  // src/lib/scoreBoards.js. `endless` holds runs carried on past room 20;
  // `quick` holds the 10-room quick delve; the daily board changes each day.
  emberdelve: {
    title: 'Emberdelve',
    href: '/emberdelve/',
    boards: {
      run: { label: 'Best delve', order: 'high', format: points },
      endless: { label: 'Endless delve', order: 'high', format: points },
      quick: { label: 'Quick delve', order: 'high', format: points },
      [todayKey()]: { label: "Today's delve", order: 'high', format: points },
      [weekKey()]: { label: "This week's challenge", order: 'high', format: points },
      // Total stars across the realms' levels.
      stars: { label: 'Realm stars', order: 'high', format: (n) => plural(n, 'star') },
      // Last Light: seconds the candle stayed lit.
      survival: { label: 'Last Light', order: 'high', format: (n) => `${Math.floor(n / 60)}m ${String(n % 60).padStart(2, '0')}s` },
    },
  },
  'gravity-well': {
    title: 'Gravity Well',
    to: '/games/gravity-well',
    boards: {
      'easy-1': { label: 'Easy, 1 rival', order: 'low', format: formatTime },
      'easy-2': { label: 'Easy, 2 rivals', order: 'low', format: formatTime },
      'easy-3': { label: 'Easy, 3 rivals', order: 'low', format: formatTime },
      'normal-1': { label: 'Normal, 1 rival', order: 'low', format: formatTime },
      'normal-2': { label: 'Normal, 2 rivals', order: 'low', format: formatTime },
      'normal-3': { label: 'Normal, 3 rivals', order: 'low', format: formatTime },
    },
  },
  pong: {
    title: 'Pong',
    to: '/games/pong',
    boards: {
      wall: { label: 'Wall rally', order: 'high', format: (n) => plural(n, 'hit') },
    },
  },
  'wobbly-towers': {
    title: 'Wobbly Towers',
    to: '/games/wobbly-towers',
    boards: {
      classic: { label: 'Classic', order: 'high', format: (n) => plural(n, 'block') },
      powerups: { label: 'Power-ups', order: 'high', format: (n) => plural(n, 'block') },
    },
  },
  sudoku: {
    title: 'Sudoku',
    to: '/games/sudoku',
    boards: {
      easy: { label: 'Easy', order: 'low', format: formatTime },
      medium: { label: 'Medium', order: 'low', format: formatTime },
      hard: { label: 'Hard', order: 'low', format: formatTime },
    },
  },
  freecell: {
    title: 'Freecell',
    to: '/games/freecell',
    boards: {
      moves: { label: 'Fewest moves', order: 'low', format: (n) => plural(n, 'move') },
    },
  },
  hangman: {
    title: 'Hangman',
    to: '/games/hangman',
    boards: {
      streak: { label: 'Best streak', order: 'high', format: (n) => `${plural(n, 'word')} in a row` },
    },
  },
  battleship: {
    title: 'Battleship',
    to: '/games/battleship',
    boards: {
      easy: { label: 'Easy', order: 'low', format: (n) => plural(n, 'shot') },
      medium: { label: 'Medium', order: 'low', format: (n) => plural(n, 'shot') },
      hard: { label: 'Hard', order: 'low', format: (n) => plural(n, 'shot') },
    },
  },
  checkers: {
    title: 'Checkers',
    to: '/games/checkers',
    boards: {
      easy: { label: 'Easy', order: 'low', format: (n) => plural(n, 'move') },
      medium: { label: 'Medium', order: 'low', format: (n) => plural(n, 'move') },
      hard: { label: 'Hard', order: 'low', format: (n) => plural(n, 'move') },
    },
  },
  chess: {
    title: 'Chess',
    to: '/games/chess',
    boards: {
      easy: { label: 'Easy', order: 'low', format: (n) => plural(n, 'move') },
      medium: { label: 'Medium', order: 'low', format: (n) => plural(n, 'move') },
      hard: { label: 'Hard', order: 'low', format: (n) => plural(n, 'move') },
    },
  },
  'connect-four': {
    title: 'Connect Four',
    to: '/games/connect-four',
    boards: {
      easy: { label: 'Easy', order: 'low', format: (n) => plural(n, 'disc') },
      medium: { label: 'Medium', order: 'low', format: (n) => plural(n, 'disc') },
      hard: { label: 'Hard', order: 'low', format: (n) => plural(n, 'disc') },
    },
  },
}

export function boardInfo(game, board) {
  // Older daily boards, e.g. a score sent while offline and saved later.
  if (game === 'emberdelve' && board?.startsWith('daily-')) return { label: "Today's delve", order: 'high', format: points }
  if (game === 'emberdelve' && board?.startsWith('weekly-')) return { label: "This week's challenge", order: 'high', format: points }
  if (game === 'word') return { label: 'Word of the day', order: 'low', format: (n) => plural(n, 'guess', 'guesses') }
  return SCORE_GAMES[game]?.boards[board] ?? { label: board, order: 'high', format: String }
}

// True when score a beats score b on this board.
export function beats(info, a, b) {
  return info.order === 'low' ? a < b : a > b
}
