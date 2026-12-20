/**
 * Add / Edit a business (owner screen)
 * Location: src/pages/owner/BusinessForm.jsx
 * Routes: /owner/new  and  /owner/edit/:id
 *
 * The owner can NOT set status, verified, package or expiry.
 * The database ignores those even if someone tries (see phase1-security-fix.sql).
 */
import React, { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { supabase } from '../../lib/supabaseClient'
import { useAuth } from '../../contexts/AuthContext'
import { useLanguage } from '../../i18n'
import { useCategories } from '../../hooks/useCategories'
import { useCities } from '../../hooks/useCities'
import { useWards } from '../../hooks/useWards'
import { safeHttpUrl } from '../../utils/format'
import Input from '../../components/common/Input'
import Button from '../../components/common/Button'
import LoadingSpinner from '../../components/common/LoadingSpinner'
import PhotoManager from '../../components/business/PhotoManager'
import { CONSENT_VERSION } from '../../config/consent'

const EMPTY = {
  name: '',
  category_id: '',
  city_id: '',
  ward_id: '',
  address: '',
  phone: '',
  whatsapp: '',
  keywords: '',
  description_ha: '',
  description_en: '',
  opening_hours: '',
  map_link: '',
}

// Nigerian numbers: 11 digits (0801...) or 13 digits (234801...)
const isValidPhone = (value) => {
  const digits = String(value || '').replace(/\D/g, '')
  return digits.length >= 10 && digits.length <= 13
}

const selectClass =
  'w-full px-4 py-4 text-lg bg-white border-2 rounded-xl focus:outline-none focus:border-primary-500 focus:ring-4 focus:ring-primary-500/30'

function BusinessForm() {
  const { id } = useParams() // undefined when adding
  const isEdit = Boolean(id)
  const [searchParams] = useSearchParams()
  const justCreated = searchParams.get('new') === '1'

  const navigate = useNavigate()
  const { t } = useLanguage()
  const { user, isAdmin, isAgent } = useAuth()
  // Agents and owners use the same form but live under different addresses
  const base = isAgent ? '/agent' : '/owner'
  // Where the back link goes (an admin editing a listing returns to the admin list)
  const backTo = isAdmin ? '/admin/business-approvals' : base
  const backLabel = isAdmin ? t('admNavBusinesses') : isAgent ? t('agentDashboard') : t('myBusinesses')
  const { categories } = useCategories()
  const { cities } = useCities()

  const [form, setForm] = useState(EMPTY)
  const { wards } = useWards(form.city_id)
  const [photos, setPhotos] = useState([])
  const [meta, setMeta] = useState(null) // status, package, expires_at (read only)
  const [loading, setLoading] = useState(isEdit)
  const [notFound, setNotFound] = useState(false)
  const [saving, setSaving] = useState(false)
  const [errors, setErrors] = useState({})
  const [formError, setFormError] = useState('')
  const [saved, setSaved] = useState(false)
  // A new business is kept on the phone while it is typed, so a bad network or a closed page loses nothing
  const draftKey = user ? `asartun-draft:${user.id}` : null
  const [draftOffer, setDraftOffer] = useState(null)
  // An agent must confirm the owner's agreement every time he adds a business
  const [consent, setConsent] = useState(false)
  const needsConsent = Boolean(isAgent && !isEdit)
  // Offices and services of the "Important places" page must have a written address
  const isServicePlace = Boolean(categories.find((c) => String(c.id) === String(form.category_id))?.service_group)

  // An agent may only change a business that is pending and not yet claimed by its owner
  const readOnly = Boolean(isAgent && isEdit && meta && (meta.status !== 'pending' || meta.owner_id))

  // Is there an unfinished new business from before? Offer to bring it back.
  useEffect(() => {
    if (isEdit || !draftKey) return
    try {
      const raw = window.localStorage.getItem(draftKey)
      if (!raw) return
      const draft = JSON.parse(raw)
      if (draft && draft.form && String(draft.form.name || '').trim()) setDraftOffer(draft)
    } catch {
      // storage blocked or broken: no draft, nothing is lost that was there
    }
  }, [isEdit, draftKey])

  // Keep what is typed (not the consent: it is confirmed again every time)
  useEffect(() => {
    if (isEdit || !draftKey || draftOffer) return
    if (!Object.values(form).some((v) => String(v || '').trim())) return
    const timer = setTimeout(() => {
      try {
        window.localStorage.setItem(draftKey, JSON.stringify({ form, savedAt: Date.now() }))
      } catch {
        // storage full or blocked: the form still works
      }
    }, 600)
    return () => clearTimeout(timer)
  }, [form, isEdit, draftKey, draftOffer])

  const restoreDraft = () => {
    setForm({ ...EMPTY, ...draftOffer.form })
    setDraftOffer(null)
  }
  const discardDraft = () => {
    try {
      window.localStorage.removeItem(draftKey)
    } catch {
      // nothing to do
    }
    setDraftOffer(null)
  }

  // Load the business (edit mode). Owners can only load their OWN business.
  const loadBusiness = useCallback(async () => {
    if (!isEdit || !user) return
    let query = supabase
      .from('businesses')
      .select('*, business_photos(id, image_url, thumb_url, sort_order)')
      .eq('id', id)
    if (isAgent) query = query.eq('referred_by', user.id)
    else if (!isAdmin) query = query.eq('owner_id', user.id)

    const { data, error } = await query.maybeSingle()
    if (error || !data) {
      setNotFound(true)
      setLoading(false)
      return
    }

    setForm({
      name: data.name || '',
      category_id: data.category_id ? String(data.category_id) : '',
      city_id: data.city_id ? String(data.city_id) : '',
      ward_id: data.ward_id ? String(data.ward_id) : '',
      address: data.address || '',
      phone: data.phone || '',
      whatsapp: data.whatsapp || '',
      keywords: data.keywords || '',
      description_ha: data.description_ha || '',
      description_en: data.description_en || '',
      opening_hours: data.opening_hours || '',
      map_link: data.map_link || '',
    })
    setPhotos(data.business_photos || [])
    setMeta({ status: data.status, package: data.package, expires_at: data.expires_at, owner_id: data.owner_id, rejection_reason: data.rejection_reason })
    setLoading(false)
  }, [id, isEdit, user, isAdmin, isAgent])

  useEffect(() => {
    loadBusiness()
  }, [loadBusiness])

  // Reload only the photos after an upload or delete
  const reloadPhotos = useCallback(async () => {
    const { data } = await supabase
      .from('business_photos')
      .select('id, image_url, thumb_url, sort_order')
      .eq('business_id', id)
    setPhotos(data || [])
  }, [id])

  // Rejected -> send for review again (the database checks who is allowed)
  const handleResubmit = async () => {
    setFormError('')
    const { data, error } = await supabase.rpc('resubmit_business', { p_business: Number(id) })
    if (error || data !== true) {
      console.error('Resubmit error:', error?.message || 'not allowed')
      setFormError(t('cannotEditNow'))
      return
    }
    setSaved(false)
    await loadBusiness()
    setFormError('')
    window.scrollTo(0, 0)
  }

  const handleChange = (e) => {
    const { name, value } = e.target
    // A ward belongs to one city, so choosing another city clears the ward
    setForm((f) => (name === 'city_id' ? { ...f, city_id: value, ward_id: '' } : { ...f, [name]: value }))
    setSaved(false)
  }

  const validate = () => {
    const next = {}
    if (form.name.trim().length < 2) next.name = t('required')
    if (!form.category_id) next.category_id = t('required')
    if (!form.city_id) next.city_id = t('required')
    if (isServicePlace && form.address.trim().length < 5) next.address = t('svcAddressRequired')
    if (!isValidPhone(form.phone)) next.phone = t('invalidPhone')
    if (form.whatsapp.trim() && !isValidPhone(form.whatsapp)) next.whatsapp = t('invalidPhone')
    if (form.map_link.trim() && !safeHttpUrl(form.map_link)) next.map_link = t('invalidMapLink')
    if (needsConsent && !consent) next.consent = t('consentAgentRequired')
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setFormError('')
    setSaved(false)
    if (!validate()) return

    // Only the fields an owner is allowed to change
    const payload = {
      name: form.name.trim(),
      category_id: Number(form.category_id),
      city_id: Number(form.city_id),
      ward_id: form.ward_id ? Number(form.ward_id) : null,
      address: form.address.trim() || null,
      phone: form.phone.trim(),
      whatsapp: form.whatsapp.trim() || null,
      keywords: form.keywords.trim() || null,
      description_ha: form.description_ha.trim() || null,
      description_en: form.description_en.trim() || null,
      opening_hours: form.opening_hours.trim() || null,
      map_link: form.map_link.trim() ? safeHttpUrl(form.map_link) : null,
    }

    setSaving(true)
    try {
      if (isEdit) {
        const { data: updated, error } = await supabase
          .from('businesses')
          .update(payload)
          .eq('id', id)
          .select('id')
        if (error) throw error
        // 0 rows changed = the database rules did not allow it. Do not say "saved".
        if (!updated || updated.length === 0) {
          setFormError(t('cannotEditNow'))
          return
        }
        setSaved(true)
        window.scrollTo(0, 0)
      } else {
        const { data, error } = await supabase
          .from('businesses')
          .insert(needsConsent ? { ...payload, consent_version: CONSENT_VERSION } : payload)
          .select('id')
          .single()
        if (error) throw error
        // Saved: the draft is no longer needed
        try {
          window.localStorage.removeItem(draftKey)
        } catch {
          // nothing to do
        }
        // Go to the edit page so photos can be added
        navigate(`${base}/edit/${data.id}?new=1`, { replace: true })
      }
    } catch (err) {
      console.error('Save business error:', err)
      if (String(err?.message || '').includes('CONSENT_REQUIRED')) setFormError(t('consentAgentRequired'))
      else setFormError(`${t('errorOccurred')}. ${t('checkConnection')}.`)
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <LoadingSpinner />
      </div>
    )
  }

  if (notFound) {
    return (
      <div className="max-w-md mx-auto text-center py-16 px-4">
        <p className="text-lg text-gray-700 mb-6">{t('businessNotFound')}</p>
        <Link to={backTo} className="text-primary-600 font-semibold hover:underline">
          {backLabel}
        </Link>
      </div>
    )
  }

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <Link to={backTo} className="text-primary-600 font-medium hover:underline">
        ← {backLabel}
      </Link>

      <h1 className="text-2xl font-bold text-gray-900">
        {isEdit ? t('editBusiness') : t('addBusiness')}
      </h1>

      {draftOffer && !isEdit && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-3" role="status">
          <p className="text-amber-900 font-medium">
            {t('draftFound')}: <b>{draftOffer.form.name}</b>
          </p>
          <div className="grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={restoreDraft}
              className="px-4 py-3 rounded-xl bg-primary-600 text-white font-semibold active:scale-95"
            >
              {t('draftRestore')}
            </button>
            <button
              type="button"
              onClick={discardDraft}
              className="px-4 py-3 rounded-xl border-2 border-gray-300 bg-white text-gray-800 font-semibold active:scale-95"
            >
              {t('draftDiscard')}
            </button>
          </div>
        </div>
      )}

      {(justCreated || saved) && (
        <div className="p-4 rounded-xl bg-green-50 text-green-800" role="status">
          {t('businessSaved')}
        </div>
      )}

      {readOnly && (
        <div className="p-4 rounded-xl bg-gray-100 text-gray-700">{t('cannotEditNow')}</div>
      )}

      {isEdit && meta?.status === 'pending' && (
        <div className="p-4 rounded-xl bg-yellow-50 text-yellow-800">{t('businessPending')}</div>
      )}
      {isEdit && meta?.status === 'rejected' && (
        <div className="p-4 rounded-xl bg-red-50 text-red-700 space-y-2">
          <p>{t('businessRejected')}</p>
          {meta.rejection_reason && (
            <p>
              <strong>{t('admReason')}:</strong> {meta.rejection_reason}
            </p>
          )}
          {!isAdmin && (
            <p className="text-sm">{t('resubmitHelp')}</p>
          )}
        </div>
      )}

      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-gray-200 p-4 sm:p-6 space-y-5" noValidate>
        <Input
          label={t('businessName')}
          name="name"
          value={form.name}
          onChange={handleChange}
          error={errors.name}
          maxLength={100}
          required
          disabled={saving || readOnly}
        />

        <div>
          <label htmlFor="category_id" className="block text-sm font-medium text-gray-700 mb-2">
            {t('businessCategory')} <span className="text-red-500" aria-hidden="true">*</span>
          </label>
          <select
            id="category_id"
            name="category_id"
            value={form.category_id}
            onChange={handleChange}
            disabled={saving || readOnly}
            className={`${selectClass} ${errors.category_id ? 'border-red-500' : 'border-gray-200'}`}
          >
            <option value="">{t('selectCategory')}</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.icon} {c.name}
              </option>
            ))}
          </select>
          {errors.category_id && <p className="mt-1 text-sm text-red-600">{errors.category_id}</p>}
        </div>

        <div>
          <label htmlFor="city_id" className="block text-sm font-medium text-gray-700 mb-2">
            {t('businessCity')} <span className="text-red-500" aria-hidden="true">*</span>
          </label>
          <select
            id="city_id"
            name="city_id"
            value={form.city_id}
            onChange={handleChange}
            disabled={saving || readOnly}
            className={`${selectClass} ${errors.city_id ? 'border-red-500' : 'border-gray-200'}`}
          >
            <option value="">{t('selectCity')}</option>
            {cities.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          {errors.city_id && <p className="mt-1 text-sm text-red-600">{errors.city_id}</p>}
        </div>

        {form.city_id && wards.length > 0 && (
          <div>
            <label htmlFor="ward_id" className="block text-sm font-medium text-gray-700 mb-2">
              {t('businessWard')}
            </label>
            <select
              id="ward_id"
              name="ward_id"
              value={form.ward_id}
              onChange={handleChange}
              disabled={saving || readOnly}
              className={`${selectClass} border-gray-200`}
            >
              <option value="">{t('selectWard')}</option>
              {wards.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
            <p className="mt-1 text-sm text-gray-500">{t('wardHelp')}</p>
          </div>
        )}

        <div>
          <Input
            label={t('businessAddress')}
            name="address"
            value={form.address}
            onChange={handleChange}
            error={errors.address}
            maxLength={200}
            required={isServicePlace}
            disabled={saving || readOnly}
          />
          {isServicePlace && <p className="mt-1 text-sm text-gray-500">{t('svcAddressHint')}</p>}
        </div>

        <Input
          label={t('businessPhone')}
          name="phone"
          type="tel"
          placeholder="08012345678"
          value={form.phone}
          onChange={handleChange}
          error={errors.phone}
          required
          disabled={saving || readOnly}
        />

        <Input
          label={t('businessWhatsapp')}
          name="whatsapp"
          type="tel"
          placeholder="08012345678"
          value={form.whatsapp}
          onChange={handleChange}
          error={errors.whatsapp}
          disabled={saving || readOnly}
        />

        <div>
          <label htmlFor="keywords" className="block text-sm font-medium text-gray-700 mb-2">
            {t('businessKeywords')}
          </label>
          <input
            id="keywords"
            name="keywords"
            type="text"
            maxLength={300}
            value={form.keywords}
            onChange={handleChange}
            placeholder={t('businessKeywordsExample')}
            disabled={saving || readOnly}
            className={`${selectClass} border-gray-200`}
          />
          <p className="mt-1 text-sm text-gray-500">{t('businessKeywordsHint')}</p>
        </div>

        <div>
          <label htmlFor="description_ha" className="block text-sm font-medium text-gray-700 mb-2">
            {t('businessDescriptionHa')}
          </label>
          <textarea
            id="description_ha"
            name="description_ha"
            rows={4}
            maxLength={1000}
            value={form.description_ha}
            onChange={handleChange}
            disabled={saving || readOnly}
            className={`${selectClass} border-gray-200`}
          />
        </div>

        <div>
          <label htmlFor="description_en" className="block text-sm font-medium text-gray-700 mb-2">
            {t('businessDescriptionEn')}
          </label>
          <textarea
            id="description_en"
            name="description_en"
            rows={4}
            maxLength={1000}
            value={form.description_en}
            onChange={handleChange}
            disabled={saving || readOnly}
            className={`${selectClass} border-gray-200`}
          />
        </div>

        <Input
          label={t('businessHours')}
          name="opening_hours"
          value={form.opening_hours}
          onChange={handleChange}
          maxLength={100}
          disabled={saving || readOnly}
        />

        <Input
          label={t('businessMapLink')}
          name="map_link"
          type="url"
          placeholder="https://maps.google.com/..."
          value={form.map_link}
          onChange={handleChange}
          error={errors.map_link}
          disabled={saving || readOnly}
        />

        {needsConsent && (
          <div className={`p-4 rounded-xl border-2 ${errors.consent ? 'border-red-500 bg-red-50' : 'border-primary-200 bg-primary-50'}`}>
            <label htmlFor="agent-consent" className="flex items-start gap-3 cursor-pointer">
              <input
                id="agent-consent"
                type="checkbox"
                checked={consent}
                onChange={(e) => {
                  setConsent(e.target.checked)
                  setErrors((er) => ({ ...er, consent: undefined }))
                }}
                disabled={saving}
                className="mt-1 h-6 w-6 flex-shrink-0 accent-primary-600"
              />
              <span className="text-gray-800">{t('consentAgentLabel')}</span>
            </label>
            {errors.consent && <p className="mt-2 text-sm text-red-600" role="alert">{errors.consent}</p>}
            <Link to="/privacy" target="_blank" className="inline-block mt-2 text-sm text-primary-700 font-medium underline">
              {t('consentAgentRead')}
            </Link>
          </div>
        )}

        {formError && (
          <div className="p-3 rounded-xl bg-red-50 text-red-700 text-sm" role="alert">
            {formError}
          </div>
        )}

        {!readOnly && (
          <Button type="submit" size="xl" fullWidth loading={saving} disabled={saving}>
            {saving ? t('saving') : t('saveBusiness')}
          </Button>
        )}

        {isEdit && !isAdmin && meta?.status === 'rejected' && (
          <Button type="button" variant="outline" size="lg" fullWidth onClick={handleResubmit}>
            {t('resubmit')}
          </Button>
        )}
      </form>

      {/* Photos (after the business exists) */}
      {readOnly ? null : isEdit ? (
        <PhotoManager businessId={Number(id)} photos={photos} onChange={reloadPhotos} />
      ) : (
        <p className="text-sm text-gray-500 text-center">{t('saveFirstForPhotos')}</p>
      )}
    </div>
  )
}

export default BusinessForm
