/**
 * Shown when the address does not exist
 * Location: src/pages/public/NotFound.jsx
 */
import React from 'react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../i18n'

function NotFound() {
  const { t } = useLanguage()
  return (
    <div className="max-w-md mx-auto text-center py-16 px-4">
      <div className="text-6xl mb-4" aria-hidden="true">🧭</div>
      <h1 className="text-xl font-bold text-gray-900 mb-6">{t('pageNotFound')}</h1>
      <Link to="/" className="text-primary-600 font-semibold hover:underline">
        {t('backToHome')}
      </Link>
    </div>
  )
}

export default NotFound
