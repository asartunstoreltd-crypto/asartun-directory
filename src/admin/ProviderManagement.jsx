import React, { useEffect, useState } from 'react';
import { supabase } from '../supabase';

export function ProviderManagement() {
  const [providers, setProviders] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [editingId, setEditingId] = useState(null)
  const [message, setMessage] = useState('')
const [providerApiToken, setProviderApiToken] = useState('')
const [tokenSaving, setTokenSaving] = useState(false)
const [tokenMessage, setTokenMessage] = useState('')
const [selectedTokenProviderId, setSelectedTokenProviderId] = useState('')
  const emptyForm = {
    name: '',
    code: '',
    base_url: '',
    airtime_endpoint: '',
    data_endpoint: '',
    balance_endpoint: '',
    auth_type: 'bearer',
    supports_airtime: true,
    supports_data: true,
    priority: 1,
    environment: 'production',
    active: false,
  }

  const [form, setForm] = useState(emptyForm)

  const loadProviders = async () => {
    setLoading(true)

    const { data, error } = await supabase
      .from('service_providers')
      .select('*')
      .order('priority', { ascending: true })

    if (error) {
      alert(error.message)
    } else {
      setProviders(data || [])
    }

    setLoading(false)
  }

  useEffect(() => {
    loadProviders()
  }, [])

  const resetForm = () => {
    setForm(emptyForm)
    setEditingId(null)
  }

  const saveProvider = async (e) => {
    e.preventDefault()

    if (!form.name.trim() || !form.code.trim()) {
      alert('Provider name and code are required.')
      return
    }

    if (!/^[a-z0-9_-]+$/i.test(form.code.trim())) {
      setMessage('Provider code must contain letters, numbers, _ or - only.')
      return
    }
    if (form.base_url.trim()) {
      try {
        const url = new URL(form.base_url.trim())
        if (url.protocol !== 'https:' || url.username || url.password) throw new Error('HTTPS required')
      } catch {
        setMessage('Use a valid HTTPS base URL without embedded credentials.')
        return
      }
    }
    if (form.active && !editingId) {
      setMessage('New providers must first be created inactive and verified by the backend adapter.')
      return
    }
    setSaving(true)
    setMessage('')

    const payload = {
      name: form.name.trim(),
      code: form.code.trim().toLowerCase(),
      base_url: form.base_url.trim() || null,
      airtime_endpoint: form.airtime_endpoint.trim() || null,
      data_endpoint: form.data_endpoint.trim() || null,
      balance_endpoint: form.balance_endpoint.trim() || null,
      auth_type: form.auth_type,
      supports_airtime: form.supports_airtime,
      supports_data: form.supports_data,
      priority: Number(form.priority) || 1,
      environment: form.environment,
      active: editingId ? form.active : false,
      updated_at: new Date().toISOString(),
    }

    let result

    if (editingId) {
      result = await supabase
        .from('service_providers')
        .update(payload)
        .eq('id', editingId)
    } else {
      result = await supabase
        .from('service_providers')
        .insert(payload)
    }

    setSaving(false)

    if (result.error) {
      alert(result.error.message)
      return
    }

    resetForm()
    setMessage('Provider configuration saved. Backend adapter verification is still required.')
    await loadProviders()
  }

  const editProvider = (provider) => {
    setEditingId(provider.id)

    setForm({
      name: provider.name || '',
      code: provider.code || '',
      base_url: provider.base_url || '',
      airtime_endpoint: provider.airtime_endpoint || '',
      data_endpoint: provider.data_endpoint || '',
      balance_endpoint: provider.balance_endpoint || '',
      auth_type: provider.auth_type || 'bearer',
      supports_airtime: provider.supports_airtime ?? true,
      supports_data: provider.supports_data ?? true,
      priority: provider.priority || 1,
      environment: provider.environment || 'production',
      active: provider.active ?? true,
    })
  }

  const retireProvider = async (provider) => {
    if (!window.confirm(`Remove ${provider.name} from new purchases? Historical orders will be retained.`)) return
    const { error } = await supabase.from('service_providers')
      .update({ active: false, supports_data: false, supports_airtime: false, updated_at: new Date().toISOString() })
      .eq('id', provider.id)
    if (error) { setMessage(error.message); return }
    if (editingId === provider.id) resetForm()
    setMessage(`${provider.name} retired. Historical records preserved.`)
    await loadProviders()
  }

  const toggleProvider = async (provider) => {
    if (!window.confirm(`${provider.active ? 'Disable' : 'Enable'} ${provider.name}? Enable only after backend adapter and refund tests.`)) return
    const { error } = await supabase
      .from('service_providers')
      .update({
        active: !provider.active,
        updated_at: new Date().toISOString(),
      })
      .eq('id', provider.id)

    if (error) {
      alert(error.message)
      return
    }

    await loadProviders()
  }
  const saveProviderApiToken = async (providerId) => {
  if (!providerId) {
    setTokenMessage('Please select a provider')
    return
  }

  if (!providerApiToken.trim()) {
    setTokenMessage('Please enter API token')
    return
  }

  setTokenSaving(true)
  setTokenMessage('')

  try {
    const { data, error } = await supabase.functions.invoke(
      'admin-provider-secrets',
      {
        body: {
          action: 'save_token',
          provider_id: providerId,
          api_token: providerApiToken.trim()
        }
      }
    )

    if (error) {
      throw error
    }

    if (!data?.success) {
      throw new Error(data?.error || 'Unable to save API token')
    }

    setProviderApiToken('')
    setTokenMessage('API token saved successfully')
  } catch (error) {
    console.error('Provider token save failed:', error?.message)
    setTokenMessage('Unable to save API token. Please try again.')
  } finally {
    setTokenSaving(false)
  }
}
  return (
    <div className="admin-section">
     <h2>API Provider Management</h2>
<div className="admin-card" style={{ marginTop: '16px', padding: '16px' }}>
  <h3>Secure Provider API Token</h3>

  <p className="muted">
    Select a provider and securely save or update its API token.
  </p>

  <select
  value={selectedTokenProviderId}
  onChange={(e) => {
    setSelectedTokenProviderId(e.target.value)
    setProviderApiToken('')
    setTokenMessage('')
  }}
>
  
    <option value="">Select Provider</option>

    {providers.map((provider) => (
      <option key={provider.id} value={provider.id}>
        {provider.name} ({provider.code})
      </option>
    ))}
  </select>

  <input
    type="password"
    placeholder="Enter Provider API Token"
    value={providerApiToken}
    autoComplete="new-password"
    onChange={(e) => setProviderApiToken(e.target.value)}
    style={{ marginTop: '10px' }}
  />

  <button
    type="button"
    className="smallbtn"
    disabled={
  tokenSaving ||
  !selectedTokenProviderId ||
  !providerApiToken.trim()
}
onClick={() => saveProviderApiToken(selectedTokenProviderId)}
style={{ marginTop: '10px' }}
>
  {tokenSaving ? 'Saving...' : 'Save API Token'}
</button>

{tokenMessage && (
  <p className="muted" role="status">
    {tokenMessage}
  </p>
)}
</div>

<p role="status">{message}</p>

      <p className="muted">Remove retires a provider without deleting transaction history. Adding a provider does not install its backend API adapter.</p>

      <form onSubmit={saveProvider} className="admin-form">
        <input
          type="text"
          placeholder="Provider Name"
          value={form.name}
          onChange={(e) =>
            setForm({ ...form, name: e.target.value })
          }
        />

        <input
          type="text"
          placeholder="Provider Code e.g. clubkonnect"
          disabled={Boolean(editingId)}
          value={form.code}
          onChange={(e) =>
            setForm({ ...form, code: e.target.value })
          }
        />

        <input
          type="text"
          placeholder="Base URL"
          value={form.base_url}
          onChange={(e) =>
            setForm({ ...form, base_url: e.target.value })
          }
        />

        <input
          type="text"
          placeholder="Airtime Endpoint"
          value={form.airtime_endpoint}
          onChange={(e) =>
            setForm({
              ...form,
              airtime_endpoint: e.target.value,
            })
          }
        />

        <input
          type="text"
          placeholder="Data Endpoint"
          value={form.data_endpoint}
          onChange={(e) =>
            setForm({
              ...form,
              data_endpoint: e.target.value,
            })
          }
        />

        <input
          type="text"
          placeholder="Balance Endpoint"
          value={form.balance_endpoint}
          onChange={(e) =>
            setForm({
              ...form,
              balance_endpoint: e.target.value,
            })
          }
        />

        <select
          value={form.auth_type}
          onChange={(e) =>
            setForm({
              ...form,
              auth_type: e.target.value,
            })
          }
        >
          <option value="bearer">Bearer Token</option>
<option value="token">Token Authentication (Maskawasub)</option>
<option value="basic">Basic Auth</option>
<option value="api_key">API Key</option>
<option value="custom">Custom</option>
        </select>

        <select
          value={form.environment}
          onChange={(e) =>
            setForm({
              ...form,
              environment: e.target.value,
            })
          }
        >
          <option value="production">Production</option>
          <option value="sandbox">Sandbox</option>
        </select>

        <input
          type="number"
          min="1"
          placeholder="Priority"
          value={form.priority}
          onChange={(e) =>
            setForm({
              ...form,
              priority: e.target.value,
            })
          }
        />

        <label>
          <input
            type="checkbox"
            checked={form.supports_airtime}
            onChange={(e) =>
              setForm({
                ...form,
                supports_airtime: e.target.checked,
              })
            }
          />
          Supports Airtime
        </label>

        <label>
          <input
            type="checkbox"
            checked={form.supports_data}
            onChange={(e) =>
              setForm({
                ...form,
                supports_data: e.target.checked,
              })
            }
          />
          Supports Data
        </label>

        <label>
          <input
            type="checkbox"
            checked={form.active}
            onChange={(e) =>
              setForm({
                ...form,
                active: e.target.checked,
              })
            }
          />
          Active
        </label>

        <div>
          <button type="submit" disabled={saving}>
            {saving
              ? 'Saving...'
              : editingId
              ? 'Update Provider'
              : 'Add Provider'}
          </button>

          {editingId && (
            <button
              type="button"
              onClick={resetForm}
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      <div className="admin-table-wrapper">
        {loading ? (
          <p>Loading providers...</p>
        ) : providers.length === 0 ? (
          <p>No API provider configured yet.</p>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Code</th>
                <th>Environment</th>
                <th>Priority</th>
                <th>Airtime</th>
                <th>Data</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {providers.map((provider) => (
                <tr key={provider.id}>
                  <td>{provider.name}</td>
                  <td>{provider.code}</td>
                  <td>{provider.environment}</td>
                  <td>{provider.priority}</td>
                  <td>
                    {provider.supports_airtime ? 'Yes' : 'No'}
                  </td>
                  <td>
                    {provider.supports_data ? 'Yes' : 'No'}
                  </td>
                  <td>
                    {provider.active ? 'Active' : 'Inactive'}
                  </td>
                  <td>
                    <button
                      type="button"
                      onClick={() => editProvider(provider)}
                    >
                      Edit
                    </button>

                    <button
                      type="button"
                      onClick={() => toggleProvider(provider)}
                    >
                      {provider.active ? 'Disable' : 'Enable'}
                    </button>
                    <button type="button" onClick={() => retireProvider(provider)} disabled={!provider.active && !provider.supports_data && !provider.supports_airtime}>
                      Remove
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )}
