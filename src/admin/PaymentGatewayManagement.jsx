import React, { useEffect, useState } from 'react';
import { supabase } from '../supabase';

// Suggestions only: any valid name can still be typed (lowercase letters, numbers, _ and -).
const GATEWAY_CREDENTIAL_NAME_SUGGESTIONS = [
  'public_key',
  'secret_key',
  'webhook_secret',
  'encryption_key',
  'client_id',
  'client_secret',
  'merchant_id',
  'api_key',
];

export function PaymentGatewayManagement() {
  const [gateways, setGateways] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [credentialMetadata, setCredentialMetadata] = useState([]);
  const [credentialInputs, setCredentialInputs] = useState({});
  const [credentialSaving, setCredentialSaving] = useState('');
  const [auditRows, setAuditRows] = useState([]);

  const [form, setForm] = useState({
    gateway_code: '',
    display_name: '',
    environment: 'sandbox',
    supported_methods: ['wallet_funding'],
  });

  // The audit list is optional: if the audit table does not exist yet,
  // the rest of the page keeps working.
  const loadAudit = async () => {
    try {
      const { data, error } = await supabase
        .from('payment_gateway_audit')
        .select('id, created_at, admin_user_id, action, gateway_code, credential_name')
        .order('created_at', { ascending: false })
        .limit(20);

      if (error) throw error;
      setAuditRows(data || []);
    } catch {
      setAuditRows([]);
    }
  };

  const loadGateways = async () => {
    setLoading(true);
    setMessage('');

    try {
      const [gatewayResult, credentialResult] = await Promise.all([
        supabase
          .from('payment_gateways')
          .select('*')
          .order('display_name', { ascending: true }),

        supabase
          .from('payment_gateway_credentials')
          .select('gateway_id, credential_name, updated_at')
          .order('credential_name', { ascending: true }),
      ]);

      if (gatewayResult.error) throw gatewayResult.error;
      if (credentialResult.error) throw credentialResult.error;

      setGateways(gatewayResult.data || []);
      setCredentialMetadata(credentialResult.data || []);
      loadAudit();
    } catch (error) {
      setMessage(
        error?.message || 'Unable to load payment gateway configuration.'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadGateways();
  }, []);

  const credentialsFor = (gateway) =>
    credentialMetadata.filter((item) => item.gateway_id === gateway.id);

  const saveGateway = async (event) => {
    event.preventDefault();
    setSaving(true);
    setMessage('');

    try {
      const code = form.gateway_code
        .trim()
        .toLowerCase()
        .replace(/\s+/g, '-');

      const name = form.display_name.trim();

      if (!/^[a-z0-9_-]+$/.test(code)) {
        throw new Error(
          'Gateway code may contain lowercase letters, numbers, _ and - only.'
        );
      }

      if (!name) {
        throw new Error('Enter the gateway name.');
      }

      if (form.supported_methods.length === 0) {
        throw new Error('Select at least one payment method.');
      }

      const { error } = await supabase
        .from('payment_gateways')
        .insert({
          gateway_code: code,
          display_name: name,
          environment: form.environment,
          enabled: false,
          credentials_configured: false,
          supported_methods: form.supported_methods,
        });

      if (error) throw error;

      setMessage(
        'Gateway added in configuration only. Checkout integration is not enabled automatically.'
      );

      setForm({
        gateway_code: '',
        display_name: '',
        environment: 'sandbox',
        supported_methods: ['wallet_funding'],
      });

      await loadGateways();
    } catch (error) {
      setMessage(error?.message || 'Unable to save gateway.');
    } finally {
      setSaving(false);
    }
  };

  const updateGateway = async (gateway, changes) => {
    setSaving(true);
    setMessage('');

    try {
      const { error } = await supabase
        .from('payment_gateways')
        .update({
          ...changes,
          updated_at: new Date().toISOString(),
        })
        .eq('id', gateway.id);

      if (error) throw error;

      setMessage(
        'Gateway configuration updated. Existing checkout behaviour has not been changed.'
      );

      await loadGateways();
    } catch (error) {
      setMessage(error?.message || 'Unable to update gateway.');
    } finally {
      setSaving(false);
    }
  };

  // Switching to LIVE changes which keys are expected, so ask first.
  const changeEnvironment = (gateway, environment) => {
    if (environment === gateway.environment) return;

    if (environment === 'live') {
      const confirmed = window.confirm(
        `Switch ${gateway.display_name} to LIVE?\n\n` +
          'Live mode uses real money and needs live API keys. ' +
          'Sandbox keys will not work.'
      );
      if (!confirmed) return;
    }

    updateGateway(gateway, { environment });
  };

  // Enabling is only a configuration switch, but warn when nothing is saved in Vault.
  const toggleEnabled = (gateway) => {
    if (!gateway.enabled) {
      const savedCount = credentialsFor(gateway).length;

      if (savedCount === 0) {
        const confirmed = window.confirm(
          `${gateway.display_name} has no credentials saved in the Vault.\n\n` +
            'Enable it anyway? Only do this if its keys are configured elsewhere.'
        );
        if (!confirmed) return;
      }
    }

    updateGateway(gateway, { enabled: !gateway.enabled });
  };

  const saveGatewayCredential = async (gateway) => {
    const input = credentialInputs[gateway.id] || {};

    const credentialName = (input.credentialName || '')
      .trim()
      .toLowerCase()
      .replace(/\s+/g, '_');

    const secret = input.secret || '';

    setMessage('');

    if (!/^[a-z0-9_-]+$/.test(credentialName)) {
      setMessage(
        'Invalid credential name. Use lowercase letters, numbers, underscores or hyphens.'
      );
      return;
    }

    if (secret.trim().length < 8) {
      setMessage('Enter a valid credential value.');
      return;
    }

    setCredentialSaving(gateway.id);

    try {
      const { data, error } = await supabase.rpc(
        'admin_save_payment_gateway_credential',
        {
          p_gateway_code: gateway.gateway_code,
          p_credential_name: credentialName,
          p_secret: secret,
        }
      );

      if (error) throw error;

      if (!data?.success) {
        throw new Error('Credential could not be saved.');
      }

      setCredentialInputs((current) => ({
        ...current,
        [gateway.id]: {
          credentialName,
          secret: '',
        },
      }));

      setMessage(
        `${credentialName} was securely saved for ${gateway.display_name}.`
      );

      await loadGateways();
    } catch (error) {
      setMessage(error?.message || 'Unable to save gateway credential.');
    } finally {
      setCredentialSaving('');
    }
  };

  const deleteGatewayCredential = async (gateway, credentialName) => {
    setMessage('');

    if (gateway.enabled) {
      setMessage('Disable the gateway before deleting its credentials.');
      return;
    }

    const confirmed = window.confirm(
      `Delete "${credentialName}" for ${gateway.display_name}?\n\n` +
        'The secret is removed permanently from the Vault and cannot be recovered.'
    );
    if (!confirmed) return;

    setCredentialSaving(gateway.id);

    try {
      const { data, error } = await supabase.rpc(
        'admin_delete_payment_gateway_credential',
        {
          p_gateway_code: gateway.gateway_code,
          p_credential_name: credentialName,
        }
      );

      if (error) throw error;

      if (!data?.success) {
        throw new Error('Credential could not be deleted.');
      }

      setMessage(
        `${credentialName} was deleted for ${gateway.display_name}.`
      );

      await loadGateways();
    } catch (error) {
      setMessage(error?.message || 'Unable to delete gateway credential.');
    } finally {
      setCredentialSaving('');
    }
  };

  const deleteGateway = async (gateway) => {
    setMessage('');

    if (gateway.enabled) {
      setMessage('Disable the gateway before deleting it.');
      return;
    }

    const typed = window.prompt(
      `This permanently deletes ${gateway.display_name} and all of its saved credentials.\n\n` +
        `Type "${gateway.gateway_code}" to confirm.`
    );

    if (typed === null) return;

    if (typed.trim() !== gateway.gateway_code) {
      setMessage('The code you typed does not match. Nothing was deleted.');
      return;
    }

    setSaving(true);

    try {
      const { data, error } = await supabase.rpc(
        'admin_delete_payment_gateway',
        {
          p_gateway_code: gateway.gateway_code,
          p_confirm: typed.trim(),
        }
      );

      if (error) throw error;

      if (!data?.success) {
        throw new Error('Gateway could not be deleted.');
      }

      setMessage(`${gateway.display_name} was deleted.`);

      await loadGateways();
    } catch (error) {
      setMessage(error?.message || 'Unable to delete gateway.');
    } finally {
      setSaving(false);
    }
  };

  const toggleMethod = (method, checked) => {
    setForm((current) => ({
      ...current,
      supported_methods: checked
        ? [...new Set([...current.supported_methods, method])]
        : current.supported_methods.filter((item) => item !== method),
    }));
  };

  const methodLabel = (method) =>
    method === 'wallet_funding'
      ? 'Wallet Funding'
      : method === 'product_checkout'
        ? 'Product Checkout'
        : method;

  const actionLabel = (action) =>
    ({
      credential_created: 'Credential added',
      credential_updated: 'Credential updated',
      credential_deleted: 'Credential deleted',
      gateway_deleted: 'Gateway deleted',
    })[action] || action;

  return (
    <div className="admin-section">
      <div className="admin-section-header">
        <div>
          <h3>Payment Gateway Manager</h3>
          <p>
            Manage gateway configuration and environments.
            Gateway settings alone do not connect a payment API.
          </p>
        </div>

        <button
          type="button"
          className="smallbtn"
          onClick={loadGateways}
          disabled={loading || saving}
        >
          Refresh
        </button>
      </div>

      {message && (
        <div role="status" className="form-card" style={{ marginBottom: 16 }}>
          {message}
        </div>
      )}

      <datalist id="gateway-credential-names">
        {GATEWAY_CREDENTIAL_NAME_SUGGESTIONS.map((name) => (
          <option key={name} value={name} />
        ))}
      </datalist>

      <div className="form-card" style={{ marginBottom: 20 }}>
        <h4>Add Payment Gateway</h4>

        <form onSubmit={saveGateway}>
          <div className="form-grid">
            <div>
              <label>Gateway Name</label>
              <input
                value={form.display_name}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    display_name: event.target.value,
                  }))
                }
                placeholder="Example: Paystack"
                required
              />
            </div>

            <div>
              <label>Gateway Code</label>
              <input
                value={form.gateway_code}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    gateway_code: event.target.value
                      .toLowerCase()
                      .replace(/\s+/g, '-'),
                  }))
                }
                placeholder="Example: paystack"
                required
              />
            </div>

            <div>
              <label>Environment</label>
              <select
                value={form.environment}
                onChange={(event) =>
                  setForm((current) => ({
                    ...current,
                    environment: event.target.value,
                  }))
                }
              >
                <option value="sandbox">Sandbox / Test</option>
                <option value="live">Live / Production</option>
              </select>
            </div>
          </div>

          <p><strong>Supported payment purposes</strong></p>

          <label style={{ display: 'block', marginBottom: 8 }}>
            <input
              type="checkbox"
              checked={form.supported_methods.includes('wallet_funding')}
              onChange={(event) =>
                toggleMethod('wallet_funding', event.target.checked)
              }
            />
            {' '}Wallet Funding
          </label>

          <label style={{ display: 'block', marginBottom: 16 }}>
            <input
              type="checkbox"
              checked={form.supported_methods.includes('product_checkout')}
              onChange={(event) =>
                toggleMethod('product_checkout', event.target.checked)
              }
            />
            {' '}Product Checkout
          </label>

          <button type="submit" className="smallbtn" disabled={saving}>
            {saving ? 'Saving...' : 'Add Gateway'}
          </button>
        </form>
      </div>

      <div className="form-card">
        <h4>Configured Gateways</h4>

        {loading ? (
          <p>Loading payment gateways...</p>
        ) : gateways.length === 0 ? (
          <p>No payment gateways configured.</p>
        ) : (
          <div style={{ overflowX: 'auto' }}>
            <table>
              <thead>
                <tr>
                  <th>Gateway</th>
                  <th>Environment</th>
                  <th>Methods</th>
                  <th>Credentials</th>
                  <th>Manage Credentials</th>
                  <th>Configuration Switch</th>
                </tr>
              </thead>

              <tbody>
                {gateways.map((gateway) => {
                  const saved = credentialsFor(gateway);

                  return (
                    <tr key={gateway.id}>
                      <td>
                        <strong>{gateway.display_name}</strong>
                        <div className="muted">{gateway.gateway_code}</div>
                      </td>

                      <td>
                        <select
                          value={gateway.environment}
                          disabled={saving}
                          onChange={(event) =>
                            changeEnvironment(gateway, event.target.value)
                          }
                        >
                          <option value="sandbox">Sandbox</option>
                          <option value="live">Live</option>
                        </select>
                      </td>

                      <td>
                        {(gateway.supported_methods || [])
                          .map(methodLabel)
                          .join(', ') || 'None'}
                      </td>

                      <td>
                        <div>
                          {gateway.credentials_configured
                            ? 'Marked configured'
                            : 'Not configured'}
                        </div>
                        <div className="muted" style={{ fontSize: 11 }}>
                          {saved.length} saved in Vault
                        </div>
                        {gateway.credentials_configured && saved.length === 0 && (
                          <div className="muted" style={{ fontSize: 11 }}>
                            Marked configured, but nothing is saved here.
                          </div>
                        )}
                      </td>

                      <td style={{ minWidth: 260 }}>
                        <div style={{ marginBottom: 10 }}>
                          <strong>Saved credentials</strong>

                          {saved.length === 0 ? (
                            <div className="muted" style={{ marginTop: 5 }}>
                              No credentials saved.
                            </div>
                          ) : (
                            <ul style={{ paddingLeft: 18, marginTop: 5 }}>
                              {saved.map((item) => (
                                <li key={item.credential_name}>
                                  <strong>{item.credential_name}</strong>
                                  <div
                                    className="muted"
                                    style={{ fontSize: 11 }}
                                  >
                                    Updated:{' '}
                                    {new Date(item.updated_at).toLocaleString()}
                                  </div>
                                  <button
                                    type="button"
                                    className="smallbtn"
                                    style={{ marginTop: 4 }}
                                    disabled={
                                      credentialSaving === gateway.id ||
                                      gateway.enabled
                                    }
                                    title={
                                      gateway.enabled
                                        ? 'Disable the gateway first'
                                        : 'Delete this credential'
                                    }
                                    onClick={() =>
                                      deleteGatewayCredential(
                                        gateway,
                                        item.credential_name
                                      )
                                    }
                                  >
                                    Delete
                                  </button>
                                </li>
                              ))}
                            </ul>
                          )}
                        </div>

                        <div
                          style={{
                            borderTop: '1px solid #ddd',
                            paddingTop: 10,
                          }}
                        >
                          <label>Credential Name</label>

                          <input
                            type="text"
                            list="gateway-credential-names"
                            value={
                              credentialInputs[gateway.id]?.credentialName || ''
                            }
                            onChange={(event) =>
                              setCredentialInputs((current) => ({
                                ...current,
                                [gateway.id]: {
                                  ...current[gateway.id],
                                  credentialName: event.target.value,
                                },
                              }))
                            }
                            placeholder="Example: secret_key"
                            disabled={credentialSaving === gateway.id}
                          />

                          <label style={{ display: 'block', marginTop: 8 }}>
                            Secret Value
                          </label>

                          <input
                            type="password"
                            autoComplete="new-password"
                            value={credentialInputs[gateway.id]?.secret || ''}
                            onChange={(event) =>
                              setCredentialInputs((current) => ({
                                ...current,
                                [gateway.id]: {
                                  ...current[gateway.id],
                                  secret: event.target.value,
                                },
                              }))
                            }
                            placeholder="Enter API credential"
                            disabled={credentialSaving === gateway.id}
                          />

                          <button
                            type="button"
                            className="smallbtn"
                            style={{ marginTop: 8 }}
                            disabled={credentialSaving === gateway.id}
                            onClick={() => saveGatewayCredential(gateway)}
                          >
                            {credentialSaving === gateway.id
                              ? 'Working...'
                              : 'Save Credential'}
                          </button>
                        </div>
                      </td>

                      <td>
                        <button
                          type="button"
                          className="smallbtn"
                          disabled={saving}
                          onClick={() => toggleEnabled(gateway)}
                        >
                          {gateway.enabled ? 'Disable' : 'Enable'}
                        </button>

                        <div
                          className="muted"
                          style={{ marginTop: 5, fontSize: 11 }}
                        >
                          {gateway.enabled
                            ? 'Configuration: Enabled'
                            : 'Configuration: Disabled'}
                        </div>

                        <button
                          type="button"
                          className="smallbtn"
                          style={{ marginTop: 12 }}
                          disabled={saving || gateway.enabled}
                          title={
                            gateway.enabled
                              ? 'Disable the gateway first'
                              : 'Delete this gateway and its credentials'
                          }
                          onClick={() => deleteGateway(gateway)}
                        >
                          Delete Gateway
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <p className="muted" style={{ marginTop: 16 }}>
          Security note: API credentials are stored securely using
          Supabase Vault. Only credential names and update timestamps
          are displayed in this dashboard. Secret values are never
          retrieved or displayed in the browser.

          Saving credentials does not verify the gateway API or
          automatically change customer payment routing. Deleting a
          credential or a gateway is permanent.
        </p>
      </div>

      {auditRows.length > 0 && (
        <div className="form-card" style={{ marginTop: 20 }}>
          <h4>Recent Changes</h4>

          <div style={{ overflowX: 'auto' }}>
            <table>
              <thead>
                <tr>
                  <th>When</th>
                  <th>Action</th>
                  <th>Gateway</th>
                  <th>Credential</th>
                  <th>Admin</th>
                </tr>
              </thead>

              <tbody>
                {auditRows.map((row) => (
                  <tr key={row.id}>
                    <td>{new Date(row.created_at).toLocaleString()}</td>
                    <td>{actionLabel(row.action)}</td>
                    <td>{row.gateway_code}</td>
                    <td>{row.credential_name || '-'}</td>
                    <td>
                      {row.admin_user_id
                        ? String(row.admin_user_id).slice(0, 8)
                        : '-'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
