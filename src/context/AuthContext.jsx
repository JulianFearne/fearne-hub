import { createContext, useContext, useEffect, useRef, useState, useCallback } from 'react'
import { SESSION_KEY, supabase } from '../supabaseClient'

const AuthContext = createContext(undefined)

// The last approved person to use the hub on this device: { user, profile }.
// With no signal Supabase can't check the sign-in or load the profile, so
// this is what lets the hub (and its offline games) open anyway. It only
// decides what the app shows; the database still checks every request.
const MEMBER_KEY = 'fh-member'

function readMember() {
  try {
    // Only while the device still holds that person's sign-in.
    const stored = JSON.parse(localStorage.getItem(SESSION_KEY))
    const member = JSON.parse(localStorage.getItem(MEMBER_KEY))
    return member?.profile?.approved && stored?.user?.id === member.user.id ? member : null
  } catch {
    return null
  }
}

function writeMember(member) {
  try {
    if (member) localStorage.setItem(MEMBER_KEY, JSON.stringify(member))
    else localStorage.removeItem(MEMBER_KEY)
  } catch {
    // Storage blocked: the hub just needs a signal to open.
  }
}

export function AuthProvider({ children }) {
  const [remembered] = useState(readMember)
  const [session, setSession] = useState(remembered ? { user: remembered.user } : null)
  const [profile, setProfile] = useState(remembered?.profile ?? null)
  const [loading, setLoading] = useState(!remembered)
  const [profileLoading, setProfileLoading] = useState(false)
  const [profileFailed, setProfileFailed] = useState(false) // couldn't ask, as opposed to no profile
  const userRef = useRef(remembered?.user ?? null)

  const loadProfile = useCallback(async (user) => {
    if (!user) return
    setProfileLoading(true)
    const { data, error } = await supabase.from('profiles').select('*').eq('id', user.id).maybeSingle()
    setProfileLoading(false)
    // Signed out, or someone else signed in, while this was on its way.
    if (userRef.current?.id !== user.id) return
    // Couldn't ask (no signal): carry on with what we had.
    setProfileFailed(Boolean(error))
    if (error) return
    setProfile(data)
    writeMember(data?.approved ? { user: { id: user.id, email: user.email }, profile: data } : null)
  }, [])

  const adoptSession = useCallback(
    async (next) => {
      if (next?.user) {
        if (userRef.current && userRef.current.id !== next.user.id) setProfile(null)
        userRef.current = next.user
        setSession(next)
        await loadProfile(next.user)
      } else if (!readMember()) {
        userRef.current = null
        setSession(null)
        setProfile(null)
      }
      // Otherwise the sign-in is still on the device and just couldn't be
      // refreshed (no signal), so stay as we are.
    },
    [loadProfile],
  )

  useEffect(() => {
    let cancelled = false

    supabase.auth
      .getSession()
      .then(({ data }) => (cancelled ? null : adoptSession(data.session)))
      .finally(() => {
        if (!cancelled) setLoading(false)
      })

    const { data: listener } = supabase.auth.onAuthStateChange((event, next) => {
      if (event === 'INITIAL_SESSION') return // getSession above covers it
      if (event === 'SIGNED_OUT') writeMember(null)
      // Supabase holds a lock while this callback runs, so any other
      // Supabase call has to wait until it has returned.
      setTimeout(() => {
        if (!cancelled) adoptSession(event === 'SIGNED_OUT' ? null : next)
      }, 0)
    })

    // Back in signal: refresh the sign-in and profile straight away.
    const onOnline = () => {
      supabase.auth.getSession().then(({ data }) => {
        if (!cancelled && data.session) adoptSession(data.session)
      })
    }
    window.addEventListener('online', onOnline)

    return () => {
      cancelled = true
      window.removeEventListener('online', onOnline)
      listener.subscription.unsubscribe()
    }
  }, [adoptSession])

  const value = {
    session,
    user: session?.user ?? null,
    profile,
    role: profile?.role ?? null,
    isApproved: profile?.approved ?? false,
    isAdmin: profile?.role === 'admin',
    loading,
    profileLoading,
    profileFailed,
    refreshProfile: () => loadProfile(userRef.current),
    signUp: (email, password) => supabase.auth.signUp({ email, password }),
    signIn: async (email, password) => {
      const result = await supabase.auth.signInWithPassword({ email, password })
      // Straight away, so the page they go to next knows who they are.
      if (result.data?.session) adoptSession(result.data.session)
      return result
    },
    signOut: async () => {
      writeMember(null)
      await supabase.auth.signOut()
    },
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (ctx === undefined) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
