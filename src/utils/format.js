/**
 * Formatting Utilities — Phone, Currency, Date, etc.
 * Location: src/utils/format.js
 */

/**
 * Format Nigerian phone number for display
 * Input: "08012345678" or "2348012345678" or "+2348012345678"
 * Output: "+234 801 234 5678"
 */
export function formatPhone(phone) {
  if (!phone) return ''
  const cleaned = phone.replace(/\D/g, '')

  // Nigerian numbers
  if (cleaned.startsWith('234')) {
    return `+${cleaned.slice(0, 4)} ${cleaned.slice(4, 7)} ${cleaned.slice(7, 11)}`
  }
  if (cleaned.startsWith('0')) {
    return `+234 ${cleaned.slice(1, 4)} ${cleaned.slice(4, 7)} ${cleaned.slice(7, 11)}`
  }
  // Already formatted or unknown
  return phone
}

/**
 * Format phone for tel: and wa.me links (digits only, with country code)
 * Input: "08012345678" → "2348012345678"
 */
export function formatPhoneForLink(phone) {
  if (!phone) return ''
  const cleaned = phone.replace(/\D/g, '')

  if (cleaned.startsWith('234')) return cleaned
  if (cleaned.startsWith('0')) return `234${cleaned.slice(1)}`
  if (cleaned.length === 10) return `234${cleaned}` // 8012345678 (no leading 0)
  return cleaned
}

/**
 * Only allow normal web links (http / https).
 * Stops dangerous links such as "javascript:..." typed into a listing.
 * Returns '' when the link is not safe.
 */
export function safeHttpUrl(raw) {
  try {
    const url = new URL(String(raw || '').trim())
    return url.protocol === 'https:' || url.protocol === 'http:' ? url.href : ''
  } catch {
    return ''
  }
}

/**
 * Format Naira currency
 * Input: 2000 → "₦2,000"
 */
export function formatNaira(amount) {
  if (amount === null || amount === undefined) return '₦0'
  return new Intl.NumberFormat('en-NG', {
    style: 'currency',
    currency: 'NGN',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount)
}

/**
 * Format date for display
 * Input: ISO string or Date object
 * Output: "Jan 15, 2024" or "15 Jan 2024"
 */
export function formatDate(date, locale = 'en-GB') {
  if (!date) return ''
  const d = new Date(date)
  if (isNaN(d.getTime())) return ''
  return new Intl.DateTimeFormat(locale, {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(d)
}

/**
 * Format relative time (e.g., "2 days ago")
 */
export function formatRelativeTime(date) {
  if (!date) return ''
  const d = new Date(date)
  if (isNaN(d.getTime())) return ''

  const now = new Date()
  const diffMs = now - d
  const diffSecs = Math.floor(diffMs / 1000)
  const diffMins = Math.floor(diffSecs / 60)
  const diffHours = Math.floor(diffMins / 60)
  const diffDays = Math.floor(diffHours / 24)

  if (diffSecs < 60) return 'Just now'
  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  if (diffDays < 7) return `${diffDays}d ago`
  return formatDate(date)
}

/**
 * Calculate days until expiry
 * Returns: { daysLeft, isExpired, label }
 */
export function getExpiryInfo(expiresAt) {
  if (!expiresAt) return { daysLeft: null, isExpired: false, label: 'No expiry' }

  const now = new Date()
  const expiry = new Date(expiresAt)
  const diffMs = expiry - now
  const daysLeft = Math.ceil(diffMs / (1000 * 60 * 60 * 24))

  if (daysLeft < 0) {
    return { daysLeft: 0, isExpired: true, label: 'Expired' }
  }
  if (daysLeft === 0) {
    return { daysLeft: 0, isExpired: false, label: 'Expires today' }
  }
  if (daysLeft === 1) {
    return { daysLeft: 1, isExpired: false, label: '1 day left' }
  }
  return { daysLeft, isExpired: false, label: `${daysLeft} days left` }
}

/**
 * Truncate text with ellipsis
 */
export function truncate(text, maxLength = 100) {
  if (!text) return ''
  if (text.length <= maxLength) return text
  return text.slice(0, maxLength).trim() + '...'
}

/**
 * Generate initials from name
 */
export function getInitials(name) {
  if (!name) return '?'
  return name
    .split(' ')
    .map((n) => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2)
}

/**
 * Get category display name in current language
 */
export function getCategoryName(category, language = 'ha') {
  if (!category) return ''
  return language === 'ha' ? category.name_ha : category.name_en
}

/**
 * Get city display name in current language
 */
export function getCityName(city, language = 'ha') {
  if (!city) return ''
  return language === 'ha' ? city.name_ha : city.name_en
}