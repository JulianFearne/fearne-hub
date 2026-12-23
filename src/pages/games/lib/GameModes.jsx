// The front of a game with more than one way to play: pick one, then play it.
//
//   <GameModes className="cs" modes={MODES} rules={RULES} online="chess">
//     {(mode, link) => mode === 'online' ? <ChessOnline {...link} /> : <ChessLocal mode={mode} />}
//   </GameModes>
//
// `online` is the game's key in online/onlineGames.js. Opening an invite
// (?code=ABCD), one of your games (?game=<id>), or the page while still in an
// online game goes straight to the online mode.

import { useCallback, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import Button from '../../../components/ds/Button.jsx'
import Icon from '../../../components/ds/Icon.jsx'
import { rememberedGame } from '../online/useOnlineGame'
import './game.css'

export const COMPUTER = { key: 'computer', emoji: '🤖', title: 'Play the computer', sub: 'Works offline' }
export const PASS = { key: 'pass', emoji: '📱', title: 'Pass and play', sub: 'One phone between you, works offline' }
export const ONLINE = { key: 'online', emoji: '🌐', title: 'Play online', sub: 'Each on your own phone' }

// What the address asks of an online game, to pass on to useOnlineGame.
// `online` is true when there's something to go straight to.
export function useGameLink(key) {
  const [params, setParams] = useSearchParams()
  const [asked, setAsked] = useState(() => ({
    initialCode: (params.get('code') ?? '').toUpperCase(),
    initialGame: params.get('game') ?? '',
  }))
  const [online] = useState(() => !!(key && (asked.initialCode || asked.initialGame || rememberedGame(key))))

  // Forget the link once used, so a refresh doesn't try to join again.
  const onLinkUsed = useCallback(() => {
    setAsked({ initialCode: '', initialGame: '' })
    setParams({}, { replace: true })
  }, [setParams])

  return { link: { ...asked, onLinkUsed }, online, params }
}

export default function GameModes({ className = '', modes, rules, online: key, children }) {
  const { link, online, params } = useGameLink(key)
  const [mode, setMode] = useState(() => {
    if (online) return 'online'
    return modes.some((m) => m.key === params.get('mode')) ? params.get('mode') : null
  })

  const current = modes.find((m) => m.key === mode)

  return (
    <div className={`gm ${className}`}>
      {current ? (
        <>
          <div className="gm-bar">
            <span className="gm-bar__name">{current.title}</span>
            <Button variant="ghost" size="sm" onClick={() => setMode(null)}>
              Change
            </Button>
          </div>
          {children(mode, link)}
        </>
      ) : (
        <>
          <div className="gm-modes">
            {modes.map((m) => (
              <button key={m.key} className="gm-mode" onClick={() => setMode(m.key)}>
                <span className="gm-mode__emoji" aria-hidden="true">
                  {m.emoji}
                </span>
                <span>
                  <span className="gm-mode__title">{m.title}</span>
                  <span className="gm-mode__sub">{m.sub}</span>
                </span>
                <Icon name="chevron-right" size={18} className="gm-mode__go" />
              </button>
            ))}
          </div>
          {rules && <Rules lines={rules} />}
        </>
      )}
    </div>
  )
}

export function Rules({ lines }) {
  return (
    <details className="gm-rules">
      <summary>How to play</summary>
      <ul>
        {lines.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </details>
  )
}
