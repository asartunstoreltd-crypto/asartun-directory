/**
 * Supabase Client — Single connection to your database
 * This file creates ONE shared connection used by the whole app.
 * Location: src/lib/supabaseClient.js
 */

import { createClient } from '@supabase/supabase-js'

// Read keys from environment variables (set in .env)
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY

// Safety check — helps catch missing .env early
if (!supabaseUrl || !supabaseAnonKey) {
  console.error('❌ Missing Supabase credentials! Check your .env file.')
  console.error('Expected: VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY')
}

// Create and export the Supabase client
export const supabase = createClient(supabaseUrl, supabaseAnonKey, {
  auth: {
    // Keep user logged in across browser sessions
    persistSession: true,
    // Auto-refresh the auth token before it expires
    autoRefreshToken: true,
    // Detect session changes in other tabs
    detectSessionInUrl: true,
  },
})

// Helper: Get current user (returns null if not logged in)
export async function getCurrentUser() {
  const { data: { user } } = await supabase.auth.getUser()
  return user
}

// Helper: Get current user's profile (includes role: owner/agent/admin)
export async function getCurrentProfile() {
  const user = await getCurrentUser()
  if (!user) return null

  const { data: profile, error } = await supabase
    .from('profiles')
    .select('*')
    .eq('id', user.id)
    .single()

  if (error) {
    console.error('Error fetching profile:', error.message)
    return null
  }
  return profile
}

// Helper: Check if current user is admin
export async function isAdmin() {
  const profile = await getCurrentProfile()
  return profile?.role === 'admin'
}

// Helper: Check if current user is agent
export async function isAgent() {
  const profile = await getCurrentProfile()
  return profile?.role === 'agent'
}

// Helper: Check if current user is owner
export async function isOwner() {
  const profile = await getCurrentProfile()
  return profile?.role === 'owner'
}

export default supabase