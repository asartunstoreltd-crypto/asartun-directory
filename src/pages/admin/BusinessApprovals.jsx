/**
 * Admin: Businesses - review, approve/reject, verify, package + expiry, link owner
 * Location: src/pages/admin/BusinessApprovals.jsx
 * Route: /admin/business-approvals
 *
 * Everything here is also enforced by the database: only an admin can change
 * status, verified, package, expiry or owner.
 */
import React, { useCallback, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { supabase } from '../../lib/supabaseClient'
import { useLanguage } from '../../i18n'
import { formatPhone, formatPhoneForLink, safeHttpUrl } from '../../utils/format'
import { getRenewalState, reminderText } from '../../utils/renewal'
import AdminPage from '../../components/admin/AdminPage'
import LoadingSpinner from '../../components/common/LoadingSpinner'

const FILTERS = ['pending', 'approved', 'rejected', 'expiring', 'all']

const SELECT = `
  *,
  categories(name_ha, name_en),
  cities(name_ha, name_en),
  wards(name),
  business_photos(image_url, sort_order),
  owner:profiles!businesses_owner_id_fkey(full_name, phone),
  agent:profiles!businesses_referred_by_fkey(full_name, phone)
`

const STATUS_STYLE = {
  approved: 'bg-green-100 text-green-800',
  pending: 'bg-yellow-100 text-yellow-800',
  rejected: 'bg-red-100 text-red-700',
}

const prettyCode = (code) => (code && code.length === 10 ? `${code.slice(0, 5)}-${code.slice(5)}` : code || '')
const dateOf = (iso) => (iso ? new Date(iso).toLocaleDateString() : '—')
const daysLeftOf = (iso) => (iso ? Math.ceil((new Date(iso) - new Date()) / 86400000) : null)

function BusinessApprovals() {
  const { t } = useLanguage()
  const [params] = useSearchParams()
  const [filter, setFilter] = useState(FILTERS.includes(params.get('filter')) ? params.get('filter') : 'pending')
  const [search, setSearch] = useState('')
  const [rows, setRows] = useState([])
  const [packages, setPackages] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [openId, setOpenId] = useState(null)

  const load = useCallback(async () => {
    setLoading(true)
    setError('')

    let query = supabase.from('businesses').select(SELECT).limit(200)
    const soon = new Date(Date.now() + 7 * 86400000).toISOString()

    if (filter === 'pending') {
      query = query.eq('status', 'pending').order('created_at', { ascending: true }) // oldest first
    } else if (filter === 'expiring') {
      query = query.eq('status', 'approved').lte('expires_at', soon).order('expires_at', { ascending: true })
    } else {
      if (filter !== 'all') query = query.eq('status', filter)
      query = query.order('created_at', { ascending: false })
    }

    const { data, error: err } = await query
    if (err) {
      console.error('Admin businesses error:', err.message)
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

  useEffect(() => {
    supabase
      .from('packages')
      .select('id, name, price, duration_days')
      .eq('is_active', true)
      .order('price', { ascending: true })
      .then(({ data }) => setPackages(data || []))
  }, [])

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase()
    if (!term) return rows
    return rows.filter((b) =>
      [b.name, b.address, b.phone, b.whatsapp, b.owner?.full_name, b.agent?.full_name]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(term))
    )
  }, [rows, search])

  const handleDone = async (message) => {
    setNotice(message)
    await load()
  }

  const filterLabel = (f) =>
    ({
      pending: t('pending'),
      approved: t('statusApproved'),
      rejected: t('rejected'),
      expiring: t('admFilterExpiring'),
      all: t('admFilterAll'),
    })[f]

  return (
    <AdminPage title={t('admNavBusinesses')}>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {FILTERS.map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => {
              setFilter(f)
              setOpenId(null)
              setNotice('')
            }}
            className={`flex-shrink-0 px-4 py-3 rounded-xl font-medium ${
              filter === f ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            {filterLabel(f)}
          </button>
        ))}
      </div>

      <label htmlFor="admin-search" className="sr-only">{t('searchBusinesses')}</label>
      <input
        id="admin-search"
        type="search"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder={t('searchBusinesses')}
        className="w-full px-4 py-3 bg-white border-2 border-gray-200 rounded-xl focus:outline-none focus:border-primary-500 focus:ring-4 focus:ring-primary-500/30"
      />

      {error && <div className="p-3 rounded-xl bg-red-50 text-red-700 text-sm" role="alert">{error}</div>}
      {notice && <div className="p-3 rounded-xl bg-green-50 text-green-800 text-sm" role="status">{notice}</div>}

      {loading ? (
        <div className="flex justify-center py-10"><LoadingSpinner /></div>
      ) : visible.length === 0 ? (
        <p className="text-center text-gray-500 py-10">{t('noResults')}</p>
      ) : (
        <ul className="space-y-3">
          {visible.map((business) => (
            <BusinessAdminCard
              key={business.id}
              business={business}
              packages={packages}
              open={openId === business.id}
              onToggle={() => setOpenId(openId === business.id ? null : business.id)}
              onDone={handleDone}
            />
          ))}
        </ul>
      )}
    </AdminPage>
  )
}

function BusinessAdminCard({ business, packages, open, onToggle, onDone }) {
  const { t, language } = useLanguage()
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')
  const [reason, setReason] = useState('')
  const [rejecting, setRejecting] = useState(false)
  const [pkg, setPkg] = useState(business.package || 'free_trial')
  const [method, setMethod] = useState('visit') // how the admin verified the business

  const pick = (row) => (row ? (language === 'ha' ? row.name_ha : row.name_en) : '')
  const left = daysLeftOf(business.expires_at)
  const renewal = getRenewalState(business) // null when no reminder is needed
  const reminderNumber = formatPhoneForLink(business.whatsapp || business.phone || business.owner?.phone || '')
  const chosenPackage = packages.find((p) => p.name === pkg)
  const renewDays = chosenPackage?.duration_days || 30
  const photos = [...(business.business_photos || [])].sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
  const mapUrl = safeHttpUrl(business.map_link)

  const statusLabel =
    business.status === 'approved' ? t('statusApproved') : business.status === 'rejected' ? t('rejected') : t('pending')

  // Run one action. "0 rows changed" counts as a failure (the database refused).
  const run = async (action, doneKey) => {
    setBusy(true)
    setMessage('')
    try {
      const { data, error } = await action()
      if (error) throw error
      if (Array.isArray(data) && data.length === 0) throw new Error('No rows changed')
      setRejecting(false)
      setReason('')
      await onDone(`${business.name}: ${t(doneKey)}`)
    } catch (err) {
      console.error('Admin action error:', err)
      setMessage(`${t('errorOccurred')}. ${t('checkConnection')}.`)
    } finally {
      setBusy(false)
    }
  }

  const update = (fields) =>
    supabase.from('businesses').update(fields).eq('id', business.id).select('id')

  const approve = () => {
    if (window.confirm(t('admConfirmApprove'))) run(() => update({ status: 'approved', rejection_reason: null }), 'admSaved')
  }
  const reject = () => {
    if (reason.trim().length < 3) {
      setMessage(t('admRejectReasonRequired'))
      return
    }
    if (window.confirm(t('admConfirmReject'))) run(() => update({ status: 'rejected', rejection_reason: reason.trim() }), 'admSaved')
  }
  const backToPending = () => run(() => update({ status: 'pending' }), 'admSaved')
  const setVerified = (value) => {
    if (value && !window.confirm(t('admConfirmVerify'))) return
    run(() => update(value ? { is_verified: true, verification_method: method } : { is_verified: false, verification_method: null }), 'admSaved')
  }
  const renew = (days) => {
    if (days > 0 && !window.confirm(t('admConfirmRenew'))) return
    run(
      () => supabase.rpc('admin_renew_business', { p_business: business.id, p_package: pkg, p_days: days }),
      'admSaved'
    )
  }

  return (
    <li className="bg-white rounded-2xl border border-gray-200 overflow-hidden">
      {/* Summary (tap to open) */}
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="w-full text-left p-4 flex items-start justify-between gap-3 hover:bg-gray-50"
      >
        <div className="min-w-0">
          <p className="font-bold text-gray-900 truncate">
            {business.name} {business.is_verified && <span title={t('verified')}>✓</span>}
          </p>
          <p className="text-sm text-gray-500 truncate">
            {[pick(business.categories), business.wards?.name, pick(business.cities)].filter(Boolean).join(' · ')}
          </p>
          <p className="text-xs text-gray-400 mt-1">
            {t(`pkg_${business.package}`)} ·{' '}
            {left === null ? '—' : left <= 0 ? t('expired') : `${t('daysLeft')}: ${left}`}
          </p>
        </div>
        <span className={`flex-shrink-0 px-3 py-1 rounded-full text-sm font-medium ${STATUS_STYLE[business.status] || 'bg-gray-100'}`}>
          {statusLabel}
        </span>
      </button>

      {open && (
        <div className="border-t border-gray-100 p-4 space-y-5">
          {/* Photos */}
          {photos.length > 0 && (
            <div className="flex gap-2 overflow-x-auto">
              {photos.map((p) => (
                <img key={p.image_url} src={p.image_url} alt="" loading="lazy" className="w-24 h-24 rounded-xl object-cover flex-shrink-0" />
              ))}
            </div>
          )}

          {/* Details */}
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <Info label={t('businessPhone')} value={business.phone && formatPhone(business.phone)} />
            <Info label={t('businessWhatsapp')} value={business.whatsapp && formatPhone(business.whatsapp)} />
            <Info label={t('businessAddress')} value={business.address} />
            <Info label={t('businessHours')} value={business.opening_hours} />
            <Info label={t('businessDescriptionHa')} value={business.description_ha} wide />
            <Info label={t('businessDescriptionEn')} value={business.description_en} wide />
            <Info label={t('admAgentLabel')} value={business.agent?.full_name} />
            <Info label={t('admDateAdded')} value={dateOf(business.created_at)} />
            {mapUrl && (
              <div>
                <dt className="text-xs text-gray-500">{t('businessMapLink')}</dt>
                <dd><a href={mapUrl} target="_blank" rel="noopener noreferrer" className="text-primary-600 underline">{t('openMap')}</a></dd>
              </div>
            )}
            {business.status === 'rejected' && business.rejection_reason && (
              <Info label={t('admReason')} value={business.rejection_reason} wide />
            )}
          </dl>

          <div className="flex flex-wrap gap-2">
            <Link
              to={`/admin/edit/${business.id}`}
              className="px-4 py-3 rounded-xl border-2 border-gray-200 font-medium text-gray-800 hover:bg-gray-50"
            >
              ✏️ {t('admEditListing')}
            </Link>
            {business.status === 'approved' && (
              <Link
                to={`/business/${business.id}`}
                className="px-4 py-3 rounded-xl border-2 border-gray-200 font-medium text-gray-800 hover:bg-gray-50"
              >
                {t('viewListing')}
              </Link>
            )}
          </div>

          {/* Approve / reject */}
          <section className="space-y-3">
            <div className="flex flex-wrap gap-2">
              {business.status !== 'approved' && (
                <button type="button" disabled={busy} onClick={approve} className="px-5 py-3 rounded-xl bg-green-600 text-white font-semibold hover:bg-green-700 disabled:opacity-50">
                  ✓ {t('approve')}
                </button>
              )}
              {business.status !== 'rejected' && (
                <button type="button" disabled={busy} onClick={() => setRejecting((v) => !v)} className="px-5 py-3 rounded-xl bg-red-600 text-white font-semibold hover:bg-red-700 disabled:opacity-50">
                  ✕ {t('reject')}
                </button>
              )}
              {business.status !== 'pending' && (
                <button type="button" disabled={busy} onClick={backToPending} className="px-5 py-3 rounded-xl bg-gray-100 text-gray-800 font-semibold hover:bg-gray-200 disabled:opacity-50">
                  {t('admSetPending')}
                </button>
              )}
            </div>

            {rejecting && (
              <div className="space-y-2">
                <label htmlFor={`reason-${business.id}`} className="block text-sm font-medium text-gray-700">
                  {t('admRejectReason')}
                </label>
                <textarea
                  id={`reason-${business.id}`}
                  rows={3}
                  maxLength={300}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl focus:outline-none focus:border-primary-500"
                />
                <button type="button" disabled={busy} onClick={reject} className="px-5 py-3 rounded-xl bg-red-600 text-white font-semibold disabled:opacity-50">
                  {t('reject')}
                </button>
              </div>
            )}
          </section>

          {/* Verified */}
          <section className="space-y-2">
            <p className="text-xs text-gray-500">{t('admVerifiedNote')}</p>
            {business.is_verified && (
              <p className="text-sm text-green-700">
                ✓ {business.verification_method ? t(`verifiedBy_${business.verification_method}`) : t('verifiedExplain')}
                {business.verified_at && ` ${t('verifiedOn')} ${dateOf(business.verified_at)}.`}
              </p>
            )}
            {!business.is_verified && (
              <select
                aria-label={t('admVerifyMethod')}
                value={method}
                onChange={(e) => setMethod(e.target.value)}
                disabled={busy}
                className="w-full px-4 py-3 bg-white border-2 border-gray-200 rounded-xl"
              >
                <option value="visit">{t('verifMethodVisitTitle')}</option>
                <option value="phone">{t('verifMethodPhoneTitle')}</option>
                <option value="documents">{t('verifMethodDocumentsTitle')}</option>
              </select>
            )}
            {business.is_verified ? (
              <button type="button" disabled={busy} onClick={() => setVerified(false)} className="px-5 py-3 rounded-xl bg-gray-100 text-gray-800 font-semibold hover:bg-gray-200 disabled:opacity-50">
                {t('admRemoveVerified')}
              </button>
            ) : (
              <button type="button" disabled={busy} onClick={() => setVerified(true)} className="px-5 py-3 rounded-xl bg-purple-600 text-white font-semibold hover:bg-purple-700 disabled:opacity-50">
                ✓ {t('admMarkVerified')}
              </button>
            )}
          </section>

          {/* Package and expiry */}
          <section className="space-y-3 bg-gray-50 rounded-xl p-4">
            <h3 className="font-semibold text-gray-900">{t('admPackageSection')}</h3>
            <p className="text-sm text-gray-600">
              {t('admExpiresOn')}: <strong>{dateOf(business.expires_at)}</strong>
              {left !== null && ` (${left <= 0 ? t('expired') : `${t('daysLeft')}: ${left}`})`}
            </p>
            {renewal && reminderNumber && (
              <a
                href={`https://wa.me/${reminderNumber}?text=${encodeURIComponent(reminderText(t, business, renewal))}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex w-full items-center justify-center gap-2 px-4 py-3 font-semibold rounded-xl bg-[#25D366] text-white hover:bg-[#128C7E] active:scale-95"
              >
                <span aria-hidden="true">💬</span>
                {t('remindOwner')}
              </a>
            )}
            <label htmlFor={`pkg-${business.id}`} className="sr-only">{t('package')}</label>
            <select
              id={`pkg-${business.id}`}
              value={pkg}
              onChange={(e) => setPkg(e.target.value)}
              disabled={busy}
              className="w-full px-4 py-3 bg-white border-2 border-gray-200 rounded-xl"
            >
              {packages.map((p) => (
                <option key={p.id} value={p.name}>
                  {t(`pkg_${p.name}`)} — ₦{Number(p.price).toLocaleString()} / {p.duration_days} {t('admDays')}
                </option>
              ))}
            </select>
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={busy} onClick={() => renew(renewDays)} className="px-5 py-3 rounded-xl bg-primary-600 text-white font-semibold hover:bg-primary-700 disabled:opacity-50">
                {t('admRenew')} +{renewDays} {t('admDays')}
              </button>
              <button type="button" disabled={busy || pkg === business.package} onClick={() => renew(0)} className="px-5 py-3 rounded-xl bg-white border-2 border-gray-200 font-semibold text-gray-800 hover:bg-gray-50 disabled:opacity-50">
                {t('admSavePackage')}
              </button>
            </div>
          </section>

          {/* Owner */}
          <OwnerLinker business={business} onDone={onDone} />

          {busy && <p className="text-sm text-gray-500">{t('saving')}</p>}
          {message && <div className="p-3 rounded-xl bg-red-50 text-red-700 text-sm" role="alert">{message}</div>}
        </div>
      )}
    </li>
  )
}

function Info({ label, value, wide }) {
  if (!value) return null
  return (
    <div className={wide ? 'sm:col-span-2' : ''}>
      <dt className="text-xs text-gray-500">{label}</dt>
      <dd className="text-gray-900 break-words whitespace-pre-line">{value}</dd>
    </div>
  )
}

/** Show who the owner is, or find a person by e-mail / phone and link him. */
function OwnerLinker({ business, onDone }) {
  const { t } = useLanguage()
  const [term, setTerm] = useState('')
  const [results, setResults] = useState(null)
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState('')

  // The one-time owner code, while nobody has claimed the business
  useEffect(() => {
    if (business.owner_id) {
      setCode('')
      return
    }
    let cancelled = false
    supabase
      .from('business_claim_codes')
      .select('code')
      .eq('business_id', business.id)
      .maybeSingle()
      .then(({ data }) => {
        if (!cancelled) setCode(data?.code || '')
      })
    return () => {
      cancelled = true
    }
  }, [business.id, business.owner_id])

  const find = async (e) => {
    e.preventDefault()
    setMessage('')
    setBusy(true)
    const { data, error } = await supabase.rpc('admin_find_user', { p_term: term })
    setBusy(false)
    if (error) {
      console.error('Find user error:', error.message)
      setMessage(`${t('errorOccurred')}. ${t('checkConnection')}.`)
      return
    }
    setResults(data || [])
  }

  const link = async (user) => {
    if (!window.confirm(`${t('admConfirmLink')}\n${user.full_name}`)) return
    setBusy(true)
    setMessage('')
    const { error } = await supabase.rpc('admin_link_owner', { p_business: business.id, p_user: user.user_id })
    setBusy(false)
    if (error) {
      console.error('Link owner error:', error.message)
      setMessage(t('admOnlyOwners'))
      return
    }
    setResults(null)
    setTerm('')
    await onDone(`${business.name}: ${t('admSaved')}`)
  }

  return (
    <section className="space-y-3 bg-gray-50 rounded-xl p-4">
      <h3 className="font-semibold text-gray-900">{t('admOwnerSection')}</h3>
      <p className="text-sm text-gray-700">
        {business.owner_id
          ? `${business.owner?.full_name || ''} ${business.owner?.phone ? `· ${formatPhone(business.owner.phone)}` : ''}`
          : t('admNoOwner')}
      </p>

      {!business.owner_id && code && (
        <p className="text-sm text-gray-600">
          {t('ownerCode')}: <span className="font-mono font-bold text-gray-900">{prettyCode(code)}</span>
        </p>
      )}

      <form onSubmit={find} className="flex gap-2">
        <label htmlFor={`find-${business.id}`} className="sr-only">{t('admFindUser')}</label>
        <input
          id={`find-${business.id}`}
          value={term}
          onChange={(e) => setTerm(e.target.value)}
          placeholder={t('admFindUser')}
          className="flex-1 min-w-0 px-4 py-3 bg-white border-2 border-gray-200 rounded-xl"
        />
        <button type="submit" disabled={busy || term.trim().length < 4} className="px-5 py-3 rounded-xl bg-white border-2 border-gray-200 font-semibold disabled:opacity-50">
          {t('admFind')}
        </button>
      </form>

      {results && results.length === 0 && <p className="text-sm text-gray-500">{t('admNoUserFound')}</p>}
      {results && results.length > 0 && (
        <ul className="divide-y divide-gray-200 bg-white rounded-xl border border-gray-200">
          {results.map((u) => (
            <li key={u.user_id} className="p-3 flex items-center justify-between gap-3">
              <div className="min-w-0 text-sm">
                <p className="font-semibold text-gray-900 truncate">{u.full_name}</p>
                <p className="text-gray-500 truncate">{[u.email, u.phone && formatPhone(u.phone)].filter(Boolean).join(' · ')}</p>
                <p className="text-xs text-gray-400">{u.role}</p>
              </div>
              {u.role === 'owner' && (
                <button type="button" disabled={busy} onClick={() => link(u)} className="flex-shrink-0 px-4 py-3 rounded-xl bg-primary-600 text-white font-semibold disabled:opacity-50">
                  {t('admLinkOwner')}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {message && <div className="p-3 rounded-xl bg-red-50 text-red-700 text-sm" role="alert">{message}</div>}
    </section>
  )
}

export default BusinessApprovals
