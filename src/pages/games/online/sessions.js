// Every Supabase call the online games make. Which tables a game uses comes
// from onlineGames.js; the rows themselves are the same shape everywhere:
//
//   sessions  code, status ('waiting' | 'active' | 'finished'), host, winner
//   players   who is in it and their seat
//   log       one numbered row per move. The board is never stored: every
//             phone works it out by replaying the log
//
// Two phones moving at once can't both win: (session_id, number) is unique.

import { supabase } from '../../../supabaseClient'
import { fetchFamilyMembers } from '../../choresData'
import { displayName } from '../../accountData'
import { ONLINE_GAMES } from './onlineGames'

const CODE_LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789' // no I, L, O, 0 or 1, to read aloud
const OLDEST_DAYS = 21 // a game nobody has finished in this long is forgotten

const sessionsTable = (key) => `${ONLINE_GAMES[key].tables}_sessions`
const playersTable = (key) => `${ONLINE_GAMES[key].tables}_players`

function makeCode() {
  return Array.from({ length: 4 }, () => CODE_LETTERS[Math.floor(Math.random() * CODE_LETTERS.length)]).join('')
}

function must({ data, error }) {
  if (error) throw error
  return data
}

let namesPromise = null
async function withNames(key, players) {
  if (!ONLINE_GAMES[key].unnamed || !players.length) return players
  namesPromise ??= fetchFamilyMembers().then((all) => new Map(all.map((m) => [m.id, displayName(m)])))
  const names = await namesPromise.catch(() => {
    namesPromise = null
    return new Map()
  })
  return players.map((p) => ({ ...p, display_name: names.get(p.user_id) ?? 'Player' }))
}

export async function getSession(key, sessionId) {
  return must(await supabase.from(sessionsTable(key)).select('*').eq('id', sessionId).maybeSingle())
}

export async function getPlayers(key, sessionId) {
  const rows = must(await supabase.from(playersTable(key)).select('*').eq('session_id', sessionId).order('seat'))
  return withNames(key, rows ?? [])
}

// Supabase returns at most 1,000 rows a request, and a long game can have more.
const PAGE = 1000
async function getLog({ table, order }, sessionId) {
  const rows = []
  for (;;) {
    const page = must(
      await supabase.from(table).select('*').eq('session_id', sessionId).order(order).range(rows.length, rows.length + PAGE - 1),
    )
    rows.push(...(page ?? []))
    if ((page ?? []).length < PAGE) return rows
  }
}

export async function fetchSnapshot(key, sessionId) {
  const { log, read = (row) => row } = ONLINE_GAMES[key]
  const [session, players, rows] = await Promise.all([
    getSession(key, sessionId),
    getPlayers(key, sessionId),
    log ? getLog(log, sessionId) : [],
  ])
  return { session, players, log: rows.map(read) }
}

export async function findByCode(key, code) {
  return must(
    await supabase
      .from(sessionsTable(key))
      .select('*')
      .match({ code, status: 'waiting', ...ONLINE_GAMES[key].only })
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle(),
  )
}

async function takeSeat(key, sessionId, me, seat) {
  const row = { session_id: sessionId, user_id: me.id, seat }
  if (!ONLINE_GAMES[key].unnamed) row.display_name = me.name
  return supabase.from(playersTable(key)).insert(row)
}

// me: { id, name }
export async function createSession(key, me, settings = {}) {
  const game = ONLINE_GAMES[key]
  const session = must(
    await supabase
      .from(sessionsTable(key))
      .insert({
        host_id: me.id,
        code: makeCode(),
        status: 'waiting',
        rules_version: game.rules,
        ...game.only,
        ...game.setup?.(),
        ...settings,
      })
      .select()
      .single(),
  )
  must(await takeSeat(key, session.id, me, game.seat0 ?? 0))
  return session
}

// Puts you in the game, or does nothing if you're in it already.
export async function joinSession(key, sessionId, me) {
  const { seat0 = 0, max } = ONLINE_GAMES[key]
  const players = await getPlayers(key, sessionId)
  if (!players.some((p) => p.user_id === me.id)) {
    if (players.length >= max) throw new Error('That game is already full.')
    const { error } = await takeSeat(key, sessionId, me, seat0 + players.length)
    if (error) throw new Error('Someone just took that seat. Try again.')
  }
  if (max === 2 && players.length > 0 && !(players.length === 1 && players[0].user_id === me.id)) await startSession(key, sessionId, 2)
}

export async function updateSettings(key, sessionId, patch) {
  must(await supabase.from(sessionsTable(key)).update(patch).eq('id', sessionId).eq('status', 'waiting').select('id'))
}

// Nobody can join after this.
export async function startSession(key, sessionId, playerCount) {
  const patch = { status: 'active' }
  if (ONLINE_GAMES[key].counted) patch.num_players = playerCount
  must(await supabase.from(sessionsTable(key)).update(patch).eq('id', sessionId).eq('status', 'waiting').select('id'))
}

export async function finishSession(key, sessionId, winnerSeat = null) {
  const patch = { status: 'finished' }
  if (!ONLINE_GAMES[key].noWinner) patch.winner_seat = winnerSeat
  must(await supabase.from(sessionsTable(key)).update(patch).eq('id', sessionId).neq('status', 'finished').select('id'))
}

export async function updateMyPlayer(key, sessionId, userId, patch) {
  must(await supabase.from(playersTable(key)).update(patch).eq('session_id', sessionId).eq('user_id', userId).select('user_id'))
}

export async function insertLogRow(key, row) {
  must(await supabase.from(ONLINE_GAMES[key].log.table).insert(row).select('session_id'))
}

// Points a finished game at its rematch. 'linked' if this one is now the
// rematch, 'taken' if somebody else got there first, 'unsupported' if this
// game's table has no rematch_id yet (_reference/online-games-migration.sql).
export async function linkRematch(key, oldId, newId) {
  const { data, error } = await supabase
    .from(sessionsTable(key))
    .update({ rematch_id: newId })
    .eq('id', oldId)
    .is('rematch_id', null)
    .select('id')
  if (error) return 'unsupported'
  return data?.length ? 'linked' : 'taken'
}

// ---------- your unfinished games ----------

async function openGames(key, userId) {
  const game = ONLINE_GAMES[key]
  const since = new Date(Date.now() - OLDEST_DAYS * 86400000).toISOString()
  let query = supabase
    .from(playersTable(key))
    .select(`seat, session:${sessionsTable(key)}!inner(*)`)
    .eq('user_id', userId)
    .neq('session.status', 'finished')
    .gte('session.created_at', since)
  for (const [column, value] of Object.entries(game.only ?? {})) query = query.eq(`session.${column}`, value)
  const rows = must(await query) ?? []

  return Promise.all(
    rows
      .filter((r) => r.session)
      // A live game can't be picked up once everyone has put it down.
      .filter((r) => !(game.live && r.session.status === 'active'))
      .map(async ({ seat, session }) => {
        const entry = { key, title: game.title, session, seat, waiting: session.status === 'waiting' }
        if (entry.waiting) return { ...entry, with: '', yourTurn: false }
        const snap = await fetchSnapshot(key, session.id)
        const others = snap.players.filter((p) => p.user_id !== userId)
        return {
          ...entry,
          with: others.map((p) => p.display_name).join(', '),
          yourTurn: !!game.turn && (await game.turn(snap)) === seat,
        }
      }),
  )
}

// Your unfinished games, the ones waiting for you first. A game whose tables
// aren't there yet, or that can't be reached, is simply left out.
export async function fetchMyGames(userId, keys = Object.keys(ONLINE_GAMES)) {
  const results = await Promise.allSettled(keys.map((key) => openGames(key, userId)))
  return results
    .flatMap((r) => (r.status === 'fulfilled' ? r.value : []))
    .sort((a, b) => b.yourTurn - a.yourTurn || a.waiting - b.waiting || b.session.created_at.localeCompare(a.session.created_at))
}

// ---------- this month's wins ----------

// How many online games each person has won since the 1st, best first:
// [{ userId, name, wins }]. Worked out from the finished games themselves.
export async function fetchMonthWins(now = new Date()) {
  const since = new Date(now.getFullYear(), now.getMonth(), 1).toISOString()
  // Several games can share one set of tables, so ask each set just once.
  const byTable = new Map(Object.entries(ONLINE_GAMES).filter(([, g]) => !g.noWinner).map(([key, g]) => [g.tables, key]))
  const results = await Promise.allSettled(
    [...byTable.values()].map(async (key) => {
      const sessions =
        must(await supabase.from(sessionsTable(key)).select('id, winner_seat').eq('status', 'finished').gte('created_at', since)) ?? []
      const won = new Map(sessions.filter((s) => s.winner_seat != null).map((s) => [s.id, s.winner_seat]))
      if (!won.size) return []
      const players = must(await supabase.from(playersTable(key)).select('*').in('session_id', [...won.keys()])) ?? []
      return withNames(key, players.filter((p) => won.get(p.session_id) === p.seat))
    }),
  )
  if (results.every((r) => r.status === 'rejected')) throw results[0].reason
  const totals = new Map()
  for (const p of results.flatMap((r) => r.value ?? [])) {
    const row = totals.get(p.user_id) ?? { userId: p.user_id, name: p.display_name, wins: 0 }
    row.wins += 1
    totals.set(p.user_id, row)
  }
  return [...totals.values()].sort((a, b) => b.wins - a.wins || a.name.localeCompare(b.name))
}
