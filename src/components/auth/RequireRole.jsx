/**
 * Protects a page: only logged-in people with an allowed role can see it.
 * Location: src/components/auth/RequireRole.jsx
 *
 * Usage:
 *   <RequireRole roles={['owner', 'admin']}> <OwnerDashboard /> </RequireRole>
 *
 * This only hides the page. The REAL protection is the database rules (RLS).
 */
import React from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import LoadingSpinner from '../common/LoadingSpinner'

const HOME_FOR_ROLE = { admin: '/admin', agent: '/agent', owner: '/owner' }

function RequireRole({ roles, children }) {
  const { user, profile, loading } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <LoadingSpinner />
      </div>
    )
  }

  // Not logged in -> login page, and come back here afterwards
  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  }

  // Logged in but no profile row yet (run phase1-security-fix.sql)
  if (!profile) {
    return <Navigate to="/" replace />
  }

  // Wrong role -> send them to their own dashboard
  if (!roles.includes(profile.role)) {
    return <Navigate to={HOME_FOR_ROLE[profile.role] || '/'} replace />
  }

  return children
}

export default RequireRole
