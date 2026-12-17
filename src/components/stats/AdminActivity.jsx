/**
 * Admin: activity of the whole directory (views, calls, WhatsApp, new businesses),
 * the most contacted businesses and the listings about to expire.
 * Location: src/components/stats/AdminActivity.jsx
 */
import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabaseClient'
import { useLanguage } from '../../i18n'
import { useAdminOverview, useDailyStats } from '../../hooks/useStats'
import { PeriodToggle, StatTile, DailyBars } from './StatsWidgets'
import SearchMisses from './SearchMisses'

function AdminActivity() {
  const { t } = useLanguage()
  const [days, setDays] = useState(30)
  const { overview, top, loading, error } = useAdminOverview(days)
  const { rows: daily } = useDailyStats('admin_daily_totals', { p_days: days })
  const [expiring, setExpiring] = useState([])

  // Listings that end in the next 7 days (shown so you can ask for renewal in time)
  useEffect(() => {
    const now = new Date()
    const soon = new Date(now.getTime() + 7 * 86400000)
    supabase
      .from('businesses')
      .select('id, name, package, expires_at')
      .eq('status', 'approved')
      .gt('expires_at', now.toISOString())
      .lte('expires_at', soon.toISOString())
      .order('expires_at', { ascending: true })
      .limit(5)
      .then(({ data }) => setExpiring(data || []))
  }, [])

  const o = overview || {}
  const contacts = Number(o.calls || 0) + Number(o.whatsapp || 0)
  const prevContacts = Number(o.prev_calls || 0) + Number(o.prev_whatsapp || 0)
  const daysLeft = (iso) => Math.max(0, Math.ceil((new Date(iso) - new Date()) / 86400000))

  return (
    <section className="space-y-4" aria-labelledby="activity-heading">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 id="activity-heading" className="text-lg font-bold text-gray-900">{t('admActivityTitle')}</h2>
        <PeriodToggle days={days} onChange={setDays} />
      </div>

      {error && <div className="p-3 rounded-xl bg-red-50 text-red-700 text-sm" role="alert">{t('errorOccurred')}. {t('checkConnection')}.</div>}

      {loading && !overview ? (
        <p className="text-sm text-gray-500">{t('loading')}</p>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            <StatTile label={t('statsContacts')} value={contacts} prev={prevContacts} tone="bg-primary-100" />
            <StatTile label={t('calls')} value={o.calls} prev={o.prev_calls} />
            <StatTile label={t('whatsappClicks')} value={o.whatsapp} prev={o.prev_whatsapp} />
            <StatTile label={t('views')} value={o.views} prev={o.prev_views} />
            <StatTile label={t('statsFromQr')} value={o.qr_views} />
            <StatTile label={t('admNewBusinesses')} value={o.new_businesses} prev={o.prev_new_businesses} tone="bg-accent-50" />
          </div>
          <p className="text-xs text-gray-500">{t('statsVsPrevious')}</p>

          <div className="bg-white rounded-2xl border border-gray-200 p-4">
            <DailyBars rows={daily} />
          </div>

          <div className="bg-white rounded-2xl border border-gray-200 p-4 space-y-2">
            <h3 className="font-semibold text-gray-900">{t('admTopBusinesses')}</h3>
            {top.length === 0 ? (
              <p className="text-sm text-gray-500">{t('statsNoData')}</p>
            ) : (
              <ol className="divide-y divide-gray-100">
                {top.map((b, i) => (
                  <li key={b.business_id} className="py-2 flex items-center gap-3">
                    <span className="w-5 text-gray-400">{i + 1}</span>
                    <Link to={`/business/${b.business_id}`} className="flex-1 min-w-0 truncate font-medium text-gray-900 hover:underline">
                      {b.name}
                    </Link>
                    <span className="text-sm text-gray-600 flex-shrink-0">
                      <span aria-hidden="true">📞</span> {Number(b.calls)} · <span aria-hidden="true">💬</span> {Number(b.whatsapp)} · <span aria-hidden="true">👁</span> {Number(b.views)}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </>
      )}

      <SearchMisses days={days} />

      {expiring.length > 0 && (
        <div className="bg-orange-50 border border-orange-200 rounded-2xl p-4 space-y-2">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-semibold text-gray-900">{t('admExpiringList')}</h3>
            <Link to="/admin/business-approvals?filter=expiring" className="text-primary-700 font-medium text-sm hover:underline">
              {t('viewAll')}
            </Link>
          </div>
          <ul className="divide-y divide-orange-100">
            {expiring.map((b) => (
              <li key={b.id} className="py-2 flex items-center justify-between gap-3">
                <span className="min-w-0 truncate text-gray-900">{b.name}</span>
                <span className="flex-shrink-0 text-sm text-orange-800">{t('daysLeft')}: {daysLeft(b.expires_at)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}

export default AdminActivity
