/**
 * Admin: words people searched for that found nothing (what is missing in the directory).
 * Location: src/components/stats/SearchMisses.jsx
 * Needs phase24-keyword-search.sql (function admin_search_misses).
 */
import React, { useEffect, useState } from 'react'
import { supabase } from '../../lib/supabaseClient'
import { useLanguage } from '../../i18n'

function SearchMisses({ days = 30 }) {
  const { t } = useLanguage()
  const [rows, setRows] = useState([])
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    let cancelled = false
    supabase.rpc('admin_search_misses', { p_days: days }).then(({ data, error }) => {
      if (cancelled) return
      if (error) console.error('Search misses error:', error.message)
      setRows(data || [])
      setLoaded(true)
    })
    return () => {
      cancelled = true
    }
  }, [days])

  return (
    <div className="bg-white rounded-2xl border border-gray-200 p-4 space-y-2">
      <h3 className="font-semibold text-gray-900">{t('admMissesTitle')}</h3>
      <p className="text-sm text-gray-600">{t('admMissesHint')}</p>
      {loaded && rows.length === 0 ? (
        <p className="text-sm text-gray-500">{t('statsNoData')}</p>
      ) : (
        <ol className="divide-y divide-gray-100">
          {rows.map((r, i) => (
            <li key={`${r.term}-${i}`} className="py-2 flex items-center gap-3">
              <span className="w-5 text-gray-400">{i + 1}</span>
              <span className="flex-1 min-w-0 truncate font-medium text-gray-900">{r.term}</span>
              <span className="flex-shrink-0 text-sm text-gray-600">
                {Number(r.hits)} {t('admMissesTimes')}
              </span>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}

export default SearchMisses
