// Your unfinished online games, for Home, the Games page and each game's
// online menu.

import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Badge from '../../../components/ds/Badge.jsx'
import Icon from '../../../components/ds/Icon.jsx'
import { gamePath } from './onlineGames'
import { fetchMyGames } from './sessions'

// One game's, or all of them when no key is given. Reloads when you come back
// to the page.
export function useMyGames(userId, key) {
  const [state, setState] = useState({ games: [], loading: true })

  const load = useCallback(async () => {
    if (!userId) return
    const games = await fetchMyGames(userId, key ? [key] : undefined).catch(() => [])
    setState({ games, loading: false })
  }, [userId, key])

  useEffect(() => {
    load()
    const wake = () => document.visibilityState === 'visible' && load()
    document.addEventListener('visibilitychange', wake)
    return () => document.removeEventListener('visibilitychange', wake)
  }, [load])

  return state
}

export default function MyGames({ games, onOpen }) {
  return (
    <div className="fh-rows">
      {games.map((g) => {
        const body = (
          <>
            <span className="fh-row__lead">
              <Icon name="gamepad-2" size={18} />
            </span>
            <span className="fh-row__body">
              <span className="fh-row__label">{g.title}</span>
              <span className="fh-row__meta">{g.waiting ? `Waiting for players, code ${g.session.code}` : `with ${g.with || 'nobody yet'}`}</span>
            </span>
            <span className="fh-row__trail">{!g.waiting && <Badge tone={g.yourTurn ? 'success' : undefined}>{g.yourTurn ? 'Your turn' : 'Their turn'}</Badge>}</span>
          </>
        )
        return onOpen ? (
          <button key={g.session.id} className="fh-row" onClick={() => onOpen(g)}>
            {body}
          </button>
        ) : (
          <Link key={g.session.id} className="fh-row" to={`${gamePath(g.key)}?game=${g.session.id}`}>
            {body}
          </Link>
        )
      })}
    </div>
  )
}
