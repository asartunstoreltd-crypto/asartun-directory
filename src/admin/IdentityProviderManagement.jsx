import React, { useEffect, useState } from 'react';
import { supabase } from '../supabase';
import { IdentityProviderCostEditor } from './IdentityProviderCostEditor';

export function IdentityProviderManagement() {
  const [providers, setProviders] = useState([])
  const [loading, setLoading] = useState(true)
  const [savingId, setSavingId] = useState(null)

  const loadIdentityProviders = async () => {
    setLoading(true)

    const { data, error } = await supabase
      .from('identity_providers')
      .select(
        'id,name,code,priority,active,nin_enabled,bvn_enabled,status,base_url'
      )
      .order('priority', { ascending: true })

    if (error) {
      alert(error.message)
    } else {
      setProviders(data || [])
    }

    setLoading(false)
  }

  useEffect(() => {
    loadIdentityProviders()
  }, [])

  const updateProvider = async (provider, changes) => {
    setSavingId(provider.id)

    try {
      const { error } = await supabase
        .from('identity_providers')
        .update(changes)
        .eq('id', provider.id)

      if (error) {
        throw error
      }

      await loadIdentityProviders()
    } catch (error) {
      console.error('Identity provider update error:', error)
      alert(error.message || 'Failed to update identity provider.')
    } finally {
      setSavingId(null)
    }
  }

 const toggleProvider = async (provider) => {
  const newActive = !provider.active

  await updateProvider(provider, {
    active: newActive,
    status: newActive ? 'active' : 'disabled',
  })
}

  const toggleNin = async (provider) => {
    await updateProvider(provider, {
      nin_enabled: !provider.nin_enabled,
    })
  }

  const toggleBvn = async (provider) => {
    await updateProvider(provider, {
      bvn_enabled: !provider.bvn_enabled,
    })
  }

  const changePriority = async (provider, value) => {
    const priority = Number(value)

    if (!Number.isInteger(priority) || priority < 1) {
      alert('Priority must be a whole number starting from 1.')
      return
    }

    if (priority === provider.priority) {
      return
    }

    await updateProvider(provider, {
      priority,
    })
  }

  return (
    <div className="admin-section">
      <h2>Identity Provider Management</h2>

      <p>
        Manage NIN/BVN providers and their routing priority.
        Lower priority number is tried first.
      </p>

      <div className="admin-table-wrapper">
        {loading ? (
          <p>Loading identity providers...</p>
        ) : providers.length === 0 ? (
          <p>No identity provider configured yet.</p>
        ) : (
          <table className="admin-table">
            <thead>
              <tr>
                <th>Name</th>
                <th>Code</th>
                <th>Priority</th>
                <th>NIN</th>
                <th>BVN</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>

            <tbody>
              {providers.map((provider) => {
                const saving = savingId === provider.id

                return (
                  <tr key={provider.id}>
                    <td>{provider.name}</td>

                    <td>{provider.code}</td>

                    <td>
                      <input
                        type="number"
                        min="1"
                        defaultValue={provider.priority}
                        disabled={saving}
                        style={{ width: '70px' }}
                        onBlur={(e) =>
                          changePriority(provider, e.target.value)
                        }
                      />
                    </td>

                    <td>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => toggleNin(provider)}
                      >
                        {provider.nin_enabled ? 'Enabled' : 'Disabled'}
                      </button>
                    </td>

                    <td>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => toggleBvn(provider)}
                      >
                        {provider.bvn_enabled ? 'Enabled' : 'Disabled'}
                      </button>
                    </td>

                    <td>
                      {provider.active && provider.status === 'active'
                        ? 'Active'
                        : 'Inactive'}
                    </td>

                    <td>
                      <button
                        type="button"
                        disabled={saving}
                        onClick={() => toggleProvider(provider)}
                      >
                        {saving
                          ? 'Saving...'
                          : provider.active
                            ? 'Disable'
                            : 'Enable'}
                      </button>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        )}
      </div>

      <IdentityProviderCostEditor />
    </div>
  )
}
