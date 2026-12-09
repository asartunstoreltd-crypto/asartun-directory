/**
 * Agent Dashboard - businesses I registered, my commission, owner codes
 * Location: src/pages/agent/AgentDashboard.jsx
 * Route: /agent
 *
 * Commission is only CALCULATED here (by the database). Asartun pays the
 * agent outside the app. Nobody can change these numbers from the browser.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabaseClient'
import { useAuth } from '../../contexts/AuthContext'
import { useLanguage } from '../../i18n'
import { useBusinesses } from '../../hooks/useBusinesses'
import { useMyBusinessStats } from '../../hooks/useStats'
import { PeriodToggle } from '../../components/stats/StatsWidgets'
import BusinessStats from '../../components/stats/BusinessStats'
import { formatNaira, formatPhoneForLink, getExpiryInfo } from '../../utils/format'
import Button from '../../components/common/Button'
import LoadingSpinner from '../../components/common/LoadingSpinner'
import ShareQr from '../../components/business/ShareQr'
import ProfileCompleteness from '../../components/business/ProfileCompleteness'
import ExpiryNotice from '../../components/business/ExpiryNotice'
import { HIDE_EXPIRED_LISTINGS } from '../../config/listings'

const STATUS_STYLE = {
  approved: 'bg-green-100 text-green-800',
  pending: 'bg-yellow-100 text-yellow-800',
  rejected: 'bg-red-100 text-red-700',
}

// ABCDE12345 -> ABCDE-12345 (easier to read out loud)
const prettyCode = (code) => (code && code.length === 10 ? `${code.slice(0, 5)}-${code.slice(5)}` : code || '')

function AgentDashboard() {
  const navigate = useNavigate()
  const { t } = useLanguage()
  const { user, profile } = useAuth()

  const [summary, setSummary] = useState(null)
  const [board, setBoard] = useState([])
  const [rates, setRates] = useState(null)
  const [codes, setCodes] = useState({}) // business_id -> code
  const [loadFailed, setLoadFailed] = useState(false)

  const filters = useMemo(
    () => ({ includeAll: true, referredBy: user?.id, sortBy: 'created_at', limit: 100 }),
    [user?.id]
  )
  const { businesses, loading, error } = useBusinesses(filters)
  const [days, setDays] = useState(30)
  const { byId: statsById } = useMyBusinessStats(days)

  // Money, leaderboard and rates
  const loadNumbers = useCallback(async () => {
    const [sum, lb, rt] = await Promise.all([
      supabase.rpc('my_agent_summary'),
      supabase.rpc('agent_leaderboard', { p_days: 30 }),
      supabase.from('commission_settings').select('per_approved_business, per_paid_period').eq('id', 1).maybeSingle(),
    ])
    if (sum.error || lb.error || rt.error) {
      console.error('Agent dashboard error:', sum.error || lb.error || rt.error)
      setLoadFailed(true)
    }
    setSummary(sum.data?.[0] || null)
    setBoard(lb.data || [])
    setRates(rt.data || null)
  }, [])

  useEffect(() => {
    loadNumbers()
  }, [loadNumbers])

  // Owner codes (only the codes of MY businesses can be read)
  const idsKey = businesses.map((b) => b.id).join(',')
  useEffect(() => {
    let cancelled = false
    async function loadCodes() {
      const { data, error: err } = await supabase.from('business_claim_codes').select('business_id, code')
      if (cancelled) return
      if (err) {
        console.error('Codes error:', err.message)
        return
      }
      setCodes(Object.fromEntries((data || []).map((row) => [row.business_id, row.code])))
    }
    loadCodes()
    return () => {
      cancelled = true
    }
  }, [idsKey])

  const ratesNotSet =
    rates && Number(rates.per_approved_business) === 0 && Number(rates.per_paid_period) === 0

  const money = (n) => formatNaira(Number(n || 0))

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-gray-900">{t('agentDashboard')}</h1>
          {profile?.full_name && <p className="text-gray-500 truncate">{profile.full_name}</p>}
        </div>
        <Button size="md" className="flex-shrink-0" onClick={() => navigate("/agent/new")}>
+ {t('addBusiness')}
</Button>
      </div>

      {(loadFailed || error) && (
        <div className="p-3 rounded-xl bg-red-50 text-red-700 text-sm" role="alert">
          {t('errorOccurred')}. {t('checkConnection')}.
        </div>
      )}

      {/* ===== MONEY ===== */}
      <section className="space-y-3" aria-labelledby="earn-heading">
        <h2 id="earn-heading" className="sr-only">{t('commissionEarned')}</h2>

        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="bg-white rounded-xl border border-gray-200 p-3">
            <div className="text-xs text-gray-500">{t('commissionEarned')}</div>
            <div className="text-lg font-bold text-gray-900">{money(summary?.total_earned)}</div>
          </div>
          <div className="bg-yellow-50 rounded-xl border border-yellow-200 p-3">
            <div className="text-xs text-gray-600">{t('unpaidCommission')}</div>
            <div className="text-lg font-bold text-gray-900">{money(summary?.unpaid)}</div>
          </div>
          <div className="bg-green-50 rounded-xl border border-green-200 p-3">
            <div className="text-xs text-gray-600">{t('paidCommission')}</div>
            <div className="text-lg font-bold text-gray-900">{money(summary?.paid)}</div>
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 text-center">
          {[
            { label: t('agentStatRegistered'), value: summary?.registered },
            { label: t('agentStatPending'), value: summary?.pending },
            { label: t('agentStatApproved'), value: summary?.approved },
          ].map((item) => (
            <div key={item.label} className="bg-primary-50 rounded-xl p-3">
              <div className="text-xl font-bold text-gray-900">{Number(item.value || 0)}</div>
              <div className="text-xs text-gray-600">{item.label}</div>
            </div>
          ))}
        </div>

        {ratesNotSet ? (
          <p className="text-sm text-gray-600">{t('noRatesYet')}</p>
        ) : (
          rates && (
            <p className="text-sm text-gray-600">
              {t('commissionRatesLead')} {money(rates.per_approved_business)} {t('perApproved')},{' '}
              {money(rates.per_paid_period)} {t('perPaidPeriod')}.
            </p>
          )
        )}
        <p className="text-xs text-gray-500">{t('commissionPaidOutside')}</p>
      </section>

      {/* ===== MY BUSINESSES ===== */}
      <section className="space-y-3" aria-labelledby="mine-heading">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 id="mine-heading" className="text-lg font-bold text-gray-900">{t('myReferrals')}</h2>
          {businesses.length > 0 && <PeriodToggle days={days} onChange={setDays} />}
        </div>

        {loading ? (
          <div className="flex justify-center py-8">
            <LoadingSpinner />
          </div>
        ) : businesses.length === 0 ? (
          <div className="bg-white rounded-2xl border border-gray-200 p-6 text-center space-y-4">
            <p className="text-gray-700">{t('noAgentBusinesses')}</p>
            <Button size="lg" onClick={() => navigate("/agent/new")}>
{t('addFirstBusiness')}
</Button>
          </div>
        ) : (
          <ul className="space-y-4">
            {businesses.map((business) => (
              <AgentBusinessCard key={business.id} business={business} code={codes[business.id]} stat={statsById[business.id]} days={days} />
            ))}
          </ul>
        )}
      </section>

      {/* ===== LEADERBOARD ===== */}
      <section className="space-y-3" aria-labelledby="board-heading">
        <h2 id="board-heading" className="text-lg font-bold text-gray-900">{t('leaderboardTitle')}</h2>
        {board.length === 0 ? (
          <p className="text-sm text-gray-500">{t('leaderboardEmpty')}</p>
        ) : (
          <ol className="bg-white rounded-2xl border border-gray-200 divide-y divide-gray-100">
            {board.map((row) => (
              <li
                key={row.pos}
                className={`flex items-center gap-3 px-4 py-3 ${row.is_me ? 'bg-primary-50 font-semibold' : ''}`}
              >
                <span className="w-6 text-gray-500">{row.pos}</span>
                <span className="flex-1 truncate">
                  {row.agent_name} {row.is_me && `(${t('you')})`}
                </span>
                <span className="text-gray-900">{row.approved_count}</span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  )
}

function AgentBusinessCard({ business, code, stat, days }) {
  const navigate = useNavigate()
  const { t } = useLanguage()
  const [copied, setCopied] = useState(false)

  const expiry = getExpiryInfo(business.expires_at)
  const isApproved = business.status === 'approved'
  const isPublic = isApproved && (!HIDE_EXPIRED_LISTINGS || !expiry.isExpired)
  const canEdit = business.status === 'pending' && !business.owner_id

  const statusLabel =
    business.status === 'approved'
      ? t('statusApproved')
      : business.status === 'rejected'
        ? t('rejected')
        : t('pending')

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(prettyCode(code))
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {
      // clipboard blocked - the code is still shown on screen
    }
  }

  // A ready-made WhatsApp message to the owner's own number
  const ownerNumber = formatPhoneForLink(business.whatsapp || business.phone || '')
  const message = code
    ? `${t('claimMsgIntro')} ${business.name}\n${t('claimMsgCode')}: ${prettyCode(code)}\n${t('claimMsgSteps')} ${window.location.origin}/signup`
    : ''
  const whatsappHref = ownerNumber
    ? `https://wa.me/${ownerNumber}?text=${encodeURIComponent(message)}`
    : `https://wa.me/?text=${encodeURIComponent(message)}`

  return (
    <li className="bg-white rounded-2xl border border-gray-200 p-4 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-lg font-bold text-gray-900 truncate">{business.name}</h3>
          <p className="text-sm text-gray-500">
            {[business.category_name, business.ward_name, business.city_name].filter(Boolean).join(' · ')}
          </p>
        </div>
        <span
          className={`flex-shrink-0 px-3 py-1 rounded-full text-sm font-medium ${
            STATUS_STYLE[business.status] || 'bg-gray-100 text-gray-700'
          }`}
        >
          {statusLabel}
        </span>
      </div>

      {/* Owner code: shown only while no owner has claimed the business */}
      {code ? (
        <div className="bg-gray-50 rounded-xl p-3 space-y-2">
          <div className="text-xs text-gray-500">{t('ownerCode')}</div>
          <div className="text-2xl font-mono font-bold tracking-wider text-gray-900">{prettyCode(code)}</div>
          <p className="text-xs text-gray-500">{t('ownerCodeHelp')}</p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={handleCopy}
              className="px-3 py-3 rounded-xl bg-white border-2 border-gray-200 font-semibold text-gray-800 hover:bg-gray-100"
            >
              {copied ? t('codeCopied') : t('copyCode')}
            </button>
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-3 rounded-xl bg-[#25D366] text-white font-semibold text-center hover:bg-[#128C7E]"
            >
              💬 {t('sendOnWhatsApp')}
            </a>
          </div>
        </div>
      ) : (
        business.owner_id && <p className="text-sm text-green-700">✓ {t('ownerClaimed')}</p>
      )}

      {/* Results of this business: show them to the owner when you ask for renewal */}
      <ExpiryNotice business={business} mode="agent" />

      <ProfileCompleteness business={business} onEdit={() => navigate(`/agent/edit/${business.id}`)} />

      {isApproved ? (
        <BusinessStats compact stat={stat} businessId={business.id} days={days} />
      ) : (
        <p className="text-sm text-gray-600 bg-gray-50 rounded-xl p-3">{t('statsAfterApproval')}</p>
      )}

      {isPublic && <ShareQr business={business} />}

      <div className="grid grid-cols-2 gap-3">
        {canEdit ? (
          <Button variant="outline" size="md" fullWidth onClick={() => navigate(`/agent/edit/${business.id}`)}>
{t('editBusiness')}
</Button>
        ) : (
          <span />
        )}
        {isPublic ? (
          <Button variant="secondary" size="md" fullWidth onClick={() => navigate(`/business/${business.id}`)}>
{t('viewListing')}
</Button>
        ) : (
          <span />
        )}
      </div>
    </li>
  )
}

export default AgentDashboard
