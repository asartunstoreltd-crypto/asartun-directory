/**
 * Authentication Context - manages login state
 * Location: src/contexts/AuthContext.jsx
 *
 * Provides: user, profile, loading, login, signup, logout, refreshProfile, hasRole
 *
 * "loading" stays true until we know BOTH who the user is AND what their
 * role is. Pages that protect themselves can therefore trust it.
 */

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabaseClient'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [authChecked, setAuthChecked] = useState(false) // do we know if someone is logged in?
  const [profileLoading, setProfileLoading] = useState(false)

  // Read the profile row (name, phone, role)
  const fetchProfile = useCallback(async (userId) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .maybeSingle() // no row = null, not an error

    if (error) {
      console.error('Error fetching profile:', error.message)
      setProfile(null)
    } else {
      setProfile(data)
    }
  }, [])

  // 1) Who is logged in? (on page load, and whenever it changes)
  // Keep this callback simple. Do not call the database inside it.
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null)
      setAuthChecked(true)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
      setAuthChecked(true)
    })

    return () => subscription.unsubscribe()
  }, [])

  // 2) Load the profile when the person changes (not on every token refresh)
  const userId = user?.id
  useEffect(() => {
    if (!userId) {
      setProfile(null)
      setProfileLoading(false)
      return
    }
    let cancelled = false
    setProfileLoading(true)
    fetchProfile(userId).finally(() => {
      if (!cancelled) setProfileLoading(false)
    })
    return () => {
      cancelled = true
    }
  }, [userId, fetchProfile])

  // Login with email and password
  const login = async (email, password) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) throw error
    return data
  }

  // Sign up. A database trigger creates the profile; new users are always "owner".
  const signup = async (email, password, fullName, phone) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: {
  data: { full_name: fullName, phone },
  emailRedirectTo: `${import.meta.env.VITE_SITE_URL || window.location.origin}/`,
},
    })
    if (error) throw error
    return data
  }

  const logout = async () => {
    const { error } = await supabase.auth.signOut()
    if (error) throw error
  }

  // Reload the profile (e.g. after an admin changes a role)
  const refreshProfile = useCallback(async () => {
    if (userId) await fetchProfile(userId)
  }, [userId, fetchProfile])

  const hasRole = useCallback(
    (roles) => {
      if (!profile) return false
      return (Array.isArray(roles) ? roles : [roles]).includes(profile.role)
    },
    [profile]
  )

  const value = {
    user,
    profile,
    loading: !authChecked || profileLoading,
    login,
    signup,
    logout,
    refreshProfile,
    hasRole,
    isAdmin: profile?.role === 'admin',
    isAgent: profile?.role === 'agent',
    isOwner: profile?.role === 'owner',
    isLoggedIn: !!user,
  }

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}

export default AuthProvider
