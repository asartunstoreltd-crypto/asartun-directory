/**
 * Privacy - what information we keep about businesses and why
 * Location: src/pages/public/Privacy.jsx
 * Route: /privacy
 *
 * The words are in src/i18n (keys starting with privacy...). Read them and change anything
 * that is not exactly true for your company. Have a lawyer read the final text.
 */
import React from 'react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../i18n'
import { usePageTitle } from '../../hooks/usePageTitle'
import { formatPhoneForLink } from '../../utils/format'

const WHATSAPP = formatPhoneForLink(import.meta.env.VITE_WHATSAPP_NUMBER || '')

function Privacy() {
  const { t } = useLanguage()
  usePageTitle(`${t('privacyTitle')} | ${t('appName')}`)

  const card = 'bg-white rounded-2xl border border-gray-200 p-4 space-y-2'
  const sections = [
    ['privacyCollectTitle', 'privacyCollect'],
    ['privacyWhyTitle', 'privacyWhy'],
    ['privacySeeTitle', 'privacySee'],
    ['privacyAgentTitle', 'privacyAgent'],
    ['privacyRemoveTitle', 'privacyRemove'],
  ]

  return (
    <article className="max-w-2xl mx-auto space-y-5">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-gray-900">{t('privacyTitle')}</h1>
        <p className="text-gray-700">{t('privacyIntro')}</p>
      </header>

      {sections.map(([title, body]) => (
        <section key={title} className={card}>
          <h2 className="font-semibold text-gray-900">{t(title)}</h2>
          <p className="text-gray-700">{t(body)}</p>
        </section>
      ))}

      <section className={card}>
        <h2 className="font-semibold text-gray-900">{t('contactUs')}</h2>
        <p className="text-gray-700">{t('privacyContact')}</p>
        {WHATSAPP && (
          <a
            href={`https://wa.me/${WHATSAPP}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-block text-primary-600 font-semibold underline"
          >
            WhatsApp
          </a>
        )}
      </section>

      <p className="text-center">
        <Link to="/" className="text-primary-600 font-medium hover:underline">← {t('appName')}</Link>
      </p>
    </article>
  )
}

export default Privacy
