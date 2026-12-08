/**
 * Hooks for the statistics screens (Phase 6)
 * Location: src/hooks/useStats.js
 *
 * All numbers come from database functions (see phase6-stats.sql), so the
 * database decides who may see what. Days are counted in Nigerian time.
 */
import { useEffect, useMemo, useState } from 'react'
import { supabase } from '../lib/supabaseClient'

/** Totals for MY businesses (owner) or the businesses I registered (agent). */
export function useMyBusinessStats(days) {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(false)
    supabase.rpc('my_business_stats', { p_days: days }).then(({ data, error: err }) => {
      if (cancelled) return
      if (err) {
        console.error('Stats error:', err.message)
        setError(true)
        setRows([])
      } else {
        setRows(data || [])
      }
      setLoading(false)
    })
    return () => {
      cancelled = true
    }
  }, [days])

  const byId = useMemo(() => Object.fromEntries(rows.map((r) => [r.business_id, r])), [rows])
  return { byId, loading, error }
}

/** Day-by-day rows from any of the daily functions. Loads only when "enabled". */
export function useDailyStats(rpcName, args, enabled = true) {
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(false)
  const key = JSON.stringify(args)

  useEffect(() => {
    if (!enabled) return
    let cancelled = false
    setLoading(true)
    setError(false)
    supabase.rpc(rpcName, JSON.parse(key)).then(({ data, error: err }) => {
      if (cancelled) return
      if (err) {
        console.error('Daily stats error:', err.message)
        setError(true)
        setRows([])
      } else {
        setRows(data || [])
      }
      setLoading(false)
    })
    return () => {
      cancelled = true
    }
  }, [rpcName, key, enabled])

  return { rows, loading, error }
}

/** Admin: totals, new businesses and the most contacted businesses. */
export function useAdminOverview(days) {
  const [overview, setOverview] = useState(null)
  const [top, setTop] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(false)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(false)
    Promise.all([
      supabase.rpc('admin_overview', { p_days: days }),
      supabase.rpc('admin_top_businesses', { p_days: days, p_limit: 5 }),
    ]).then(([o, t]) => {
      if (cancelled) return
      if (o.error || t.error) {
        console.error('Admin overview error:', (o.error || t.error).message)
        setError(true)
      }
      setOverview(o.data?.[0] || null)
      setTop(t.data || [])
      setLoading(false)
    })
    return () => {
      cancelled = true
    }
  }, [days])

  return { overview, top, loading, error }
}
