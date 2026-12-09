/**
 * Owner Dashboard - the owner's businesses, package, expiry and results
 * Location: src/pages/owner/OwnerDashboard.jsx
 * Route: /owner
 */
import React, { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabaseClient'
import { useAuth } from '../../contexts/AuthContext'
import { useLanguage } from '../../i18n'
import { useBusinesses } from '../../hooks/useBusinesses'
import { useMyBusinessStats } from '../../hooks/useStats'
import { PeriodToggle } from '../../components/stats/StatsWidgets'
import BusinessStats from '../../components/stats/BusinessStats'
import { getExpiryInfo } from '../../utils/format'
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

function OwnerDashboard() {
  const navigate = useNavigate()
  const { t } = useLanguage()
  const { user, profile } = useAuth()

  const filters = useMemo(
    () => ({ includeAll: true, ownerId: user?.id, sortBy: 'created_at', limit: 50 }),
    [user?.id]
  )
  const { businesses, loading, error, refetch } = useBusinesses(filters)
  const [days, setDays] = useState(30)
  const { byId: statsById, error: statsError } = useMyBusinessStats(days)

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold text-gray-900">{t('myBusinesses')}</h1>
          {profile?.full_name && <p className="text-gray-500 truncate">{profile.full_name}</p>}
        </div>
        <Button size="md" className="flex-shrink-0" onClick={() => navigate("/owner/new")}>
+ {t('addBusiness')}
</Button>
      </div>

      <ClaimBusiness onClaimed={refetch} />

      {businesses.length > 0 && (
        <div className="space-y-1">
          <PeriodToggle days={days} onChange={setDays} />
          <p className="text-xs text-gray-500">{t('statsVsPrevious')}</p>
        </div>
      )}

      {(error || statsError) && (
        <div className="p-3 rounded-xl bg-red-50 text-red-700 text-sm" role="alert">
          {t('errorOccurred')}. {t('checkConnection')}.
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-12">
          <LoadingSpinner />
        </div>
      ) : businesses.length === 0 ? (
        <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center space-y-4">
          <div className="text-5xl" aria-hidden="true">🏪</div>
          <p className="text-gray-700">{t('noBusinessesYet')}</p>
          <Button size="lg" onClick={() => navigate("/owner/new")}>
{t('addFirstBusiness')}
</Button>
        </div>
      ) : (
        <>
        <ul className="space-y-4">
          {businesses.map((business) => (
            <OwnerBusinessCard key={business.id} business={business} stat={statsById[business.id]} days={days} />
          ))}
        </ul>
        <p className="text-xs text-gray-500">{t('statsCaveat')}</p>
        </>
      )}
    </div>
  )
}

/**
 * An agent registered my business: I type the code he gave me
 * and the business moves into my account.
 */
function ClaimBusiness({ onClaimed }) {
  const { t } = useLanguage()
  const [open, setOpen] = useState(false)
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState({ text: '', ok: false })

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!code.trim()) return
    setBusy(true)
    setMessage({ text: '', ok: false })

    const { data, error } = await supabase.rpc('claim_business', { p_code: code })
    setBusy(false)

    if (error) {
      console.error('Claim error:', error.message)
      setMessage({ text: t('errorOccurred'), ok: false })
      return
    }
    if (data > 0) {
      setMessage({ text: t('claimSuccess'), ok: true })
      setCode('')
      onClaimed()
    } else if (data === -1) {
      setMessage({ text: t('claimTooMany'), ok: false })
    } else if (data === -2) {
      setMessage({ text: t('claimNotAllowed'), ok: false })
    } else {
      setMessage({ text: t('claimInvalid'), ok: false })
    }
  }

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-primary-600 font-medium hover:underline"
      >
        {t('haveClaimCode')}
      </button>
    )
  }

  return (
    <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-gray-200 p-4 space-y-3">
      <label htmlFor="claim-code" className="block font-semibold text-gray-900">
        {t('haveClaimCode')}
      </label>
      <input
        id="claim-code"
        value={code}
        onChange={(e) => setCode(e.target.value)}
        placeholder="XXXXX-XXXXX"
        autoComplete="off"
        autoCapitalize="characters"
        maxLength={14}
        className="w-full px-4 py-4 text-xl font-mono tracking-wider uppercase bg-white border-2 border-gray-200 rounded-xl focus:outline-none focus:border-primary-500 focus:ring-4 focus:ring-primary-500/30"
      />
      <Button type="submit" size="lg" fullWidth loading={busy} disabled={busy || !code.trim()}>
        {t('claimButton')}
      </Button>
      {message.text && (
        <div
          className={`p-3 rounded-xl text-sm ${message.ok ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-700'}`}
          role={message.ok ? 'status' : 'alert'}
        >
          {message.text}
        </div>
      )}
    </form>
  )
}

function OwnerBusinessCard({ business, stat, days }) {
  const navigate = useNavigate()
  const { t } = useLanguage()
  const expiry = getExpiryInfo(business.expires_at)
  const isApproved = business.status === 'approved'
  // the public page can be opened (an expired business is still shown unless HIDE_EXPIRED_LISTINGS is on)
  const isPublic = isApproved && (!HIDE_EXPIRED_LISTINGS || !expiry.isExpired)

  const statusLabel =
    business.status === 'approved'
      ? t('statusApproved')
      : business.status === 'rejected'
        ? t('rejected')
        : t('pending')

  return (
    <li className="bg-white rounded-2xl border border-gray-200 p-4 space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-lg font-bold text-gray-900 truncate">{business.name}</h2>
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

      {/* Package and expiry */}
      <dl className="grid grid-cols-2 gap-3 text-sm">
        <div className="bg-gray-50 rounded-xl p-3">
          <dt className="text-gray-500">{t('package')}</dt>
          <dd className="font-semibold text-gray-900">{t(`pkg_${business.package}`)}</dd>
        </div>
        <div className="bg-gray-50 rounded-xl p-3">
          <dt className="text-gray-500">{t('packageExpiry')}</dt>
          <dd className={`font-semibold ${expiry.isExpired ? 'text-red-600' : 'text-gray-900'}`}>
            {expiry.daysLeft === null
              ? '—'
              : expiry.isExpired
                ? t('expired')
                : `${t('daysLeft')}: ${expiry.daysLeft}`}
          </dd>
        </div>
      </dl>

      <ExpiryNotice business={business} mode="owner" />

      <ProfileCompleteness business={business} onEdit={() => navigate(`/owner/edit/${business.id}`)} />

      {/* Results and QR: for every approved business (they start after approval) */}
      {isApproved ? (
        <BusinessStats stat={stat} businessId={business.id} days={days} />
      ) : (
        <p className="text-sm text-gray-600 bg-gray-50 rounded-xl p-3">{t('statsAfterApproval')}</p>
      )}

      {isPublic && <ShareQr business={business} />}

      <div className="grid grid-cols-2 gap-3">
        <Button variant="outline" size="md" fullWidth onClick={() => navigate(`/owner/edit/${business.id}`)}>
{t('editBusiness')}
</Button>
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

export default OwnerDashboard
