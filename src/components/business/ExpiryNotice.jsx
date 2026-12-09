/**
 * Reminder banner when a listing is about to expire (or has expired).
 * Location: src/components/business/ExpiryNotice.jsx
 *
 * mode="owner": the button writes to the office WhatsApp (VITE_WHATSAPP_NUMBER)
 * mode="agent": the button writes to the business owner (his WhatsApp or phone)
 */
import React from 'react'
import { useLanguage } from '../../i18n'
import { formatPhoneForLink } from '../../utils/format'
import { getRenewalState, reminderText } from '../../utils/renewal'

const OFFICE = formatPhoneForLink(import.meta.env.VITE_WHATSAPP_NUMBER || '')

function ExpiryNotice({ business, mode = 'owner' }) {
  const { t } = useLanguage()
  const state = getRenewalState(business)
  if (!state) return null

  const expired = state.type === 'expired'
  const headline =
    state.type === 'expired'
      ? t('expiryNoticeExpired')
      : state.type === 'today'
        ? t('expiryNoticeToday')
        : t('expiryNoticeSoon').replace('{days}', String(state.daysLeft))

  let href = ''
  let label = ''
  if (mode === 'agent') {
    const number = formatPhoneForLink(business.whatsapp || business.phone || '')
    if (number) {
      href = `https://wa.me/${number}?text=${encodeURIComponent(reminderText(t, business, state))}`
      label = t('remindOwner')
    }
  } else if (OFFICE) {
    href = `https://wa.me/${OFFICE}?text=${encodeURIComponent(t('renewMessage').replace('{name}', business.name))}`
    label = t('renewViaWhatsApp')
  }

  return (
    <div
      role="status"
      className={`p-3 rounded-xl text-sm space-y-2 ${
        expired ? 'bg-red-50 text-red-800 border border-red-200' : 'bg-amber-50 text-amber-900 border border-amber-200'
      }`}
    >
      <p className="font-semibold">
        <span aria-hidden="true">{expired ? '⛔ ' : '⏳ '}</span>
        {headline}
      </p>
      {href && (
        <a
          href={href}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex w-full items-center justify-center gap-2 px-4 py-3 font-semibold rounded-xl bg-[#25D366] text-white hover:bg-[#128C7E] active:scale-95"
        >
          <span aria-hidden="true">💬</span>
          {label}
        </a>
      )}
    </div>
  )
}

export default ExpiryNotice
