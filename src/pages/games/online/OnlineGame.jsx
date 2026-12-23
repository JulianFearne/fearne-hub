// The screens every online game shares: start or join, your unfinished games,
// and the waiting room. Once the game is on it shows the children.
//
//   intro    a line under the title on the start screen
//   waiting  replaces the waiting room's player list and start button
//   options  extra choices in the waiting room (given online.isHost)

import { useEffect, useState } from 'react'
import { fetchFamilyMembers } from '../../choresData'
import { displayName } from '../../accountData'
import Button from '../../../components/ds/Button.jsx'
import Icon from '../../../components/ds/Icon.jsx'
import MyGames, { useMyGames } from './MyGames'
import '../lib/game.css'

export default function OnlineGame({ online, intro, waiting, options, children }) {
  const { session, outdated, title, leave } = online
  if (!session) return <Menu online={online} intro={intro} />
  if (outdated) {
    return (
      <div className="gm-panel">
        <p className="gm-note">This game was made on a newer version of {title}. Refresh the page, then rejoin.</p>
        <Button variant="quiet" onClick={leave}>
          Back
        </Button>
      </div>
    )
  }
  if (session.status === 'waiting') {
    return waiting ? waiting() : <WaitingRoom online={online} options={options} />
  }
  return children()
}

function Menu({ online, intro }) {
  const { game, title, myName, busy, error, create, joinByCode, open, userId } = online
  const [code, setCode] = useState('')
  const { games } = useMyGames(userId, online.key)
  const players = game.min === game.max ? `${game.min} players` : `${game.min} to ${game.max} players`

  return (
    <div className="gm-panel gm-lobby">
      <p className="gm-title">Play {title} online</p>
      <p className="gm-note">{intro ?? `${players}, each on their own phone.`}</p>
      {games.length > 0 && <MyGames games={games} onOpen={(g) => open(g.session.id)} />}
      <p className="gm-note">
        Playing as <strong>{myName}</strong>
      </p>
      <Button variant="primary" block disabled={busy} onClick={() => create()}>
        Start a new game
      </Button>
      <p className="gm-or">or join with a code</p>
      <form
        className="gm-join"
        onSubmit={(e) => {
          e.preventDefault()
          joinByCode(code)
        }}
      >
        <input
          className="gm-code"
          value={code}
          maxLength={4}
          placeholder="CODE"
          aria-label="Game code"
          autoCapitalize="characters"
          autoComplete="off"
          onChange={(e) => setCode(e.target.value.toUpperCase())}
        />
        <Button type="submit" variant="quiet" disabled={busy}>
          Join
        </Button>
      </form>
      {busy && <p className="gm-note">Connecting…</p>}
      {error && (
        <p className="gm-error" role="alert">
          {error}
        </p>
      )}
    </div>
  )
}

// The code, a link to share, and a nudge to anyone in the family.
export function Invite({ online }) {
  const { session, title, inviteUrl, invite, players, userId } = online
  const [copied, setCopied] = useState(false)
  const [family, setFamily] = useState([])
  const [asked, setAsked] = useState([])

  useEffect(() => {
    fetchFamilyMembers()
      .then(setFamily)
      .catch(() => {})
  }, [])

  async function share() {
    if (navigator.share) {
      try {
        await navigator.share({ title, text: `Join my ${title} game, code ${session.code}`, url: inviteUrl })
        return
      } catch (err) {
        if (err?.name === 'AbortError') return
      }
    }
    try {
      await navigator.clipboard.writeText(inviteUrl)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // Can't copy here, but the code is on screen.
    }
  }

  const absent = family.filter((m) => m.id !== userId && !players.some((p) => p.user_id === m.id))

  return (
    <>
      <p className="gm-note">Share this code</p>
      <p className="gm-bigcode">{session.code}</p>
      <Button variant="primary" block icon="share-2" onClick={share}>
        {copied ? 'Link copied!' : 'Share invite link'}
      </Button>
      {absent.length > 0 && (
        <div className="gm-ask">
          <p className="gm-note">Or ask someone (if they have notifications on)</p>
          <div className="gm-chips">
            {absent.map((m) => (
              <button
                key={m.id}
                className="fh-chip"
                disabled={asked.includes(m.id)}
                onClick={() => {
                  invite(m.id)
                  setAsked((prev) => [...prev, m.id])
                }}
              >
                <Icon name={asked.includes(m.id) ? 'check' : 'bell'} size={14} />
                {displayName(m)}
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  )
}

function WaitingRoom({ online, options }) {
  const { game, session, players, isHost, userId, busy, error, start, finish, leave } = online
  const two = game.max === 2

  async function goBack() {
    if (isHost) await finish(null)
    leave()
  }

  return (
    <div className="gm-panel gm-lobby">
      <Invite online={online} />
      <div className="gm-players">
        {players.map((p) => (
          <span key={p.user_id} className="fh-badge">
            {p.display_name}
            {p.user_id === userId ? ' (you)' : ''}
            {p.user_id === session.host_id ? ', host' : ''}
          </span>
        ))}
      </div>
      {!two && (
        <p className="gm-note">
          {players.length} of up to {game.max} players
        </p>
      )}
      {options}
      {two && <p className="gm-note">The game starts as soon as someone joins.</p>}
      {!two && isHost && (
        <Button variant="secondary" block onClick={start} disabled={busy || players.length < game.min}>
          {players.length < game.min ? `Waiting for at least ${game.min} players…` : `Start with ${players.length} players`}
        </Button>
      )}
      {!two && !isHost && <p className="gm-note">Waiting for the host to start…</p>}
      {error && (
        <p className="gm-error" role="alert">
          {error}
        </p>
      )}
      <Button variant="ghost" onClick={goBack}>
        {isHost ? 'Cancel game' : 'Leave'}
      </Button>
    </div>
  )
}

// The buttons under a board: rematch when it's over, otherwise leave (the
// game stays in "Your games") and give up.
export function OnlineActions({ online, over, giveUp }) {
  const { busy, error, rematch, rematchId, leave } = online
  return (
    <>
      <div className="gm-actions">
        {over && (
          <Button variant="primary" disabled={busy} onClick={() => rematch()}>
            {rematchId ? 'Join the rematch' : 'Rematch'}
          </Button>
        )}
        <Button variant="quiet" onClick={leave}>
          {over ? 'Leave' : 'Back to my games'}
        </Button>
        {!over && giveUp && (
          <Button variant="ghost" onClick={giveUp.onClick}>
            {giveUp.label}
          </Button>
        )}
      </div>
      {error && (
        <p className="gm-error" role="alert">
          {error}
        </p>
      )}
    </>
  )
}
