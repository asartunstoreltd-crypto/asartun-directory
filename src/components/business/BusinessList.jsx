import React from 'react'
/**
 * Business List — Grid of business cards with loading/empty states
 * Location: src/components/business/BusinessList.jsx
 */

import { useLanguage } from '../../i18n'
import BusinessCard from './BusinessCard'
import LoadingSpinner from '../common/LoadingSpinner'

function BusinessList({
  businesses,
  loading = false,
  compact = false,
  onView,
  emptyMessage,
  className = '',
}) {
  const { t, language } = useLanguage()

  if (loading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <BusinessCardSkeleton key={i} compact={compact} />
        ))}
      </div>
    )
  }

  if (!businesses || businesses.length === 0) {
    return (
      <div className="text-center py-12 px-4">
        <div className="text-6xl mb-4">🔍</div>
        <h3 className="text-xl font-semibold text-gray-900 mb-2">
          {emptyMessage || t('noResults')}
        </h3>
        <p className="text-gray-500">
          {t('tryAgain')}
        </p>
      </div>
    )
  }

  return (
    <div className={`grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 ${className}`}>
      {businesses.map((business) => (
        <BusinessCard
          key={business.id}
          business={business}
          compact={compact}
          onView={onView}
        />
      ))}
    </div>
  )
}

/* Skeleton loader for BusinessCard */
function BusinessCardSkeleton({ compact }) {
  if (compact) {
    return (
      <div className="bg-white rounded-2xl border border-gray-200 p-4 animate-pulse">
        <div className="flex items-start gap-3">
          <div className="w-20 h-20 rounded-xl bg-gray-200 flex-shrink-0" />
          <div className="flex-1 space-y-3">
            <div className="h-5 bg-gray-200 rounded w-3/4" />
            <div className="h-4 bg-gray-200 rounded w-1/2" />
            <div className="h-4 bg-gray-200 rounded w-1/3" />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden animate-pulse">
      <div className="h-48 bg-gray-200" />
      <div className="p-4 space-y-4">
        <div className="h-12 bg-gray-200 rounded w-1/3" />
        <div className="h-6 bg-gray-200 rounded w-5/6" />
        <div className="h-5 bg-gray-200 rounded w-3/4" />
        <div className="h-5 bg-gray-200 rounded w-1/2" />
        <div className="grid grid-cols-2 gap-3 pt-2 border-t border-gray-100">
          <div className="h-12 bg-gray-200 rounded-xl" />
          <div className="h-12 bg-gray-200 rounded-xl" />
        </div>
      </div>
    </div>
  )
}

export default BusinessList