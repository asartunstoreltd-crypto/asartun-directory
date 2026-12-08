/**
 * Common frame for the admin pages: back link + title.
 * Location: src/components/admin/AdminPage.jsx
 */
import React from 'react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../i18n'

function AdminPage({ title, children }) {
  const { t } = useLanguage()
  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <div>
        <Link to="/admin" className="text-primary-600 font-medium hover:underline">
          ← {t('admBack')}
        </Link>
        <h1 className="text-2xl font-bold text-gray-900 mt-2">{title}</h1>
      </div>
      {children}
    </div>
  )
}

export default AdminPage
