/**
 * "Install" button. It appears only when the phone's browser says the site
 * can be installed (Android Chrome and similar). Nothing shows otherwise.
 * Location: src/components/common/InstallButton.jsx
 */
import React, { useEffect, useState } from 'react'
import { useLanguage } from '../../i18n'

function InstallButton() {
  const { t } = useLanguage()
  const [promptEvent, setPromptEvent] = useState(null)

  useEffect(() => {
    const onPrompt = (e) => {
      e.preventDefault() // keep the event so OUR button can open the install window
      setPromptEvent(e)
    }
    const onInstalled = () => setPromptEvent(null)
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  if (!promptEvent) return null

  const install = async () => {
    promptEvent.prompt()
    try {
      await promptEvent.userChoice
    } catch {
      // closed without choosing - fine
    }
    setPromptEvent(null)
  }

  return (
    <button
      type="button"
      onClick={install}
      className="inline-flex items-center gap-2 px-3 py-2 bg-primary-600 text-white rounded-xl text-sm font-semibold hover:bg-primary-700"
    >
      <span aria-hidden="true">📲</span>
      {t('installApp')}
    </button>
  )
}

export default InstallButton
