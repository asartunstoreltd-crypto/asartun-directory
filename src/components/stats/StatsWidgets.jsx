/**
 * Small pieces used by every statistics screen.
 * Location: src/components/stats/StatsWidgets.jsx
 *
 * No chart library: the chart is plain HTML bars, so it costs almost no data.
 */
import React from 'react'
import { useLanguage } from '../../i18n'

/** Two buttons: last 7 days / last 30 days */
export function PeriodToggle({ days, onChange }) {
  const { t } = useLanguage()
  const options = [
    { value: 7, label: t('last7Days') },
    { value: 30, label: t('last30Days') },
  ]
  return (
    <div role="group" className="inline-flex rounded-xl bg-gray-100 p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={days === o.value}
          onClick={() => onChange(o.value)}
          className={`px-4 py-2 rounded-lg font-medium text-sm ${
            days === o.value ? 'bg-white shadow text-primary-700' : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

/** Up / down compared with the period before */
export function Delta({ now, prev }) {
  const { t } = useLanguage()
  const a = Number(now || 0)
  const b = Number(prev || 0)

  if (a === 0 && b === 0) return <span className="text-xs text-gray-400">—</span>
  if (b === 0) return <span className="text-xs font-semibold text-green-700">▲ {t('statNew')}</span>

  const pct = Math.round(((a - b) / b) * 100)
  if (pct === 0) return <span className="text-xs text-gray-500">＝ 0%</span>
  return pct > 0 ? (
    <span className="text-xs font-semibold text-green-700">▲ +{pct}%</span>
  ) : (
    <span className="text-xs font-semibold text-orange-700">▼ {pct}%</span>
  )
}

/** A number with a label and its change */
export function StatTile({ label, value, prev, tone = 'bg-primary-50', big = false }) {
  return (
    <div className={`rounded-xl p-3 text-center ${tone}`}>
      <div className={`${big ? 'text-3xl' : 'text-xl'} font-bold text-gray-900`}>{Number(value || 0)}</div>
      <div className="text-xs text-gray-600">{label}</div>
      {prev !== undefined && <Delta now={value} prev={prev} />}
    </div>
  )
}

const shortDate = (iso) => (iso ? `${iso.slice(8, 10)}/${iso.slice(5, 7)}` : '')

/**
 * Bars for each day. Light bar = page views, dark bar = calls + WhatsApp.
 * rows: [{ stat_day, views, contacts }]
 */
export function DailyBars({ rows }) {
  const { t } = useLanguage()

  if (!rows || rows.length === 0 || rows.every((r) => !Number(r.views) && !Number(r.contacts))) {
    return <p className="text-sm text-gray-500 py-4">{t('statsNoData')}</p>
  }

  const max = Math.max(1, ...rows.map((r) => Math.max(Number(r.views), Number(r.contacts))))
  const height = (n) => (Number(n) > 0 ? `${Math.max(5, (Number(n) / max) * 100)}%` : '0%')

  return (
    <div>
      <div className="flex items-end gap-px h-24" role="img" aria-label={t('statsChartLegend')}>
        {rows.map((r) => (
          <div
            key={r.stat_day}
            className="relative flex-1 h-full"
            title={`${shortDate(r.stat_day)}: ${t('views')} ${r.views}, ${t('statsContacts')} ${r.contacts}`}
          >
            <div className="absolute bottom-0 left-0 right-0 bg-primary-200 rounded-t-sm" style={{ height: height(r.views) }} />
            <div className="absolute bottom-0 bg-primary-700 rounded-t-sm" style={{ height: height(r.contacts), left: '20%', right: '20%' }} />
          </div>
        ))}
      </div>
      <div className="flex justify-between text-xs text-gray-500 mt-1">
        <span>{shortDate(rows[0].stat_day)}</span>
        <span>{shortDate(rows[rows.length - 1].stat_day)}</span>
      </div>
      <p className="text-xs text-gray-500 mt-1">{t('statsChartLegend')}</p>
    </div>
  )
}
