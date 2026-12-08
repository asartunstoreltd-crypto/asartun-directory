/**
 * Hook for fetching categories
 * Location: src/hooks/useCategories.js
 */

import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabaseClient'
import { useLanguage } from '../i18n'

export function useCategories() {
  const { language } = useLanguage()
  const [categories, setCategories] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchCategories = useCallback(async () => {
    try {
      setLoading(true)
      const { data, error } = await supabase
        .from('categories')
        .select('*')
        .eq('is_active', true)
        .order('sort_order', { ascending: true })

      if (error) throw error

      // Add localized name for convenience
      const withNames = data.map((cat) => ({
        ...cat,
        name: language === 'ha' ? cat.name_ha : cat.name_en,
      }))

      setCategories(withNames)
    } catch (err) {
      console.error('Error fetching categories:', err)
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }, [language])

  useEffect(() => {
    fetchCategories()
  }, [fetchCategories])

  return { categories, loading, error, refetch: fetchCategories }
}

/**
 * Hook for fetching a single category by ID
 */
export function useCategory(categoryId) {
  const { language } = useLanguage()
  const [category, setCategory] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!categoryId) return

    const fetchCategory = async () => {
      try {
        setLoading(true)
        const { data, error } = await supabase
          .from('categories')
          .select('*')
          .eq('id', categoryId)
          .single()

        if (error) throw error

        setCategory({
          ...data,
          name: language === 'ha' ? data.name_ha : data.name_en,
        })
      } catch (err) {
        setError(err.message)
      } finally {
        setLoading(false)
      }
    }

    fetchCategory()
  }, [categoryId, language])

  return { category, loading, error }
}