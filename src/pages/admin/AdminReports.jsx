/**
 * Admin: reports sent by the public about businesses
 * Location: src/pages/admin/AdminReports.jsx
 * Route: /admin/reports      (needs phase13-reports.sql)
 */
import React, { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabaseClient'
import { useLanguage } from '../../i18n'
import { formatPhoneForLink } from '../../utils/format'
import AdminPage from '../../components/admin/AdminPage'
import LoadingSpinner from '../../components/common/LoadingSpinner'

const dateOf = (iso) => (iso ? new Date(iso).toLocaleString() : '—')
const looksLikePhone = (text) => /^[+\d][\d\s-]{8,}$/.test(String(text || '').trim())

function AdminReports() {
  const { t } = useLanguage()
  const [filter, setFilter] = useState('open')
  const [rows, setRows] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    setError('')
    const { data, error: err } = await supabase
      .from('business_reports')
      .select('id, business_id, reason, note, contact, status, admin_note, resolved_at, created_at, business:businesses(id, name)')
      .eq('status', filter)
      .order('created_at', { ascending: filter === 'open' }) // oldest open report first
      .limit(100)
    if (err) {
      console.error('Reports error:', err.message)
      setError(`${t('errorOccurred')}. ${t('checkConnection')}.`)
      setRows([])
    } else {
      setRows(data || [])
    }
    setLoading(false)
  }, [filter, t])

  useEffect(() => {
    load()
  }, [load])

  return (
    <AdminPage title={t('admNavReports')}>
      <div className="flex gap-2" role="tablist">
        {['open', 'resolved'].map((f) => (
          <button
            key={f}
            type="button"
            role="tab"
            aria-selected={filter === f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-full font-medium border-2 ${
              filter === f ? 'bg-primary-600 border-primary-600 text-white' : 'bg-white border-gray-200 text-gray-700'
            }`}
          >
            {t(f === 'open' ? 'reportsOpen' : 'reportsResolved')}
          </button>
        ))}
      </div>

      {error && <div className="p-3 rounded-xl bg-red-50 text-red-700 text-sm" role="alert">{error}</div>}
      {loading && <div className="flex justify-center py-8"><LoadingSpinner /></div>}
      {!loading && !error && rows.length === 0 && <p className="text-center text-gray-500 py-8">{t('reportsNone')}</p>}

      <ul className="space-y-3">
        {rows.map((r) => (
          <ReportRow key={r.id} report={r} onChanged={load} />
        ))}
      </ul>
    </AdminPage>
  )
}

function ReportRow({ report, onChanged }) {
  const { t } = useLanguage()
  const [adminNote, setAdminNote] = useState(report.admin_note || '')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  const setStatus = async (status) => {
    setBusy(true)
    setMessage('')
    const { error } = await supabase
      .from('business_reports')
      .update({ status, admin_note: adminNote.trim() || null })
      .eq('id', report.id)
    setBusy(false)
    if (error) {
      console.error('Report update error:', error.message)
      setMessage(t('errorOccurred'))
      return
    }
    onChanged()
  }

  const phone = looksLikePhone(report.contact) ? formatPhoneForLink(report.contact) : ''

  return (
    <li className="bg-white rounded-2xl border border-gray-200 p-4 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          {report.business ? (
            <Link to={`/business/${report.business.id}`} className="font-bold text-primary-700 hover:underline">
              {report.business.name}
            </Link>
          ) : (
            <span className="font-bold text-gray-900">#{report.business_id}</span>
          )}
          <p className="text-sm text-gray-500">{dateOf(report.created_at)}</p>
        </div>
        <span className="flex-shrink-0 px-3 py-1 rounded-full bg-red-100 text-red-800 text-sm font-medium">
          {t(`reportReason_${report.reason}`)}
        </span>
      </div>

      {report.note && <p className="text-gray-800 whitespace-pre-line">{report.note}</p>}
      {report.contact && (
        <p className="text-sm text-gray-600">
          {t('reportContactShort')}: {report.contact}
          {phone && (
            <>
              {' · '}
              <a href={`https://wa.me/${phone}`} target="_blank" rel="noopener noreferrer" className="text-green-700 underline">
                WhatsApp
              </a>
            </>
          )}
        </p>
      )}

      <div>
        <label htmlFor={`rn-${report.id}`} className="sr-only">{t('reportAdminNote')}</label>
        <textarea
          id={`rn-${report.id}`}
          rows={2}
          maxLength={500}
          placeholder={t('reportAdminNote')}
          value={adminNote}
          onChange={(e) => setAdminNote(e.target.value)}
          disabled={busy}
          className="w-full px-3 py-2 bg-white border-2 border-gray-200 rounded-xl text-sm"
        />
      </div>

      {message && <p className="text-sm text-red-600" role="alert">{message}</p>}

      {report.status === 'open' ? (
        <button
          type="button"
          disabled={busy}
          onClick={() => setStatus('resolved')}
          className="w-full px-4 py-3 rounded-xl bg-green-600 text-white font-semibold disabled:opacity-50"
        >
          ✓ {t('reportMarkResolved')}
        </button>
      ) : (
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm text-gray-500">{t('reportsResolved')}: {dateOf(report.resolved_at)}</span>
          <button
            type="button"
            disabled={busy}
            onClick={() => setStatus('open')}
            className="px-4 py-2 rounded-xl bg-gray-100 text-gray-800 font-semibold disabled:opacity-50"
          >
            {t('reportReopen')}
          </button>
        </div>
      )}
    </li>
  )
}

export default AdminReports
