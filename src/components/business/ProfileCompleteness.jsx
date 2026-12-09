/**
 * "Complete your page" meter for the owner's / agent's dashboard.
 * Location: src/components/business/ProfileCompleteness.jsx
 */
import React from 'react'
import { useLanguage } from '../../i18n'
import { getCompleteness } from '../../utils/completeness'

function ProfileCompleteness({ business, onEdit }) {
  const { t } = useLanguage()
  const { percent, missing } = getCompleteness(business)
  const done = percent >= 100
  const barColor = percent >= 80 ? 'bg-green-600' : percent >= 50 ? 'bg-amber-500' : 'bg-red-500'
  const tips = missing.slice(0, 3)

  return (
    <div className="rounded-xl border border-gray-200 bg-gray-50 p-3 space-y-2">
      <div className="flex items-center justify-between gap-3">
        <span className="font-semibold text-gray-900">{t('completeTitle')}</span>
        <span className="font-bold text-gray-900">{percent}%</span>
      </div>

      <div
        className="h-3 w-full rounded-full bg-gray-200 overflow-hidden"
        role="progressbar"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-label={t('completeTitle')}
      >
        <div className={`h-full rounded-full ${barColor}`} style={{ width: `${percent}%` }} />
      </div>

      {done ? (
        <p className="text-sm text-green-700">{t('completeDone')}</p>
      ) : (
        <>
          <p className="text-sm text-gray-600">{t('completeHelp')}</p>
          <ul className="text-sm text-gray-800 space-y-1">
            {tips.map((key) => (
              <li key={key} className="flex gap-2">
                <span aria-hidden="true">➕</span>
                <span>{t(key)}</span>
              </li>
            ))}
          </ul>
          {onEdit && (
            <button
              type="button"
              onClick={onEdit}
              className="w-full px-4 py-3 font-semibold rounded-xl border-2 border-primary-600 bg-white text-primary-700 active:scale-95"
            >
              {t('completeAction')}
            </button>
          )}
        </>
      )}
    </div>
  )
}

export default ProfileCompleteness
