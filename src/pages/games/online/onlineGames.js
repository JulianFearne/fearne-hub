// Every online game in one list. useOnlineGame.js and sessions.js do all the
// work from these entries, so a new online game is one entry plus its engine.
//
//   tables    prefix of its Supabase tables: <prefix>_sessions, _players
//   log       the table of moves, and the column that numbers them
//             (left out by games that play live over broadcast)
//   seat0     the host's seat number, when it isn't 0
//   min, max  players. A game for exactly two starts as soon as someone joins;
//             the others wait for the host to press start
//   live      everyone plays at once, so there are no turns to wait for
//   concurrent  several people may add to the log at the same moment
//   read()    turns a log row into what the engine expects
//   rules     goes up when a change would replay old games differently
//   setup()   extra columns for a new session
//   turn()    the seat to play next, or null. Loads the game's engine only
//             when asked, so Home stays light
//
// Games added since December 2026 share one set of tables, play_* (schema:
// _reference/online-games-migration.sql), told apart by the `game` column.
// Their moves are free-form JSON in play_events.data.

const seed = () => Math.floor(Math.random() * 2 ** 31)
const logOf = (table, order) => ({ table, order })

const shared = (key, entry) => ({
  tables: 'play',
  only: { game: key },
  log: logOf('play_events', 'event_number'),
  setup: () => ({ seed: seed() }),
  counted: true,
  rules: 1,
  ...entry,
})

export const ONLINE_GAMES = {
  chess: {
    title: 'Chess',
    tables: 'ch',
    log: logOf('ch_moves', 'move_number'),
    min: 2,
    max: 2,
    rules: 1,
    turn: async ({ log }) => log.length % 2,
  },
  checkers: {
    title: 'Checkers',
    tables: 'ck',
    log: logOf('ck_moves', 'move_number'),
    min: 2,
    max: 2,
    rules: 1,
    turn: async ({ log }) => (await import('../checkers/engine')).deriveOnline(log).turn,
  },
  'connect-four': {
    title: 'Connect Four',
    tables: 'c4',
    log: logOf('c4_moves', 'move_number'),
    seat0: 1,
    read: (row) => ({ ...row, column: row.col }),
    unnamed: true, // c4_players has no display_name, so names come from profiles
    min: 2,
    max: 2,
    rules: 1,
    turn: async ({ log }) => (log.length % 2 ? 2 : 1),
  },
  battleship: {
    title: 'Battleship',
    tables: 'bs',
    log: logOf('bs_shots', 'shot_number'),
    seat0: 1,
    min: 2,
    max: 2,
    rules: 1,
    turn: async ({ players, log }) => {
      const unready = players.find((p) => !p.fleet)
      if (unready) return unready.seat
      const { deriveOnline } = await import('../battleship/engine')
      return deriveOnline(Object.fromEntries(players.map((p) => [p.seat, p.fleet])), log).nextSeat
    },
  },
  'go-fish': {
    title: 'Go Fish',
    tables: 'gf',
    log: logOf('gf_events', 'event_number'),
    seatless: true, // gf_events says who by user_id, not seat
    read: (row) => ({ ...row, actor_id: row.user_id }),
    noWinner: true, // gf_sessions has no winner_seat
    min: 2,
    max: 4,
    rules: 1,
    setup: () => ({ deck_seed: seed() }),
    turn: async ({ session, players, log }) => {
      const { deriveState } = await import('../go-fish/engine')
      const { currentTurnUserId } = deriveState(players, session.deck_seed, log)
      return players.find((p) => p.user_id === currentTurnUserId)?.seat ?? null
    },
  },
  ludo: {
    title: 'Ludo',
    tables: 'ludo',
    log: logOf('ludo_events', 'event_number'),
    counted: true,
    min: 2,
    max: 4,
    rules: 1,
    turn: async ({ session, players, log }) =>
      (await import('../ludo/engine')).deriveOnline(session.num_players ?? players.length, log).turn,
  },
  'snakes-and-ladders': {
    title: 'Snakes and Ladders',
    tables: 'snl',
    log: logOf('snl_rolls', 'roll_number'),
    counted: true,
    min: 2,
    max: 4,
    rules: 1,
    turn: async ({ session, players, log }) =>
      (await import('../snakes-and-ladders/engine')).deriveOnline(session.num_players ?? players.length, log).turn,
  },
  'gem-clash': {
    title: 'Gem Clash',
    tables: 'gc',
    counted: true,
    live: true,
    min: 2,
    max: 4,
    rules: 1,
    setup: () => ({ mode: 'versus', seed: seed() }),
  },
  'wobbly-towers': {
    title: 'Wobbly Towers',
    tables: 'wt',
    counted: true,
    live: true,
    min: 2,
    max: 4,
    rules: 1,
    setup: () => ({ mode: 'powerups', goal: 25, seed: seed() }),
  },
  // ---- on the shared play_* tables ----
  'colour-clash': shared('colour-clash', {
    title: 'Colour Clash',
    min: 2,
    max: 6,
    turn: async ({ session, players, log }) =>
      (await import('../colour-clash/engine')).replay(session.num_players ?? players.length, session.seed, log).turn,
  }),
  dice: shared('dice', {
    title: 'Family Dice',
    min: 2,
    max: 6,
    turn: async ({ session, players, log }) =>
      (await import('../dice/engine')).replay(session.num_players ?? players.length, log).turn,
  }),
  sketch: shared('sketch', { title: 'Sketch and Guess', live: true, concurrent: true, min: 2, max: 8 }),
  bingo: shared('bingo', { title: 'Bingo', live: true, concurrent: true, min: 2, max: 8 }),
}

export const gamePath = (key) => `/games/${key}`

export function inviteUrl(key, code) {
  return `${window.location.origin}${gamePath(key)}?code=${code}`
}
