/**
 * Admin Dashboard - the numbers that need your attention + links
 * Location: src/pages/admin/AdminDashboard.jsx
 * Route: /admin   (protected by RequireRole in App.jsx; the database checks again)
 */
import React, { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabaseClient'
import { useAuth } from '../../contexts/AuthContext'
import { useLanguage } from '../../i18n'
import { formatNaira } from '../../utils/format'
import LoadingSpinner from '../../components/common/LoadingSpinner'
import AdminActivity from '../../components/stats/AdminActivity'

function AdminDashboard() {
  const { t } = useLanguage()
  const { profile } = useAuth()
  const [stats, setStats] = useState(null)
  const [openReports, setOpenReports] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    const { data, error: err } = await supabase.rpc('admin_stats')
    if (err) {
      console.error('Admin stats error:', err.message)
      setError(`${t('errorOccurred')}. ${t('checkConnection')}.`)
    } else {
      setStats(data?.[0] || null)
    }
    // open public reports (0 if phase13-reports.sql is not run yet)
    const { count } = await supabase
      .from('business_reports')
      .select('id', { count: 'exact', head: true })
      .eq('status', 'open')
    setOpenReports(count || 0)
    setLoading(false)
  }, [t])

  useEffect(() => {
    load()
  }, [load])

  const n = (key) => Number(stats?.[key] || 0)

  const cards = [
    { to: '/admin/business-approvals?filter=pending', label: t('admStatPending'), value: n('pending'), tone: n('pending') > 0 ? 'bg-yellow-50 border-yellow-200' : 'bg-white border-gray-200' },
    { to: '/admin/business-approvals?filter=expiring', label: t('admStatExpiring'), value: n('expiring_soon'), tone: n('expiring_soon') > 0 ? 'bg-orange-50 border-orange-200' : 'bg-white border-gray-200' },
    { to: '/admin/business-approvals?filter=expiring', label: t('expired'), value: n('expired'), tone: n('expired') > 0 ? 'bg-red-50 border-red-200' : 'bg-white border-gray-200' },
    { label: t('statusApproved'), value: n('approved'), tone: 'bg-white border-gray-200' },
    { label: t('verified'), value: n('verified'), tone: 'bg-white border-gray-200' },
    { label: t('admStatAgents'), value: n('agents'), tone: 'bg-white border-gray-200' },
  ]

  const tiles = [
    { to: '/admin/business-approvals', icon: '🏪', label: t('admNavBusinesses'), badge: n('pending') },
    { to: '/admin/agents', icon: '🧑‍💼', label: t('admNavAgents'), badge: 0 },
    { to: '/admin/reports', icon: '🚩', label: t('admNavReports'), badge: openReports },
    { to: '/admin/settings', icon: '⚙️', label: t('admNavSettings'), badge: 0 },
  ]

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-gray-900">{t('adminDashboard')}</h1>
          <p className="text-gray-500 truncate">
            {t('admWelcome')}, {profile?.full_name || 'Admin'}
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          disabled={loading}
          className="flex-shrink-0 px-4 py-3 rounded-xl border-2 border-gray-200 bg-white font-medium hover:bg-gray-50 disabled:opacity-50"
        >
          ↻ {t('admRefresh')}
        </button>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-red-50 text-red-700 text-sm" role="alert">
          {error}
        </div>
      )}

      {loading && !stats ? (
        <div className="flex justify-center py-10">
          <LoadingSpinner />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {cards.map((card) => {
              const body = (
                <>
                  <div className="text-3xl font-bold text-gray-900">{card.value}</div>
                  <div className="text-sm text-gray-600 mt-1">{card.label}</div>
                </>
              )
              const cls = `rounded-2xl border p-4 ${card.tone}`
              return card.to ? (
                <Link key={card.label} to={card.to} className={`${cls} block hover:shadow-md`}>{body}</Link>
              ) : (
                <div key={card.label} className={cls}>{body}</div>
              )
            })}
          </div>

          <div className="rounded-2xl border border-gray-200 bg-white p-4 flex items-center justify-between gap-3">
            <span className="text-gray-600">{t('admStatUnpaid')}</span>
            <span className="text-xl font-bold text-gray-900">{formatNaira(n('unpaid_commission'))}</span>
          </div>
        </>
      )}

      <AdminActivity />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {tiles.map((tile) => (
          <Link
            key={tile.to}
            to={tile.to}
            className="relative rounded-2xl bg-primary-600 text-white p-5 text-center font-semibold hover:bg-primary-700"
          >
            <div className="text-3xl mb-2" aria-hidden="true">{tile.icon}</div>
            {tile.label}
            {tile.badge > 0 && (
              <span className="absolute top-3 right-3 min-w-[1.75rem] h-7 px-2 rounded-full bg-yellow-400 text-gray-900 text-sm font-bold flex items-center justify-center">
                {tile.badge}
              </span>
            )}
          </Link>
        ))}
      </div>
    </div>
  )
}

export default AdminDashboard
