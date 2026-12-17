/**
 * Reset password - the page the email link opens. The person chooses a new password.
 * Location: src/pages/auth/ResetPassword.jsx
 * Route: /reset-password
 *
 * Supabase reads the link and signs the person in temporarily (a "recovery session").
 * If there is no such session (old, used or broken link) we say so and offer a new link.
 */
import React, { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../../lib/supabaseClient'
import { useLanguage } from '../../i18n'
import Input from '../../components/common/Input'
import Button from '../../components/common/Button'

function ResetPassword() {
  const { t } = useLanguage()
  const navigate = useNavigate()
  const [status, setStatus] = useState('checking') // checking | ready | invalid | done
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    let cancelled = false
    const markReady = () => {
      if (!cancelled) setStatus((s) => (s === 'done' ? s : 'ready'))
    }

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === 'PASSWORD_RECOVERY' || (event === 'SIGNED_IN' && session)) markReady()
    })

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) markReady()
    })

    // give Supabase a moment to read the link before we call it invalid
    const timer = setTimeout(() => {
      if (!cancelled) setStatus((s) => (s === 'checking' ? 'invalid' : s))
    }, 4000)

    return () => {
      cancelled = true
      clearTimeout(timer)
      subscription.unsubscribe()
    }
  }, [])

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    if (password.length < 6) {
      setError(t('passwordTooShort'))
      return
    }
    if (password !== confirm) {
      setError(t('resetMismatch'))
      return
    }
    setLoading(true)
    const { error: err } = await supabase.auth.updateUser({ password })
    setLoading(false)
    if (err) {
      console.error('Update password error:', err.message)
      setError(/same|different/i.test(err.message) ? t('resetSameAsOld') : t('resetFailed'))
      return
    }
    setStatus('done')
    await supabase.auth.signOut() // the person logs in again with the new password
  }

  return (
    <div className="max-w-md mx-auto py-8">
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 sm:p-8">
        <div className="text-center mb-6">
          <img src="/asartun-logo-192.png" alt="Asartun Store Limited" width="80" height="80" className="h-20 w-20 mx-auto mb-3" />
          <h1 className="text-2xl font-bold text-gray-900">{t('resetNewTitle')}</h1>
        </div>

        {status === 'checking' && <p className="text-center text-gray-500">{t('loading')}</p>}

        {status === 'invalid' && (
          <div className="space-y-4 text-center">
            <div className="p-4 rounded-xl bg-red-50 text-red-700" role="alert">
              {t('resetLinkInvalid')}
            </div>
            <Link to="/forgot-password" className="inline-block text-primary-600 font-semibold hover:underline">
              {t('resetSendLink')}
            </Link>
          </div>
        )}

        {status === 'ready' && (
          <form onSubmit={handleSubmit} className="space-y-5">
            {error && (
              <div className="p-3 rounded-xl bg-red-50 text-red-700 text-sm" role="alert">
                {error}
              </div>
            )}
            <Input
              label={t('resetNewPassword')}
              name="password"
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
              required
              disabled={loading}
            />
            <Input
              label={t('confirmPassword')}
              name="confirm"
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              autoComplete="new-password"
              required
              disabled={loading}
            />
            <Button type="submit" fullWidth loading={loading} disabled={loading}>
              {t('resetSave')}
            </Button>
          </form>
        )}

        {status === 'done' && (
          <div className="space-y-4 text-center">
            <div className="p-4 rounded-xl bg-green-50 text-green-800" role="status">
              {t('resetDone')}
            </div>
            <Button fullWidth onClick={() => navigate('/login', { replace: true })}>
              {t('loginButton')}
            </Button>
          </div>
        )}
      </div>
    </div>
  )
}

export default ResetPassword
