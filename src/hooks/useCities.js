/**
 * Hook for fetching cities
 * Location: src/hooks/useCities.js
 */

import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabaseClient'
import { useLanguage } from '../i18n'

export function useCities() {
  const { language } = useLanguage()
  const [cities, setCities] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchCities = useCallback(async () => {
    try {
      setLoading(true)
      const { data, error } = await supabase
        .from('cities')
        .select('*')
        .eq('is_active', true)
        .order('name_en', { ascending: true })

      if (error) throw error

      // Add localized name
      const withNames = data.map((city) => ({
        ...city,
        name: language === 'ha' ? city.name_ha : city.name_en,
      }))

      setCities(withNames)
    } catch (err) {
      console.error('Error fetching cities:', err)
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [language])

  useEffect(() => {
    fetchCities()
  }, [fetchCities])

  return { cities, loading, error, refetch: fetchCities }
}

/**
 * Hook for fetching a single city by ID
 */
export function useCity(cityId) {
  const { language } = useLanguage()
  const [city, setCity] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!cityId) return

    const fetchCity = async () => {
      try {
        setLoading(true)
        const { data, error } = await supabase
          .from('cities')
          .select('*')
          .eq('id', cityId)
          .single()

        if (error) throw error

        setCity({
          ...data,
          name: language === 'ha' ? data.name_ha : data.name_en,
        })
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    fetchCity()
  }, [cityId, language])

  return { city, loading, error }
}