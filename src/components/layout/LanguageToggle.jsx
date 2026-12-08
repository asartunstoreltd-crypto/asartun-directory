/**
 * Language Toggle — Switch between Hausa and English
 * Location: src/components/layout/LanguageToggle.jsx
 */
import React from 'react'
import { useLanguage } from '../../i18n'

function LanguageToggle() {
  const { language, toggleLanguage, languages } = useLanguage()
  // Show the language the button switches TO, so it is clear what a tap does
  const target = languages[language === 'ha' ? 'en' : 'ha']

  return (
    <button
      onClick={toggleLanguage}
      className="relative px-3 py-2 bg-gray-100 rounded-xl font-medium text-sm transition-all duration-200 hover:bg-gray-200 focus:outline-none focus-visible:ring-4 focus-visible:ring-primary-500/30"
      type="button"
      aria-label={language === 'ha' ? 'Switch to English' : 'Canza zuwa Hausa'}
      title={language === 'ha' ? 'Switch to English' : 'Canza zuwa Hausa'}
    >
      <span className="text-lg" aria-hidden="true">{target.flag}</span>
      <span className="ml-2 hidden sm:inline">{target.nativeName}</span>
    </button>
  )
}

export default LanguageToggle