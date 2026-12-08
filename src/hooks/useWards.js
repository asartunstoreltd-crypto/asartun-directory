/**
 * Wards (gundumomi) of one city / LGA
 * Location: src/hooks/useWards.js
 *
 * useWards(cityId) -> { wards: [{ id, city_id, name }], loading }
 * Gives an empty list when no city is chosen. Needs phase8-wards.sql.
 * Ward names are place names, so they are the same in Hausa and English.
 */
import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabaseClient'

// Wards almost never change, so each city's list is kept for the session
const cache = new Map()

export function useWards(cityId) {
  const key = cityId ? String(cityId) : ''
  const [wards, setWards] = useState(() => (key && cache.get(key)) || [])
  const [loading, setLoading] = useState(Boolean(key) && !cache.has(key))

  useEffect(() => {
    let cancelled = false

    if (!key) {
      setWards([])
      setLoading(false)
      return undefined
    }
    if (cache.has(key)) {
      setWards(cache.get(key))
      setLoading(false)
      return undefined
    }

    async function load() {
      setLoading(true)
      const { data, error } = await supabase
        .from('wards')
        .select('id, city_id, name')
        .eq('city_id', Number(key))
        .eq('is_active', true)
        .order('name')
      if (cancelled) return
      if (error) {
        // e.g. phase8-wards.sql not run yet: the site still works without wards
        console.error('Error fetching wards:', error.message)
        setWards([])
      } else {
        cache.set(key, data || [])
        setWards(data || [])
      }
      setLoading(false)
    }

    load()
    return () => {
      cancelled = true
    }
  }, [key])

  return { wards, loading }
}
