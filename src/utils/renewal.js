/**
 * Renewal reminders: when does a business need a reminder?
 * Location: src/utils/renewal.js
 */
import { getExpiryInfo } from './format'

export const RENEW_WARN_DAYS = 14

/**
 * 'expired' | 'today' | 'soon' | null   (null = nothing to remind about)
 * Only approved businesses with an expiry date are reminded.
 */
export function getRenewalState(business) {
  if (!business || business.status !== 'approved' || !business.expires_at) return null
  const { daysLeft, isExpired } = getExpiryInfo(business.expires_at)
  if (isExpired) return { type: 'expired', daysLeft: 0 }
  if (daysLeft === 0) return { type: 'today', daysLeft: 0 }
  if (daysLeft <= RENEW_WARN_DAYS) return { type: 'soon', daysLeft }
  return null
}

// The reminder text for a customer (used by admins and agents)
export function reminderText(t, business, state) {
  const key =
    state.type === 'expired' ? 'reminderExpired' : state.type === 'today' ? 'reminderToday' : 'reminderSoon'
  return t(key).replace('{name}', business.name).replace('{days}', String(state.daysLeft))
}
