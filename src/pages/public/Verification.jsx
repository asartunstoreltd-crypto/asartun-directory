/**
 * "How we verify" - explains the Verified badge in plain words
 * Location: src/pages/public/Verification.jsx
 * Route: /verification
 *
 * IMPORTANT: the text lives in src/i18n (keys starting with verif...). It must describe
 * what your team REALLY does. Change the words if your practice is different.
 */
import React from 'react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../i18n'
import { usePageTitle } from '../../hooks/usePageTitle'
import { formatPhoneForLink } from '../../utils/format'

const OFFICE = formatPhoneForLink(import.meta.env.VITE_WHATSAPP_NUMBER || '')

function Verification() {
  const { t } = useLanguage()
  usePageTitle(`${t('verifTitle')} | ${t('appName')}`)

  const reportHref = OFFICE
    ? `https://wa.me/${OFFICE}?text=${encodeURIComponent(t('verifReportMessage'))}`
    : ''

  const methods = [
    ['🚶', t('verifMethodVisitTitle'), t('verifMethodVisitText')],
    ['📞', t('verifMethodPhoneTitle'), t('verifMethodPhoneText')],
    ['📄', t('verifMethodDocumentsTitle'), t('verifMethodDocumentsText')],
  ]

  return (
    <article className="max-w-2xl mx-auto space-y-5">
      <header className="space-y-2">
        <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-green-100 text-green-800 text-sm font-medium">
          ✓ {t('verified')}
        </span>
        <h1 className="text-2xl font-bold text-gray-900">{t('verifTitle')}</h1>
        <p className="text-gray-700">{t('verifIntro')}</p>
      </header>

      <section className="bg-white rounded-2xl border border-gray-200 p-4 space-y-3">
        <h2 className="font-semibold text-gray-900">{t('verifHowTitle')}</h2>
        <ul className="space-y-3">
          {methods.map(([icon, title, text]) => (
            <li key={title} className="flex gap-3">
              <span className="text-2xl" aria-hidden="true">{icon}</span>
              <div>
                <p className="font-semibold text-gray-900">{title}</p>
                <p className="text-sm text-gray-700">{text}</p>
              </div>
            </li>
          ))}
        </ul>
        <p className="text-sm text-gray-600">{t('verifRecord')}</p>
      </section>

      <section className="bg-white rounded-2xl border border-gray-200 p-4 space-y-2">
        <h2 className="font-semibold text-gray-900">{t('verifRulesTitle')}</h2>
        <ul className="list-disc pl-5 text-sm text-gray-700 space-y-1">
          <li>{t('verifRule1')}</li>
          <li>{t('verifRule2')}</li>
          <li>{t('verifRule3')}</li>
        </ul>
      </section>

      <section className="bg-amber-50 border border-amber-200 rounded-2xl p-4 space-y-2">
        <h2 className="font-semibold text-gray-900">{t('verifNotVerifiedTitle')}</h2>
        <p className="text-sm text-gray-700">{t('verifNotVerifiedText')}</p>
      </section>

      <section className="space-y-2">
        <h2 className="font-semibold text-gray-900">{t('verifReportTitle')}</h2>
        <p className="text-sm text-gray-700">{t('verifReportText')}</p>
        {reportHref && (
          <a
            href={reportHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-full items-center justify-center gap-2 px-4 py-3 font-semibold rounded-xl bg-[#25D366] text-white hover:bg-[#128C7E] active:scale-95"
          >
            <span aria-hidden="true">💬</span>
            {t('verifReportButton')}
          </a>
        )}
      </section>

      <Link to="/search" className="inline-block text-primary-600 font-semibold hover:underline">
        {t('search')}
      </Link>
    </article>
  )
}

export default Verification
