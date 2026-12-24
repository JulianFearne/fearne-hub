// src/pages/games/GamesHub.jsx
// The games page. A new game needs a line in GAMES and a route (routes.jsx).
// `href` instead of `to` is a static build outside the React app (CARVE in
// public/carve/, Emberdelve in public/emberdelve/), opened as a full page.
//
//   ways    how it can be played: solo, same (one phone), online
//   little  good for little ones
//
// Favourites and what was played last are kept on the device. Coming back from
// a game returns to the same spot, with the same search and filter.

import { useEffect, useLayoutEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'
import { Chip, ChipRow } from '../../components/ds/Chip.jsx'
import Icon from '../../components/ds/Icon.jsx'
import IconButton from '../../components/ds/IconButton.jsx'
import SearchField from '../../components/ds/SearchField.jsx'
import { readSaved, save } from './lib/saved'
import MyGames, { useMyGames } from './online/MyGames'

const GAMES = [
  { key: 'battleship', title: 'Battleship', blurb: 'Call your shots and sink the fleet.', icon: 'anchor', to: '/games/battleship', ways: 'solo same online' },
  { key: 'bingo', title: 'Bingo', blurb: 'One phone calls, everyone marks a card.', icon: 'ticket', to: '/games/bingo', ways: 'same online', little: true },
  { key: 'car-dodge', title: 'Car Dodge', blurb: 'Weave through traffic, grab the coins.', icon: 'car-front', to: '/games/car-dodge', ways: 'solo', little: true },
  { key: 'carve', title: 'CARVE', blurb: 'Julian’s monster-hunting deckbuilder, in testing.', icon: 'swords', href: '/carve/', ways: 'solo' },
  { key: 'categories', title: 'Categories', blurb: 'Animal, place, thing: race the alphabet.', icon: 'users', to: '/games/animal-place-thing', ways: 'online' },
  { key: 'checkers', title: 'Checkers', blurb: 'Draughts: jump, capture, get crowned.', icon: 'circle-dot', to: '/games/checkers', ways: 'solo same online' },
  { key: 'chess', title: 'Chess', blurb: 'Every rule, plus checkmate puzzles.', icon: 'crown', to: '/games/chess', ways: 'solo same online' },
  { key: 'colour-clash', title: 'Colour Clash', blurb: 'Match colours and numbers, run out first.', icon: 'layers', to: '/games/colour-clash', ways: 'solo online', little: true },
  { key: 'connect-four', title: 'Connect Four', blurb: 'Get four in a row before they do.', icon: 'grid-3x3', to: '/games/connect-four', ways: 'solo same online', little: true },
  { key: 'emberdelve', title: 'Emberdelve', blurb: 'Julian’s 3D roguelike for one thumb.', icon: 'flame', href: '/emberdelve/', ways: 'solo' },
  { key: 'dice', title: 'Family Dice', blurb: 'Five dice, three rolls, thirteen boxes.', icon: 'dice-5', to: '/games/dice', ways: 'solo same online' },
  { key: 'quiz', title: 'Family Quiz', blurb: 'Pass-round questions, and write your own.', icon: 'circle-help', to: '/games/quiz', ways: 'solo same' },
  { key: 'word', title: 'Fearne Five', blurb: 'One word a day, the same for everyone.', icon: 'type', to: '/games/word', ways: 'solo' },
  { key: 'freecell', title: 'Freecell', blurb: 'The thinking person’s solitaire.', icon: 'layers', to: '/games/freecell', ways: 'solo' },
  { key: 'frogger', title: 'Frogger', blurb: 'Hop across the road and the river.', icon: 'turtle', to: '/games/frogger', ways: 'solo', little: true },
  { key: 'gem-clash', title: 'Gem Clash', blurb: 'Smash falling gems, bury your rivals.', icon: 'gem', to: '/games/gem-clash', ways: 'solo online', little: true },
  { key: 'go-fish', title: 'Go Fish', blurb: 'Ask for cards and collect the sets.', icon: 'fish', to: '/games/go-fish', ways: 'solo online', little: true },
  { key: 'gravity-well', title: 'Gravity Well', blurb: 'Fly between the stars and claim planets.', icon: 'orbit', to: '/games/gravity-well', ways: 'solo' },
  { key: 'hangman', title: 'Hangman', blurb: 'Guess the word, or set one for someone.', icon: 'type', to: '/games/hangman', ways: 'solo same' },
  { key: 'iq-puzzler', title: 'IQ Puzzler Pro', blurb: 'Fit the pieces in. 120 challenges.', icon: 'puzzle', to: '/games/iq-puzzler', ways: 'solo', little: true },
  { key: 'island-explorers', title: 'Island Explorers', blurb: 'Year 1 numbers, words and Malti, round Malta.', icon: 'map', to: '/games/island-explorers', ways: 'solo', little: true },
  { key: 'ludo', title: 'Ludo', blurb: 'Roll a six and race everyone home.', icon: 'dice-6', to: '/games/ludo', ways: 'solo same online', little: true },
  { key: 'pairs', title: 'Pairs', blurb: 'Turn over two cards and remember.', icon: 'brain', to: '/games/pairs', ways: 'solo same', little: true },
  { key: 'pictionary', title: 'Pictionary', blurb: 'Words to draw or act out, with a timer.', icon: 'pencil', to: '/games/pictionary', ways: 'same' },
  { key: 'pong', title: 'Pong', blurb: 'The original bat and ball.', icon: 'volleyball', to: '/games/pong', ways: 'solo same', little: true },
  { key: 'sketch', title: 'Sketch and Guess', blurb: 'One draws, the rest guess. Live.', icon: 'paintbrush', to: '/games/sketch', ways: 'online' },
  { key: 'snake', title: 'Snake', blurb: 'Eat the fruit, don’t bite your tail.', icon: 'worm', to: '/games/snake', ways: 'solo', little: true },
  { key: 'snakes-and-ladders', title: 'Snakes and Ladders', blurb: 'Race to the top of the board.', icon: 'dice-5', to: '/games/snakes-and-ladders', ways: 'solo same online', little: true },
  { key: 'sudoku', title: 'Sudoku', blurb: 'Number logic, with notes and hints.', icon: 'hash', to: '/games/sudoku', ways: 'solo' },
  { key: 'tic-tac-toe', title: 'Tic Tac Toe', blurb: 'Noughts and crosses, plus the Ultimate board.', icon: 'grid-2x2', to: '/games/tic-tac-toe', ways: 'solo same', little: true },
  { key: 'wobbly-towers', title: 'Wobbly Towers', blurb: 'Stack a tower that really wobbles.', icon: 'castle', to: '/games/wobbly-towers', ways: 'solo online', little: true },
]

const FILTERS = [
  { key: 'all', label: 'All', test: () => true },
  { key: 'fav', label: '★ Favourites' },
  { key: 'solo', label: 'On your own', test: (g) => g.ways.includes('solo') },
  { key: 'same', label: 'One phone', test: (g) => g.ways.includes('same') },
  { key: 'online', label: 'Online', test: (g) => g.ways.includes('online') },
  { key: 'little', label: 'Little ones', test: (g) => g.little },
]
const WAY_NAMES = { solo: 'On your own', same: 'One phone', online: 'Online' }

const FAV_KEY = 'fh-games-favourites'
const RECENT_KEY = 'fh-games-recent'
const VIEW_KEY = 'fh-games-view'
const RECENT_SHOWN = 4

function readView() {
  try {
    return JSON.parse(sessionStorage.getItem(VIEW_KEY)) ?? {}
  } catch {
    return {}
  }
}

function writeView(patch) {
  try {
    sessionStorage.setItem(VIEW_KEY, JSON.stringify({ ...readView(), ...patch }))
  } catch {
    // Storage blocked: the page just opens at the top.
  }
}

const list = (key) => readSaved(key, Array.isArray) ?? []

export default function GamesHub() {
  const { user } = useAuth()
  const { games: online } = useMyGames(user?.id)
  const [view] = useState(readView)
  const [query, setQuery] = useState(view.query ?? '')
  const [filter, setFilter] = useState(view.filter ?? 'all')
  const [favourites, setFavourites] = useState(() => list(FAV_KEY))
  const [recent] = useState(() => list(RECENT_KEY))

  useEffect(() => writeView({ query, filter }), [query, filter])

  // Back to where you were. A layout effect, so it lands before the first
  // paint instead of flashing the top of the page.
  useLayoutEffect(() => {
    if (view.y > 0) window.scrollTo(0, view.y)
  }, [view])
  useEffect(() => {
    const onScroll = () => writeView({ y: Math.round(window.scrollY) })
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.scrollTo(0, 0) // open each game at its top
    }
  }, [])

  const q = query.trim().toLowerCase()
  const shown = useMemo(() => {
    const test = filter === 'fav' ? (g) => favourites.includes(g.key) : FILTERS.find((f) => f.key === filter)?.test
    return GAMES.filter((g) => (q ? `${g.title} ${g.blurb}`.toLowerCase().includes(q) : test?.(g) ?? true))
  }, [q, filter, favourites])

  const lately = recent.map((key) => GAMES.find((g) => g.key === key)).filter(Boolean).slice(0, RECENT_SHOWN)
  const front = !q && filter === 'all'

  function toggleFavourite(key) {
    const next = favourites.includes(key) ? favourites.filter((k) => k !== key) : [...favourites, key]
    setFavourites(next)
    save(FAV_KEY, next)
  }

  const opened = (key) => save(RECENT_KEY, [key, ...list(RECENT_KEY).filter((k) => k !== key)].slice(0, 8))

  return (
    <div className="fh-games">
      <div className="fh-games__top">
        <SearchField value={query} onChange={setQuery} placeholder="Search games" />
        <Link to="/games/scores" className="fh-games__scores">
          <Icon name="trophy" size={18} /> High scores
        </Link>
      </div>

      {front && online.length > 0 && (
        <section className="fh-games__section">
          <h2>Your online games</h2>
          <MyGames games={online} />
        </section>
      )}

      {front && lately.length > 0 && (
        <section className="fh-games__section">
          <h2>Play again</h2>
          <div className="fh-games__recent">
            {lately.map((g) => (
              <GameLink key={g.key} game={g} className="fh-games__quick" onOpen={opened}>
                <span className="fh-home__mark">
                  <Icon name={g.icon} size={20} />
                </span>
                {g.title}
              </GameLink>
            ))}
          </div>
        </section>
      )}

      {!q && (
        <ChipRow>
          {FILTERS.map((f) => (
            <Chip key={f.key} active={filter === f.key} onClick={() => setFilter(f.key)}>
              {f.label}
            </Chip>
          ))}
        </ChipRow>
      )}

      {shown.length === 0 ? (
        <p className="fh-games__empty">{q ? `No games match "${query.trim()}".` : 'Tap the star on a game to keep it here.'}</p>
      ) : (
        <div className="fh-games__grid">
          {shown.map((g) => {
            const fav = favourites.includes(g.key)
            return (
              <div key={g.key} className="fh-games__card">
                <GameLink game={g} className="fh-games__link" onOpen={opened}>
                  <span className="fh-home__mark">
                    <Icon name={g.icon} size={20} />
                  </span>
                  <span>
                    <span className="fh-games__title">{g.title}</span>
                    <span className="fh-games__blurb">{g.blurb}</span>
                    <span className="fh-games__ways">
                      {g.ways
                        .split(' ')
                        .map((w) => WAY_NAMES[w])
                        .join(' · ')}
                    </span>
                  </span>
                </GameLink>
                <IconButton
                  icon="star"
                  className={`fh-games__fav ${fav ? 'is-on' : ''}`}
                  aria-pressed={fav}
                  label={fav ? `Take ${g.title} out of favourites` : `Add ${g.title} to favourites`}
                  onClick={() => toggleFavourite(g.key)}
                />
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}

function GameLink({ game, onOpen, children, ...rest }) {
  const go = game.href ? { href: game.href } : { to: game.to }
  const Tag = game.href ? 'a' : Link
  return (
    <Tag {...go} {...rest} onClick={() => onOpen(game.key)}>
      {children}
    </Tag>
  )
}
