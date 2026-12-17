import React, { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { useLanguage } from '../../i18n'
import Input from '../../components/common/Input'
import Button from '../../components/common/Button'

function Login() {
  const { login } = useAuth()
  const { t } = useLanguage()
  const navigate = useNavigate()
  const location = useLocation()

  const [form, setForm] = useState({
    email: '',
    password: '',
  })

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setLoading(true)

    try {
      await login(form.email.trim(), form.password)
      navigate(location.state?.from || '/owner', { replace: true })
    } catch (err) {
      setError(err.message || t('error'))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-md mx-auto py-8">
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 sm:p-8">

        <div className="text-center mb-8">
          <img src="/asartun-logo-192.png" alt="Asartun Store Limited" width="80" height="80" className="h-20 w-20 mx-auto mb-3" />

          <h1 className="text-2xl font-bold text-gray-900">
            {t('login')}
          </h1>

          <p className="text-gray-500 mt-2">
            {t('tagline')}
          </p>
        </div>

        {error && (
          <div
            className="mb-5 p-3 rounded-xl bg-red-50 text-red-700 text-sm"
            role="alert"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">
          <Input
            label={t('email')}
            name="email"
            type="email"
            value={form.email}
            onChange={handleChange}
            placeholder="example@email.com"
            autoComplete="email"
            required
            disabled={loading}
          />

          <Input
            label={t('password')}
            name="password"
            type="password"
            value={form.password}
            onChange={handleChange}
            autoComplete="current-password"
            required
            disabled={loading}
          />

          <div className="text-right -mt-2">
            <Link to="/forgot-password" className="text-sm text-primary-600 font-medium hover:underline">
              {t('forgotPassword')}
            </Link>
          </div>

          <Button
            type="submit"
            fullWidth
            loading={loading}
            disabled={loading}
          >
            {loading ? t('loggingIn') : t('loginButton')}
          </Button>
        </form>

        <div className="text-center mt-6 text-sm text-gray-600">
          {t('noAccount')}{' '}
          <Link
            to="/signup"
            className="text-primary-600 font-semibold hover:underline"
          >
            {t('signup')}
          </Link>
        </div>

      </div>
    </div>
  )
}

export default Login