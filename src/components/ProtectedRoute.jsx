import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import Button from './ds/Button.jsx'
import Message from './Message.jsx'

export default function ProtectedRoute({ children, requireRole }) {
  const { session, loading, profile, profileLoading, profileFailed, refreshProfile, isApproved, role } = useAuth()
  const location = useLocation()

  if (loading || (session && profileLoading && !profile)) {
    return <p className="fh-loading">Loading…</p>
  }

  if (!session) {
    // Remember where they were heading (e.g. a game invite link with a
    // ?code=) so signing in lands them back there, not on Home.
    return <Navigate to="/login" replace state={{ from: location }} />
  }

  // Not the same as waiting for approval: we couldn't find out.
  if (!profile && profileFailed) {
    return (
      <Message icon="alert-circle" title="Can't reach the hub" body="Check your signal, then try again.">
        <Button onClick={refreshProfile}>Try again</Button>
      </Message>
    )
  }

  if (!isApproved) {
    return <Navigate to="/pending" replace />
  }

  if (requireRole && role !== requireRole) {
    return <Navigate to="/" replace />
  }

  return children
}
