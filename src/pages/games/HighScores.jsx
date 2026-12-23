// src/pages/games/HighScores.jsx
// Every family high-score board in one place (/games/scores). Pick a game,
// then one of its boards; the table is the same one each game shows on its
// own start and results screens. The boards are listed in
// lib/scoreBoards.js. ?game=snake opens straight on a game.

import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext.jsx'
import { SCORE_GAMES } from './lib/scoreBoards'
import { useHighScores } from './lib/scores'
import Leaderboard from './lib/Leaderboard'
import { fetchMonthWins } from './online/sessions'
import './lib/game.css'
import './lib/leaderboard.css'

const GAME_KEYS = Object.keys(SCORE_GAMES)

function Board({ game, board }) {
  const scores = useHighScores(game, board)
  return <Leaderboard scores={scores} title={`Family top 10 · ${SCORE_GAMES[game].boards[board].label}`} />
}

// Online wins since the 1st, so everyone starts level each month.
function MonthTable() {
  const { user } = useAuth()
  const [rows, setRows] = useState(null)
  useEffect(() => {
    fetchMonthWins()
      .then(setRows)
      .catch(() => {})
  }, [])
  if (!rows?.length) return null
  return (
    <section className="lb-month">
      <p className="gm-title">{new Date().toLocaleDateString('en-GB', { month: 'long' })}'s online wins</p>
      <ul className="gm-standings">
        {rows.map((r, i) => (
          <li key={r.userId} className={r.userId === user?.id ? 'is-me' : ''}>
            <span>{i === 0 ? '👑' : i + 1}</span>
            <span>{r.name}</span>
            <span>{r.wins}</span>
          </li>
        ))}
      </ul>
    </section>
  )
}

export default function HighScores() {
  const [params, setParams] = useSearchParams()
  const game = SCORE_GAMES[params.get('game')] ? params.get('game') : GAME_KEYS[0]
  const boards = Object.keys(SCORE_GAMES[game].boards)
  const [boardByGame, setBoardByGame] = useState({})
  const board = boardByGame[game] ?? boards[0]

  return (
    <div className="lb-page">
      <MonthTable />
      <p className="lb-page-sub">The best score each person has got, game by game.</p>
      <div className="lb-page-games" role="group" aria-label="Game">
        {GAME_KEYS.map((key) => (
          <button
            key={key}
            className={`lb-page-chip ${key === game ? 'active' : ''}`}
            onClick={() => setParams({ game: key }, { replace: true })}
          >
            {SCORE_GAMES[key].title}
          </button>
        ))}
      </div>
      {boards.length > 1 && (
        <div className="lb-page-boards" role="group" aria-label="Board">
          {boards.map((key) => (
            <button
              key={key}
              className={`lb-page-chip small ${key === board ? 'active' : ''}`}
              onClick={() => setBoardByGame((b) => ({ ...b, [game]: key }))}
            >
              {SCORE_GAMES[game].boards[key].label}
            </button>
          ))}
        </div>
      )}
      <div className="lb-page-table">
        <Board key={`${game}-${board}`} game={game} board={board} />
      </div>
      {SCORE_GAMES[game].href ? (
        <a className="lb-page-play" href={SCORE_GAMES[game].href}>
          Play {SCORE_GAMES[game].title} →
        </a>
      ) : (
        <Link className="lb-page-play" to={SCORE_GAMES[game].to}>
          Play {SCORE_GAMES[game].title} →
        </Link>
      )}
    </div>
  )
}
