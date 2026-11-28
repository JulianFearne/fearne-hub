// src/pages/games/GamesHub.jsx
// Landing page for the games section. New games slot in by adding an entry to
// GAMES below and a route. `live: false` renders a "coming soon" card so the
// roadmap is visible without needing a route yet. An entry with `href` instead
// of `to` is a static page outside the React app (e.g. CARVE's Godot web build in
// public/carve/, Marginalia's build in public/idle/, or Wayhaven's in
// public/wayhaven/, Emberdelve's in public/emberdelve/), so it
// gets a plain link and a full page load.
//
// The list is sorted and grouped alphabetically at render time (source order
// above doesn't matter), with a search box and an A-Z index rail down the
// side, contacts-app style, for jumping straight to a letter.
//
// Opening a game and coming back (header back arrow, the game's own
// "← Games" link or the phone's back button) returns to the same spot in the
// list, search included: both are kept in sessionStorage while you're away.

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import Card, { CardTitle, CardMeta } from '../../components/ds/Card.jsx';
import Icon from '../../components/ds/Icon.jsx';
import Badge from '../../components/ds/Badge.jsx';
import SearchField from '../../components/ds/SearchField.jsx';
import { SCORE_GAMES } from './lib/scoreBoards';

const GAMES = [
  {
    key: 'connect-four',
    title: 'Connect Four',
    blurb: 'Drop discs, get four in a row. Beat the computer or a family member.',
    icon: 'grid-3x3',
    to: '/games/connect-four',
    tags: ['1 player, offline', '2 players, offline', '2 players, online'],
    live: true,
  },
  {
    key: 'sudoku',
    title: 'Sudoku',
    blurb: 'Number logic with easy, medium and hard puzzles.',
    icon: 'hash',
    to: '/games/sudoku',
    tags: ['1 player, offline'],
    live: true,
  },
  {
    key: 'hangman',
    title: 'Hangman',
    blurb: 'Guess the word one letter at a time. Themed word lists.',
    icon: 'type',
    to: '/games/hangman',
    tags: ['1 player, offline'],
    live: true,
  },
  {
    key: 'freecell',
    title: 'Freecell',
    blurb: 'The thinking-person’s solitaire. Almost always solvable.',
    icon: 'layers',
    to: '/games/freecell',
    tags: ['1 player, offline'],
    live: true,
  },
  {
    key: 'categories',
    title: 'Categories',
    blurb: 'Animal, place, thing and more — race the alphabet together.',
    icon: 'users',
    to: '/games/animal-place-thing',
    tags: ['Multiplayer, online'],
    live: true,
  },
  {
    key: 'go-fish',
    title: 'Go Fish',
    blurb: 'Collect sets by asking other players for cards.',
    icon: 'fish',
    to: '/games/go-fish',
    tags: ['1 player, offline', 'Multiplayer, online'],
    live: true,
  },
  {
    key: 'tic-tac-toe',
    title: 'Tic Tac Toe',
    blurb: 'Noughts and crosses. Play a sibling or take on the computer.',
    icon: 'grid-2x2',
    to: '/games/tic-tac-toe',
    tags: ['2 players, offline', '1 player, offline'],
    live: true,
  },
  {
    key: 'pictionary',
    title: 'Pictionary',
    blurb: 'Word generator for drawing or acting games, with categories and a timer.',
    icon: 'pencil',
    to: '/games/pictionary',
    tags: ['Pass and play, offline'],
    live: true,
  },
  {
    key: 'snakes-and-ladders',
    title: 'Snakes and Ladders',
    blurb: 'Race to the top of the board. Play the computer, pass the phone, or online.',
    icon: 'dice-5',
    to: '/games/snakes-and-ladders',
    tags: ['1 player, offline', '2-4 players, offline', '2-4 players, online'],
    live: true,
  },
  {
    key: 'battleship',
    title: 'Battleship',
    blurb: 'Call your shots and sink the enemy fleet. Take on the computer, pass the phone, or send a link to play online.',
    icon: 'anchor',
    to: '/games/battleship',
    tags: ['1 player, offline', '2 players, offline', '2 players, online'],
    live: true,
  },
  {
    key: 'ludo',
    title: 'Ludo',
    blurb: 'Roll a six to leave home, race round the board, send rivals back. Play the computer, pass the phone, or online.',
    icon: 'dice-6',
    to: '/games/ludo',
    tags: ['1 player, offline', '2-4 players, offline', '2-4 players, online'],
    live: true,
  },
  {
    key: 'bingo',
    title: 'Bingo',
    blurb: 'One phone calls the numbers, everyone else marks their card on their own phone or the caller’s.',
    icon: 'ticket',
    to: '/games/bingo',
    tags: ['1-6 cards, offline'],
    live: true,
  },
  {
    key: 'wobbly-towers',
    title: 'Wobbly Towers',
    blurb: 'Stack falling blocks into a tower that really wobbles. Race family online and throw power-ups at the leader.',
    icon: 'castle',
    to: '/games/wobbly-towers',
    tags: ['1 player, offline', '2-4 players, online'],
    live: true,
  },
  {
    key: 'snake',
    title: 'Snake',
    blurb: 'Eat the fruit, grow longer, don’t bite your tail. Kids, Classic, Maze and Fruit rush modes.',
    icon: 'worm',
    to: '/games/snake',
    tags: ['1 player, offline'],
    live: true,
  },
  {
    key: 'car-dodge',
    title: 'Car Dodge',
    blurb: 'Weave through the traffic and grab the coins. Easy mode has three lives for little drivers; Hard is for the brave.',
    icon: 'car-front',
    to: '/games/car-dodge',
    tags: ['1 player, offline'],
    live: true,
  },
  {
    key: 'pong',
    title: 'Pong',
    blurb: 'The original bat and ball. Play the computer, a friend on the same phone, or rally against the wall.',
    icon: 'volleyball',
    to: '/games/pong',
    tags: ['1 player, offline', '2 players, offline'],
    live: true,
  },
  {
    key: 'frogger',
    title: 'Frogger',
    blurb: 'Hop across the road and the river to get every frog home. Easy mode has no timer.',
    icon: 'turtle',
    to: '/games/frogger',
    tags: ['1 player, offline'],
    live: true,
  },
  {
    key: 'checkers',
    title: 'Checkers',
    blurb: 'Draughts: jump your way across the board and get crowned. Play the computer, a friend on the same phone, or online.',
    icon: 'circle-dot',
    to: '/games/checkers',
    tags: ['1 player, offline', '2 players, offline', '2 players, online'],
    live: true,
  },
  {
    key: 'gem-clash',
    title: 'Gem Clash',
    blurb: 'Falling gems in the style of Swordfight: smash colours with breakers and bury your rivals in junk. Play the computer or 2-4 online. Easy mode for little ones.',
    icon: 'gem',
    to: '/games/gem-clash',
    tags: ['1 player, offline', '2-4 players, online'],
    live: true,
  },
  {
    key: 'iq-puzzler',
    title: 'IQ Puzzler Pro',
    blurb: 'Fit the coloured pieces into the board. 120 challenges in five levels, from three pieces for little ones to a completely empty board.',
    icon: 'puzzle',
    to: '/games/iq-puzzler',
    tags: ['1 player, offline'],
    live: true,
  },
  {
    key: 'emberdelve',
    title: 'Emberdelve',
    blurb: 'Julian’s 3D roguelike for one thumb. Guide a little candle down through a dark keep, take a new power after every room, pick your door and face a different boss in each zone. One life a run, but every delve earns wax for lasting upgrades.',
    icon: 'flame',
    href: '/emberdelve/',
    tags: ['1 player'],
    live: true,
  },
  {
    key: 'gravity-well',
    title: 'Gravity Well',
    blurb: 'Fly a wireframe fighter through the pull of the stars, land on planets to claim them and drive up to three rival empires out of the sector. Rockets, homing missiles, and a Brake button in Easy mode.',
    icon: 'orbit',
    to: '/games/gravity-well',
    tags: ['1 player, offline'],
    live: true,
  },
  {
    key: 'chess',
    title: 'Chess',
    blurb: 'The real thing, with every rule. Play the computer (with undo), a friend on the same phone, or online.',
    icon: 'crown',
    to: '/games/chess',
    tags: ['1 player, offline', '2 players, offline', '2 players, online'],
    live: true,
  },
  {
    key: 'carve',
    title: 'CARVE',
    blurb: 'Julian’s monster-hunting deckbuilder, in testing. Turn the phone sideways.',
    icon: 'swords',
    href: '/carve/',
    tags: ['1 player', 'Work in progress'],
    live: true,
  },
  {
    key: 'marginalia',
    title: 'Marginalia',
    blurb: 'Julian’s idle game: a snail knight crawls the margins of a medieval manuscript, scribing ever better gear to free the letters. In testing.',
    icon: 'notebook-pen',
    href: '/idle/',
    tags: ['1 player', 'Work in progress'],
    live: true,
  },
  {
    key: 'wayhaven',
    title: 'Wayhaven',
    blurb: 'Julian’s idle skilling game: watch your hero chop, mine, fish and fight, then carry the haul home. Early grey-box build: gather and find rare treasures, spar with bramble boars and mossback bears for keepsakes and coins, trade in the village and mend the bridge to open the east bank.',
    icon: 'castle',
    href: '/wayhaven/',
    tags: ['1 player', 'Work in progress'],
    live: true,
  },
];

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('');
const SCROLL_KEY = 'fh-games-scroll';
const QUERY_KEY = 'fh-games-query';

function readSession(key) {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeSession(key, value) {
  try {
    sessionStorage.setItem(key, value);
  } catch {
    // Storage blocked: the list just opens at the top.
  }
}

function normalize(s) {
  return s.toLowerCase();
}

function groupLetter(title) {
  const ch = title[0].toUpperCase();
  return ch >= 'A' && ch <= 'Z' ? ch : '#';
}

function GameCard({ game }) {
  const link = !game.live ? {} : game.href ? { href: game.href } : { as: Link, to: game.to };
  return (
    <Card as={game.live ? undefined : 'div'} {...link} tile>
      <span className="fh-recipes__mark">
        <Icon name={game.icon} size={18} />
      </span>
      <div>
        <CardTitle>{game.title}</CardTitle>
        <CardMeta>{game.blurb}</CardMeta>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--sp-3)', marginTop: 'var(--sp-4)' }}>
          {game.tags.map((t) => (
            <Badge key={t}>{t}</Badge>
          ))}
          {SCORE_GAMES[game.key] && <Badge tone="success">High scores</Badge>}
          {!game.live && <Badge tone="warning">Coming soon</Badge>}
        </div>
      </div>
    </Card>
  );
}

export default function GamesHub() {
  const [query, setQuery] = useState(() => readSession(QUERY_KEY) ?? '');
  const trimmed = query.trim();

  useEffect(() => writeSession(QUERY_KEY, query), [query]);

  // Back to where you were in the list. Layout effect so it lands before the
  // first paint instead of flashing the top of the list.
  useLayoutEffect(() => {
    const y = Number(readSession(SCROLL_KEY)) || 0;
    if (y > 0) window.scrollTo(0, y);
  }, []);

  // Remember the position as you scroll, and open each game at its top
  // rather than wherever the list was scrolled to.
  useEffect(() => {
    function onScroll() {
      writeSession(SCROLL_KEY, String(Math.round(window.scrollY)));
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.scrollTo(0, 0);
    };
  }, []);

  const sortedGames = useMemo(
    () => [...GAMES].sort((a, b) => a.title.localeCompare(b.title)),
    [],
  );

  const filteredGames = useMemo(() => {
    if (!trimmed) return sortedGames;
    const q = normalize(trimmed);
    return sortedGames.filter(
      (g) =>
        normalize(g.title).includes(q) ||
        normalize(g.blurb).includes(q) ||
        g.tags.some((t) => normalize(t).includes(q)) ||
        (SCORE_GAMES[g.key] && 'high scores'.includes(q)),
    );
  }, [sortedGames, trimmed]);

  const groups = useMemo(() => {
    const map = new Map();
    for (const g of filteredGames) {
      const letter = groupLetter(g.title);
      if (!map.has(letter)) map.set(letter, []);
      map.get(letter).push(g);
    }
    return map;
  }, [filteredGames]);

  const showIndex = !trimmed;

  const railRef = useRef(null);
  const draggingRef = useRef(false);
  const lastLetterRef = useRef(null);
  const [activeLetter, setActiveLetter] = useState(null);

  function jumpTo(letter) {
    let target = letter;
    if (!groups.has(target)) {
      const idx = ALPHABET.indexOf(letter);
      let found = null;
      for (let i = idx; i < ALPHABET.length && found === null; i++) {
        if (groups.has(ALPHABET[i])) found = ALPHABET[i];
      }
      if (found === null) {
        for (let i = idx; i >= 0 && found === null; i--) {
          if (groups.has(ALPHABET[i])) found = ALPHABET[i];
        }
      }
      target = found;
    }
    if (!target) return;
    document.getElementById(`fh-games-letter-${target}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function letterFromPointer(clientY) {
    const rail = railRef.current;
    if (!rail) return null;
    const rect = rail.getBoundingClientRect();
    const ratio = (clientY - rect.top) / rect.height;
    const clamped = Math.min(Math.max(ratio, 0), 0.999);
    return ALPHABET[Math.floor(clamped * ALPHABET.length)];
  }

  function handlePointerMove(e) {
    if (!draggingRef.current) return;
    const letter = letterFromPointer(e.clientY);
    if (!letter || letter === lastLetterRef.current) return;
    lastLetterRef.current = letter;
    setActiveLetter(letter);
    jumpTo(letter);
    if (navigator.vibrate) navigator.vibrate(5);
  }

  function handlePointerDown(e) {
    draggingRef.current = true;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    handlePointerMove(e);
  }

  function endDrag() {
    draggingRef.current = false;
    lastLetterRef.current = null;
    setActiveLetter(null);
  }

  return (
    <div className="fh-games">
      <p className="fh-home__sub" style={{ marginBottom: 'var(--sp-6)' }}>
        Pick something to play. The offline ones work in the car with no signal.
      </p>

      <Card as={Link} to="/games/scores" tile className="fh-games__scores">
        <span className="fh-recipes__mark">
          <Icon name="trophy" size={18} />
        </span>
        <div>
          <CardTitle>Family high scores</CardTitle>
          <CardMeta>Who’s top at Snake, Sudoku, Wobbly Towers and the rest.</CardMeta>
        </div>
      </Card>

      <div className="fh-games__search">
        <SearchField value={query} onChange={setQuery} placeholder="Search games" />
      </div>

      {filteredGames.length === 0 ? (
        <p className="fh-games__empty">No games match "{trimmed}".</p>
      ) : (
        <div className="fh-games__list">
          {[...groups.entries()].map(([letter, games]) => (
            <section key={letter} id={`fh-games-letter-${letter}`} className="fh-games__group">
              <h2 className="fh-games__group-title">{letter}</h2>
              <div className="fh-recipes__grid">
                {games.map((g) => (
                  <GameCard key={g.key} game={g} />
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {showIndex && (
        <>
          <div
            ref={railRef}
            className="fh-games__index"
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={endDrag}
            onPointerCancel={endDrag}
          >
            {ALPHABET.map((letter) => (
              <button
                key={letter}
                type="button"
                tabIndex={-1}
                className={`fh-games__index-letter ${groups.has(letter) ? 'has-games' : ''} ${activeLetter === letter ? 'active' : ''}`}
                onClick={() => jumpTo(letter)}
              >
                {letter}
              </button>
            ))}
          </div>
          {activeLetter && <div className="fh-games__index-bubble">{activeLetter}</div>}
        </>
      )}
    </div>
  );
}
