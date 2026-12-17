/**
 * Footer - simple, with real contact details
 * Location: src/components/layout/Footer.jsx
 *
 * Put your real details in .env (and in Vercel > Settings > Environment Variables):
 *   VITE_WHATSAPP_NUMBER=08012345678      (your WhatsApp number)
 *   VITE_OFFICE_ADDRESS=No. 1 Example Road, Argungu
 * Nothing is shown for a detail that is not filled in.
 */
import React from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useLanguage } from '../../i18n'
import { useAuth } from '../../contexts/AuthContext'
import InstallButton from '../common/InstallButton'
import { formatPhoneForLink } from '../../utils/format'

const WHATSAPP = formatPhoneForLink(import.meta.env.VITE_WHATSAPP_NUMBER || '')
const ADDRESS = import.meta.env.VITE_OFFICE_ADDRESS || ''

function Footer() {
  const { t, language, toggleLanguage } = useLanguage()
  const { isLoggedIn, profile, logout } = useAuth()
  const navigate = useNavigate()

  // What the links say and where they go depends on who is logged in
  const role = profile?.role
  const addPath = !isLoggedIn ? '/signup' : role === 'agent' ? '/agent/new' : role === 'owner' ? '/owner/new' : null
  const dashPath = role === 'admin' ? '/admin' : role === 'agent' ? '/agent' : '/owner'
  const dashLabel = role === 'admin' ? t('adminDashboard') : role === 'agent' ? t('agentDashboard') : t('myBusinesses')

  const handleLogout = async () => {
    await logout()
    navigate('/')
  }
  const linkClass = 'block text-gray-600 hover:text-primary-600 text-sm py-1'

  return (
    <footer className="bg-white border-t-4 border-accent-500 mt-auto">
      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 text-center md:text-left">
          {/* About */}
          <div>
            <div className="flex items-center justify-center md:justify-start gap-2 mb-2">
              <img src="/asartun-logo-64.png" alt="" width="32" height="32" className="h-8 w-8" loading="lazy" />
              <h3 className="font-bold text-gray-900">{t('appName')}</h3>
            </div>
            <p className="text-gray-600 text-sm leading-relaxed">{t('tagline')}</p>
          </div>

          {/* Links */}
          <div>
            <h3 className="font-bold text-gray-900 mb-2">{t('forOwners')}</h3>
            <nav>
              {addPath && <Link to={addPath} className={linkClass}>{t('addBusiness')}</Link>}
              {isLoggedIn ? (
                <>
                  <Link to={dashPath} className={linkClass}>{dashLabel}</Link>
                  <button type="button" onClick={handleLogout} className={`${linkClass} w-full md:w-auto mx-auto md:mx-0`}>
                    {t('logout')}
                  </button>
                </>
              ) : (
                <Link to="/login" className={linkClass}>{t('login')}</Link>
              )}
              <Link to="/search" className={linkClass}>{t('search')}</Link>
              <Link to="/services" className={linkClass}>{t('svcTitle')}</Link>
              <Link to="/about" className={linkClass}>{t('aboutTitle')}</Link>
              <Link to="/verification" className={linkClass}>{t('verifTitle')}</Link>
              <Link to="/privacy" className={linkClass}>{t('privacyLink')}</Link>
            </nav>
          </div>

          {/* Contact and language */}
          <div>
            <h3 className="font-bold text-gray-900 mb-2">{t('contactUs')}</h3>
            <p className="text-gray-600 text-sm mb-3">
              Asartun Store Limited
              <br />
              {ADDRESS || 'Argungu, Kebbi State, Nigeria'}
            </p>
            <div className="flex flex-wrap items-center justify-center md:justify-start gap-2">
              {WHATSAPP && (
                <a
                  href={`https://wa.me/${WHATSAPP}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-2 px-3 py-2 bg-[#25D366] text-white rounded-xl text-sm font-semibold hover:bg-[#128C7E]"
                >
                  <span aria-hidden="true">💬</span> WhatsApp
                </a>
              )}
              <InstallButton />
              <button
                type="button"
                onClick={toggleLanguage}
                className="inline-flex items-center gap-2 px-3 py-2 bg-gray-100 rounded-xl text-sm font-medium text-gray-700 hover:bg-gray-200"
              >
                <span aria-hidden="true">{language === 'ha' ? '🇬🇧' : '🇳🇬'}</span>
                {language === 'ha' ? 'English' : 'Hausa'}
              </button>
            </div>
          </div>
        </div>

        <hr className="my-5 border-gray-200" />
        <p className="text-center text-sm text-gray-500">
          &copy; {new Date().getFullYear()} Asartun Store Limited. {t('rightsReserved')}
        </p>
      </div>
    </footer>
  )
}

export default Footer
