/**
 * Forgot password - the person types the email, we send a reset link.
 * Location: src/pages/auth/ForgotPassword.jsx
 * Route: /forgot-password
 */
import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../../lib/supabaseClient'
import { useLanguage } from '../../i18n'
import Input from '../../components/common/Input'
import Button from '../../components/common/Button'

const siteUrl = () => String(import.meta.env.VITE_SITE_URL || window.location.origin).replace(/\/+$/, '')

function ForgotPassword() {
  const { t } = useLanguage()
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e) => {
    e.preventDefault()
    const clean = email.trim()
    if (!clean) return
    setError('')
    setLoading(true)

    const { error: err } = await supabase.auth.resetPasswordForEmail(clean, {
      redirectTo: `${siteUrl()}/reset-password`,
    })
    setLoading(false)

    if (err) {
      console.error('Reset password error:', err.message)
      // Too many tries is the only error worth telling; everything else looks like success
      // so nobody can use this page to find out which emails have an account.
      if (/rate|seconds|too many/i.test(err.message)) {
        setError(t('resetTooMany'))
        return
      }
    }
    setSent(true)
  }

  return (
    <div className="max-w-md mx-auto py-8">
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 sm:p-8">
        <div className="text-center mb-6">
          <img src="/asartun-logo-192.png" alt="Asartun Store Limited" width="80" height="80" className="h-20 w-20 mx-auto mb-3" />
          <h1 className="text-2xl font-bold text-gray-900">{t('resetTitle')}</h1>
          {!sent && <p className="text-gray-500 mt-2">{t('resetIntro')}</p>}
        </div>

        {sent ? (
          <div className="space-y-4">
            <div className="p-4 rounded-xl bg-green-50 text-green-800" role="status">
              {t('resetSent')}
            </div>
            <p className="text-sm text-gray-600">{t('resetCheckSpam')}</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div className="p-3 rounded-xl bg-red-50 text-red-700 text-sm" role="alert">
                {error}
              </div>
            )}
            <Input
              label={t('email')}
              name="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="example@email.com"
              autoComplete="email"
              required
              disabled={loading}
            />
            <Button type="submit" fullWidth loading={loading} disabled={loading || !email.trim()}>
              {t('resetSendLink')}
            </Button>
          </form>
        )}

        <div className="text-center mt-6 text-sm">
          <Link to="/login" className="text-primary-600 font-semibold hover:underline">
            {t('backToLogin')}
          </Link>
        </div>
      </div>
    </div>
  )
}

export default ForgotPassword
