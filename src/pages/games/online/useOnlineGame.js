// Everything an online game needs besides its rules and its board: making,
// joining and finding games, keeping every phone in step, whose turn it is,
// rematches, and nudging someone who has put their phone down.
//
//   const online = useOnlineGame('chess', { initialCode, initialGame, onLinkUsed })
//   <OnlineGame online={online}>{() => <Board ... />}</OnlineGame>
//
// `hear` is for games that also send live messages to each other's phones:
// { eventName: (payload) => ... }, sent with online.shout(eventName, payload).

import { useCallback, useEffect, useRef, useState } from 'react'
import { supabase } from '../../../supabaseClient'
import { useAuth } from '../../../context/AuthContext.jsx'
import { displayName } from '../../accountData'
import { notifyPhone } from '../../../lib/notify'
import { play } from '../../../lib/sound'
import { ONLINE_GAMES, gamePath, inviteUrl } from './onlineGames'
import * as db from './sessions'

const EMPTY = { session: null, players: [], log: [] }
const RETRY_MS = 15000

// The game this phone was last in, so a reload puts you back in it.
const storeKey = (key) => `fh-online-${key}`
function remember(key, id) {
  try {
    if (id) localStorage.setItem(storeKey(key), id)
    else localStorage.removeItem(storeKey(key))
  } catch {
    // Storage blocked: the game is still listed under "Your games".
  }
}
export function rememberedGame(key) {
  try {
    return localStorage.getItem(storeKey(key))
  } catch {
    return null
  }
}

// Numbers must be unique, so of two moves at once only the first is saved. In
// most games the loser was out of turn anyway, but in a game where everyone
// acts at the same time (concurrent) it just takes the next number.
async function saveRow(key, row) {
  const { log, concurrent } = ONLINE_GAMES[key]
  for (let tries = 0; ; tries++) {
    try {
      return await db.insertLogRow(key, row)
    } catch (error) {
      if (!concurrent || error.code !== '23505' || tries > 7) throw error
      row[log.order] += 1
    }
  }
}

export function useOnlineGame(key, { initialCode = '', initialGame = '', onLinkUsed, hear, onEnter } = {}) {
  const game = ONLINE_GAMES[key]
  const { user, profile } = useAuth()
  const userId = user?.id ?? null
  const myName = displayName(profile, user?.email)

  const [snap, setSnap] = useState(EMPTY)
  const [sessionId, setSessionId] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [offered, setOffered] = useState(null) // a rematch heard over the channel

  const idRef = useRef(null)
  const channelRef = useRef(null)
  const hereRef = useRef(new Set()) // user ids looking at this game now
  const sendingRef = useRef(false)
  const snapRef = useRef(snap)
  snapRef.current = snap
  const latest = useRef({})
  latest.current = { hear, onEnter }

  const { session, players, log } = snap
  const mySeat = players.find((p) => p.user_id === userId)?.seat ?? null

  // ---------- staying in step ----------

  const refresh = useCallback(async () => {
    const id = idRef.current
    if (!id) return
    try {
      const next = await db.fetchSnapshot(key, id)
      // A slow reply must not undo a move made since it was asked for.
      if (idRef.current !== id || sendingRef.current || !next.session) return
      // Logs only ever grow, so a shorter one is just a reply that got overtaken.
      setSnap((now) => (now.session?.id === id && next.log.length < now.log.length ? { ...next, log: now.log } : next))
    } catch {
      // No signal: the next refresh picks it up.
    }
  }, [key])

  useEffect(() => {
    if (!sessionId) return undefined
    let closed = false
    let channel = null

    function connect() {
      if (channel) supabase.removeChannel(channel)
      const { tables, log: logTable } = game
      const watch = [
        [`${tables}_sessions`, `id=eq.${sessionId}`],
        [`${tables}_players`, `session_id=eq.${sessionId}`],
        logTable && [logTable.table, `session_id=eq.${sessionId}`],
      ].filter(Boolean)

      channel = supabase.channel(`${key}-${sessionId}`, { config: { broadcast: { self: false }, presence: { key: userId } } })
      channelRef.current = channel
      for (const [table, filter] of watch) {
        channel.on('postgres_changes', { event: '*', schema: 'public', table, filter }, refresh)
      }
      channel.on('presence', { event: 'sync' }, () => {
        hereRef.current = new Set(Object.keys(channel.presenceState()))
      })
      channel.on('broadcast', { event: 'rematch' }, ({ payload }) => setOffered(payload.id))
      for (const event of Object.keys(latest.current.hear ?? {})) {
        channel.on('broadcast', { event }, ({ payload }) => latest.current.hear?.[event]?.(payload))
      }
      const mine = channel
      channel.subscribe((status) => {
        if (status !== 'SUBSCRIBED' || closed || mine !== channel) return
        mine.track({ at: Date.now() })
        refresh() // anything that happened while we weren't listening
      })
    }

    // Phones drop the connection when they lock or lose signal, and moves made
    // meanwhile are never re-sent, so catch up whenever the page is back.
    function wake() {
      if (document.visibilityState === 'hidden') {
        channel?.untrack()
        return
      }
      refresh()
      if (channel?.state === 'joined') channel.track({ at: Date.now() })
      else connect()
    }

    connect()
    const retry = setInterval(() => {
      if (document.visibilityState !== 'hidden' && channel?.state !== 'joined') refresh()
    }, RETRY_MS)
    document.addEventListener('visibilitychange', wake)
    window.addEventListener('online', wake)
    return () => {
      closed = true
      clearInterval(retry)
      document.removeEventListener('visibilitychange', wake)
      window.removeEventListener('online', wake)
      hereRef.current = new Set()
      channelRef.current = null
      supabase.removeChannel(channel)
    }
  }, [key, game, sessionId, userId, refresh])

  const shout = useCallback((event, payload) => {
    channelRef.current?.send({ type: 'broadcast', event, payload })
  }, [])

  // ---------- getting in and out ----------

  const enter = useCallback(
    async (id) => {
      const next = await db.fetchSnapshot(key, id)
      if (!next.session) throw new Error('That game has gone.')
      idRef.current = id
      remember(key, id)
      setOffered(null)
      setSnap(next)
      setSessionId(id)
      latest.current.onEnter?.(next)
    },
    [key],
  )

  // Runs one lobby action at a time and shows what went wrong.
  const attempt = useCallback(async (action, fallback) => {
    setBusy(true)
    setError('')
    try {
      return await action()
    } catch (e) {
      setError(navigator.onLine === false ? 'No signal. Online games need the internet.' : e.message || fallback)
      return null
    } finally {
      setBusy(false)
    }
  }, [])

  const create = useCallback(
    (settings) =>
      attempt(async () => {
        const s = await db.createSession(key, { id: userId, name: myName }, settings)
        await enter(s.id)
        return s
      }, 'Could not start the game.'),
    [attempt, key, userId, myName, enter],
  )

  const joinById = useCallback(
    async (id) => {
      await db.joinSession(key, id, { id: userId, name: myName })
      await enter(id)
    },
    [key, userId, myName, enter],
  )

  const joinByCode = useCallback(
    (raw) =>
      attempt(async () => {
        const code = raw.trim().toUpperCase()
        if (code.length !== 4) throw new Error('Enter the 4-character game code.')
        const s = await db.findByCode(key, code)
        if (!s) throw new Error('No open game with that code. It may have already started.')
        await joinById(s.id)
      }, 'Could not join the game.'),
    [attempt, key, joinById],
  )

  const open = useCallback((id) => attempt(() => enter(id), 'Could not open the game.'), [attempt, enter])

  // Arriving: an invite link joins straight away, a link to one of your games
  // opens it, and otherwise pick up the game this phone was last in.
  const arrivedRef = useRef(false)
  useEffect(() => {
    if (!userId || arrivedRef.current) return
    arrivedRef.current = true
    if (initialCode || initialGame) onLinkUsed?.()
    if (initialCode) {
      joinByCode(initialCode)
      return
    }
    const id = initialGame || rememberedGame(key)
    if (!id) return
    ;(async () => {
      try {
        const s = await db.getSession(key, id)
        const mine = s && (initialGame || s.status !== 'finished') && (await db.getPlayers(key, id)).some((p) => p.user_id === userId)
        if (mine) await enter(id)
        else remember(key, null)
      } catch {
        // No signal: the menu shows, and the game stays remembered.
      }
    })()
  }, [userId, key, initialCode, initialGame, onLinkUsed, joinByCode, enter])

  const leave = useCallback(() => {
    idRef.current = null
    remember(key, null)
    setSessionId(null)
    setSnap(EMPTY)
    setError('')
    setOffered(null)
  }, [key])

  // ---------- playing ----------

  // Someone who isn't looking at the game gets a nudge on their phone.
  const nudge = useCallback(
    (player, title, body, id = idRef.current) => {
      if (!player || player.user_id === userId || hereRef.current.has(player.user_id)) return
      notifyPhone({ userId: player.user_id, title, body, url: `${gamePath(key)}?game=${id}` })
    },
    [key, userId],
  )

  const finish = useCallback(
    async (winnerSeat = null) => {
      const id = idRef.current
      try {
        await db.finishSession(key, id, winnerSeat)
      } catch {
        return // The board already shows the result.
      }
      await refresh()
    },
    [key, refresh],
  )

  // Makes a move: shows it at once, saves it, then tells whoever is next.
  // Resolves to false if it couldn't be saved (someone moved first, or no
  // signal), and the board goes back to how it was.
  const send = useCallback(
    async (move) => {
      const id = idRef.current
      const { players: seats, log: before } = snapRef.current
      const seat = seats.find((p) => p.user_id === userId)?.seat
      if (sendingRef.current || !id || seat == null) return false
      const { order } = game.log
      const row = { session_id: id, user_id: userId, ...(game.seatless ? {} : { seat }), ...move }
      row[order] = before.reduce((top, r) => Math.max(top, r[order]), 0) + 1

      sendingRef.current = true
      const after = { ...snapRef.current, log: [...before, game.read ? game.read(row) : row] }
      setSnap(after)
      let saved = true
      try {
        await saveRow(key, row)
      } catch {
        saved = false
        if (idRef.current === id) {
          setSnap((now) => ({ ...now, log: before }))
          setError("That move didn't get through. Check your signal and try again.")
        }
      } finally {
        sendingRef.current = false
      }
      if (saved) {
        setError('')
        const next = await game.turn?.(after).catch(() => null)
        if (next != null && next !== seat) {
          nudge(seats.find((p) => p.seat === next), `Your turn in ${game.title}`, `${myName} has played.`, id)
        }
      }
      refresh()
      return saved
    },
    [key, game, userId, myName, nudge, refresh],
  )

  const start = useCallback(
    () =>
      attempt(async () => {
        const { players: seats } = snapRef.current
        await db.startSession(key, idRef.current, seats.length)
        await refresh()
        for (const p of seats) nudge(p, `${game.title} has started`, `${myName} has started the game.`)
      }, 'Could not start the game.'),
    [attempt, key, game, myName, nudge, refresh],
  )

  const setSettings = useCallback(
    (patch) =>
      attempt(async () => {
        await db.updateSettings(key, idRef.current, patch)
        await refresh()
      }, 'Could not change that.'),
    [attempt, key, refresh],
  )

  const updateMe = useCallback(
    async (patch) => {
      await db.updateMyPlayer(key, idRef.current, userId, patch)
      await refresh()
    },
    [key, userId, refresh],
  )

  // The first to ask makes the new game; everyone else joins it.
  const rematchId = session?.rematch_id ?? offered
  const rematch = useCallback(
    (settings) =>
      attempt(async () => {
        if (rematchId) return joinById(rematchId)
        const oldId = idRef.current
        const s = await db.createSession(key, { id: userId, name: myName }, settings)
        if ((await db.linkRematch(key, oldId, s.id)) === 'taken') {
          await db.finishSession(key, s.id, null)
          const old = await db.getSession(key, oldId)
          return joinById(old.rematch_id)
        }
        shout('rematch', { id: s.id })
        for (const p of snapRef.current.players) {
          if (p.user_id === userId || hereRef.current.has(p.user_id)) continue
          notifyPhone({ userId: p.user_id, title: `${game.title} rematch?`, body: `${myName} wants another game.`, url: `${gamePath(key)}?code=${s.code}` })
        }
        return enter(s.id)
      }, 'Could not start a rematch.'),
    [attempt, rematchId, joinById, key, game, userId, myName, shout, enter],
  )

  // Asks a particular person to join a game that is waiting for players.
  const invite = useCallback(
    (personId) =>
      notifyPhone({
        userId: personId,
        title: `${myName} wants to play ${game.title}`,
        body: 'Tap to join.',
        url: `${gamePath(key)}?code=${snapRef.current.session.code}`,
      }),
    [key, game, myName],
  )

  // A little chime when somebody else's move lands.
  const heard = useRef({ id: null, length: 0 })
  useEffect(() => {
    const was = heard.current
    heard.current = { id: sessionId, length: log.length }
    const last = log[log.length - 1]
    if (!game.concurrent && sessionId && was.id === sessionId && log.length > was.length && last?.user_id !== userId) play('turn')
  }, [game, sessionId, log, userId])

  return {
    key,
    game,
    title: game.title,
    userId,
    myName,
    session,
    players,
    log,
    me: players.find((p) => p.user_id === userId) ?? null,
    mySeat,
    isHost: !!session && session.host_id === userId,
    nameOf: (seat) => (seat === mySeat ? 'You' : players.find((p) => p.seat === seat)?.display_name || 'Player'),
    outdated: session?.rules_version != null && session.rules_version !== game.rules,
    inviteUrl: session ? inviteUrl(key, session.code) : '',
    rematchId,
    busy,
    error,
    setError,
    create,
    joinByCode,
    open,
    leave,
    send,
    finish,
    start,
    setSettings,
    updateMe,
    rematch,
    invite,
    shout,
    refresh,
  }
}

// Stamps the result once the replay shows the game is over. Every phone in the
// game tries, once each, so it happens even if the winner's phone dies.
export function useResult(online, over, winnerSeat) {
  const { session, finish } = online
  const doneRef = useRef(null)
  useEffect(() => {
    if (!over || session?.status !== 'active' || doneRef.current === session.id) return
    doneRef.current = session.id
    finish(winnerSeat ?? null)
  }, [over, winnerSeat, session, finish])
}
