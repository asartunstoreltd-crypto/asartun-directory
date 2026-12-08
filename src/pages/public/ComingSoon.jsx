/**
 * Temporary page for dashboards that are not built yet (/owner and /agent)
 * Location: src/pages/public/ComingSoon.jsx
 */
import React from 'react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../i18n'

function ComingSoon() {
  const { t } = useLanguage()
  return (
    <div className="max-w-md mx-auto text-center py-16 px-4">
      <div className="text-6xl mb-4" aria-hidden="true">🚧</div>
      <p className="text-lg text-gray-700 mb-6">{t('comingSoon')}</p>
      <Link to="/" className="text-primary-600 font-semibold hover:underline">
        {t('backToHome')}
      </Link>
    </div>
  )
}

export default ComingSoon
