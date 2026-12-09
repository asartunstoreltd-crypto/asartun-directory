/**
 * The numbers of ONE business: contacts, calls, WhatsApp, views (+ optional daily chart).
 * Location: src/components/stats/BusinessStats.jsx
 * Used on the owner dashboard and the agent dashboard.
 */
import React, { useState } from 'react'
import { useLanguage } from '../../i18n'
import { useDailyStats } from '../../hooks/useStats'
import { StatTile, DailyBars } from './StatsWidgets'

function BusinessStats({ stat, businessId, days, compact = false }) {
  const { t } = useLanguage()
  const [showChart, setShowChart] = useState(false)
  const { rows, loading } = useDailyStats('business_daily_stats', { p_business: businessId, p_days: days }, showChart)

  const s = stat || {}
  const contacts = Number(s.calls || 0) + Number(s.whatsapp || 0)
  const prevContacts = Number(s.prev_calls || 0) + Number(s.prev_whatsapp || 0)
  const noContactsTip = !compact && Number(s.views || 0) >= 10 && contacts === 0

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-4 gap-2">
        <div className="col-span-4 sm:col-span-1">
          <StatTile big label={t('statsContacts')} value={contacts} prev={prevContacts} tone="bg-primary-100" />
        </div>
        <div className="col-span-4 sm:col-span-3 grid grid-cols-3 gap-2">
          <StatTile label={t('calls')} value={s.calls} prev={s.prev_calls} />
          <StatTile label={t('whatsappClicks')} value={s.whatsapp} prev={s.prev_whatsapp} />
          <StatTile label={t('views')} value={s.views} prev={s.prev_views} />
        </div>
      </div>

      <p className="text-sm text-gray-600">
        <span aria-hidden="true">📷 </span>
        {t('statsFromQr')}: <span className="font-semibold text-gray-900">{Number(s.qr_views || 0)}</span>
      </p>

      {noContactsTip && (
        <p className="text-sm text-accent-700 bg-accent-50 rounded-xl p-3">{t('tipNoContacts')}</p>
      )}

      {!compact && (
        <>
          <button
            type="button"
            onClick={() => setShowChart((v) => !v)}
            className="text-primary-600 font-medium text-sm hover:underline"
          >
            {showChart ? t('statsHideChart') : t('statsShowChart')}
          </button>
          {showChart && (loading ? <p className="text-sm text-gray-500">{t('loading')}</p> : <DailyBars rows={rows} />)}
        </>
      )}
    </div>
  )
}

export default BusinessStats
