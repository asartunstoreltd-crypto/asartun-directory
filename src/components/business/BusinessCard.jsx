import React from 'react'
/**
 * Business Card — Main display for a business listing
 * Location: src/components/business/BusinessCard.jsx
 *
 * Features:
 * - Big image (lazy loaded)
 * - Category badge
 * - Verified badge
 * - Name, location, rating
 * - BIG Call and WhatsApp buttons
 * - Click tracking for stats
 */

import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { trackBusinessEvent } from '../../hooks/useBusinesses'
import { formatPhoneForLink } from '../../utils/format'
import { useLanguage } from '../../i18n'
import CategoryIcon from './CategoryIcon'

function BusinessCard({ business, compact = false, onView }) {
  const { t, language } = useLanguage()
  const [imageUrl, setImageUrl] = useState(null)
  const [loadingImage, setLoadingImage] = useState(true)
  const [imageError, setImageError] = useState(false)

  // Get category info
  const category = business.categories
  const city = business.cities
  const cityName = language === 'ha' ? city?.name_ha : city?.name_en
  // "Ward, City" when the business chose a ward
  const placeName = [business.wards?.name, cityName].filter(Boolean).join(', ')

  // Get name/description in current language
  const name = business.name
  const description = language === 'ha' ? business.description_ha : business.description_en

  // Format phone for display
  const formatPhone = (phone) => {
    if (!phone) return ''
    // Clean and format Nigerian numbers
    const cleaned = phone.replace(/\D/g, '')
    if (cleaned.startsWith('234')) {
      return `+${cleaned.slice(0, 4)} ${cleaned.slice(4, 7)} ${cleaned.slice(7)}`
    }
    if (cleaned.startsWith('0')) {
      return `+234 ${cleaned.slice(1, 4)} ${cleaned.slice(4, 7)} ${cleaned.slice(7)}`
    }
    return phone
  }

  // Track view event (fire and forget)
  useEffect(() => {
    if (onView && business.id) {
      onView(business.id)
    }
  }, [business.id, onView])

  // Load first photo
  useEffect(() => {
    if (business.business_photos?.length > 0) {
      const photo = business.business_photos[0]
      setImageUrl(photo.thumb_url || photo.image_url) // small picture for lists; old photos have only the full one
      setLoadingImage(false)
    } else {
      setLoadingImage(false)
      setImageError(true)
    }
  }, [business.business_photos])

  // Handle image load error
  const handleImageError = () => {
    setImageError(true)
    setLoadingImage(false)
  }

  // Handle call click tracking
  const handleCallClick = (e) => {
    if (business.phone) {
      trackBusinessEvent(business.id, 'call')
    }
    // Let the tel: link work normally
  }

  // Handle WhatsApp click tracking
  const handleWhatsAppClick = (e) => {
    if (business.whatsapp) {
      trackBusinessEvent(business.id, 'whatsapp')
    }
  }

  // Status badge
  const getStatusBadge = () => {
    if (business.is_verified) {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-green-100 text-green-800 text-xs font-medium">
          <span className="w-1.5 h-1.5 rounded-full bg-green-500" aria-hidden="true"></span>
          {t('verified')}
        </span>
      )
    }
    if (business.status === 'pending') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-yellow-100 text-yellow-800 text-xs font-medium">
          {t('pending')}
        </span>
      )
    }
    if (business.status === 'rejected') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-red-100 text-red-800 text-xs font-medium">
          {t('rejected')}
        </span>
      )
    }
    return null
  }

  // Package badge
  const getPackageBadge = () => {
    if (business.package === 'featured') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-accent-100 text-accent-700 text-xs font-semibold">
          ⭐ {t('featured')}
        </span>
      )
    }
    if (business.package === 'premium') {
      return (
        <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-primary-700 text-white text-xs font-semibold">
          ★ Premium
        </span>
      )
    }
    return null
  }

  if (compact) {
    return (
      <Link
        to={`/business/${business.id}`}
        className="block bg-white rounded-2xl border border-gray-200 overflow-hidden hover:shadow-lg transition-shadow"
      >
        <div className="p-4">
          <div className="flex items-start gap-3">
            {/* Thumbnail */}
            <div className="w-20 h-20 rounded-xl bg-gray-100 flex-shrink-0 overflow-hidden relative">
              {imageUrl ? (
                <img src={imageUrl} alt="" className="w-full h-full object-cover" loading="lazy" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-3xl">🏪</div>
              )}
            </div>

            {/* Info */}
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <h3 className="font-bold text-gray-900 truncate">{name}</h3>
                {business.is_verified && (
                  <span className="text-green-600" title={t('verified')}>✓</span>
                )}
              </div>
              {category && (
                <CategoryIcon category={category} className="text-xs py-1 px-2" />
              )}
              <p className="text-sm text-gray-500 mt-1 flex items-center gap-1">
                <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                </svg>
                <span className="truncate">{placeName}</span>
              </p>
            </div>
          </div>
        </div>
      </Link>
    )
  }

  // Full card
  return (
    <div className="bg-white rounded-2xl border border-gray-200 overflow-hidden hover:shadow-xl transition-all duration-300">
    <Link to={`/business/${business.id}`} className="block">
      {/* Image */}
      <div className="relative h-48 bg-gray-100 overflow-hidden">
        {loadingImage ? (
          <div className="w-full h-full flex items-center justify-center">
            <div className="animate-spin rounded-full h-8 w-8 border-3 border-primary-500 border-t-transparent" />
          </div>
        ) : imageError ? (
          <div className="w-full h-full flex items-center justify-center text-6xl">🏪</div>
        ) : (
          <img
            src={imageUrl}
            alt={name}
            className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
            loading="lazy"
            onError={handleImageError}
          />
        )}

        {/* Badges overlay */}
        <div className="absolute top-3 left-3 right-3 flex flex-wrap gap-2">
          {getStatusBadge()}
          {getPackageBadge()}
        </div>
      </div>

      {/* Content */}
      <div className="p-4 pb-2">
        {/* Category */}
        {category && (
          <CategoryIcon category={category} className="mb-3" />
        )}

        {/* Name & Verified */}
        <div className="flex items-center gap-2 mb-2">
          <h3 className="font-bold text-xl text-gray-900 flex-1 truncate">{name}</h3>
          {business.is_verified && (
            <span className="flex items-center gap-1 text-green-600 text-sm font-medium">
              <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
              </svg>
              {t('verified')}
            </span>
          )}
        </div>

        {/* Location */}
        <div className="flex items-center gap-2 text-gray-600 text-sm mb-3">
          <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
          </svg>
          <span>{placeName}</span>
          {business.address && (
            <>
              <span>•</span>
              <span className="truncate">{business.address}</span>
            </>
          )}
        </div>

        {/* Description preview */}
        {description && (
          <p className="text-gray-600 text-sm mb-3 line-clamp-2">{description}</p>
        )}

        {/* Opening hours */}
        {business.opening_hours && (
          <div className="flex items-center gap-2 text-gray-600 text-sm mb-4">
            <svg className="w-5 h-5 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span>{business.opening_hours}</span>
          </div>
        )}

      </div>
    </Link>

      {/* Buttons live OUTSIDE the link above, so tapping Call does not open the detail page */}
      <div className="px-4 pb-4">
        {/* ACTION BUTTONS — BIG AND PROMINENT */}
        <div className="grid grid-cols-2 gap-3 pt-2 border-t border-gray-100">
          {/* Call Button */}
          {business.phone && (
            <a
              href={`tel:${business.phone.replace(/\D/g, '')}`}
              onClick={handleCallClick}
              className="inline-flex items-center justify-center gap-2 px-4 py-3.5 bg-green-600 text-white font-bold text-lg rounded-xl hover:bg-green-700 transition-colors active:scale-95"
              aria-label={`${t('call')} ${formatPhone(business.phone)}`}
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
              </svg>
              <span>{t('call')}</span>
            </a>
          )}

          {/* WhatsApp Button */}
          {business.whatsapp && (
            <a
              href={`https://wa.me/${formatPhoneForLink(business.whatsapp)}?text=${encodeURIComponent(t('whatsappGreeting').replace('{name}', business.name))}`}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleWhatsAppClick}
              className="inline-flex items-center justify-center gap-2 px-4 py-3.5 bg-[#25D366] text-white font-bold text-lg rounded-xl hover:bg-[#128C7E] transition-colors active:scale-95"
              aria-label={`${t('whatsapp')} ${formatPhone(business.whatsapp)}`}
            >
              <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 24 24">
                <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.611-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.406v-.234c0-.695-.405-1.31-.964-1.582-.572-.28-1.215-.352-1.409-.352-.187 0-.71.206-1.13.573-.405.355-.67.959-.893 1.371-.227.405-.442.795-.57.994-.143.213-.336.253-.61.174-.274-.07-.548-.288-.81-.556-.274-.282-.516-.605-.686-.894-.174-.29-.274-.556-.29-.795-.016-.238.074-.43.242-.57.274-.14.56-.265.91-.352.213-.054.438-.07.67-.07.198 0 .474.07.67.086.206.017.5.086.728.253.213.156.36.386.508.584.148.199.248.443.3.727.05.28.034.61-.044.882-.09.288-.253.52-.47.662-.213.14-.5.213-.794.213-.213 0-.508-.053-.702-.174-.187-.108-.38-.252-.57-.387"/>
              </svg>
              <span>{t('whatsapp')}</span>
            </a>
          )}

          {/* If only one button, make it full width */}
          {!business.phone && business.whatsapp && (
            <div className="col-span-2" />
          )}
          {business.phone && !business.whatsapp && (
            <div className="col-span-2" />
          )}
        </div>
      </div>
    </div>
  )
}

export default BusinessCard