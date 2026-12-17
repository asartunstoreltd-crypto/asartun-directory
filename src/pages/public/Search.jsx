/**
 * Search Page - search by words, city and category
 * Location: src/pages/public/Search.jsx
 *
 * The page address holds the choices, so a search can be shared:
 *   /search?q=pharmacy&city=1&category=3
 */
import React, { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { supabase } from '../../lib/supabaseClient'
import { normalizeSearch } from '../../utils/searchText'
import { useLanguage } from '../../i18n'
import { useCategories } from '../../hooks/useCategories'
import { useCities } from '../../hooks/useCities'
import { useWards } from '../../hooks/useWards'
import { useBusinesses } from '../../hooks/useBusinesses'
import { usePageTitle } from '../../hooks/usePageTitle'
import CategoryIcon from '../../components/business/CategoryIcon'
import BusinessList from '../../components/business/BusinessList'
import Button from '../../components/common/Button'

const PAGE_SIZE = 12

function Search() {
  const { t } = useLanguage()
  const [params, setParams] = useSearchParams()
  usePageTitle(`${t('search')} | ${t('appName')}`)

  // Choices that live in the address bar
  const q = params.get('q') || ''
  const cityId = params.get('city') || ''
  const wardId = params.get('ward') || ''
  const categoryId = params.get('category') || ''

  const [text, setText] = useState(q) // what is typed in the box
  const [page, setPage] = useState(1) // "Show more" adds another page

  const { categories } = useCategories()
  const { cities } = useCities()
  const { wards } = useWards(cityId)

  // Keep the box in step with the address (back button, shared link)
  useEffect(() => setText(q), [q])
  // New search or filter -> start again from the first page
  useEffect(() => setPage(1), [q, cityId, wardId, categoryId])

  // If the words match a category name (e.g. "pharmacy"), include that category
  const searchCategoryIds = useMemo(() => {
    const term = normalizeSearch(q)
    if (term.length < 2) return []
    return categories
      .filter((c) => [c.name_ha, c.name_en].some((n) => n && normalizeSearch(n).includes(term)))
      .map((c) => c.id)
  }, [q, categories])

  const filters = useMemo(
    () => ({
      search: q.trim() || undefined,
      searchCategoryIds,
      categoryId: categoryId ? Number(categoryId) : undefined,
      cityId: cityId ? Number(cityId) : undefined,
      wardId: wardId ? Number(wardId) : undefined,
      limit: PAGE_SIZE * page,
    }),
    [q, searchCategoryIds, categoryId, cityId, wardId, page]
  )

  const { businesses, loading, totalCount, hasMore, error } = useBusinesses(filters)

  // A word that found nothing is written down (once), so the admin sees what people want
  // but is not yet in the directory. The short wait avoids writing while a search is still loading.
  const lastMissRef = React.useRef('')
  useEffect(() => {
    const term = q.trim()
    if (term.length < 2 || loading || error || totalCount > 0 || page !== 1) return
    const key = `${normalizeSearch(term)}|${cityId}|${wardId}|${categoryId}`
    const timer = setTimeout(() => {
      if (lastMissRef.current === key) return
      lastMissRef.current = key
      supabase
        .rpc('log_search_miss', {
          p_term: term,
          p_city_id: cityId ? Number(cityId) : null,
          p_ward_id: wardId ? Number(wardId) : null,
        })
        .then(() => {}, () => {}) // never bother the visitor if this fails
    }, 800)
    return () => clearTimeout(timer)
  }, [q, cityId, wardId, categoryId, loading, error, totalCount, page])

  const setParam = (key, value) => {
    const next = new URLSearchParams(params)
    if (value) next.set(key, String(value))
    else next.delete(key)
    setParams(next, { replace: true })
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    setParam('q', text.trim())
  }

  const hasFilters = Boolean(q || cityId || wardId || categoryId)

  // A ward belongs to one city, so changing the city clears the ward
  const handleCityChange = (value) => {
    const next = new URLSearchParams(params)
    if (value) next.set('city', String(value))
    else next.delete('city')
    next.delete('ward')
    setParams(next, { replace: true })
  }

  return (
    <div className="space-y-5">
      {/* Words */}
      <form onSubmit={handleSubmit} className="flex gap-2">
        <label htmlFor="search-box" className="sr-only">{t('searchLabel')}</label>
        <input
          id="search-box"
          type="search"
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder={t('searchPlaceholder')}
          className="flex-1 min-w-0 px-4 py-4 text-lg bg-white border-2 border-gray-200 rounded-2xl focus:outline-none focus:border-primary-500 focus:ring-4 focus:ring-primary-500/30"
          autoComplete="off"
        />
        <Button type="submit" size="md">{t('search')}</Button>
      </form>

      {/* City */}
      <div>
        <label htmlFor="search-city" className="block text-sm font-medium text-gray-700 mb-2">
          {t('city')}
        </label>
        <select
          id="search-city"
          value={cityId}
          onChange={(e) => handleCityChange(e.target.value)}
          className="w-full px-4 py-3 text-lg bg-white border-2 border-gray-200 rounded-2xl focus:outline-none focus:border-primary-500 focus:ring-4 focus:ring-primary-500/30"
        >
          <option value="">{t('allCities')}</option>
          {cities.map((city) => (
            <option key={city.id} value={city.id}>{city.name}</option>
          ))}
        </select>
      </div>

      {/* Ward (only after a city is chosen and it has wards) */}
      {cityId && wards.length > 0 && (
        <div>
          <label htmlFor="search-ward" className="block text-sm font-medium text-gray-700 mb-2">
            {t('ward')}
          </label>
          <select
            id="search-ward"
            value={wardId}
            onChange={(e) => setParam('ward', e.target.value)}
            className="w-full px-4 py-3 text-lg bg-white border-2 border-gray-200 rounded-2xl focus:outline-none focus:border-primary-500 focus:ring-4 focus:ring-primary-500/30"
          >
            <option value="">{t('allWards')}</option>
            {wards.map((w) => (
              <option key={w.id} value={w.id}>{w.name}</option>
            ))}
          </select>
        </div>
      )}

      {/* Categories (tap again to remove the choice) */}
      <div>
        <p className="text-sm font-medium text-gray-700 mb-2">{t('categories')}</p>
        <div className="flex gap-3 overflow-x-auto pb-3">
          {categories.map((category) => (
            <CategoryIcon
              key={category.id}
              category={category}
              selected={String(category.id) === categoryId}
              onClick={() =>
                setParam('category', String(category.id) === categoryId ? '' : category.id)
              }
            />
          ))}
        </div>
      </div>

      {/* Count + clear */}
      <div className="flex items-center justify-between">
        <p className="text-gray-600">
          {loading ? t('loading') : `${totalCount} ${t('resultsCount')}`}
        </p>
        {hasFilters && (
          <button
            type="button"
            onClick={() => setParams({}, { replace: true })}
            className="text-primary-600 font-medium hover:underline"
          >
            {t('clearFilters')}
          </button>
        )}
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-red-50 text-red-700 text-sm" role="alert">
          {t('errorOccurred')}. {t('checkConnection')}.
        </div>
      )}

      <BusinessList businesses={businesses} loading={loading && page === 1} emptyMessage={t('noResults')} />

      {hasMore && !loading && (
        <div className="text-center pt-2">
          <Button variant="outline" onClick={() => setPage((n) => n + 1)}>
            {t('loadMore')}
          </Button>
        </div>
      )}
    </div>
  )
}

export default Search
