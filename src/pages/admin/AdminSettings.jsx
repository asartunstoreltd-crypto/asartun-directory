/**
 * Admin: Settings - commission rates, packages, cities, categories
 * Location: src/pages/admin/AdminSettings.jsx
 * Route: /admin/settings
 *
 * Nothing is ever deleted here. Items are switched off (not active), so old
 * listings that use them keep working.
 */
import React, { useCallback, useEffect, useState } from 'react'
import { supabase } from '../../lib/supabaseClient'
import { useLanguage } from '../../i18n'
import AdminPage from '../../components/admin/AdminPage'
import LoadingSpinner from '../../components/common/LoadingSpinner'

const inputClass = 'w-full px-3 py-3 bg-white border-2 border-gray-200 rounded-xl focus:outline-none focus:border-primary-500'

function AdminSettings() {
  const { t } = useLanguage()
  const [cities, setCities] = useState([])
  const [wardCityId, setWardCityId] = useState('')
  const [wards, setWards] = useState([])
  const [categories, setCategories] = useState([])
  const [packages, setPackages] = useState([])
  const [rates, setRates] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    const [c, k, p, r, w] = await Promise.all([
      supabase.from('cities').select('id, name_ha, name_en, is_active').order('id'),
      supabase.from('categories').select('id, name_ha, name_en, icon, sort_order, is_active').order('sort_order').order('id'),
      supabase.from('packages').select('id, name, price, duration_days, is_active').order('price'),
      supabase.from('commission_settings').select('per_approved_business, per_paid_period').eq('id', 1).maybeSingle(),
      supabase.from('wards').select('id, city_id, name, is_active').order('name'),
    ])
    const failed = [c, k, p, r, w].find((x) => x.error)
    if (failed) {
      console.error('Settings load error:', failed.error.message)
      setError(`${t('errorOccurred')}. ${t('checkConnection')}.`)
    } else {
      setError('')
    }
    setCities(c.data || [])
    setCategories(k.data || [])
    setPackages(p.data || [])
    setRates(r.data || null)
    setWards(w.data || [])
    setLoading(false)
  }, [t])

  useEffect(() => {
    load()
  }, [load])

  return (
    <AdminPage title={t('admNavSettings')}>
      {error && <div className="p-3 rounded-xl bg-red-50 text-red-700 text-sm" role="alert">{error}</div>}

      {loading ? (
        <div className="flex justify-center py-10"><LoadingSpinner /></div>
      ) : (
        <>
          <CommissionForm rates={rates} onSaved={load} />

          <TableEditor
            title={t('admPackagesTitle')}
            table="packages"
            rows={packages}
            fields={[
              { key: 'name', label: t('package'), type: 'text', readOnly: true },
              { key: 'price', label: t('admPrice'), type: 'number' },
              { key: 'duration_days', label: t('admDuration'), type: 'int', min: 1, max: 366 },
              { key: 'is_active', label: t('admActive'), type: 'bool' },
            ]}
            onSaved={load}
          />

          <TableEditor
            title={t('admCitiesTitle')}
            table="cities"
            rows={cities}
            fields={[
              { key: 'name_ha', label: t('admNameHa'), type: 'text', required: true },
              { key: 'name_en', label: t('admNameEn'), type: 'text', required: true },
              { key: 'is_active', label: t('admActive'), type: 'bool' },
            ]}
            newRow={{ name_ha: '', name_en: '', is_active: true }}
            onSaved={load}
          />

          <section className="bg-white rounded-2xl border border-gray-200 p-4 space-y-3">
            <h2 className="text-lg font-bold text-gray-900">{t('admWardsTitle')}</h2>
            <p className="text-sm text-gray-600">{t('admWardsNote')}</p>
            <select
              aria-label={t('admSelectLga')}
              value={wardCityId}
              onChange={(e) => setWardCityId(e.target.value)}
              className={inputClass}
            >
              <option value="">{t('admSelectLga')}</option>
              {cities.map((c) => (
                <option key={c.id} value={c.id}>{c.name_en}</option>
              ))}
            </select>
            {wardCityId && (
              <TableEditor
                key={wardCityId}
                title=""
                table="wards"
                rows={wards.filter((x) => String(x.city_id) === String(wardCityId))}
                fields={[
                  { key: 'name', label: t('admWardName'), type: 'text', required: true },
                  { key: 'is_active', label: t('admActive'), type: 'bool' },
                ]}
                newRow={{ name: '', is_active: true }}
                extra={{ city_id: Number(wardCityId) }}
                bare
                onSaved={load}
              />
            )}
          </section>

          <TableEditor
            title={t('admCategoriesTitle')}
            table="categories"
            rows={categories}
            fields={[
              { key: 'icon', label: t('admIcon'), type: 'text', required: true },
              { key: 'name_ha', label: t('admNameHa'), type: 'text', required: true },
              { key: 'name_en', label: t('admNameEn'), type: 'text', required: true },
              { key: 'sort_order', label: t('admOrder'), type: 'int', min: 0, max: 9999 },
              { key: 'is_active', label: t('admActive'), type: 'bool' },
            ]}
            newRow={{ icon: '🏪', name_ha: '', name_en: '', sort_order: 0, is_active: true }}
            onSaved={load}
          />

          <p className="text-xs text-gray-500">{t('admNoDeleteNote')}</p>
        </>
      )}
    </AdminPage>
  )
}

/** The two commission amounts (one row in commission_settings) */
function CommissionForm({ rates, onSaved }) {
  const { t } = useLanguage()
  const [reg, setReg] = useState(String(rates?.per_approved_business ?? 0))
  const [paid, setPaid] = useState(String(rates?.per_paid_period ?? 0))
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState({ text: '', ok: false })

  const save = async (e) => {
    e.preventDefault()
    const a = Number(reg)
    const b = Number(paid)
    if (!Number.isFinite(a) || !Number.isFinite(b) || a < 0 || b < 0) {
      setMessage({ text: t('admInvalidNumber'), ok: false })
      return
    }
    setBusy(true)
    setMessage({ text: '', ok: false })
    const { data, error } = await supabase
      .from('commission_settings')
      .update({ per_approved_business: a, per_paid_period: b, updated_at: new Date().toISOString() })
      .eq('id', 1)
      .select('id')
    setBusy(false)
    if (error || !data || data.length === 0) {
      console.error('Commission save error:', error?.message || 'no rows changed')
      setMessage({ text: `${t('errorOccurred')}. ${t('checkConnection')}.`, ok: false })
      return
    }
    setMessage({ text: t('admSaved'), ok: true })
    onSaved()
  }

  return (
    <form onSubmit={save} className="bg-white rounded-2xl border border-gray-200 p-4 space-y-3">
      <h2 className="text-lg font-bold text-gray-900">{t('admCommissionTitle')}</h2>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label htmlFor="rate-reg" className="block text-sm font-medium text-gray-700 mb-1">{t('admPerApproved')}</label>
          <input id="rate-reg" type="number" inputMode="decimal" min="0" step="50" value={reg} onChange={(e) => setReg(e.target.value)} className={inputClass} />
        </div>
        <div>
          <label htmlFor="rate-paid" className="block text-sm font-medium text-gray-700 mb-1">{t('admPerPaidPeriod')}</label>
          <input id="rate-paid" type="number" inputMode="decimal" min="0" step="50" value={paid} onChange={(e) => setPaid(e.target.value)} className={inputClass} />
        </div>
      </div>
      <p className="text-xs text-gray-500">{t('admCommissionNote')}</p>
      <button type="submit" disabled={busy} className="px-6 py-3 rounded-xl bg-primary-600 text-white font-semibold hover:bg-primary-700 disabled:opacity-50">
        {busy ? t('saving') : t('admSave')}
      </button>
      {message.text && (
        <div className={`p-3 rounded-xl text-sm ${message.ok ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-700'}`} role={message.ok ? 'status' : 'alert'}>
          {message.text}
        </div>
      )}
    </form>
  )
}

/**
 * One editable list. fields: key, label, type (text | number | int | bool),
 * readOnly, required, min, max. newRow = values of the "add" form (omit to
 * hide the add form).
 */
function TableEditor({ title, table, rows, fields, newRow, extra, bare, onSaved }) {
  const { t } = useLanguage()
  // A list with a title is closed until it is tapped (like the wards). "bare" lists (wards) are always open.
  const collapsible = Boolean(title) && !bare
  const [open, setOpen] = useState(false)
  const showBody = !collapsible || open

  return (
    <section className={bare ? 'space-y-4' : 'bg-white rounded-2xl border border-gray-200 p-4 space-y-4'}>
      {title && collapsible ? (
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="w-full flex items-center justify-between gap-3 text-left"
        >
          <h2 className="text-lg font-bold text-gray-900">
            {title} <span className="text-sm font-medium text-gray-500">({rows.length})</span>
          </h2>
          <svg
            className={`w-6 h-6 flex-shrink-0 text-gray-500 transition-transform ${open ? 'rotate-180' : ''}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>
      ) : (
        title && <h2 className="text-lg font-bold text-gray-900">{title}</h2>
      )}

      {showBody && (
        <>
          <ul className="space-y-4">
            {rows.map((row) => (
              <EditorRow key={row.id} table={table} fields={fields} initial={row} onSaved={onSaved} />
            ))}
          </ul>

          {newRow && (
            <div className="border-t border-gray-100 pt-4 space-y-2">
              <p className="font-semibold text-gray-900">{t('admAdd')}</p>
              <EditorRow table={table} fields={fields} initial={newRow} extra={extra} onSaved={onSaved} isNew />
            </div>
          )}
        </>
      )}
    </section>
  )
}

function EditorRow({ table, fields, initial, extra, onSaved, isNew }) {
  const { t } = useLanguage()
  const [values, setValues] = useState(initial)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState({ text: '', ok: false })

  const setField = (key, value) => {
    setValues((v) => ({ ...v, [key]: value }))
    setMessage({ text: '', ok: false })
  }

  // Check every field and build the object to send
  const buildPayload = () => {
    const payload = {}
    for (const f of fields) {
      if (f.readOnly) continue
      const raw = values[f.key]
      if (f.type === 'bool') {
        payload[f.key] = Boolean(raw)
      } else if (f.type === 'text') {
        const text = String(raw ?? '').trim()
        if (f.required && !text) return { error: t('required') }
        payload[f.key] = text
      } else {
        const num = Number(raw)
        if (raw === '' || !Number.isFinite(num) || num < (f.min ?? 0) || (f.max !== undefined && num > f.max)) {
          return { error: t('admInvalidNumber') }
        }
        if (f.type === 'int' && !Number.isInteger(num)) return { error: t('admInvalidNumber') }
        payload[f.key] = num
      }
    }
    return { payload }
  }

  const save = async () => {
    const { payload, error: invalid } = buildPayload()
    if (invalid) {
      setMessage({ text: invalid, ok: false })
      return
    }
    setBusy(true)
    const query = isNew
      ? supabase.from(table).insert({ ...payload, ...(extra || {}) }).select('id')
      : supabase.from(table).update(payload).eq('id', initial.id).select('id')
    const { data, error } = await query
    setBusy(false)

    if (error || !data || data.length === 0) {
      console.error('Settings save error:', error?.message || 'no rows changed')
      setMessage({ text: `${t('errorOccurred')}. ${t('checkConnection')}.`, ok: false })
      return
    }
    setMessage({ text: t('admSaved'), ok: true })
    if (isNew) setValues(initial) // empty the add form
    onSaved()
  }

  const Wrapper = isNew ? 'div' : 'li'

  return (
    <Wrapper className="space-y-2">
      <div className="grid grid-cols-2 gap-2">
        {fields.map((f) => (
          <div key={f.key} className={f.type === 'text' && f.key.startsWith('name') ? 'col-span-2 sm:col-span-1' : ''}>
            {f.type === 'bool' ? (
              <label className="flex items-center gap-2 py-3">
                <input
                  type="checkbox"
                  checked={Boolean(values[f.key])}
                  onChange={(e) => setField(f.key, e.target.checked)}
                  className="w-6 h-6"
                />
                <span className="text-sm text-gray-700">{f.label}</span>
              </label>
            ) : (
              <>
                <label className="block text-xs text-gray-500 mb-1">{f.label}</label>
                <input
                  type={f.type === 'text' ? 'text' : 'number'}
                  inputMode={f.type === 'text' ? undefined : 'decimal'}
                  value={values[f.key] ?? ''}
                  onChange={(e) => setField(f.key, e.target.value)}
                  readOnly={f.readOnly}
                  maxLength={f.type === 'text' ? 60 : undefined}
                  className={`${inputClass} ${f.readOnly ? 'bg-gray-100 text-gray-500' : ''}`}
                />
              </>
            )}
          </div>
        ))}
      </div>
      <div className="flex items-center gap-3">
        <button type="button" disabled={busy} onClick={save} className="px-5 py-3 rounded-xl bg-primary-600 text-white font-semibold hover:bg-primary-700 disabled:opacity-50">
          {busy ? t('saving') : isNew ? t('admAdd') : t('admSave')}
        </button>
        {message.text && (
          <span className={`text-sm ${message.ok ? 'text-green-700' : 'text-red-700'}`} role={message.ok ? 'status' : 'alert'}>
            {message.text}
          </span>
        )}
      </div>
    </Wrapper>
  )
}

export default AdminSettings
