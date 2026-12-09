/**
 * Business Detail Page - everything about one business
 * Location: src/pages/public/BusinessDetail.jsx
 * Route: /business/:id
 */
import React, { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { useLanguage } from '../../i18n'
import { useBusiness, trackBusinessEvent } from '../../hooks/useBusinesses'
import { usePageTitle } from '../../hooks/usePageTitle'
import { formatDate, formatPhone, formatPhoneForLink, safeHttpUrl } from '../../utils/format'
import LoadingSpinner from '../../components/common/LoadingSpinner'
import CategoryIcon from '../../components/business/CategoryIcon'
import ReportButton from '../../components/business/ReportButton'

function BusinessDetail() {
  const { id } = useParams()
  const { t, language } = useLanguage()
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const fromQr = searchParams.get('src') === 'qr'
  const { business, loading } = useBusiness(id)

  const [activePhoto, setActivePhoto] = useState(0)
  const [copied, setCopied] = useState(false)

  // Count one view when the business has loaded
  const businessId = business?.id
  useEffect(() => {
    if (businessId) trackBusinessEvent(businessId, 'view', fromQr ? 'qr' : undefined)
  }, [businessId, fromQr])

  // Browser tab: "Business name | Asartun Directory"
  usePageTitle(business ? `${business.name} | ${t('appName')}` : null)

  // New business -> show its first photo
  useEffect(() => setActivePhoto(0), [id])

  const goBack = () => {
    if (window.history.length > 1) navigate(-1)
    else navigate('/')
  }

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <LoadingSpinner />
      </div>
    )
  }

  if (!business) {
    return (
      <div className="max-w-md mx-auto text-center py-16 px-4">
        <div className="text-6xl mb-4" aria-hidden="true">🔍</div>
        <p className="text-lg text-gray-700 mb-6">{t('businessNotFound')}</p>
        <Link to="/" className="text-primary-600 font-semibold hover:underline">
          {t('backToHome')}
        </Link>
      </div>
    )
  }

  const photos = [...(business.business_photos || [])].sort(
    (a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0)
  )
  const mainPhoto = photos[activePhoto] || photos[0]

  // Show the description in the chosen language, or the other one if empty
  const description =
    language === 'ha'
      ? business.description_ha || business.description_en
      : business.description_en || business.description_ha

  const mapUrl = safeHttpUrl(business.map_link) // blocks unsafe links

  // Add the city only if the address does not already say it
  const address = business.address || ''
  const cityName = business.city_name || ''
  const cityAlreadyInAddress = cityName && address.toLowerCase().includes(cityName.toLowerCase())
  const place = [address, business.ward_name, cityAlreadyInAddress ? '' : cityName].filter(Boolean).join(', ')
  const telDigits = business.phone ? business.phone.replace(/[^\d+]/g, '') : ''
  const waNumber = business.whatsapp ? formatPhoneForLink(business.whatsapp) : ''

  const handleShare = async () => {
    // clean address: no search words or # parts
    const url = `${window.location.origin}/business/${business.id}`
    const text = t('shareMessage').replace('{name}', business.name)
    try {
      if (navigator.share) {
        await navigator.share({ title: business.name, text, url })
      } else {
        await navigator.clipboard.writeText(url)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
      }
    } catch {
      // the person closed the share window - nothing to do
    }
  }

  return (
    <article className="max-w-2xl mx-auto space-y-5">
      <button
        type="button"
        onClick={goBack}
        className="text-primary-600 font-medium hover:underline"
      >
        ← {t('back')}
      </button>

      {/* Photos */}
      <div>
        <div className="h-64 sm:h-80 bg-gray-100 rounded-2xl overflow-hidden flex items-center justify-center">
          {mainPhoto ? (
            <img
              src={mainPhoto.image_url}
              alt={business.name}
              className="w-full h-full object-cover"
              loading="lazy"
            />
          ) : (
            <span className="text-7xl" aria-hidden="true">🏪</span>
          )}
        </div>

        {photos.length > 1 && (
          <div className="flex gap-2 overflow-x-auto mt-3 pb-1">
            {photos.map((photo, index) => (
              <button
                key={photo.image_url}
                type="button"
                onClick={() => setActivePhoto(index)}
                aria-label={`${t('photos')} ${index + 1}`}
                className={`flex-shrink-0 w-20 h-20 rounded-xl overflow-hidden border-2 ${
                  index === activePhoto ? 'border-primary-500' : 'border-transparent'
                }`}
              >
                <img src={photo.image_url} alt="" className="w-full h-full object-cover" loading="lazy" />
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Name and badges */}
      <header className="space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          {business.categories && <CategoryIcon category={business.categories} />}
          {business.is_verified && (
            <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-green-100 text-green-800 text-sm font-medium">
              ✓ {t('verified')}
            </span>
          )}
        </div>
        {business.is_verified && (
          <div className="text-sm text-green-700 space-y-1">
            <p>
              {business.verification_method ? t(`verifiedBy_${business.verification_method}`) : t('verifiedExplain')}
              {business.verified_at && ` ${t('verifiedOn')} ${formatDate(business.verified_at)}.`}
            </p>
            <Link to="/verification" className="font-medium underline">
              {t('verifHowLink')}
            </Link>
          </div>
        )}
        <h1 className="text-2xl font-bold text-gray-900">{business.name}</h1>
      </header>

      {/* BIG Call and WhatsApp buttons */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {business.phone && (
          <a
            href={`tel:${telDigits}`}
            onClick={() => trackBusinessEvent(business.id, 'call')}
            className="inline-flex items-center justify-center gap-2 px-4 py-4 bg-green-600 text-white font-bold text-lg rounded-xl hover:bg-green-700 active:scale-95"
          >
            <span aria-hidden="true">📞</span>
            {t('callNow')}
          </a>
        )}
        {waNumber && (
          <a
            href={`https://wa.me/${waNumber}?text=${encodeURIComponent(t('whatsappGreeting').replace('{name}', business.name))}`}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => trackBusinessEvent(business.id, 'whatsapp')}
            className="inline-flex items-center justify-center gap-2 px-4 py-4 bg-[#25D366] text-white font-bold text-lg rounded-xl hover:bg-[#128C7E] active:scale-95"
          >
            <span aria-hidden="true">💬</span>
            {t('chatOnWhatsApp')}
          </a>
        )}
      </div>

      {/* Details */}
      <section className="bg-white rounded-2xl border border-gray-200 divide-y divide-gray-100">
        {description && (
          <div className="p-4">
            <h2 className="font-semibold text-gray-900 mb-1">{t('descriptionLabel')}</h2>
            <p className="text-gray-700 whitespace-pre-line">{description}</p>
          </div>
        )}

        <div className="p-4">
          <h2 className="font-semibold text-gray-900 mb-1">{t('locationLabel')}</h2>
          <p className="text-gray-700">{place}</p>
        </div>

        {business.opening_hours && (
          <div className="p-4">
            <h2 className="font-semibold text-gray-900 mb-1">{t('openingHoursLabel')}</h2>
            <p className="text-gray-700">{business.opening_hours}</p>
          </div>
        )}

        {business.phone && (
          <div className="p-4">
            <h2 className="font-semibold text-gray-900 mb-1">{t('phone')}</h2>
            <p className="text-gray-700">{formatPhone(business.phone)}</p>
          </div>
        )}
      </section>

      {/* Map and share */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {mapUrl && (
          <a
            href={mapUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center gap-2 px-4 py-3 border-2 border-primary-600 text-primary-600 font-semibold rounded-xl hover:bg-primary-50"
          >
            <span aria-hidden="true">📍</span>
            {t('openMap')}
          </a>
        )}
        <button
          type="button"
          onClick={handleShare}
          className="inline-flex items-center justify-center gap-2 px-4 py-3 bg-gray-100 text-gray-900 font-semibold rounded-xl hover:bg-gray-200"
        >
          <span aria-hidden="true">🔗</span>
          {copied ? t('linkCopied') : t('shareBusiness')}
        </button>
      </div>

      <ReportButton key={business.id} businessId={business.id} />
    </article>
  )
}

export default BusinessDetail
