/**
 * About us - who is behind Asartun Directory
 * Location: src/pages/public/About.jsx
 * Route: /about
 *
 * The words are in src/i18n (keys starting with about...). Read them and change anything that
 * is not exactly true for your company. Office address and WhatsApp come from .env
 * (VITE_OFFICE_ADDRESS, VITE_WHATSAPP_NUMBER).
 */
import React from 'react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../i18n'
import { usePageTitle } from '../../hooks/usePageTitle'
import { formatPhoneForLink } from '../../utils/format'
import AppQr from '../../components/common/AppQr'

const WHATSAPP = formatPhoneForLink(import.meta.env.VITE_WHATSAPP_NUMBER || '')
const ADDRESS = import.meta.env.VITE_OFFICE_ADDRESS || ''

function About() {
  const { t } = useLanguage()
  usePageTitle(`${t('aboutTitle')} | ${t('appName')}`)

  const steps = [t('aboutHow1'), t('aboutHow2'), t('aboutHow3'), t('aboutHow4')]
  const card = 'bg-white rounded-2xl border border-gray-200 p-4 space-y-2'

  return (
    <article className="max-w-2xl mx-auto space-y-5">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-gray-900">{t('aboutTitle')}</h1>
        <p className="text-gray-700">{t('aboutWho')}</p>
      </header>

      <section className={card}>
        <h2 className="font-semibold text-gray-900">{t('aboutWhatTitle')}</h2>
        <p className="text-gray-700">{t('aboutWhat')}</p>
      </section>

      <section className={card}>
        <h2 className="font-semibold text-gray-900">{t('aboutHowTitle')}</h2>
        <ol className="space-y-2">
          {steps.map((text, i) => (
            <li key={text} className="flex gap-3">
              <span className="flex-shrink-0 w-7 h-7 rounded-full bg-primary-600 text-white text-sm font-bold flex items-center justify-center">
                {i + 1}
              </span>
              <span className="text-gray-700">{text}</span>
            </li>
          ))}
        </ol>
        <Link to="/verification" className="inline-block text-primary-600 font-semibold hover:underline">
          {t('aboutVerifyLink')}
        </Link>
      </section>

      <section className={card}>
        <h2 className="font-semibold text-gray-900">{t('aboutPromiseTitle')}</h2>
        <p className="text-gray-700">{t('aboutPromise')}</p>
      </section>

      <AppQr />

      <section className={card}>
        <h2 className="font-semibold text-gray-900">{t('aboutContactTitle')}</h2>
        <p className="text-gray-700">
          Asartun Store Limited
          <br />
          {ADDRESS || 'Argungu, Kebbi State, Nigeria'}
        </p>
        {WHATSAPP && (
          <a
            href={`https://wa.me/${WHATSAPP}`}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-full items-center justify-center gap-2 px-4 py-3 font-semibold rounded-xl bg-[#25D366] text-white hover:bg-[#128C7E] active:scale-95"
          >
            <span aria-hidden="true">💬</span>
            {t('aboutWhatsApp')}
          </a>
        )}
      </section>
    </article>
  )
}

export default About
