/**
 * Language System (i18n) — Hausa First, English Second
 * Location: src/i18n/index.js
 *
 * This creates a React Context that provides translations to the whole app.
 * Usage in any component:
 *   import { useLanguage } from '../i18n'
 *   const { t, language, setLanguage } = useLanguage()
 *   <button>{t('call')}</button>  // Shows "Kira" or "Call"
 */

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { ha } from './ha'
import { en } from './en'

// Available languages
export const LANGUAGES = {
  ha: { code: 'ha', name: 'Hausa', nativeName: 'Hausa', flag: '🇳🇬' },
  en: { code: 'en', name: 'English', nativeName: 'English', flag: '🇬🇧' },
}

// Translation objects
const translations = { ha, en }

// Default language (Hausa first!)
const DEFAULT_LANGUAGE = 'ha'

// Create the context
const LanguageContext = createContext(null)

/**
 * LanguageProvider — Wraps your app and provides language state
 * Usage in main.jsx:
 *   <LanguageProvider>
 *     <App />
 *   </LanguageProvider>
 */
export function LanguageProvider({ children }) {
  // Get saved language from localStorage, or default to Hausa
  const [language, setLanguageState] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('asartun-language') || DEFAULT_LANGUAGE
    }
    return DEFAULT_LANGUAGE
  })

  // Current translations
  const currentTranslations = translations[language] || translations[DEFAULT_LANGUAGE]

const t = useCallback((key) => {
  return currentTranslations?.[key] || translations[DEFAULT_LANGUAGE]?.[key] || key
}, [currentTranslations])

  // Save to localStorage whenever language changes
  useEffect(() => {
    localStorage.setItem('asartun-language', language)
  }, [language])

  // Function to change language
  const setLanguage = useCallback((newLang) => {
    if (translations[newLang]) {
      setLanguageState(newLang)
    }
  }, [])

  // Toggle between Hausa and English
  const toggleLanguage = useCallback(() => {
    setLanguage(language === 'ha' ? 'en' : 'ha')
  }, [language, setLanguage])

  // Context value
  const value = {
    language,
    setLanguage,
    toggleLanguage,
    t,
    languages: LANGUAGES,
  }

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  )
}

/**
 * useLanguage — Hook to access translations in any component
 * Returns: { t, language, setLanguage, toggleLanguage, languages }
 */
export function useLanguage() {
  const context = useContext(LanguageContext)
  if (!context) {
    throw new Error('useLanguage must be used within a LanguageProvider')
  }
  return context
}

/**
 * Simple translation function for use outside React components
 * (e.g., in utility functions)
 */
export function translate(key, lang = DEFAULT_LANGUAGE) {
  return translations[lang]?.[key] || translations[DEFAULT_LANGUAGE]?.[key] || key
}

export default LanguageProvider