import React from 'react'
/**
 * Category Icon — Big emoji icon with label for category chips
 * Location: src/components/business/CategoryIcon.jsx
 */

import { useLanguage } from '../../i18n'

function CategoryIcon({ category, onClick, selected = false, className = '' }) {
  const { t, language } = useLanguage()

  // Get name in current language
  const name = language === 'ha' ? category.name_ha : category.name_en
  const icon = category.icon || '🏪'

  // Not clickable (e.g. inside a business card): show a small badge instead
  // of a button. A button inside a link is invalid HTML.
  if (!onClick) {
    return (
      <span
        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gray-100 text-gray-800 text-sm font-medium ${className}`}
      >
        <span aria-hidden="true">{icon}</span>
        {name}
      </span>
    )
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className={`
        flex flex-col items-center gap-2
        px-4 py-4 rounded-2xl
        transition-all duration-200
        focus:outline-none focus-visible:ring-4 focus-visible:ring-primary-500/30
        min-w-[90px]
        ${selected
          ? 'bg-primary-100 border-2 border-primary-500 shadow-lg shadow-primary-500/25'
          : 'bg-white border-2 border-gray-200 hover:border-primary-300 hover:shadow-md'
        }
        ${className}
      `}
      aria-pressed={selected}
    >
      <span className="text-4xl" aria-hidden="true">{icon}</span>
      <span className="text-sm font-semibold text-gray-900 text-center leading-tight">
        {name}
      </span>
    </button>
  )
}

export default CategoryIcon