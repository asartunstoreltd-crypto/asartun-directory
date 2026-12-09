/**
 * How complete is a business page? (0-100) and what is still missing.
 * Location: src/utils/completeness.js
 *
 * Works on the business row the dashboards already load (including business_photos).
 * Weights add up to 100. Pages with photos and a real description get far more views.
 */
const filled = (v) => String(v ?? '').trim().length > 0

export function getCompleteness(business) {
  const b = business || {}
  const photos = Array.isArray(b.business_photos) ? b.business_photos.length : 0
  const longestDescription = Math.max(String(b.description_ha || '').trim().length, String(b.description_en || '').trim().length)

  let score = 0
  const missing = [] // ordered: most useful first

  // photos: 25 points (3 or more is full marks)
  if (photos >= 3) score += 25
  else {
    score += photos >= 1 ? 12 : 0
    missing.push('tipPhotos')
  }

  // a real description (at least 40 letters): 20 points
  if (longestDescription >= 40) score += 20
  else missing.push('tipDescription')

  if (filled(b.whatsapp)) score += 10
  else missing.push('tipWhatsapp')

  if (filled(b.opening_hours)) score += 10
  else missing.push('tipHours')

  if (b.ward_id) score += 10
  else missing.push('tipWard')

  if (filled(b.address)) score += 10
  else missing.push('tipAddress')

  if (filled(b.map_link)) score += 10
  else missing.push('tipMap')

  if (filled(b.phone)) score += 5
  else missing.push('tipPhone')

  return { percent: Math.min(100, score), missing }
}
