/**
 * Home Page - the first thing visitors see
 * Location: src/pages/public/Home.jsx
 *
 * Visitors are people LOOKING for a business, so the top of the page has
 * only: search box, city, big category icons.
 * Lists appear below ONLY when there is something worth showing.
 * Business owners get one small line at the bottom (and links in the footer).
 */
import React, { useState, useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useLanguage } from '../../i18n'
import { useAuth } from '../../contexts/AuthContext'
import { useCategories } from '../../hooks/useCategories'
import { useCities } from '../../hooks/useCities'
import { useWards } from '../../hooks/useWards'
import { useBusinesses } from '../../hooks/useBusinesses'
import CategoryIcon from '../../components/business/CategoryIcon'
import BusinessList from '../../components/business/BusinessList'
import Button from '../../components/common/Button'

// Show the "recently added" list only when the directory has at least this
// many businesses. A nearly empty list makes people lose trust.
const MIN_FOR_RECENT = 6

// The city a visitor chose is remembered on their phone (saves a step and data)
const CITY_KEY = 'asartun-city'
const readSavedCity = () => {
  try {
    return localStorage.getItem(CITY_KEY) || ''
  } catch {
    return ''
  }
}
const WARD_KEY = 'asartun-ward'
const readSavedWard = () => {
  try {
    return localStorage.getItem(WARD_KEY) || ''
  } catch {
    return ''
  }
}
const saveWard = (value) => {
  try {
    if (value) localStorage.setItem(WARD_KEY, value)
    else localStorage.removeItem(WARD_KEY)
  } catch {
    // storage blocked - not a problem
  }
}
const saveCity = (value) => {
  try {
    if (value) localStorage.setItem(CITY_KEY, value)
    else localStorage.removeItem(CITY_KEY)
  } catch {
    // storage blocked - not a problem
  }
}

function Home() {
  const { t } = useLanguage()
  const { isLoggedIn } = useAuth()
  const navigate = useNavigate()

  const { categories, loading: categoriesLoading } = useCategories()
  const { cities } = useCities()

  // Paid "featured" and "premium" listings
  const featuredFilters = useMemo(() => ({ featured: true, limit: 8 }), [])
  // Everyone else, newest first
  const recentFilters = useMemo(
    () => ({ excludeFeatured: true, sortBy: 'created_at', limit: 8 }),
    []
  )

  const {
    businesses: featuredBusinesses,
    loading: featuredLoading,
    totalCount: featuredTotal,
  } = useBusinesses(featuredFilters)
  const {
    businesses: recentBusinesses,
    loading: recentLoading,
    totalCount: recentTotal,
  } = useBusinesses(recentFilters)

  const [savedCityId, setSavedCityId] = useState(readSavedCity)
  const [savedWardId, setSavedWardId] = useState(readSavedWard)
  const [searchQuery, setSearchQuery] = useState('')

  // The <select> gives text ("3") but ids are numbers (3), so compare as text.
  // A saved city that no longer exists is ignored.
  const selectedCity = cities.find((c) => String(c.id) === String(savedCityId))
  const selectedCityId = selectedCity ? String(selectedCity.id) : ''

  // Wards of the chosen city. A saved ward that is not in this city is ignored.
  const { wards } = useWards(selectedCityId)
  const selectedWard = wards.find((w) => String(w.id) === String(savedWardId))
  const selectedWardId = selectedWard ? String(selectedWard.id) : ''

  const handleCityChange = (value) => {
    setSavedCityId(value)
    saveCity(value)
    // a ward belongs to one city, so a new city clears the ward
    setSavedWardId('')
    saveWard('')
  }

  const handleWardChange = (value) => {
    setSavedWardId(value)
    saveWard(value)
  }

  const handleSearch = (e) => {
    e.preventDefault()
    const params = new URLSearchParams()
    if (searchQuery.trim()) params.set('q', searchQuery.trim())
    if (selectedCityId) params.set('city', selectedCityId)
    if (selectedWardId) params.set('ward', selectedWardId)
    navigate(`/search?${params.toString()}`)
  }

  const handleCategoryClick = (categoryId) => {
    const params = new URLSearchParams({ category: String(categoryId) })
    if (selectedCityId) params.set('city', selectedCityId)
    if (selectedWardId) params.set('ward', selectedWardId)
    navigate(`/search?${params.toString()}`)
  }

  const displayCategories = categories.slice(0, 8)

  // Paying customers are always shown, even if there is only one.
  const showFeatured = !featuredLoading && featuredBusinesses.length > 0
  // The newest list needs enough businesses in total to look alive.
  const showRecent =
    !recentLoading &&
    recentBusinesses.length > 0 &&
    featuredTotal + recentTotal >= MIN_FOR_RECENT

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {/* ===== HERO PHOTO (small file, search stays on the first screen) ===== */}
      <section className="relative overflow-hidden rounded-3xl bg-primary-800">
        <img
          src="/images/hero-gate.webp"
          alt=""
          width="449"
          height="287"
          decoding="async"
          className="w-full h-44 sm:h-56 object-cover"
          style={{ objectPosition: '50% 30%' }}
        />
        <div className="absolute inset-0 bg-gradient-to-t from-primary-900/90 via-primary-900/50 to-primary-900/10" />
        <div className="absolute bottom-0 left-0 right-0 p-4 sm:p-6 text-white">
          <span className="block w-12 h-1 rounded-full bg-accent-400 mb-2" aria-hidden="true" />
          <h1 className="text-2xl font-bold leading-tight">{t('heroTitle')}</h1>
          <p className="text-sm text-white/90 mt-1">{t('heroSub')}</p>
        </div>
      </section>

      {/* ===== SEARCH ===== */}
      <section aria-labelledby="search-heading">
        <h2 id="search-heading" className="sr-only">{t('search')}</h2>

        <form onSubmit={handleSearch} className="space-y-4">
          <div className="relative">
            <label htmlFor="home-search" className="sr-only">{t('searchLabel')}</label>
            <input
              id="home-search"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t('searchPlaceholder')}
              className="w-full px-5 py-5 pl-14 text-lg bg-gray-50 border-2 border-gray-200 rounded-2xl focus:outline-none focus:border-primary-500 focus:ring-4 focus:ring-primary-500/30"
              autoComplete="off"
            />
            <svg
              className="absolute left-4 top-1/2 -translate-y-1/2 w-7 h-7 text-gray-400"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>

          <div>
            <label htmlFor="home-city" className="block text-sm font-medium text-gray-700 mb-2">
              {t('city')}
            </label>
            <select
              id="home-city"
              value={selectedCityId}
              onChange={(e) => handleCityChange(e.target.value)}
              className="w-full px-5 py-4 text-lg bg-white border-2 border-gray-200 rounded-2xl focus:outline-none focus:border-primary-500 focus:ring-4 focus:ring-primary-500/30"
            >
              <option value="">{t('allCities')}</option>
              {cities.map((city) => (
                <option key={city.id} value={city.id}>
                  {city.name}
                </option>
              ))}
            </select>
          </div>

          {selectedCityId && wards.length > 0 && (
            <div>
              <label htmlFor="home-ward" className="block text-sm font-medium text-gray-700 mb-2">
                {t('ward')}
              </label>
              <select
                id="home-ward"
                value={selectedWardId}
                onChange={(e) => handleWardChange(e.target.value)}
                className="w-full px-5 py-4 text-lg bg-white border-2 border-gray-200 rounded-2xl focus:outline-none focus:border-primary-500 focus:ring-4 focus:ring-primary-500/30"
              >
                <option value="">{t('allWards')}</option>
                {wards.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <Button type="submit" size="xl" fullWidth>
            {t('search')}
          </Button>
        </form>
      </section>

      {/* ===== IMPORTANT PLACES (NIN, BVN, bank, police ...) ===== */}
      <Link
        to="/services"
        className="flex items-center gap-4 p-4 rounded-2xl bg-white border-2 border-primary-200 hover:border-primary-400 hover:shadow-md"
      >
        <span className="text-4xl" aria-hidden="true">🏛️</span>
        <span className="min-w-0">
          <span className="block font-bold text-gray-900">{t('svcHomeTitle')}</span>
          <span className="block text-sm text-gray-600">{t('svcHomeText')}</span>
        </span>
      </Link>

      {/* ===== CATEGORIES ===== */}
      <section aria-labelledby="categories-heading" className="space-y-4">
        <h2 id="categories-heading" className="text-xl font-bold text-gray-900">
          {t('popularCategories')}
        </h2>

        <div className="flex gap-3 overflow-x-auto pb-4">
          {categoriesLoading ? (
            [1, 2, 3, 4, 5, 6].map((i) => <CategoryIconSkeleton key={i} />)
          ) : (
            <>
              {displayCategories.map((category) => (
                <CategoryIcon
                  key={category.id}
                  category={category}
                  onClick={() => handleCategoryClick(category.id)}
                />
              ))}
              {/* "More" tile - a link styled like the category tiles */}
              <Link
                to="/search"
                className="flex-shrink-0 flex flex-col items-center gap-2 px-4 py-4 rounded-2xl bg-gray-100 border-2 border-gray-200 min-w-[90px] hover:border-primary-300"
              >
                <span className="text-4xl" aria-hidden="true">➕</span>
                <span className="text-sm font-semibold text-gray-600 text-center">{t('more')}</span>
              </Link>
            </>
          )}
        </div>
      </section>

      {/* ===== FROM KEBBI: two photos that open a search ===== */}
      <section aria-labelledby="kebbi-heading" className="space-y-3">
        <h2 id="kebbi-heading" className="text-xl font-bold text-gray-900">{t('fromKebbi')}</h2>
        <div className="grid grid-cols-2 gap-3">
          {[
            { img: '/images/shinkafa.webp', label: t('riceLabel') },
            { img: '/images/albasa.webp', label: t('onionLabel') },
          ].map((item) => (
            <Link
              key={item.img}
              to={`/search?q=${encodeURIComponent(item.label)}`}
              className="group relative block overflow-hidden rounded-2xl aspect-square bg-primary-800"
            >
              <img
                src={item.img}
                alt=""
                width="400"
                height="400"
                loading="lazy"
                decoding="async"
                className="absolute inset-0 w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
              />
              <span className="absolute inset-0 bg-gradient-to-t from-primary-900/85 via-transparent to-transparent" />
              <span className="absolute bottom-0 left-0 p-3 text-white text-lg font-bold">{item.label}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* ===== FEATURED (only when there are some) ===== */}
      {showFeatured && (
        <section aria-labelledby="featured-heading" className="space-y-4">
          <h2 id="featured-heading" className="text-xl font-bold text-gray-900 flex items-center gap-2">
            <span className="inline-flex items-center justify-center w-9 h-9 rounded-full bg-accent-100 text-xl" aria-hidden="true">⭐</span>
            {t('featuredBusinesses')}
          </h2>
          <BusinessList businesses={featuredBusinesses} loading={false} emptyMessage={t('noResults')} />
        </section>
      )}

      {/* ===== RECENTLY ADDED (only when the directory has enough businesses) ===== */}
      {showRecent && (
        <section aria-labelledby="recent-heading" className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 id="recent-heading" className="text-xl font-bold text-gray-900">
              {t('recentBusinesses')}
            </h2>
            <Link to="/search" className="text-primary-600 font-medium text-sm hover:underline">
              {t('viewAll')}
            </Link>
          </div>
          <BusinessList businesses={recentBusinesses} loading={false} emptyMessage={t('noResults')} />
        </section>
      )}

      {/* ===== ONE SMALL LINE FOR BUSINESS OWNERS ===== */}
      <p className="text-center text-sm text-gray-600 pt-2">
        {t('ownerCtaLine')}{' '}
        <Link
          to={isLoggedIn ? '/owner/new' : '/signup'}
          className="font-semibold text-primary-600 hover:underline"
        >
          {t('ownerCtaLink')}
        </Link>
      </p>
    </div>
  )
}

function CategoryIconSkeleton() {
  return (
    <div className="flex flex-col items-center gap-2 px-4 py-4 rounded-2xl bg-white border-2 border-gray-200 min-w-[90px] animate-pulse">
      <div className="w-12 h-12 bg-gray-200 rounded-full" />
      <div className="h-4 bg-gray-200 rounded w-full" />
    </div>
  )
}

export default Home
