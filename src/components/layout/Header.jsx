
import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { useLanguage } from '../../i18n'
import LanguageToggle from './LanguageToggle'
import Button from '../common/Button'

function Header() {
  const { t } = useLanguage()
  const { user, profile, logout, isLoggedIn } = useAuth()
  const navigate = useNavigate()

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-gray-200 shadow-sm">
      <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between gap-4">
        <Link to="/" className="flex items-center gap-2 flex-shrink-0" aria-label={t('appName')}>
          <img src="/asartun-logo-64.png" alt="" width="40" height="40" className="h-10 w-10 flex-shrink-0" />
          <span className="font-bold text-base sm:text-xl leading-tight text-gray-900 max-w-[5.5rem] sm:max-w-none">
            {t('appName')}
          </span>
        </Link>

        <div className="flex items-center gap-2">
          <LanguageToggle />

          {isLoggedIn ? (
            <UserMenu user={user} profile={profile} logout={logout} />
          ) : (
            <div className="flex items-center gap-2">
              <span className="hidden sm:block">
                <Button variant="ghost" size="md" onClick={() => navigate('/login')}>{t('login')}</Button>
              </span>
              <Button size="md" onClick={() => navigate('/signup')}>{t('signup')}</Button>
            </div>
          )}
        </div>
      </div>

    </header>
  )
}

function UserMenu({ user, profile, logout }) {
  const { t } = useLanguage()
  const [open, setOpen] = useState(false)

  const dashboardLink = profile?.role === 'admin' ? '/admin'
    : profile?.role === 'agent' ? '/agent'
    : '/owner'
  const dashboardLabel = profile?.role === 'admin' ? t('adminDashboard')
    : profile?.role === 'agent' ? t('agentDashboard')
    : t('myBusinesses')

  return (
    <div className="relative">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center gap-2 p-2 rounded-xl hover:bg-gray-100 transition-colors"
        aria-expanded={open}
        aria-haspopup="true"
      >
        <div className="w-10 h-10 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-bold text-lg">
          {profile?.full_name?.[0]?.toUpperCase() || user?.email?.[0]?.toUpperCase() || 'U'}
        </div>
        <span className="hidden sm:block font-medium text-gray-700">
          {profile?.full_name || user?.email}
        </span>
        <svg className="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} aria-hidden="true" />
          <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-lg border border-gray-200 py-2 z-50 animate-fade-in">
            <div className="px-4 py-3 border-b border-gray-100">
              <p className="font-semibold text-gray-900">{profile?.full_name || user?.email}</p>
              <p className="text-sm text-gray-500 capitalize">{profile?.role || 'owner'}</p>
            </div>

            <Link
              to={dashboardLink}
              className="block px-4 py-3 text-gray-700 hover:bg-gray-50"
              onClick={() => setOpen(false)}
            >
              {dashboardLabel}
            </Link>

            <hr className="my-2 border-gray-100" />

            <button
              onClick={async () => {
                await logout()
                setOpen(false)
              }}
              className="w-full text-left px-4 py-3 text-red-600 hover:bg-gray-50"
            >
              {t('logout')}
            </button>
          </div>
        </>
      )}
    </div>
  )
}

export default Header
