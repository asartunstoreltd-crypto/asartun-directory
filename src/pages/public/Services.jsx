/**
 * Services - offices and services people need every day (NIN, BVN, bank, police, ...)
 * Location: src/pages/public/Services.jsx
 * Route: /services
 *
 * The blocks come from the categories table (column service_group), so the admin can add
 * or move a service in Settings / the database without a new version of the app.
 */
import React, { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { useLanguage } from '../../i18n'
import { useCategories } from '../../hooks/useCategories'
import { usePageTitle } from '../../hooks/usePageTitle'

// Nigeria's national emergency number
const EMERGENCY_NUMBER = '112'
const GROUP_ORDER = ['emergency', 'health', 'id', 'money', 'government', 'utilities']

function Services() {
  const { t } = useLanguage()
  usePageTitle(`${t('svcTitle')} | ${t('appName')}`)
  const { categories, loading } = useCategories()

  const groups = useMemo(() => {
    const by = {}
    categories.filter((c) => c.service_group).forEach((c) => {
      ;(by[c.service_group] = by[c.service_group] || []).push(c)
    })
    const known = GROUP_ORDER.filter((g) => by[g])
    const extra = Object.keys(by).filter((g) => !GROUP_ORDER.includes(g))
    return [...known, ...extra].map((g) => ({ key: g, items: by[g] }))
  }, [categories])

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-gray-900">{t('svcTitle')}</h1>
        <p className="text-gray-700">{t('svcIntro')}</p>
      </header>

      <a
        href={`tel:${EMERGENCY_NUMBER}`}
        className="flex items-center gap-4 p-4 rounded-2xl bg-red-600 text-white active:scale-95"
      >
        <span className="text-4xl" aria-hidden="true">🚨</span>
        <span>
          <span className="block text-xl font-bold">{t('svcEmergencyCall')} {EMERGENCY_NUMBER}</span>
          <span className="block text-sm opacity-90">{t('svcEmergencyHint')}</span>
        </span>
      </a>

      {loading && <p className="text-gray-500">{t('loading')}</p>}

      {groups.map((group) => (
        <section key={group.key} className="space-y-3">
          <h2 className="text-lg font-bold text-gray-900">{t(`svcGroup_${group.key}`) || group.key}</h2>
          <div className="grid grid-cols-2 gap-3">
            {group.items.map((c) => (
              <Link
                key={c.id}
                to={`/search?category=${c.id}`}
                className="flex flex-col items-center gap-2 p-4 rounded-2xl bg-white border-2 border-gray-200 hover:border-primary-300 hover:shadow-md text-center"
              >
                <span className="text-4xl" aria-hidden="true">{c.icon || '🏛️'}</span>
                <span className="text-sm font-semibold text-gray-900 leading-tight">{c.name}</span>
              </Link>
            ))}
          </div>
          {group.key === 'id' && (
            <p className="text-sm text-amber-900 bg-amber-50 border border-amber-200 rounded-xl p-3">
              {t('svcIdTip')}
            </p>
          )}
        </section>
      ))}

      <p className="text-sm text-gray-600 bg-gray-50 rounded-xl p-3">{t('svcDisclaimer')}</p>
    </div>
  )
}

export default Services
