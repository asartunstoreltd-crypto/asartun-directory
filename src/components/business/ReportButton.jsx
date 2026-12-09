/**
 * "Report this business" - a small form on the business page
 * Location: src/components/business/ReportButton.jsx
 * Needs: phase13-reports.sql
 */
import React, { useState } from 'react'
import { supabase } from '../../lib/supabaseClient'
import { useLanguage } from '../../i18n'

const REASONS = ['wrong_info', 'wrong_contact', 'not_exist', 'scam', 'other']
const sentKey = (id) => `asartun-reported-${id}`

function wasSent(id) {
  try {
    return localStorage.getItem(sentKey(id)) === '1'
  } catch {
    return false
  }
}

function ReportButton({ businessId }) {
  const { t } = useLanguage()
  const [open, setOpen] = useState(false)
  const [reason, setReason] = useState('')
  const [note, setNote] = useState('')
  const [contact, setContact] = useState('')
  const [sending, setSending] = useState(false)
  const [done, setDone] = useState(() => wasSent(businessId))
  const [error, setError] = useState('')

  const submit = async (e) => {
    e.preventDefault()
    if (!reason) {
      setError(t('reportChooseReason'))
      return
    }
    setSending(true)
    setError('')
    const { error: err } = await supabase.from('business_reports').insert({
      business_id: Number(businessId),
      reason,
      note: note.trim() || null,
      contact: contact.trim() || null,
    })
    setSending(false)
    if (err) {
      console.error('Report error:', err.message)
      setError(t('reportFailed'))
      return
    }
    try {
      localStorage.setItem(sentKey(businessId), '1')
    } catch {
      // storage blocked - not a problem
    }
    setDone(true)
    setOpen(false)
  }

  const field = 'w-full px-4 py-3 bg-white border-2 border-gray-200 rounded-xl focus:outline-none focus:border-primary-500'

  if (done) {
    return <p className="text-sm text-green-700 text-center">✓ {t('reportThanks')}</p>
  }

  return (
    <div className="space-y-3">
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="w-full text-sm text-gray-600 underline hover:text-gray-900"
        >
          <span aria-hidden="true">🚩 </span>
          {t('reportButton')}
        </button>
      )}

      {open && (
        <form onSubmit={submit} className="bg-gray-50 border border-gray-200 rounded-2xl p-4 space-y-3">
          <h2 className="font-semibold text-gray-900">{t('reportTitle')}</h2>

          <div>
            <label htmlFor="report-reason" className="block text-sm font-medium text-gray-700 mb-1">
              {t('reportReasonLabel')}
            </label>
            <select id="report-reason" value={reason} onChange={(e) => setReason(e.target.value)} className={field}>
              <option value="">{t('reportChooseReason')}</option>
              {REASONS.map((r) => (
                <option key={r} value={r}>{t(`reportReason_${r}`)}</option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="report-note" className="block text-sm font-medium text-gray-700 mb-1">
              {t('reportNoteLabel')}
            </label>
            <textarea
              id="report-note"
              rows={3}
              maxLength={500}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              className={field}
            />
          </div>

          <div>
            <label htmlFor="report-contact" className="block text-sm font-medium text-gray-700 mb-1">
              {t('reportContactLabel')}
            </label>
            <input
              id="report-contact"
              type="text"
              maxLength={100}
              value={contact}
              onChange={(e) => setContact(e.target.value)}
              className={field}
            />
          </div>

          {error && <p className="text-sm text-red-600" role="alert">{error}</p>}

          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setOpen(false)}
              disabled={sending}
              className="px-4 py-3 font-semibold rounded-xl border-2 border-gray-300 bg-white text-gray-800"
            >
              {t('reportCancel')}
            </button>
            <button
              type="submit"
              disabled={sending}
              className="px-4 py-3 font-semibold rounded-xl bg-red-600 text-white disabled:opacity-50"
            >
              {sending ? t('loading') : t('reportSend')}
            </button>
          </div>
        </form>
      )}
    </div>
  )
}

export default ReportButton
