
import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../../contexts/AuthContext'
import { useLanguage } from '../../i18n'
import Input from '../../components/common/Input'
import Button from '../../components/common/Button'

function Signup() {
  const { signup } = useAuth()
  const { t } = useLanguage()
  const navigate = useNavigate()

  const [form, setForm] = useState({
    fullName: '',
    phone: '',
    email: '',
    password: '',
    confirmPassword: '',
  })

  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  const handleChange = (e) => {
    setForm({
      ...form,
      [e.target.name]: e.target.value,
    })
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setError('')
    setSuccess('')

    if (form.fullName.trim().length < 2) {
      setError(t('nameTooShort'))
      return
    }

    if (form.password.length < 6) {
      setError(t('passwordTooShort'))
      return
    }

    if (form.password !== form.confirmPassword) {
      setError(t('passwordsNoMatch'))
      return
    }

    setLoading(true)

    try {
      await signup(
        form.email.trim(),
        form.password,
        form.fullName.trim(),
        form.phone.trim()
      )

      setSuccess(t('signupSuccess'))

      setForm({
        fullName: '',
        phone: '',
        email: '',
        password: '',
        confirmPassword: '',
      })

    } catch (err) {
      setError(err.message || t('errorOccurred'))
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
            {t('signup')}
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

        {success && (
          <div
            className="mb-5 p-4 rounded-xl bg-green-50 text-green-700 text-sm"
            role="status"
          >
            {success}
            <div className="mt-3">
              <Link
                to="/login"
                className="font-semibold underline"
              >
                {t('login')}
              </Link>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-5">

          <Input
            label={t('fullName')}
            name="fullName"
            type="text"
            value={form.fullName}
            onChange={handleChange}
            placeholder={t('fullName')}
            autoComplete="name"
            required
            disabled={loading}
          />

          <Input
            label={t('phoneNumber')}
            name="phone"
            type="tel"
            value={form.phone}
            onChange={handleChange}
            placeholder="08012345678"
            autoComplete="tel"
            required
            disabled={loading}
          />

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
            autoComplete="new-password"
            required
            disabled={loading}
          />

          <Input
            label={t('confirmPassword')}
            name="confirmPassword"
            type="password"
            value={form.confirmPassword}
            onChange={handleChange}
            autoComplete="new-password"
            required
            disabled={loading}
          />

          <p className="text-sm text-gray-500">
            {t('passwordTooShort')}
          </p>

          <Button
            type="submit"
            fullWidth
            loading={loading}
            disabled={loading || !!success}
          >
            {loading ? t('signingUp') : t('signupButton')}
          </Button>

        </form>

        <div className="text-center mt-6 text-sm text-gray-600">
          {t('haveAccount')}{' '}
          <Link
            to="/login"
            className="text-primary-600 font-semibold hover:underline"
          >
            {t('login')}
          </Link>
        </div>

      </div>
    </div>
  )
}

export default Signup
