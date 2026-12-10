/**
 * Agent consent - version of the text the agent agrees to.
 * Location: src/config/consent.js
 *
 * If you ever change the wording of the consent (consentAgentLabel in src/i18n)
 * or the Privacy page in a way that matters, raise this number AND the same
 * number in phase18-agent-consent.sql (function current_consent_version).
 * Each business keeps the version that was agreed when it was registered.
 */
export const CONSENT_VERSION = 'v1'
