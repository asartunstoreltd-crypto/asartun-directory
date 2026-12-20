/**
 * Hooks for fetching businesses
 * Location: src/hooks/useBusinesses.js
 *
 * NOTE: run phase1-security-fix.sql first. It adds the "package_rank"
 * column that this file uses for sorting.
 */

import { useState, useEffect, useMemo } from 'react'
import { supabase } from '../lib/supabaseClient'
import { useLanguage } from '../i18n'
import { HIDE_EXPIRED_LISTINGS } from '../config/listings'
import { normalizeSearch } from '../utils/searchText'

const LIST_SELECT = `
  *,
  categories(id, name_ha, name_en, icon, sort_order),
  cities(id, name_ha, name_en),
  wards(id, name),
  business_photos(image_url, thumb_url, sort_order)
`

// Remove characters that have a special meaning inside a PostgREST filter
function cleanSearch(text) {
  return String(text || '').replace(/[%_,()*\\]/g, ' ').trim()
}

/**
 * List businesses.
 *
 * filters (all optional):
 *   search, searchCategoryIds[], categoryId, cityId, wardId,
 *   featured (featured + premium only), excludeFeatured, verified,
 *   sortBy ('created_at' = newest first),
 *   limit (default 20), offset (default 0),
 *   includeAll: true  -> for owner / agent / admin screens. Skips the
 *                        public "approved and not expired" rule (database
 *                        security rules still decide what each person sees).
 *   ownerId, referredBy, status (use together with includeAll)
 *
 * You do NOT need useMemo for the filters object any more.
 */
export function useBusinesses(filters = {}) {
  const { language } = useLanguage()
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [totalCount, setTotalCount] = useState(0)
  const [tick, setTick] = useState(0)

  // A string version of the filters. It only changes when the VALUES change,
  // so passing a new object on every render cannot cause an endless loop.
  const filterKey = JSON.stringify(filters)

  useEffect(() => {
    let cancelled = false
    const f = JSON.parse(filterKey)

    async function load() {
      setLoading(true)
      setError(null)

      let query = supabase.from('businesses').select(LIST_SELECT, { count: 'exact' })

      // Public rule: only approved (and not expired, if HIDE_EXPIRED_LISTINGS is on)
      if (!f.includeAll) {
        query = query.eq('status', 'approved')
        if (HIDE_EXPIRED_LISTINGS) query = query.or('expires_at.is.null,expires_at.gt.' + new Date().toISOString())
      } else if (f.status) {
        query = query.eq('status', f.status)
      }

      // Order: paid packages first, then verified, then newest
      if (f.sortBy === 'created_at') {
        query = query.order('created_at', { ascending: false })
      } else {
        query = query
          .order('package_rank', { ascending: false })
          .order('is_verified', { ascending: false })
          .order('created_at', { ascending: false })
      }

      if (f.categoryId) query = query.eq('category_id', f.categoryId)
      if (f.cityId) query = query.eq('city_id', f.cityId)
      if (f.wardId) query = query.eq('ward_id', f.wardId)
      if (f.featured) query = query.in('package', ['featured', 'premium'])
      if (f.excludeFeatured) query = query.not('package', 'in', '(featured,premium)')
      if (f.verified) query = query.eq('is_verified', true)
      if (f.ownerId) query = query.eq('owner_id', f.ownerId)
      if (f.referredBy) query = query.eq('referred_by', f.referredBy)

      // Search in the simplified text of the business (name, what it sells, descriptions, address)
      // and in matching categories. Every word typed must be found (so "awara tofu" needs both).
      const words = normalizeSearch(f.search)
        .split(' ')
        .map(cleanSearch)
        .filter(Boolean)
        .slice(0, 5)
      if (words.length > 0) {
        const clauses = words.map((w) => `search_text.ilike.%${w}%`)
        const textPart = clauses.length > 1 ? `and(${clauses.join(',')})` : clauses[0]
        const parts = [textPart]
        const ids = (f.searchCategoryIds || []).filter((n) => Number.isInteger(n))
        if (ids.length > 0) parts.push(`category_id.in.(${ids.join(',')})`)
        query = query.or(parts.join(','))
      }

      const limit = f.limit || 20
      const offset = f.offset || 0
      query = query.range(offset, offset + limit - 1)

      const { data, error: err, count } = await query
      if (cancelled) return // an older request finished late - ignore it

      if (err) {
        console.error('Error fetching businesses:', err)
        setError(err.message)
        setRows([])
        setTotalCount(0)
      } else {
        setRows(data || [])
        setTotalCount(count || 0)
      }
      setLoading(false)
    }

    load()
    return () => {
      cancelled = true
    }
  }, [filterKey, tick])

  // Names in the current language. Changing language does NOT refetch.
  const businesses = useMemo(
    () =>
      rows.map((biz) => ({
        ...biz,
        category_name: language === 'ha' ? biz.categories?.name_ha : biz.categories?.name_en,
        city_name: language === 'ha' ? biz.cities?.name_ha : biz.cities?.name_en,
        ward_name: biz.wards?.name || '',
      })),
    [rows, language]
  )

  return {
    businesses,
    loading,
    error,
    totalCount,
    hasMore: businesses.length < totalCount,
    refetch: () => setTick((n) => n + 1),
  }
}

/**
 * One business by id (public view: approved and not expired only).
 */
export function useBusiness(businessId) {
  const { language } = useLanguage()
  const [raw, setRaw] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let cancelled = false

    async function load() {
      if (!businessId) {
        setRaw(null)
        setLoading(false)
        return
      }
      setLoading(true)
      setError(null)

      let detailQuery = supabase
        .from('businesses')
        .select(
          `*,
           categories(id, name_ha, name_en, icon),
           cities(id, name_ha, name_en),
           wards(id, name),
           business_photos(image_url, thumb_url, sort_order)`
        )
        .eq('id', businessId)
        .eq('status', 'approved')
      if (HIDE_EXPIRED_LISTINGS) detailQuery = detailQuery.or('expires_at.is.null,expires_at.gt.' + new Date().toISOString())
      const { data, error: err } = await detailQuery.maybeSingle() // returns null (not an error) when nothing is found

      if (cancelled) return
      if (err) {
        console.error('Error fetching business:', err)
        setError(err.message)
        setRaw(null)
      } else {
        setRaw(data)
      }
      setLoading(false)
    }

    load()
    return () => {
      cancelled = true
    }
  }, [businessId])

  const business = useMemo(
    () =>
      raw
        ? {
            ...raw,
            category_name: language === 'ha' ? raw.categories?.name_ha : raw.categories?.name_en,
            city_name: language === 'ha' ? raw.cities?.name_ha : raw.cities?.name_en,
            ward_name: raw.wards?.name || '',
          }
        : null,
    [raw, language]
  )

  return { business, loading, error }
}

/**
 * Stats for one business: exact counts (the old version stopped at 1000 rows).
 * Owners can read their own events; admin can read all.
 */
export function useBusinessStats(businessId) {
  const [stats, setStats] = useState({ views: 0, calls: 0, whatsapp: 0 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    let cancelled = false

    async function countOf(type) {
      const { count, error: err } = await supabase
        .from('business_events')
        .select('*', { count: 'exact', head: true })
        .eq('business_id', businessId)
        .eq('event_type', type)
      if (err) throw err
      return count || 0
    }

    async function load() {
      if (!businessId) {
        setLoading(false)
        return
      }
      try {
        setLoading(true)
        const [views, calls, whatsapp] = await Promise.all([
          countOf('view'),
          countOf('call'),
          countOf('whatsapp'),
        ])
        if (!cancelled) setStats({ views, calls, whatsapp })
      } catch (err) {
        if (!cancelled) setError(err.message)
      } finally {
        if (!cancelled) setLoading(false)
      }
    }

    load()
    return () => {
      cancelled = true
    }
  }, [businessId])

  return { stats, loading, error }
}

/**
 * Record a view / call / whatsapp click.
 * A "view" is counted once per person per browser session,
 * so refreshing the page does not inflate the numbers.
 */
export async function trackBusinessEvent(businessId, eventType, source) {
  if (!businessId) return

  if (eventType === 'view') {
    try {
      const key = `asartun-viewed-${businessId}`
      if (sessionStorage.getItem(key)) return
      sessionStorage.setItem(key, '1')
    } catch {
      // sessionStorage can be blocked - then we simply count the view
    }
  }

  const { error } = await supabase.from('business_events').insert({
    business_id: businessId,
    event_type: eventType,
    ...(source ? { source } : {}), // 'qr' when the visitor came from the printed QR (phase14)
  })
  if (error) console.error('Error tracking event:', error.message)
}
