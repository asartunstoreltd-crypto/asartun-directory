/**
 * Listing rules
 * Location: src/config/listings.js
 *
 * HIDE_EXPIRED_LISTINGS = false : a business whose time has ended is still shown to the public
 *                                 (use this while trust matters more than money).
 * HIDE_EXPIRED_LISTINGS = true  : it disappears from public pages when the time ends.
 *
 * The database must agree: see the check at the end of phase12-verification.sql.
 * (api/business.js and api/sitemap.js read the Vercel variable HIDE_EXPIRED_LISTINGS=true instead.)
 */
export const HIDE_EXPIRED_LISTINGS = false
