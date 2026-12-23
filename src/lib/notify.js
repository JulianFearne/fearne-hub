import { supabase } from '../supabaseClient'

// Best-effort: notifying someone is never allowed to block whatever
// triggered it (chore creation, etc). The `notify` Edge Function is a
// separate deploy (see docs/push-notifications.md), so until that exists,
// or for a user with no push subscription / notifications turned off,
// this just quietly does nothing.
export async function notify({ userId, title, body, url }) {
  try {
    await supabase.functions.invoke('notify', { body: { userId, title, body, url } })
  } catch {
    // ignore, see comment above
  }
}

// A push to someone's phone and never an email, for things that come often
// (your turn in a game). Sent in a form that a copy of the function from
// before December 2026 turns away, so it can't fill anyone's inbox.
export async function notifyPhone({ userId, title, body, url }) {
  try {
    await supabase.functions.invoke('notify', { body: { push: { userId, title, body, url } } })
  } catch {
    // ignore, as above
  }
}
